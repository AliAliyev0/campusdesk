package com.campusdesk.admin;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import com.campusdesk.reservation.Room;
import com.campusdesk.reservation.RoomClosure;
import com.campusdesk.reservation.RoomClosureRepository;
import com.campusdesk.reservation.RoomRepository;
import com.campusdesk.reservation.WaitingListService;
import com.campusdesk.reservation.rules.ReservationRuleViolation;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Closes one or all rooms from a first to a last day (SR-25). Existing reservations are kept, as in SR-14. */
@Service
public class RoomClosureService {

    static final int MAX_REASON_LENGTH = 100;

    private final RoomClosureRepository closures;
    private final RoomRepository rooms;
    private final ClosingEffectService effect;
    private final WaitingListService waitingList;
    private final Clock clock;

    public RoomClosureService(RoomClosureRepository closures, RoomRepository rooms, ClosingEffectService effect,
            WaitingListService waitingList, Clock clock) {
        this.closures = closures;
        this.rooms = rooms;
        this.effect = effect;
        this.waitingList = waitingList;
        this.clock = clock;
    }

    /** The closures that have not ended yet. */
    @Transactional(readOnly = true)
    public List<ClosureDetails> listCurrent() {
        return closures.findByLastDayGreaterThanEqualOrderByFirstDayAscIdAsc(LocalDate.now(clock)).stream()
                .map(ClosureDetails::from).toList();
    }

    /**
     * Closes the room, or all rooms when no room is given. Returns nothing when the room does not exist. It takes the
     * same room locks as a booking, so every booking either finishes first or sees the closure.
     */
    @Transactional
    public Optional<ClosureDetails> close(Long roomId, LocalDate firstDay, LocalDate lastDay, String reason) {
        check(firstDay, lastDay, reason);
        List<Room> closed = lock(roomId);
        if (roomId != null && closed.isEmpty()) {
            return Optional.empty();
        }
        Room room = roomId == null ? null : closed.getFirst();
        RoomClosure closure = closures.save(new RoomClosure(room, firstDay, lastDay, reason.strip()));
        effect.inform(roomId, firstDay, lastDay);
        closed.forEach(waitingList::update);
        return Optional.of(ClosureDetails.from(closure));
    }

    /** Removes a closure and returns whether it existed. */
    @Transactional
    public boolean remove(Long id) {
        return closures.findById(id).map(closure -> {
            List<Room> reopened = lock(closure.getRoom() == null ? null : closure.getRoom().getId());
            boolean removed = closures.remove(id) > 0;
            reopened.forEach(waitingList::update);
            return removed;
        }).orElse(false);
    }

    /** Locks the room, or all rooms when no room is given. */
    private List<Room> lock(Long roomId) {
        return roomId == null ? rooms.findForChangeByOrderById()
                : rooms.findForBookingById(roomId).stream().toList();
    }

    private void check(LocalDate firstDay, LocalDate lastDay, String reason) {
        if (lastDay.isBefore(firstDay)) {
            throw new ReservationRuleViolation("The last day must not be before the first day");
        }
        if (lastDay.isBefore(LocalDate.now(clock))) {
            throw new ReservationRuleViolation("The last day has already passed");
        }
        if (reason == null || reason.isBlank()) {
            throw new ReservationRuleViolation("Give a reason for closing");
        }
        if (reason.strip().length() > MAX_REASON_LENGTH) {
            throw new ReservationRuleViolation(
                    "The reason can have at most " + MAX_REASON_LENGTH + " characters");
        }
    }

    /** The room is null when all rooms are closed. */
    public record ClosureDetails(Long id, Long roomId, String roomName, LocalDate firstDay, LocalDate lastDay,
            String reason) {

        private static ClosureDetails from(RoomClosure closure) {
            Room room = closure.getRoom();
            return new ClosureDetails(closure.getId(), room == null ? null : room.getId(),
                    room == null ? null : room.getName(), closure.getFirstDay(), closure.getLastDay(),
                    closure.getReason());
        }
    }
}
