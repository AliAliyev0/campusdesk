package com.campusdesk.reservation.rules;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDateTime;

import org.junit.jupiter.api.Test;

/** CD-18: decision table DT-1 (SRS SR-9, SR-10, SR-11). */
class CancellationRuleTest {

    private static final String OWNER = "aylin";
    private static final LocalDateTime START = LocalDateTime.of(2026, 12, 18, 11, 0);

    private final CancellationRule rule = new CancellationRule();

    // DT-1 R2: owner, at least 1 hour before start -> cancel
    @Test
    void ownerCanCancelWellBeforeStart() {
        assertThatCode(() -> rule.check(Actor.student(OWNER), OWNER, START, START.minusHours(3)))
                .doesNotThrowAnyException();
    }

    @Test
    void ownerCanCancelExactlyOneHourBeforeStart() {
        assertThatCode(() -> rule.check(Actor.student(OWNER), OWNER, START, START.minusHours(1)))
                .doesNotThrowAnyException();
    }

    // DT-1 R3: owner, less than 1 hour before start -> reject
    @Test
    void ownerCannotCancelLessThanOneHourBeforeStart() {
        assertThatThrownBy(() -> rule.check(Actor.student(OWNER), OWNER, START, START.minusMinutes(59)))
                .isInstanceOf(ReservationRuleViolation.class)
                .hasMessage("Cancellation is only possible until 1 hour before start");
    }

    @Test
    void ownerCannotCancelAfterStart() {
        assertThatThrownBy(() -> rule.check(Actor.student(OWNER), OWNER, START, START.plusMinutes(5)))
                .isInstanceOf(ReservationRuleViolation.class)
                .hasMessage("Cancellation is only possible until 1 hour before start");
    }

    // DT-1 R4: another student -> reject, whatever the time
    @Test
    void otherStudentCannotCancel() {
        assertThatThrownBy(() -> rule.check(Actor.student("mehmet"), OWNER, START, START.minusHours(3)))
                .isInstanceOf(ReservationRuleViolation.class)
                .hasMessage("You can only cancel your own reservations");
    }

    // DT-1 R1: admin -> cancel, whatever the owner and the time
    @Test
    void adminCanCancelAnyReservationAtAnyTime() {
        assertThatCode(() -> rule.check(Actor.admin("facilities"), OWNER, START, START.minusMinutes(10)))
                .doesNotThrowAnyException();
        assertThatCode(() -> rule.check(Actor.admin("facilities"), OWNER, START, START.plusMinutes(30)))
                .doesNotThrowAnyException();
    }
}
