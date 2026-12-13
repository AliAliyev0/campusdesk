package com.campusdesk.reservation;

import java.time.LocalDate;
import java.time.LocalTime;

import com.campusdesk.reservation.rules.OpeningHoursRule;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReservationBookingService {

    private final ReservationRepository reservations;
    private final OpeningHoursRule openingHours = new OpeningHoursRule();

    public ReservationBookingService(ReservationRepository reservations) {
        this.reservations = reservations;
    }

    @Transactional
    public Reservation reserve(Room room, String studentUsername, LocalDate date, LocalTime start, LocalTime end) {
        openingHours.check(start, end);
        Reservation request = new Reservation(room, studentUsername, date, start, end);
        if (reservations.hasConfirmedOverlap(room, date, start, end)) {
            throw new ReservationOverlapException();
        }
        request.transitionTo(ReservationStatus.Confirmed);
        return reservations.save(request);
    }
}
