package com.campusdesk.reservation;

import java.time.LocalDate;
import java.time.LocalTime;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ReservationTest {

    @Test
    void newReservationIsRequested() {
        assertThat(newRequest().getStatus()).isEqualTo(ReservationStatus.Requested);
    }

    @ParameterizedTest(name = "{0} to {1} allowed={2}")
    @CsvSource({
        "Requested, Requested, false",
        "Requested, Confirmed, true",
        "Requested, Cancelled, false",
        "Requested, Completed, false",
        "Confirmed, Requested, false",
        "Confirmed, Confirmed, false",
        "Confirmed, Cancelled, true",
        "Confirmed, Completed, true",
        "Cancelled, Requested, false",
        "Cancelled, Confirmed, false",
        "Cancelled, Cancelled, false",
        "Cancelled, Completed, false",
        "Completed, Requested, false",
        "Completed, Confirmed, false",
        "Completed, Cancelled, false",
        "Completed, Completed, false"
    })
    void onlySrsTransitionsAreAllowed(ReservationStatus current, ReservationStatus next, boolean allowed) {
        Reservation reservation = newRequest();
        if (current != ReservationStatus.Requested) {
            reservation.transitionTo(ReservationStatus.Confirmed);
        }
        if (current == ReservationStatus.Cancelled || current == ReservationStatus.Completed) {
            reservation.transitionTo(current);
        }

        if (allowed) {
            reservation.transitionTo(next);
            assertThat(reservation.getStatus()).isEqualTo(next);
        } else {
            assertThatThrownBy(() -> reservation.transitionTo(next)).isInstanceOf(IllegalStateException.class);
            assertThat(reservation.getStatus()).isEqualTo(current);
        }
    }

    private Reservation newRequest() {
        return new Reservation(
                new Room("Study Room A", true),
                "student-demo",
                LocalDate.of(2026, 12, 18),
                LocalTime.of(10, 0),
                LocalTime.of(11, 0));
    }
}
