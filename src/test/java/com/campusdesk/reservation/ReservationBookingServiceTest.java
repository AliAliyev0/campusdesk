package com.campusdesk.reservation;

import java.time.LocalDate;
import java.time.LocalTime;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;

import com.campusdesk.reservation.rules.DurationRule;
import com.campusdesk.reservation.rules.DailyBookingQuota;
import com.campusdesk.reservation.rules.ReservationRuleViolation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@DataJpaTest
@Import({ReservationBookingService.class, DurationRule.class, DailyBookingQuota.class,
        WaitingListService.class, NotificationService.class})
class ReservationBookingServiceTest {

    private static final LocalDate BOOKING_DATE = LocalDate.now().plusDays(1);
    private static final LocalTime TEN = LocalTime.of(10, 0);
    private static final LocalTime ELEVEN = LocalTime.of(11, 0);

    @PersistenceContext
    private EntityManager entityManager;

    @Autowired
    private ReservationRepository reservations;

    @Autowired
    private ReservationBookingService bookingService;

    private Room room;

    @BeforeEach
    void createRoom() {
        room = new Room("Study Room A", true);
        entityManager.persist(room);
    }

    @ParameterizedTest
    @CsvSource({
        "10:30, 11:30",
        "09:30, 10:30",
        "10:15, 10:45",
        "09:30, 11:30",
        "10:00, 11:00"
    })
    void overlappingRequestIsRejectedWithoutStoringARecord(LocalTime start, LocalTime end) {
        Reservation existing = seed(ReservationStatus.Confirmed);

        assertThatThrownBy(() -> bookingService.reserve(room, "second-student", BOOKING_DATE, start, end))
                .isInstanceOf(ReservationOverlapException.class)
                .hasMessageContaining("already booked");

        entityManager.flush();
        entityManager.clear();
        assertThat(reservations.findAll()).extracting(Reservation::getId).containsExactly(existing.getId());
        assertThat(reservations.findById(existing.getId()).orElseThrow().getStatus())
                .isEqualTo(ReservationStatus.Confirmed);
    }

    @ParameterizedTest
    @CsvSource({"09:00, 10:00", "11:00, 12:00"})
    void adjacentRequestIsConfirmed(LocalTime start, LocalTime end) {
        seed(ReservationStatus.Confirmed);

        Reservation saved = bookingService.reserve(room, "second-student", BOOKING_DATE, start, end);

        assertThat(saved.getStatus()).isEqualTo(ReservationStatus.Confirmed);
        assertThat(reservations.count()).isEqualTo(2);
    }

    @ParameterizedTest
    @EnumSource(value = ReservationStatus.class, names = {"Requested", "Cancelled", "Completed"})
    void reservationWithoutConfirmedStatusDoesNotBlockTheSlot(ReservationStatus status) {
        seed(status);

        Reservation saved = bookingService.reserve(room, "second-student", BOOKING_DATE, TEN, ELEVEN);

        assertThat(saved.getStatus()).isEqualTo(ReservationStatus.Confirmed);
        assertThat(reservations.count()).isEqualTo(2);
    }

    @Test
    void identicalTimesOnADifferentDateAreAvailable() {
        seed(ReservationStatus.Confirmed);

        Reservation saved = bookingService.reserve(room, "second-student", BOOKING_DATE.plusDays(1), TEN, ELEVEN);

        assertThat(saved.getStatus()).isEqualTo(ReservationStatus.Confirmed);
        assertThat(reservations.count()).isEqualTo(2);
    }

    @Test
    void identicalTimesInADifferentRoomAreAvailable() {
        seed(ReservationStatus.Confirmed);
        Room anotherRoom = new Room("Study Room B", true);
        entityManager.persist(anotherRoom);

        Reservation saved = bookingService.reserve(anotherRoom, "second-student", BOOKING_DATE, TEN, ELEVEN);

        assertThat(saved.getStatus()).isEqualTo(ReservationStatus.Confirmed);
        assertThat(reservations.count()).isEqualTo(2);
    }

    @ParameterizedTest(name = "{0}-{1} is rejected: {2}")
    @CsvSource({
        "10:00, 10:00, End time must be after start time",
        "11:00, 10:00, End time must be after start time",
        "10:00, 12:01, Maximum duration is 2 hours"
    })
    void invalidDurationIsRejectedWithoutStoringARecord(LocalTime start, LocalTime end, String message) {
        assertThatThrownBy(() -> bookingService.reserve(room, "second-student", BOOKING_DATE, start, end))
                .isInstanceOf(ReservationRuleViolation.class)
                .hasMessage(message);

        entityManager.flush();
        assertThat(reservations.count()).isZero();
    }

    @Test
    void exactlyTwoHoursIsConfirmed() {
        Reservation saved = bookingService.reserve(room, "second-student", BOOKING_DATE, TEN, LocalTime.of(12, 0));

        assertThat(saved.getStatus()).isEqualTo(ReservationStatus.Confirmed);
        assertThat(reservations.count()).isEqualTo(1);
    }

    @ParameterizedTest
    @CsvSource({"07:59,09:00", "21:00,22:01"})
    void requestOutsideOpeningHoursIsRejectedWithoutStoringARecord(LocalTime start, LocalTime end) {
        assertThatThrownBy(() -> bookingService.reserve(room, "second-student", BOOKING_DATE, start, end))
                .isInstanceOf(ReservationRuleViolation.class)
                .hasMessageContaining("opening hours");

        assertThat(reservations.count()).isZero();
    }

    @ParameterizedTest
    @CsvSource({"08:00,10:00", "20:00,22:00"})
    void twoHourRequestAtOpeningOrClosingBoundaryIsConfirmed(LocalTime start, LocalTime end) {
        Reservation saved = bookingService.reserve(room, "second-student", BOOKING_DATE, start, end);

        assertThat(saved.getStatus()).isEqualTo(ReservationStatus.Confirmed);
        assertThat(reservations.count()).isEqualTo(1);
    }

    private Reservation seed(ReservationStatus status) {
        Reservation existing = new Reservation(room, "first-student", BOOKING_DATE, TEN, ELEVEN);
        if (status != ReservationStatus.Requested) {
            existing.transitionTo(ReservationStatus.Confirmed);
        }
        if (status == ReservationStatus.Cancelled || status == ReservationStatus.Completed) {
            existing.transitionTo(status);
        }
        return reservations.save(existing);
    }
}
