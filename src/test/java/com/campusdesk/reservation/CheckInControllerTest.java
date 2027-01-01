package com.campusdesk.reservation;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** CD-45: check-in and release of missed reservations (SR-21) on PostgreSQL 16, with a clock set by the tests. */
@SpringBootTest(properties = {"campusdesk.release-missed.cron=-", "campusdesk.complete-ended.cron=-"})
@AutoConfigureMockMvc
@Testcontainers
class CheckInControllerTest {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    private static final LocalDate TODAY = LocalDate.of(2027, 1, 11);

    @MockitoBean
    private Clock clock;

    @Autowired
    private MockMvc mvc;

    @Autowired
    private RoomRepository rooms;

    @Autowired
    private ReservationRepository reservations;

    @Autowired
    private CheckInService checkIns;

    private Room room;

    @BeforeEach
    void resetDatabase() {
        reservations.deleteAll();
        rooms.deleteAll();
        room = rooms.save(new Room("Study Room A", true));
    }

    @Test
    void ownerChecksInOnceAndTheAdminSeesTheTime() throws Exception {
        Long id = seed("aylin", TODAY);
        setTime("09:52:40");

        checkIn(id, "aylin", "STUDENT").andExpect(status().isOk()).andExpect(jsonPath("$.checkedInAt").value("09:52"));

        setTime("09:58:00");
        checkIn(id, "aylin", "STUDENT")
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detail").value("You have already checked in"));
        mvc.perform(get("/api/admin/reservations").with(user("facilities").roles("ADMIN")))
                .andExpect(jsonPath("$[0].checkedInAt").value("09:52"))
                .andExpect(jsonPath("$[0].status").value("Confirmed"));
    }

    @Test
    void theStudentIsToldWhenToCheckIn() throws Exception {
        seed("aylin", TODAY);
        ownReservations()
                .andExpect(jsonPath("$[0].checkInFrom").value("09:45"))
                .andExpect(jsonPath("$[0].checkInUntil").value("10:15"))
                .andExpect(jsonPath("$[0].checkedInAt").isEmpty());
    }

    @Test
    void aRejectedCheckInStoresNothing() throws Exception {
        Long id = seed("aylin", TODAY);
        setTime("09:44:59");
        checkIn(id, "aylin", "STUDENT").andExpect(status().isUnprocessableEntity());
        setTime("10:00:00");
        checkIn(id, "mehmet", "STUDENT").andExpect(status().isForbidden());
        checkIn(id, "facilities", "ADMIN").andExpect(status().isForbidden());
        mvc.perform(post("/api/reservations/{id}/check-in", id).with(csrf())).andExpect(status().isUnauthorized());
        checkIn(Long.MAX_VALUE, "aylin", "STUDENT").andExpect(status().isNotFound());

        assertThat(reservations.findById(id).orElseThrow().getStatus()).isEqualTo(ReservationStatus.Confirmed);
        ownReservations().andExpect(jsonPath("$[0].checkedInAt").isEmpty());
    }

    @Test
    void aCancelledReservationCannotBeCheckedInTo() throws Exception {
        Reservation reservation = reservations.findById(seed("aylin", TODAY)).orElseThrow();
        reservation.transitionTo(ReservationStatus.Cancelled);
        reservations.save(reservation);
        setTime("10:00:00");

        checkIn(reservation.getId(), "aylin", "STUDENT")
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detail").value("Only confirmed reservations can be checked in to."));
    }

    @Test
    void aMissedReservationIsReleasedOnlyAfterTheCheckInPeriod() throws Exception {
        Long id = seed("aylin", TODAY);
        setTime("10:15:00");
        assertThat(checkIns.releaseMissed()).isZero();
        setTime("10:15:01");
        assertThat(checkIns.releaseMissed()).isEqualTo(1);
        assertThat(checkIns.releaseMissed()).isZero();

        assertThat(reservations.findById(id).orElseThrow().getStatus()).isEqualTo(ReservationStatus.Cancelled);
        ownReservations()
                .andExpect(jsonPath("$[0].status").value("Cancelled"))
                .andExpect(jsonPath("$[0].missed").value(true))
                .andExpect(jsonPath("$[0].cancellationReason").isEmpty());
        mvc.perform(get("/api/admin/reservations").with(user("facilities").roles("ADMIN")))
                .andExpect(jsonPath("$[0].missed").value(true));
        mvc.perform(get("/api/rooms/{id}/availability", room.getId()).param("date", TODAY.toString())
                .with(user("aylin").roles("STUDENT")))
                .andExpect(jsonPath("$.slots", hasSize(1)))
                .andExpect(jsonPath("$.slots[0].booked").value(false));
        checkIn(id, "aylin", "STUDENT").andExpect(status().isUnprocessableEntity());
    }

    @Test
    void onlyRunningReservationsWithoutCheckInAreReleased() throws Exception {
        Long checkedIn = seed("aylin", TODAY);
        seed("mehmet", TODAY.minusDays(1));
        seed("mehmet", TODAY.plusDays(1));
        setTime("10:05:00");
        checkIn(checkedIn, "aylin", "STUDENT").andExpect(status().isOk());

        setTime("10:30:00");
        assertThat(checkIns.releaseMissed()).isZero();
        setTime("00:05:00");
        assertThat(checkIns.releaseMissed()).isZero();
        assertThat(reservations.findAll()).extracting(Reservation::getStatus).containsOnly(ReservationStatus.Confirmed);
    }

    @Test
    void aReservationThatHasEndedIsNotReleased() {
        seed("aylin", TODAY);
        setTime("11:00:00");
        assertThat(checkIns.releaseMissed()).isZero();
    }

    @Test
    void checkInEndsWithAShortReservation() throws Exception {
        Reservation reservation = new Reservation(room, "aylin", TODAY, LocalTime.of(10, 0), LocalTime.of(10, 10));
        reservation.transitionTo(ReservationStatus.Confirmed);
        Long id = reservations.save(reservation).getId();
        ownReservations().andExpect(jsonPath("$[0].checkInUntil").value("10:10"));

        setTime("10:10:00");
        checkIn(id, "aylin", "STUDENT")
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detail").value("Check-in was only possible until 10:10"));
        setTime("10:09:59");
        checkIn(id, "aylin", "STUDENT").andExpect(status().isOk());
    }

    private void setTime(String time) {
        ZoneId zone = ZoneId.systemDefault();
        when(clock.getZone()).thenReturn(zone);
        when(clock.instant()).thenReturn(TODAY.atTime(LocalTime.parse(time)).atZone(zone).toInstant());
    }

    private Long seed(String owner, LocalDate date) {
        Reservation reservation = new Reservation(room, owner, date, LocalTime.of(10, 0), LocalTime.of(11, 0));
        reservation.transitionTo(ReservationStatus.Confirmed);
        return reservations.save(reservation).getId();
    }

    private ResultActions checkIn(Long id, String actor, String role) throws Exception {
        return mvc.perform(post("/api/reservations/{id}/check-in", id).with(csrf()).with(user(actor).roles(role)));
    }

    private ResultActions ownReservations() throws Exception {
        return mvc.perform(get("/api/reservations/mine").with(user("aylin").roles("STUDENT")));
    }
}
