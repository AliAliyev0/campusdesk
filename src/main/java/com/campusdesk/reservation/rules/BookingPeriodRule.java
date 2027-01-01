package com.campusdesk.reservation.rules;

import java.time.LocalDate;

/** Rooms can be booked from today until {@link #MAX_DAYS_AHEAD} days ahead. The last of these days is included. */
public class BookingPeriodRule {

    public static final int MAX_DAYS_AHEAD = 60;

    public void check(LocalDate date, LocalDate today) {
        if (date.isBefore(today)) {
            throw new ReservationRuleViolation("The reservation start time has already passed.");
        }
        if (date.isAfter(today.plusDays(MAX_DAYS_AHEAD))) {
            throw new ReservationRuleViolation("Rooms can be booked at most " + MAX_DAYS_AHEAD + " days ahead");
        }
    }
}
