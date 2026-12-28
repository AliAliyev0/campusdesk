package com.campusdesk.reservation.rules;

/** Why an admin cancelled a reservation (SR-20). */
public enum CancellationReason {
    Maintenance,
    Event,
    RuleViolation,
    Other
}
