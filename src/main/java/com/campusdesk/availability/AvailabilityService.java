package com.campusdesk.availability;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import com.campusdesk.reservation.Reservation;
import com.campusdesk.reservation.ReservationRepository;
import com.campusdesk.reservation.ReservationStatus;
import com.campusdesk.reservation.Room;
import com.campusdesk.reservation.RoomClosure;
import com.campusdesk.reservation.RoomClosureRepository;
import com.campusdesk.reservation.RoomRepository;
import com.fasterxml.jackson.annotation.JsonFormat;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class AvailabilityService {

    private static final LocalTime OPENING_TIME = LocalTime.of(8, 0);
    private static final LocalTime CLOSING_TIME = LocalTime.of(22, 0);
    private static final Sort ROOM_ORDER = Sort.by("name", "id");

    private final RoomRepository rooms;
    private final ReservationRepository reservations;
    private final RoomClosureRepository closures;

    public AvailabilityService(RoomRepository rooms, ReservationRepository reservations,
            RoomClosureRepository closures) {
        this.rooms = rooms;
        this.reservations = reservations;
        this.closures = closures;
    }

    public List<RoomSummary> listRooms() {
        return rooms.findAll(ROOM_ORDER).stream().map(RoomSummary::from).toList();
    }

    public Optional<DayAvailability> findAvailability(Long roomId, LocalDate date) {
        return rooms.findById(roomId).map(room -> {
            List<Reservation> bookings = reservations.findByRoomIdAndDateAndStatusOrderByStartTimeAsc(
                    roomId, date, ReservationStatus.Confirmed);
            String closedReason = closures.findApplying(roomId, date).stream()
                    .findFirst().map(RoomClosure::getReason).orElse(null);
            return new DayAvailability(RoomSummary.from(room), date, closedReason, buildSlots(bookings));
        });
    }

    private List<Slot> buildSlots(List<Reservation> bookings) {
        List<Slot> slots = new ArrayList<>();
        LocalTime cursor = OPENING_TIME;

        for (Reservation booking : bookings) {
            LocalTime start = booking.getStartTime().isAfter(cursor) ? booking.getStartTime() : cursor;
            LocalTime end = booking.getEndTime().isBefore(CLOSING_TIME) ? booking.getEndTime() : CLOSING_TIME;
            if (!start.isBefore(end)) {
                continue;
            }
            if (cursor.isBefore(start)) {
                slots.add(new Slot(cursor, start, false));
            }
            slots.add(new Slot(start, end, true));
            cursor = end;
        }

        if (cursor.isBefore(CLOSING_TIME)) {
            slots.add(new Slot(cursor, CLOSING_TIME, false));
        }
        return List.copyOf(slots);
    }

    public record RoomSummary(Long id, String name, boolean open) {
        private static RoomSummary from(Room room) {
            return new RoomSummary(room.getId(), room.getName(), room.isOpen());
        }
    }

    /** The reason is null unless the room is closed on this day (SR-25). */
    public record DayAvailability(RoomSummary room, LocalDate date, String closedReason, List<Slot> slots) {
    }

    public record Slot(
            @JsonFormat(pattern = "HH:mm") LocalTime start,
            @JsonFormat(pattern = "HH:mm") LocalTime end,
            boolean booked) {
    }
}
