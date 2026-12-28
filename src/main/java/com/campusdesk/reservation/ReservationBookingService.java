package com.campusdesk.reservation;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.stream.IntStream;

import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.campusdesk.reservation.rules.DurationRule;
import com.campusdesk.reservation.rules.DailyBookingQuota;
import com.campusdesk.reservation.rules.OpeningHoursRule;
import com.campusdesk.reservation.rules.ReservationRuleViolation;
import com.campusdesk.reservation.rules.WeeklySeriesRule;

@Service
public class ReservationBookingService {

    private final ReservationRepository reservations;
    private final RoomRepository rooms;
    private final RoomClosureRepository closures;
    private final DurationRule durationRule;
    private final DailyBookingQuota quota;
    private final WaitingListService waitingList;
    private final Clock clock;
    private final OpeningHoursRule openingHours = new OpeningHoursRule();
    private final WeeklySeriesRule weeklySeries = new WeeklySeriesRule();

    public ReservationBookingService(ReservationRepository reservations, RoomRepository rooms,
            RoomClosureRepository closures, DurationRule durationRule, DailyBookingQuota quota, WaitingListService waitingList,
            Clock clock) {
        this.reservations = reservations;
        this.rooms = rooms;
        this.closures = closures;
        this.durationRule = durationRule;
        this.quota = quota;
        this.waitingList = waitingList;
        this.clock = clock;
    }

    @Transactional
    public Reservation reserve(Room requestedRoom, String studentUsername, LocalDate date, LocalTime start,
            LocalTime end) {
        return reserveAll(requestedRoom, studentUsername, List.of(date), start, end).getFirst();
    }

    /** Books the same time in several weeks: either all of them or, when a rule is broken in one, none (SR-26). */
    @Transactional
    public List<Reservation> reserveWeekly(Room requestedRoom, String studentUsername, List<LocalDate> dates,
            LocalTime start, LocalTime end) {
        weeklySeries.check(dates);
        return reserveAll(requestedRoom, studentUsername, dates, start, end);
    }

    /** Tells for each week whether it can be booked now. Nothing is booked. */
    @Transactional(readOnly = true)
    public List<Week> checkWeekly(Room room, String studentUsername, LocalDate firstDate, LocalTime start,
            LocalTime end, int weeks) {
        weeklySeries.check(weeks);
        checkTime(start, end);
        LocalDateTime now = LocalDateTime.now(clock);
        return IntStream.range(0, weeks).mapToObj(firstDate::plusWeeks).map(date -> {
            try {
                checkDate(room, studentUsername, date, start, end, now);
                return new Week(date, null);
            } catch (ReservationRuleViolation | ReservationOverlapException problem) {
                return new Week(date, problem.getMessage());
            }
        }).toList();
    }

    private List<Reservation> reserveAll(Room requestedRoom, String studentUsername, List<LocalDate> dates,
            LocalTime start, LocalTime end) {
        checkTime(start, end);
        quota.lock(studentUsername, dates);
        // Other bookings for this room wait here until this transaction commits or rolls back.
        Room room = rooms.findForBookingById(requestedRoom.getId())
                .orElseThrow(() -> new IllegalArgumentException("Room does not exist"));
        LocalDateTime now = LocalDateTime.now(clock);
        List<Reservation> booked = dates.stream().map(date -> {
            checkDate(room, studentUsername, date, start, end, now);
            Reservation request = new Reservation(room, studentUsername, date, start, end);
            request.transitionTo(ReservationStatus.Confirmed);
            LocalDateTime reminder = LocalDateTime.of(date, start).minus(NotificationService.REMINDER);
            if (reminder.isAfter(now)) {
                request.remindAt(reminder);
            }
            return reservations.save(request);
        }).toList();
        booked.forEach(waitingList::leaveFor);
        waitingList.update(room);
        return booked;
    }

    private void checkTime(LocalTime start, LocalTime end) {
        durationRule.check(start, end);
        openingHours.check(start, end);
    }

    private void checkDate(Room room, String studentUsername, LocalDate date, LocalTime start, LocalTime end,
            LocalDateTime now) {
        if (!room.isOpen()) {
            throw new ReservationRuleViolation("This room is closed for booking.");
        }
        closures.findApplying(room.getId(), date).stream().findFirst().ifPresent(closure -> {
            throw new ReservationRuleViolation("This room is closed on this day: " + closure.getReason());
        });
        if (LocalDateTime.of(date, start).isBefore(now)) {
            throw new ReservationRuleViolation("The reservation start time has already passed.");
        }
        quota.check(studentUsername, date);
        List<Reservation> overlaps = reservations.findConfirmedOverlaps(room, date, start, end, Limit.of(1));
        if (!overlaps.isEmpty()) {
            Reservation conflict = overlaps.getFirst();
            throw new ReservationOverlapException(conflict.getStartTime(), conflict.getEndTime());
        }
    }

    /** A week of a series. The problem says why it cannot be booked, or is null. */
    public record Week(LocalDate date, String problem) {
    }
}
