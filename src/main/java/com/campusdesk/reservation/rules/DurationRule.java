package com.campusdesk.reservation.rules;

import java.time.Duration;
import java.time.LocalTime;

import org.springframework.stereotype.Component;

/**
 * Duration rule for a reservation request.
 *
 * <ul>
 *   <li>SR-3: the end time must be after the start time.</li>
 *   <li>SR-4: the reservation may last at most {@link #MAX_DURATION}; exactly that long is allowed.</li>
 * </ul>
 *
 * Reservations lie within one day (SRS assumption A-2), so an end time before the start time is invalid.
 */
@Component
public class DurationRule {

    public static final Duration MAX_DURATION = Duration.ofHours(2);

    static final String END_NOT_AFTER_START = "End time must be after start time";
    static final String TOO_LONG = "Maximum duration is 2 hours";

    public void check(LocalTime start, LocalTime end) {
        if (!end.isAfter(start)) {
            throw new ReservationRuleViolation(END_NOT_AFTER_START);
        }
        if (Duration.between(start, end).compareTo(MAX_DURATION) > 0) {
            throw new ReservationRuleViolation(TOO_LONG);
        }
    }
}
