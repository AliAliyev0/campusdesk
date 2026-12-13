package com.campusdesk.reservation.rules;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalTime;

import org.junit.jupiter.api.Test;

/** CD-11: SR-3 (end after start) and SR-4 (maximum 2 hours, exactly 2 hours allowed). */
class DurationRuleTest {

    private final DurationRule rule = new DurationRule();

    @Test
    void rejectsEndBeforeStart() {
        assertThatThrownBy(() -> rule.check(LocalTime.of(11, 0), LocalTime.of(10, 0)))
                .isInstanceOf(ReservationRuleViolation.class)
                .hasMessage("End time must be after start time");
    }

    @Test
    void rejectsEndEqualToStart() {
        assertThatThrownBy(() -> rule.check(LocalTime.of(10, 0), LocalTime.of(10, 0)))
                .isInstanceOf(ReservationRuleViolation.class)
                .hasMessage("End time must be after start time");
    }

    @Test
    void rejectsLongerThanTwoHours() {
        assertThatThrownBy(() -> rule.check(LocalTime.of(10, 0), LocalTime.of(12, 1)))
                .isInstanceOf(ReservationRuleViolation.class)
                .hasMessage("Maximum duration is 2 hours");
    }

    @Test
    void acceptsExactlyTwoHours() {
        assertThatCode(() -> rule.check(LocalTime.of(10, 0), LocalTime.of(12, 0)))
                .doesNotThrowAnyException();
    }

    @Test
    void acceptsShortReservation() {
        assertThatCode(() -> rule.check(LocalTime.of(10, 0), LocalTime.of(10, 1)))
                .doesNotThrowAnyException();
    }
}
