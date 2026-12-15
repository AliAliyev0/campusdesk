package com.campusdesk.reservation.rules;

import java.time.LocalDateTime;

/** SR-9, SR-10, SR-11 and decision table DT-1: who may cancel a reservation, and until when. */
public class CancellationRule {

    public void check(Actor actor, String ownerUsername, LocalDateTime start, LocalDateTime now) {
        if (actor.admin()) {
            return;
        }
        if (!actor.username().equals(ownerUsername)) {
            throw new ReservationRuleViolation("You can only cancel your own reservations");
        }
        if (now.isAfter(start.minusHours(1))) {
            throw new ReservationRuleViolation("Cancellation is only possible until 1 hour before start");
        }
    }
}
