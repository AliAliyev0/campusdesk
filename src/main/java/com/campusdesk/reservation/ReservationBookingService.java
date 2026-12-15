package com.campusdesk.reservation;

import java.time.LocalDate;
import java.time.LocalTime;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.campusdesk.reservation.rules.DurationRule;
import com.campusdesk.reservation.rules.OpeningHoursRule;

@Service
public class ReservationBookingService {

    private final ReservationRepository reservations;
    private final RoomRepository rooms;
    private final DurationRule durationRule;
    private final OpeningHoursRule openingHours = new OpeningHoursRule();

    public ReservationBookingService(ReservationRepository reservations, RoomRepository rooms,
            DurationRule durationRule) {
        this.reservations = reservations;
        this.rooms = rooms;
        this.durationRule = durationRule;
    }

    @Transactional
    public Reservation reserve(Room requestedRoom, String studentUsername, LocalDate date, LocalTime start,
            LocalTime end) {
        // Other bookings for this room wait here until this transaction commits or rolls back.
        Room room = rooms.findForBookingById(requestedRoom.getId())
                .orElseThrow(() -> new IllegalArgumentException("Room does not exist"));
        durationRule.check(start, end);
        openingHours.check(start, end);
        Reservation request = new Reservation(room, studentUsername, date, start, end);
        if (reservations.hasConfirmedOverlap(room, date, start, end)) {
            throw new ReservationOverlapException();
        }
        request.transitionTo(ReservationStatus.Confirmed);
        return reservations.save(request);
    }
}
