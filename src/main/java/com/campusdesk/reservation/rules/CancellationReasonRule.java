package com.campusdesk.reservation.rules;

import org.springframework.stereotype.Component;

/** An admin must say why a reservation is cancelled (SR-20). Students cancel their own bookings without a reason. */
@Component
public class CancellationReasonRule {

    static final int MAX_NOTE_LENGTH = 200;

    static final String REASON_MISSING = "Choose a reason for the cancellation";
    static final String NOTE_MISSING = "Describe the reason in the note";
    static final String NOTE_TOO_LONG = "The note can have at most " + MAX_NOTE_LENGTH + " characters";

    public void check(Actor actor, CancellationReason reason, String note) {
        if (!actor.admin()) {
            return;
        }
        if (reason == null) {
            throw new ReservationRuleViolation(REASON_MISSING);
        }
        if (reason != CancellationReason.Other) {
            return;
        }
        if (note == null || note.isBlank()) {
            throw new ReservationRuleViolation(NOTE_MISSING);
        }
        if (note.strip().length() > MAX_NOTE_LENGTH) {
            throw new ReservationRuleViolation(NOTE_TOO_LONG);
        }
    }
}
