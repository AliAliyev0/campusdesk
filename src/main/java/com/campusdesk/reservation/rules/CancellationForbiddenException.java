package com.campusdesk.reservation.rules;

/** The authenticated student does not own the requested reservation. */
public class CancellationForbiddenException extends ReservationRuleViolation {

    public CancellationForbiddenException(String message) {
        super(message);
    }
}
