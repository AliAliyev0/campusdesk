package com.campusdesk.availability;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.TreeSet;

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
            return new DayAvailability(RoomSummary.from(room), date, closedReason,
                    room.hasSeats() ? buildSeatSlots(room, bookings) : buildSlots(bookings),
                    room.hasSeats() ? bookings.stream().map(SeatBooking::from).toList() : List.of());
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

    /** In a room with seats, a time is booked only while no seat is free. */
    private static List<Slot> buildSeatSlots(Room room, List<Reservation> bookings) {
        TreeSet<LocalTime> changes = new TreeSet<>(List.of(OPENING_TIME, CLOSING_TIME));
        bookings.forEach(booking -> changes.addAll(List.of(booking.getStartTime(), booking.getEndTime())));
        List<LocalTime> times = List.copyOf(changes.subSet(OPENING_TIME, true, CLOSING_TIME, true));
        List<Slot> slots = new ArrayList<>();
        for (int index = 1; index < times.size(); index++) {
            LocalTime start = times.get(index - 1);
            LocalTime end = times.get(index);
            boolean full = room.countFreePlaces(bookings.stream().filter(booking ->
                    booking.getStartTime().isBefore(end) && booking.getEndTime().isAfter(start)).toList()) <= 0;
            if (!slots.isEmpty() && slots.getLast().booked() == full) {
                slots.add(new Slot(slots.removeLast().start(), end, full));
            } else {
                slots.add(new Slot(start, end, full));
            }
        }
        return List.copyOf(slots);
    }

    /** Zero seats means that the room is booked as a whole. */
    public record RoomSummary(Long id, String name, boolean open, int seats) {
        private static RoomSummary from(Room room) {
            return new RoomSummary(room.getId(), room.getName(), room.isOpen(), room.getSeats());
        }
    }

    /**
     * The reason is null unless the room is closed on this day (SR-25). The seat bookings are empty for a room that is
     * booked as a whole.
     */
    public record DayAvailability(RoomSummary room, LocalDate date, String closedReason, List<Slot> slots,
            List<SeatBooking> seatBookings) {
    }

    /** When a seat is taken, without saying by whom. Without a seat, all of them are taken. */
    public record SeatBooking(Integer seat, @JsonFormat(pattern = "HH:mm") LocalTime start,
            @JsonFormat(pattern = "HH:mm") LocalTime end) {
        private static SeatBooking from(Reservation booking) {
            return new SeatBooking(booking.getSeat(), booking.getStartTime(), booking.getEndTime());
        }
    }

    public record Slot(
            @JsonFormat(pattern = "HH:mm") LocalTime start,
            @JsonFormat(pattern = "HH:mm") LocalTime end,
            boolean booked) {
    }
}
