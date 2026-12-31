package com.campusdesk.reservation.rules;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** CD-44: an admin gives a reason for a cancellation (SR-20). */
class CancellationReasonRuleTest {

    private static final Actor ADMIN = new Actor("facilities", true);
    private static final Actor STUDENT = new Actor("aylin", false);

    private final CancellationReasonRule rule = new CancellationReasonRule();

    @Test
    void adminMustChooseAReason() {
        assertRejected(null, null, "Choose a reason for the cancellation");
    }

    @ParameterizedTest
    @EnumSource(value = CancellationReason.class, names = "Other", mode = EnumSource.Mode.EXCLUDE)
    void aNamedReasonNeedsNoNote(CancellationReason reason) {
        assertThatCode(() -> rule.check(ADMIN, reason, null)).doesNotThrowAnyException();
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "   "})
    void otherNeedsANote(String note) {
        assertRejected(CancellationReason.Other, note, "Describe the reason in the note");
    }

    @Test
    void aNoteCanHaveUpTo200Characters() {
        assertThatCode(() -> rule.check(ADMIN, CancellationReason.Other, "x".repeat(200))).doesNotThrowAnyException();
        assertRejected(CancellationReason.Other, "x".repeat(201), "The note can have at most 200 characters");
    }

    @Test
    void aStudentNeedsNoReason() {
        assertThatCode(() -> rule.check(STUDENT, null, null)).doesNotThrowAnyException();
    }

    private void assertRejected(CancellationReason reason, String note, String message) {
        assertThatThrownBy(() -> rule.check(ADMIN, reason, note))
                .isInstanceOf(ReservationRuleViolation.class).hasMessage(message);
    }
}
