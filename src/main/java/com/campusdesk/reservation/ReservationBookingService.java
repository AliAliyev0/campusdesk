package com.campusdesk.reservation;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.campusdesk.reservation.rules.DurationRule;
import com.campusdesk.reservation.rules.DailyBookingQuota;
import com.campusdesk.reservation.rules.OpeningHoursRule;
import com.campusdesk.reservation.rules.ReservationRuleViolation;

@Service
public class ReservationBookingService {

    private final ReservationRepository reservations;
    private final RoomRepository rooms;
    private final RoomClosureRepository closures;
    private final DurationRule durationRule;
    private final DailyBookingQuota quota;
    private final Clock clock;
    private final OpeningHoursRule openingHours = new OpeningHoursRule();

    public ReservationBookingService(ReservationRepository reservations, RoomRepository rooms,
            RoomClosureRepository closures, DurationRule durationRule, DailyBookingQuota quota, Clock clock) {
        this.reservations = reservations;
        this.rooms = rooms;
        this.closures = closures;
        this.durationRule = durationRule;
        this.quota = quota;
        this.clock = clock;
    }

    @Transactional
    public Reservation reserve(Room requestedRoom, String studentUsername, LocalDate date, LocalTime start,
            LocalTime end) {
        durationRule.check(start, end);
        openingHours.check(start, end);
        quota.lock(studentUsername, date);
        // Other bookings for this room wait here until this transaction commits or rolls back.
        Room room = rooms.findForBookingById(requestedRoom.getId())
                .orElseThrow(() -> new IllegalArgumentException("Room does not exist"));
        if (!room.isOpen()) {
            throw new ReservationRuleViolation("This room is closed for booking.");
        }
        closures.findApplying(room.getId(), date).stream().findFirst().ifPresent(closure -> {
            throw new ReservationRuleViolation("This room is closed on this day: " + closure.getReason());
        });
        LocalDateTime now = LocalDateTime.now(clock);
        if (LocalDateTime.of(date, start).isBefore(now)) {
            throw new ReservationRuleViolation("The reservation start time has already passed.");
        }
        quota.check(studentUsername, date);
        List<Reservation> overlaps = reservations.findConfirmedOverlaps(room, date, start, end, Limit.of(1));
        if (!overlaps.isEmpty()) {
            Reservation conflict = overlaps.getFirst();
            throw new ReservationOverlapException(conflict.getStartTime(), conflict.getEndTime());
        }
        Reservation request = new Reservation(room, studentUsername, date, start, end);
        request.transitionTo(ReservationStatus.Confirmed);
        LocalDateTime reminder = LocalDateTime.of(date, start).minus(NotificationService.REMINDER);
        if (reminder.isAfter(now)) {
            request.remindAt(reminder);
        }
        return reservations.save(request);
    }
}
