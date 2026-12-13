package com.campusdesk.reservation.rules;

import java.time.LocalTime;

public class OpeningHoursRule {

    private static final LocalTime OPENING_TIME = LocalTime.of(8, 0);
    private static final LocalTime CLOSING_TIME = LocalTime.of(22, 0);

    public void check(LocalTime start, LocalTime end) {
        if (!withinOpeningHours(start) || !withinOpeningHours(end)) {
            throw new ReservationRuleViolation("Reservations must be within opening hours (08:00–22:00)");
        }
    }

    private boolean withinOpeningHours(LocalTime time) {
        return !time.isBefore(OPENING_TIME) && !time.isAfter(CLOSING_TIME);
    }
}
