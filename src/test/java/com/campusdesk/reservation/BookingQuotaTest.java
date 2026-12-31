package com.campusdesk.reservation;

import java.time.LocalDate;
import java.time.LocalTime;

import com.campusdesk.reservation.rules.DurationRule;
import com.campusdesk.reservation.rules.DailyBookingQuota;
import com.campusdesk.reservation.rules.ReservationRuleViolation;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@DataJpaTest
@Import({ReservationBookingService.class, DurationRule.class, DailyBookingQuota.class,
        WaitingListService.class, NotificationService.class})
class BookingQuotaTest {

    private static final String STUDENT = "aylin";
    private static final String LIMIT_MESSAGE = "Daily booking limit reached (2 per day)";
    private final LocalDate day = LocalDate.now().plusDays(1);

    @Autowired
    private ReservationBookingService booking;

    @Autowired
    private ReservationRepository reservations;

    @Autowired
    private RoomRepository rooms;

    private Room roomA;
    private Room roomB;

    @BeforeEach
    void createRooms() {
        roomA = rooms.save(new Room("Room A", true));
        roomB = rooms.save(new Room("Room B", true));
    }

    @Test
    void twoConfirmedBookingsAcrossRoomsAreAllowedButThirdIsRejected() {
        assertThat(reserve(roomA, STUDENT, day, 10).getStatus()).isEqualTo(ReservationStatus.Confirmed);
        assertThat(reserve(roomB, STUDENT, day, 11).getStatus()).isEqualTo(ReservationStatus.Confirmed);

        assertThatThrownBy(() -> reserve(roomA, STUDENT, day, 12))
                .isInstanceOf(ReservationRuleViolation.class).hasMessage(LIMIT_MESSAGE);
        assertThat(reservations.count()).isEqualTo(2);
    }

    @ParameterizedTest
    @EnumSource(value = ReservationStatus.class, names = {"Cancelled", "Completed"})
    void finalReservationsDoNotConsumeTheDailyQuota(ReservationStatus status) {
        Reservation first = reserve(roomA, STUDENT, day, 10);
        reserve(roomB, STUDENT, day, 11);
        first.transitionTo(status);
        reservations.saveAndFlush(first);

        assertThat(reserve(roomA, STUDENT, day, 12).getStatus()).isEqualTo(ReservationStatus.Confirmed);
        assertThat(reservations.count()).isEqualTo(3);
    }
    @Test // E13
    void bothCompletedReservationsDoNotConsumeTheDailyQuota() {
        Reservation first = reserve(roomA, STUDENT, day, 10);
        Reservation second = reserve(roomB, STUDENT, day, 11);
        first.transitionTo(ReservationStatus.Completed);
        second.transitionTo(ReservationStatus.Completed);
        reservations.saveAndFlush(first);
        reservations.saveAndFlush(second);

        assertThat(reserve(roomA, STUDENT, day, 12).getStatus()).isEqualTo(ReservationStatus.Confirmed);
        assertThat(reservations.count()).isEqualTo(3);
    }

    @Test
    void otherStudentsAndDatesHaveTheirOwnQuotas() {
        reserve(roomA, STUDENT, day, 10);
        reserve(roomB, STUDENT, day, 11);

        assertThat(reserve(roomA, "mehmet", day, 12).getStatus()).isEqualTo(ReservationStatus.Confirmed);
        assertThat(reserve(roomA, STUDENT, day.plusDays(1), 12).getStatus())
                .isEqualTo(ReservationStatus.Confirmed);
    }

    @Test
    void existingBookingsAboveTheNewLimitPreventAdditionalBookings() {
        for (int hour = 8; hour <= 10; hour++) {
            Reservation previous = new Reservation(roomA, STUDENT, day,
                    LocalTime.of(hour, 0), LocalTime.of(hour + 1, 0));
            previous.transitionTo(ReservationStatus.Confirmed);
            reservations.save(previous);
        }

        assertThatThrownBy(() -> reserve(roomB, STUDENT, day, 12))
                .isInstanceOf(ReservationRuleViolation.class).hasMessage(LIMIT_MESSAGE);
        assertThat(reservations.count()).isEqualTo(3);
    }

    private Reservation reserve(Room room, String student, LocalDate date, int hour) {
        return booking.reserve(room, student, date, LocalTime.of(hour, 0), LocalTime.of(hour + 1, 0));
    }
}
