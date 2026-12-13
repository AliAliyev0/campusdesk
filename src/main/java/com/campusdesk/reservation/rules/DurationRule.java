package com.campusdesk.reservation.rules;

import java.time.LocalTime;

/** SR-3 and SR-4: a reservation must end after it starts and last at most 2 hours. */
public class DurationRule {

    public void check(LocalTime start, LocalTime end) {
        if (!end.isAfter(start)) {
            throw new ReservationRuleViolation("End time must be after start time");
        }
        if (end.isAfter(start.plusHours(2))) {
            throw new ReservationRuleViolation("Maximum duration is 2 hours");
        }
    }
}
