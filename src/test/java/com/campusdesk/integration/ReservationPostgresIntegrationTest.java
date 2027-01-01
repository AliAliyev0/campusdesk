package com.campusdesk.integration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.time.LocalTime;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import com.campusdesk.reservation.Reservation;
import com.campusdesk.reservation.ReservationBookingService;
import com.campusdesk.reservation.ReservationOverlapException;
import com.campusdesk.reservation.ReservationRepository;
import com.campusdesk.reservation.ReservationStatus;
import com.campusdesk.reservation.Room;
import com.campusdesk.reservation.RoomRepository;

/**
 * CD-24: booking, conflict and cancellation against a real PostgreSQL 16 database (Testcontainers).
 * The schema comes from the Flyway migrations, exactly as in production; each test commits
 * its data, and the assertions read the tables with plain SQL so nothing is served from the JPA cache.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class ReservationPostgresIntegrationTest {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    private static final LocalDate DATE = LocalDate.now().plusDays(1);

    @Autowired
    private ReservationBookingService booking;

    @Autowired
    private RoomRepository rooms;

    @Autowired
    private ReservationRepository reservations;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private MockMvc mvc;

    private Room room;

    @BeforeEach
    void cleanDatabaseAndCreateRoom() {
        reservations.deleteAll();
        rooms.deleteAll();
        room = rooms.save(new Room("Study Room A", true));
    }

    @Test
    void bookingIsStoredAsConfirmedInPostgresAndShownAsBookedByTheApi() throws Exception {
        Reservation saved = booking.reserve(room, "aylin", DATE, LocalTime.of(10, 0), LocalTime.of(11, 0));

        assertThat(saved.getStatus()).isEqualTo(ReservationStatus.Confirmed);
        assertThat(jdbc.queryForObject(
                "SELECT status FROM reservations WHERE id = ? AND student_username = 'aylin'",
                String.class, saved.getId())).isEqualTo("Confirmed");

        mvc.perform(get("/api/rooms/{id}/availability", room.getId()).param("date", DATE.toString())
                .with(user("aylin").roles("STUDENT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slots[1].start").value("10:00"))
                .andExpect(jsonPath("$.slots[1].end").value("11:00"))
                .andExpect(jsonPath("$.slots[1].booked").value(true));
    }

    @Test
    void overlappingBookingIsRejectedAndNothingIsWrittenToPostgres() {
        booking.reserve(room, "aylin", DATE, LocalTime.of(10, 0), LocalTime.of(11, 0));

        assertThatThrownBy(() -> booking.reserve(room, "mehmet", DATE, LocalTime.of(10, 30), LocalTime.of(11, 30)))
                .isInstanceOf(ReservationOverlapException.class);

        assertThat(jdbc.queryForObject("SELECT count(*) FROM reservations", Integer.class)).isEqualTo(1);
        assertThat(jdbc.queryForObject(
                "SELECT count(*) FROM reservations WHERE student_username = 'mehmet'", Integer.class)).isZero();
    }

    @Test
    void adjacentBookingIsAcceptedOnPostgres() {
        booking.reserve(room, "aylin", DATE, LocalTime.of(10, 0), LocalTime.of(11, 0));
        booking.reserve(room, "mehmet", DATE, LocalTime.of(11, 0), LocalTime.of(12, 0));

        assertThat(jdbc.queryForObject(
                "SELECT count(*) FROM reservations WHERE status = 'Confirmed'", Integer.class)).isEqualTo(2);
    }

    @Test
    void cancellationIsStoredInPostgresAndTheSlotCanBeBookedAgain() throws Exception {
        Long cancelledId = booking.reserve(room, "aylin", DATE, LocalTime.of(10, 0), LocalTime.of(11, 0)).getId();

        mvc.perform(post("/api/reservations/{id}/cancel", cancelledId)
                        .with(csrf()).with(user("aylin").roles("STUDENT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("Cancelled"));

        assertThat(statusInDatabase(cancelledId)).isEqualTo("Cancelled");
        mvc.perform(get("/api/rooms/{id}/availability", room.getId()).param("date", DATE.toString())
                .with(user("aylin").roles("STUDENT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slots.length()").value(1))
                .andExpect(jsonPath("$.slots[0].booked").value(false));

        Long rebookedId = booking.reserve(room, "mehmet", DATE, LocalTime.of(10, 0), LocalTime.of(11, 0)).getId();

        assertThat(statusInDatabase(rebookedId)).isEqualTo("Confirmed");
        assertThat(statusInDatabase(cancelledId)).as("the cancelled record is kept").isEqualTo("Cancelled");
    }

    @Test
    void databaseRejectsAStatusOutsideTheFourSrsStatuses() {
        Long roomId = room.getId();

        assertThatThrownBy(() -> jdbc.update(
                "INSERT INTO reservations (room_id, student_username, reservation_date, start_time, end_time, status)"
                        + " VALUES (?, 'aylin', ?, '10:00', '11:00', 'Pending')", roomId, DATE))
                .hasMessageContaining("reservations_status_check");
    }

    private String statusInDatabase(Long reservationId) {
        return jdbc.queryForObject("SELECT status FROM reservations WHERE id = ?", String.class, reservationId);
    }
}
