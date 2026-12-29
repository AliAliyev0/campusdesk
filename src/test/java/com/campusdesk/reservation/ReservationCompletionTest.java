package com.campusdesk.reservation;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

/** CD-42: automatic completion of ended reservations (SR-17, A-5) on PostgreSQL 16, with a clock set by the tests. */
@SpringBootTest(properties = {
        "campusdesk.release-missed.cron=-",
        "campusdesk.complete-ended.cron=-"
})
@Testcontainers
class ReservationCompletionTest {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    private static final LocalDate TODAY = LocalDate.of(2027, 1, 11);

    @MockitoBean
    private Clock clock;

    @Autowired
    private RoomRepository rooms;

    @Autowired
    private ReservationRepository reservations;

    @Autowired
    private ReservationCompletionService completions;

    private Room room;

    @BeforeEach
    void resetDatabase() {
        reservations.deleteAll();
        rooms.deleteAll();
        room = rooms.save(new Room("Study Room A", true));
    }

    @Test // H1
    void reservationIsCompletedAtEndTime() {
        Long id = seed("aylin", TODAY, LocalTime.of(10, 0), LocalTime.of(11, 0));
        setTime(TODAY, "11:00:00");

        assertThat(completions.completeEnded()).isEqualTo(1);
        assertThat(reservations.findById(id).orElseThrow().getStatus()).isEqualTo(ReservationStatus.Completed);
    }

    @Test // E1
    void reservationStaysConfirmedOneSecondBeforeEndTime() {
        Long id = seed("aylin", TODAY, LocalTime.of(10, 0), LocalTime.of(11, 0));
        setTime(TODAY, "10:59:59");

        assertThat(completions.completeEnded()).isZero();
        assertThat(reservations.findById(id).orElseThrow().getStatus()).isEqualTo(ReservationStatus.Confirmed);
    }

    @Test // E3
    void reservationFromYesterdayIsCompletedEvenWhenTimeIsEarlierThanEnd() {
        Long id = seed("aylin", TODAY.minusDays(1), LocalTime.of(10, 0), LocalTime.of(11, 0));
        setTime(TODAY, "09:00:00");

        assertThat(completions.completeEnded()).isEqualTo(1);
        assertThat(reservations.findById(id).orElseThrow().getStatus()).isEqualTo(ReservationStatus.Completed);
    }

    @Test // E4
    void reservationForTomorrowStaysConfirmedEvenWhenTimeIsLaterThanEnd() {
        Long id = seed("aylin", TODAY.plusDays(1), LocalTime.of(10, 0), LocalTime.of(11, 0));
        setTime(TODAY, "12:00:00");

        assertThat(completions.completeEnded()).isZero();
        assertThat(reservations.findById(id).orElseThrow().getStatus()).isEqualTo(ReservationStatus.Confirmed);
    }

    @Test // E8
    void cancelledReservationStaysCancelled() {
        Long id = seed("aylin", TODAY, LocalTime.of(10, 0), LocalTime.of(11, 0));
        Reservation reservation = reservations.findById(id).orElseThrow();
        reservation.transitionTo(ReservationStatus.Cancelled);
        reservations.save(reservation);
        setTime(TODAY, "11:00:00");

        assertThat(completions.completeEnded()).isZero();
        assertThat(reservations.findById(id).orElseThrow().getStatus()).isEqualTo(ReservationStatus.Cancelled);
    }

    private void setTime(LocalDate date, String time) {
        ZoneId zone = ZoneId.systemDefault();
        when(clock.getZone()).thenReturn(zone);
        when(clock.instant()).thenReturn(date.atTime(LocalTime.parse(time)).atZone(zone).toInstant());
    }

    private Long seed(String owner, LocalDate date, LocalTime start, LocalTime end) {
        Reservation reservation = new Reservation(room, owner, date, start, end);
        reservation.transitionTo(ReservationStatus.Confirmed);
        return reservations.save(reservation).getId();
    }
}
