package com.campusdesk.reservation.rules;

import java.time.Duration;
import java.time.LocalDateTime;

import org.springframework.stereotype.Component;

/**
 * Who may cancel a reservation, and until when (SRS SR-9, SR-10, SR-11, decision table DT-1).
 *
 * <ul>
 *   <li>R1: an admin may always cancel.</li>
 *   <li>R4: another student may never cancel.</li>
 *   <li>R2/R3: the owner may cancel until {@link #STUDENT_DEADLINE} before start; exactly that long before is allowed.</li>
 * </ul>
 */
@Component
public class CancellationRule {

    public static final Duration STUDENT_DEADLINE = Duration.ofHours(1);

    static final String NOT_OWNER = "You can only cancel your own reservations";
    static final String TOO_LATE = "Cancellation is only possible until 1 hour before start";

    public void check(Actor actor, String ownerUsername, LocalDateTime start, LocalDateTime now) {
        if (actor.admin()) {
            return;
        }
        if (!isOwner(actor, ownerUsername)) {
            throw new CancellationForbiddenException(NOT_OWNER);
        }
        if (now.isAfter(start.minus(STUDENT_DEADLINE))) {
            throw new ReservationRuleViolation(TOO_LATE);
        }
    }

    private static boolean isOwner(Actor actor, String ownerUsername) {
        return actor.username().equals(ownerUsername);
    }
}
