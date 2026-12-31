package com.campusdesk.reservation.rules;

/** The authenticated student does not own the requested reservation. */
public class NotOwnerException extends ReservationRuleViolation {

    public NotOwnerException(String message) {
        super(message);
    }
}
