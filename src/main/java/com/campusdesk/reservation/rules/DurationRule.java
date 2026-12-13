package com.campusdesk.reservation.rules;

import java.time.LocalTime;

/** SR-3 and SR-4: a reservation must end after it starts and last at most 2 hours. */
public class DurationRule {

    public void check(LocalTime start, LocalTime end) {
        // not implemented yet (TDD red)
    }
}
