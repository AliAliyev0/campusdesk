package com.campusdesk.reservation;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.LockSupport;

import com.campusdesk.reservation.rules.ReservationRuleViolation;

import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.support.TransactionTemplate;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@Testcontainers
class ConcurrentBookingTest {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    private static final LocalTime START = LocalTime.of(10, 0);
    private static final LocalTime END = LocalTime.of(11, 0);
    private static final int REQUESTS = 100;

    @Autowired
    private ReservationBookingService booking;

    @Autowired
    private ReservationRepository reservations;

    @Autowired
    private RoomRepository rooms;

    @Autowired
    private TransactionTemplate transactions;

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void onlyOneOfTwoOverlappingRequestsCommits() {
        Room room = rooms.save(new Room("Concurrent booking room", true));
        LocalDate date = LocalDate.now().plusDays(1);

        try (var executor = Executors.newSingleThreadExecutor()) {
            Future<Reservation> competing = transactions.execute(transaction -> {
                // Leave the first reservation uncommitted while the other request tries to book.
                booking.reserve(room, "first-student", date, START, END);
                int firstBackend = jdbc.queryForObject("select pg_backend_pid()", Integer.class);
                Future<Reservation> attempt = executor.submit(
                        () -> booking.reserve(room, "second-student", date, START, END));
                waitUntilBlockedOrFinished(firstBackend, attempt);
                return attempt;
            });

            assertThatThrownBy(() -> competing.get(10, TimeUnit.SECONDS))
                    .hasCauseInstanceOf(ReservationOverlapException.class);
            assertThat(reservations.findByRoomIdAndDateAndStatusOrderByStartTimeAsc(
                    room.getId(), date, ReservationStatus.Confirmed))
                    .extracting(Reservation::getStudentUsername)
                    .containsExactly("first-student");
        }
    }

    @Test
    void competingBookingsInDifferentRoomsCannotExceedTheStudentsQuota() {
        Room roomA = rooms.save(new Room("Quota room A", true));
        Room roomB = rooms.save(new Room("Quota room B", true));
        LocalDate date = LocalDate.now().plusDays(1);
        String student = "quota-student";
        booking.reserve(roomA, student, date, LocalTime.of(8, 0), LocalTime.of(9, 0));

        try (var executor = Executors.newSingleThreadExecutor()) {
            Future<Reservation> competing = transactions.execute(transaction -> {
                booking.reserve(roomA, student, date, START, END);
                int firstBackend = jdbc.queryForObject("select pg_backend_pid()", Integer.class);
                Future<Reservation> attempt = executor.submit(
                        () -> booking.reserve(roomB, student, date, START, END));
                waitUntilBlockedOrFinished(firstBackend, attempt);
                return attempt;
            });

            assertThatThrownBy(() -> competing.get(10, TimeUnit.SECONDS))
                    .hasCauseInstanceOf(ReservationRuleViolation.class)
                    .hasRootCauseMessage("Daily booking limit reached (2 per day)");
            Long confirmed = jdbc.queryForObject("""
                    select count(*) from reservations
                    where student_username = ? and reservation_date = ? and status = 'Confirmed'
                    """, Long.class, student, date);
            assertThat(confirmed).isEqualTo(2);
        }
    }

    @RepeatedTest(10)
    void exactlyOneOfOneHundredSimultaneousRequestsCommits() throws Exception {
        Room room = rooms.save(new Room("NFR-3 concurrency room", true));
        LocalDate date = LocalDate.now().plusDays(1);
        CountDownLatch ready = new CountDownLatch(REQUESTS);
        CountDownLatch start = new CountDownLatch(1);

        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            List<Future<Boolean>> outcomes = new ArrayList<>(REQUESTS);
            for (int index = 0; index < REQUESTS; index++) {
                String student = "room-" + room.getId() + "-student-" + index;
                outcomes.add(executor.submit(() -> {
                    ready.countDown();
                    start.await();
                    try {
                        booking.reserve(room, student, date, START, END);
                        return true;
                    } catch (ReservationOverlapException conflict) {
                        return false;
                    }
                }));
            }
            try {
                assertThat(ready.await(10, TimeUnit.SECONDS)).isTrue();
            } finally {
                start.countDown();
            }

            List<Boolean> confirmed = new ArrayList<>(REQUESTS);
            for (Future<Boolean> outcome : outcomes) {
                confirmed.add(outcome.get(15, TimeUnit.SECONDS));
            }
            assertThat(confirmed).filteredOn(Boolean::booleanValue).hasSize(1);
            assertThat(reservations.findByRoomIdAndDateAndStatusOrderByStartTimeAsc(
                    room.getId(), date, ReservationStatus.Confirmed)).hasSize(1);
        }
    }

    private void waitUntilBlockedOrFinished(int firstBackend, Future<Reservation> attempt) {
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(10);
        while (!attempt.isDone() && System.nanoTime() < deadline) {
            // PostgreSQL caches activity statistics within the open transaction.
            jdbc.execute("select pg_stat_clear_snapshot()");
            boolean blocked = jdbc.queryForObject("""
                    select exists (
                        select 1 from pg_stat_activity
                        where ? = any(pg_blocking_pids(pid))
                    )
                    """, Boolean.class, firstBackend);
            if (blocked) {
                return;
            }
            LockSupport.parkNanos(TimeUnit.MILLISECONDS.toNanos(20));
        }
        assertThat(attempt.isDone()).as("the competing request reached PostgreSQL").isTrue();
    }
}
