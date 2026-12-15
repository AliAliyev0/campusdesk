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
    public Reservation reserve(Room room, String studentUsername, LocalDate date, LocalTime start, LocalTime end) {
        durationRule.check(start, end);
        openingHours.check(start, end);
        Room lockedRoom = rooms.findForUpdate(room.getId())
                .orElseThrow(() -> new IllegalArgumentException("Room does not exist"));
        Reservation request = new Reservation(lockedRoom, studentUsername, date, start, end);
        if (reservations.hasConfirmedOverlap(lockedRoom, date, start, end)) {
            throw new ReservationOverlapException();
        }
        request.transitionTo(ReservationStatus.Confirmed);
        return reservations.save(request);
    }
}
