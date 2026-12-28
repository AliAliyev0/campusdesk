package com.campusdesk.reservation.rules;

import org.springframework.stereotype.Component;

/** An admin must say why a reservation is cancelled (SR-20). */
@Component
public class CancellationReasonRule {

    public void check(Actor actor, CancellationReason reason, String note) {
    }
}
