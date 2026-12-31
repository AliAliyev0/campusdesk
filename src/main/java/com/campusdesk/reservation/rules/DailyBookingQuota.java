package com.campusdesk.reservation.rules;

import java.time.LocalDate;
import java.util.Collection;
import java.util.Objects;

import com.campusdesk.reservation.ReservationRepository;
import com.campusdesk.reservation.ReservationStatus;

import org.springframework.stereotype.Component;

/** CR-1 / SR-19: at most two confirmed reservations per student and date. */
@Component
public class DailyBookingQuota {

    private static final int LIMIT = 2;
    private static final int LOCK_BUCKETS = 256; // Rows seeded by Flyway V2.
    private final ReservationRepository reservations;

    public DailyBookingQuota(ReservationRepository reservations) {
        this.reservations = reservations;
    }

    /**
     * Take a transaction-scoped row lock before taking the room lock. Requests for
     * the same student and date always share a bucket, including across rooms.
     * Several dates are locked in the order of their buckets, so that two requests never wait for each other.
     */
    public void lock(String studentUsername, Collection<LocalDate> dates) {
        dates.stream().mapToInt(date -> Math.floorMod(Objects.hash(studentUsername, date), LOCK_BUCKETS))
                .distinct().sorted().forEach(reservations::lockQuotaBucket);
    }

    public void check(String studentUsername, LocalDate date) {
        if (reservations.countByStudentUsernameAndDateAndStatus(studentUsername, date,
                ReservationStatus.Confirmed) >= LIMIT) {
            throw new ReservationRuleViolation("Daily booking limit reached (" + LIMIT + " per day)");
        }
    }
}
