package com.campusdesk.reservation.rules;

import java.time.LocalDateTime;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** CD-45: only the owner checks in, from 15 minutes before until 15 minutes after the start (SR-21). */
class CheckInRuleTest {

    private static final LocalDateTime START = LocalDateTime.of(2027, 1, 11, 10, 0);
    private static final LocalDateTime END = START.plusHours(1);

    private final CheckInRule rule = new CheckInRule();

    @Test
    void ownerCanCheckInFromExactly15MinutesBeforeTheStart() {
        assertAllowed(START.minusMinutes(15));
        assertRejected(START.minusMinutes(15).minusSeconds(1), "Check-in opens at 09:45");
    }

    @Test
    void ownerCanCheckInUntilExactly15MinutesAfterTheStart() {
        assertAllowed(START.plusMinutes(15));
        assertRejected(START.plusMinutes(15).plusSeconds(1), "Check-in was only possible until 10:15");
    }

    @Test
    void ownerCannotCheckInAtTheSameTimeOnAnotherDay() {
        assertRejected(START.minusDays(1), "Check-in opens at 09:45");
        assertRejected(START.plusDays(1), "Check-in was only possible until 10:15");
    }

    @Test
    void checkInEndsBeforeTheEndOfAReservationOf15Minutes() {
        LocalDateTime end = START.plusMinutes(15);
        assertThatCode(() -> rule.check("aylin", "aylin", START, end, end.minusSeconds(1))).doesNotThrowAnyException();
        assertThatThrownBy(() -> rule.check("aylin", "aylin", START, end, end))
                .isInstanceOf(ReservationRuleViolation.class)
                .hasMessage("Check-in was only possible until 10:15");
    }

    @Test
    void anotherStudentCannotCheckIn() {
        assertThatThrownBy(() -> rule.check("mehmet", "aylin", START, END, START))
                .isInstanceOf(NotOwnerException.class)
                .hasMessage("You can only check in to your own reservations");
    }

    private void assertAllowed(LocalDateTime now) {
        assertThatCode(() -> rule.check("aylin", "aylin", START, END, now)).doesNotThrowAnyException();
    }

    private void assertRejected(LocalDateTime now, String message) {
        assertThatThrownBy(() -> rule.check("aylin", "aylin", START, END, now))
                .isInstanceOf(ReservationRuleViolation.class).hasMessage(message);
    }
}
