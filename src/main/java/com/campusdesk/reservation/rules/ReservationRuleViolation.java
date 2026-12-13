package com.campusdesk.reservation.rules;

/** Thrown when a reservation request breaks a business rule (SRS SR-8: the message names the rule). */
public class ReservationRuleViolation extends RuntimeException {

    public ReservationRuleViolation(String message) {
        super(message);
    }
}
