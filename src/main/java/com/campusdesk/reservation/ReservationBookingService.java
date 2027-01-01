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

import com.campusdesk.reservation.rules.BookingPeriodRule;
import com.campusdesk.reservation.rules.DailyBookingQuota;
import com.campusdesk.reservation.rules.DurationRule;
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
    private final BookingPeriodRule bookingPeriod = new BookingPeriodRule();
    private final WeeklySeriesRule weeklySeries = new WeeklySeriesRule();

    public ReservationBookingService(ReservationRepository reservations, RoomRepository rooms,
            RoomClosureRepository closures, DurationRule durationRule, DailyBookingQuota quota,
            WaitingListService waitingList, Clock clock) {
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
        return reserve(requestedRoom, null, studentUsername, date, start, end);
    }

    /** The seat is null in a room that is booked as a whole. */
    @Transactional
    public Reservation reserve(Room requestedRoom, Integer seat, String studentUsername, LocalDate date,
            LocalTime start, LocalTime end) {
        return reserveAll(requestedRoom, seat, studentUsername, List.of(date), start, end).getFirst();
    }

    /** Books the same time in several weeks: either all of them or, when a rule is broken in one, none (SR-26). */
    @Transactional
    public List<Reservation> reserveWeekly(Room requestedRoom, Integer seat, String studentUsername,
            List<LocalDate> dates, LocalTime start, LocalTime end) {
        weeklySeries.check(dates);
        return reserveAll(requestedRoom, seat, studentUsername, dates, start, end);
    }

    /** Tells for each week whether it can be booked now. Nothing is booked. */
    @Transactional(readOnly = true)
    public List<Week> checkWeekly(Room room, Integer seat, String studentUsername, LocalDate firstDate,
            LocalTime start, LocalTime end, int weeks) {
        weeklySeries.check(weeks);
        checkTime(start, end);
        checkSeat(room, seat);
        LocalDateTime now = LocalDateTime.now(clock);
        bookingPeriod.check(firstDate, now.toLocalDate());
        return IntStream.range(0, weeks).mapToObj(firstDate::plusWeeks).map(date -> {
            try {
                checkDate(room, seat, studentUsername, date, start, end, now);
                return new Week(date, null);
            } catch (ReservationRuleViolation | ReservationOverlapException problem) {
                return new Week(date, problem.getMessage());
            }
        }).toList();
    }

    private List<Reservation> reserveAll(Room requestedRoom, Integer seat, String studentUsername,
            List<LocalDate> dates, LocalTime start, LocalTime end) {
        checkTime(start, end);
        quota.lock(studentUsername, dates);
        // Other bookings for this room wait here until this transaction commits or rolls back.
        Room room = rooms.findForBookingById(requestedRoom.getId())
                .orElseThrow(() -> new IllegalArgumentException("Room does not exist"));
        checkSeat(room, seat);
        LocalDateTime now = LocalDateTime.now(clock);
        List<Reservation> booked = dates.stream().map(date -> {
            checkDate(room, seat, studentUsername, date, start, end, now);
            Reservation request = new Reservation(room, seat, studentUsername, date, start, end);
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

    private static void checkSeat(Room room, Integer seat) {
        if (room.hasSeats() && seat == null) {
            throw new ReservationRuleViolation("Choose a seat.");
        }
        if (seat != null && (seat < 1 || seat > room.getSeats())) {
            throw new ReservationRuleViolation("This room does not have this seat.");
        }
    }

    private void checkDate(Room room, Integer seat, String studentUsername, LocalDate date, LocalTime start,
            LocalTime end, LocalDateTime now) {
        if (!room.isOpen()) {
            throw new ReservationRuleViolation("Room is closed");
        }
        bookingPeriod.check(date, now.toLocalDate());
        closures.findApplying(room.getId(), date).stream().findFirst().ifPresent(closure -> {
            throw new ReservationRuleViolation("This room is closed on this day: " + closure.getReason());
        });
        if (LocalDateTime.of(date, start).isBefore(now)) {
            throw new ReservationRuleViolation("The reservation start time has already passed.");
        }
        quota.check(studentUsername, date);
        List<Reservation> overlaps = reservations.findConfirmedOverlaps(room, date, start, end, Limit.unlimited());
        if (seat != null && overlaps.stream().anyMatch(taken -> taken.getStudentUsername().equals(studentUsername))) {
            throw new ReservationRuleViolation("You have already booked a seat in this room at this time.");
        }
        overlaps.stream().filter(taken -> seat == null || taken.getSeat() == null || taken.getSeat().equals(seat))
                .findFirst().ifPresent(taken -> {
                    throw taken.getSeat() == null ? new ReservationOverlapException(taken.getStartTime(), taken.getEndTime())
                            : ReservationOverlapException.ofSeat(taken.getStartTime(), taken.getEndTime());
                });
        // Two requests of one student for a day wait for each other at the quota lock, also in different rooms.
        if (reservations.existsByStudentUsernameAndDateAndStatusAndStartTimeLessThanAndEndTimeGreaterThan(
                studentUsername, date, ReservationStatus.Confirmed, end, start)) {
            throw new ReservationRuleViolation("You already have a booking in another room at this time");
        }
    }

    /** A week of a series. The problem says why it cannot be booked, or is null. */
    public record Week(LocalDate date, String problem) {
    }
}
