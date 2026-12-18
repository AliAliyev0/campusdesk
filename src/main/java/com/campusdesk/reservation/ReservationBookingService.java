package com.campusdesk.reservation;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Objects;

import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.campusdesk.reservation.rules.DurationRule;
import com.campusdesk.reservation.rules.OpeningHoursRule;
import com.campusdesk.reservation.rules.ReservationRuleViolation;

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
        durationRule.check(start, end);
        openingHours.check(start, end);
        // Serialize each student's requests for the same date, including different rooms.
        reservations.lockQuotaBucket(Math.floorMod(Objects.hash(studentUsername, date), 256));
        // Other bookings for this room wait here until this transaction commits or rolls back.
        Room room = rooms.findForBookingById(requestedRoom.getId())
                .orElseThrow(() -> new IllegalArgumentException("Room does not exist"));
        if (!room.isOpen()) {
            throw new ReservationRuleViolation("This room is closed for booking.");
        }
        if (LocalDateTime.of(date, start).isBefore(LocalDateTime.now())) {
            throw new ReservationRuleViolation("The reservation start time has already passed.");
        }
        if (reservations.countByStudentUsernameAndDateAndStatus(studentUsername, date,
                ReservationStatus.Confirmed) >= 2) {
            throw new ReservationRuleViolation("Daily booking limit reached (2 per day)");
        }
        List<Reservation> overlaps = reservations.findConfirmedOverlaps(room, date, start, end, Limit.of(1));
        if (!overlaps.isEmpty()) {
            Reservation conflict = overlaps.getFirst();
            throw new ReservationOverlapException(conflict.getStartTime(), conflict.getEndTime());
        }
        Reservation request = new Reservation(room, studentUsername, date, start, end);
        request.transitionTo(ReservationStatus.Confirmed);
        return reservations.save(request);
    }
}
