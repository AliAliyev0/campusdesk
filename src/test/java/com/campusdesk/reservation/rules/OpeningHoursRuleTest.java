package com.campusdesk.reservation.rules;

import java.time.LocalTime;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class OpeningHoursRuleTest {

    private final OpeningHoursRule rule = new OpeningHoursRule();

    @ParameterizedTest
    @CsvSource({"07:59,09:00", "21:00,22:01", "22:01,21:00", "09:00,07:59"})
    void rejectsAnEndpointOutsideOpeningHours(LocalTime start, LocalTime end) {
        assertThatThrownBy(() -> rule.check(start, end))
                .isInstanceOf(ReservationRuleViolation.class)
                .hasMessage("Reservations must be within opening hours (08:00–22:00)");
    }

    @ParameterizedTest
    @CsvSource({"08:00,09:00", "21:00,22:00", "10:00,11:00"})
    void acceptsEndpointsWithinOpeningHoursIncludingBoundaries(LocalTime start, LocalTime end) {
        assertThatCode(() -> rule.check(start, end)).doesNotThrowAnyException();
    }
}
