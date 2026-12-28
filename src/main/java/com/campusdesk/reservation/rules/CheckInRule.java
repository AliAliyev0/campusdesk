package com.campusdesk.reservation.rules;

import java.time.Duration;
import java.time.LocalDateTime;

import org.springframework.stereotype.Component;

/**
 * Who may check in to a reservation, and when (SRS SR-21): only the owner, from {@link #PERIOD} before until
 * {@link #PERIOD} after the start. Both limits are included.
 */
@Component
public class CheckInRule {

    public static final Duration PERIOD = Duration.ofMinutes(15);

    static final String NOT_OWNER = "You can only check in to your own reservations";

    public void check(String username, String ownerUsername, LocalDateTime start, LocalDateTime now) {
        if (!username.equals(ownerUsername)) {
            throw new NotOwnerException(NOT_OWNER);
        }
        LocalDateTime opens = start.minus(PERIOD);
        if (now.isBefore(opens)) {
            throw new ReservationRuleViolation("Check-in opens at " + opens.toLocalTime());
        }
        LocalDateTime closes = start.plus(PERIOD);
        if (now.isAfter(closes)) {
            throw new ReservationRuleViolation("Check-in was only possible until " + closes.toLocalTime());
        }
    }
}
