package com.campusdesk.reservation.rules;

import java.time.LocalDateTime;

/** SR-9, SR-10, SR-11 and decision table DT-1: who may cancel a reservation, and until when. */
public class CancellationRule {

    public void check(Actor actor, String ownerUsername, LocalDateTime start, LocalDateTime now) {
        // not implemented yet (TDD red)
    }
}
