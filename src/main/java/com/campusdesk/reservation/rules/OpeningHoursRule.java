package com.campusdesk.reservation.rules;

import java.time.LocalTime;

public class OpeningHoursRule {

    private static final LocalTime OPENING_TIME = LocalTime.of(8, 0);
    private static final LocalTime CLOSING_TIME = LocalTime.of(22, 0);

    public void check(LocalTime start, LocalTime end) {
        if (start.isBefore(OPENING_TIME) || start.isAfter(CLOSING_TIME)
                || end.isBefore(OPENING_TIME) || end.isAfter(CLOSING_TIME)) {
            throw new ReservationRuleViolation("Reservations must be within opening hours (08:00–22:00)");
        }
    }
}
