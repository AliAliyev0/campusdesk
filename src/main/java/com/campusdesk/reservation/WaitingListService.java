package com.campusdesk.reservation;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import com.campusdesk.reservation.rules.BookingPeriodRule;
import com.campusdesk.reservation.rules.DurationRule;
import com.campusdesk.reservation.rules.OpeningHoursRule;
import com.campusdesk.reservation.rules.ReservationRuleViolation;

import com.fasterxml.jackson.annotation.JsonFormat;

import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Students who wait for a taken time (SR-27). When it becomes free, all of them are told in the order of joining, and
 * the first to book gets it. Whatever changes the free times of a room holds the lock of that room and then calls
 * {@link #update}, so that no change is missed. In a room with seats, a time is taken when no seat is free for all of it.
 */
@Service
public class WaitingListService {

    private final WaitingEntryRepository entries;
    private final ReservationRepository reservations;
    private final RoomRepository rooms;
    private final RoomClosureRepository closures;
    private final NotificationService notifications;
    private final DurationRule durationRule;
    private final Clock clock;
    private final OpeningHoursRule openingHours = new OpeningHoursRule();
    private final BookingPeriodRule bookingPeriod = new BookingPeriodRule();

    public WaitingListService(WaitingEntryRepository entries, ReservationRepository reservations,
            RoomRepository rooms, RoomClosureRepository closures, NotificationService notifications,
            DurationRule durationRule, Clock clock) {
        this.entries = entries;
        this.reservations = reservations;
        this.rooms = rooms;
        this.closures = closures;
        this.notifications = notifications;
        this.durationRule = durationRule;
        this.clock = clock;
    }

    /** Adds the student to the list. Returns nothing when the room does not exist. */
    @Transactional
    public Optional<WaitingDetails> join(Long roomId, String username, LocalDate date, LocalTime start,
            LocalTime end) {
        durationRule.check(start, end);
        openingHours.check(start, end);
        return rooms.findForBookingById(roomId).map(room -> {
            WaitingEntry entry = new WaitingEntry(room, username, date, start, end);
            check(entry);
            return WaitingDetails.from(entries.save(entry));
        });
    }

    private void check(WaitingEntry entry) {
        Room room = entry.getRoom();
        LocalDateTime now = LocalDateTime.now(clock);
        bookingPeriod.check(entry.getDate(), now.toLocalDate());
        if (!entry.isUpcoming(now)) {
            throw new ReservationRuleViolation("The reservation start time has already passed.");
        }
        if (isClosed(room, entry.getDate())) {
            throw new ReservationRuleViolation("This room is closed on this day");
        }
        List<Reservation> overlaps = findOverlaps(entry);
        if (room.countFreePlaces(overlaps) > 0) {
            throw new ReservationRuleViolation("This time is free. You can book it now");
        }
        if (overlaps.stream().anyMatch(taken -> taken.getStudentUsername().equals(entry.getStudentUsername()))) {
            throw new ReservationRuleViolation("You have already booked a part of this time");
        }
        if (entries.existsByRoomIdAndStudentUsernameAndDateAndStartTimeAndEndTime(room.getId(),
                entry.getStudentUsername(), entry.getDate(), entry.getStartTime(), entry.getEndTime())) {
            throw new ReservationRuleViolation("You are already waiting for this time");
        }
    }

    /** The times the student waits for that have not started yet. */
    @Transactional(readOnly = true)
    public List<WaitingDetails> listOwn(String username) {
        LocalDateTime now = LocalDateTime.now(clock);
        return entries.findByStudentUsernameAndDateGreaterThanEqualOrderByDateAscStartTimeAscIdAsc(
                        username, now.toLocalDate()).stream()
                .filter(entry -> entry.isUpcoming(now)).map(WaitingDetails::from).toList();
    }

    /** Takes the student off the list and returns whether they were on it. */
    @Transactional
    public boolean leave(Long id, String username) {
        entries.findRoomId(id).ifPresent(rooms::findForBookingById);
        return entries.deleteOwn(id, username) > 0;
    }

    /** Takes a student off the list for the time they have just booked. */
    @Transactional
    public void leaveFor(Reservation booked) {
        entries.deleteAll(entries.findByRoomIdAndStudentUsernameAndDateAndStartTimeLessThanAndEndTimeGreaterThan(
                booked.getRoom().getId(), booked.getStudentUsername(), booked.getDate(), booked.getEndTime(),
                booked.getStartTime()));
    }

    /**
     * Compares what the waiting students of a room know with its free times: it tells them about a time that became
     * free, and takes the message back when the time is taken or closed again. The caller holds the room lock.
     */
    @Transactional
    public void update(Room room) {
        LocalDateTime now = LocalDateTime.now(clock);
        for (WaitingEntry entry : entries.findByRoomIdAndDateGreaterThanEqualOrderById(
                room.getId(), now.toLocalDate())) {
            boolean free = entry.isUpcoming(now) && !isClosed(room, entry.getDate())
                    && room.countFreePlaces(findOverlaps(entry)) > 0;
            if (free && !entry.isInformed()) {
                notifications.timeFree(entry);
            } else if (!free && entry.isInformed()) {
                notifications.withdraw(entry);
            }
            entry.setInformed(free);
        }
    }

    private boolean isClosed(Room room, LocalDate date) {
        return !room.isOpen() || !closures.findApplying(room.getId(), date).isEmpty();
    }

    private List<Reservation> findOverlaps(WaitingEntry entry) {
        return reservations.findConfirmedOverlaps(entry.getRoom(), entry.getDate(), entry.getStartTime(),
                entry.getEndTime(), Limit.unlimited());
    }

    public record WaitingDetails(Long id, Long roomId, String roomName, LocalDate date,
            @JsonFormat(pattern = "HH:mm") LocalTime start, @JsonFormat(pattern = "HH:mm") LocalTime end,
            boolean free, boolean seats) {

        private static WaitingDetails from(WaitingEntry entry) {
            Room room = entry.getRoom();
            return new WaitingDetails(entry.getId(), room.getId(), room.getName(), entry.getDate(),
                    entry.getStartTime(), entry.getEndTime(), entry.isInformed(), room.hasSeats());
        }
    }
}
