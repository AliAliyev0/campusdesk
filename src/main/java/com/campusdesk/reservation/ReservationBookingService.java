package com.campusdesk.reservation;

import java.time.LocalDate;
import java.time.LocalTime;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReservationBookingService {

    private final ReservationRepository reservations;

    public ReservationBookingService(ReservationRepository reservations) {
        this.reservations = reservations;
    }

    @Transactional
    public Reservation reserve(Room room, String studentUsername, LocalDate date, LocalTime start, LocalTime end) {
        Reservation request = new Reservation(room, studentUsername, date, start, end);
        if (reservations.existsByRoomAndDateAndStatusAndStartTimeLessThanAndEndTimeGreaterThan(
                room, date, ReservationStatus.Confirmed, end, start)) {
            throw new ReservationOverlapException();
        }
        request.transitionTo(ReservationStatus.Confirmed);
        return reservations.save(request);
    }
}
