package com.campusdesk.reservation;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;

import com.campusdesk.reservation.rules.CancellationReason;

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

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** CD-52: a student's own past and cancelled reservations (SR-28), with a clock set by the tests. */
@SpringBootTest(properties = {"campusdesk.release-missed.cron=-", "campusdesk.remind.cron=-", "campusdesk.complete-ended.cron=-"})
@AutoConfigureMockMvc
@Testcontainers
class PastReservationsTest {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    private static final LocalDate TODAY = LocalDate.of(2027, 3, 10);

    @MockitoBean
    private Clock clock;

    @Autowired
    private MockMvc mvc;

    @Autowired
    private RoomRepository rooms;

    @Autowired
    private ReservationRepository reservations;

    private Room room;

    @BeforeEach
    void resetDatabase() {
        reservations.deleteAll();
        rooms.deleteAll();
        room = rooms.save(new Room("Study Room A", true));
        setTime("11:00");
    }

    @Test
    void pastAndCancelledReservationsAreListedNewestFirst() throws Exception {
        save("aylin", TODAY.minusDays(1), "15:00");
        save("aylin", TODAY, "09:00");
        save("aylin", TODAY.minusDays(1), "09:00");
        save("aylin", TODAY, "15:00");
        cancelled("aylin", TODAY.plusDays(2), "10:00");

        history("aylin").andExpect(status().isOk())
                .andExpect(jsonPath("$[*].date", contains(TODAY.plusDays(2).toString(), TODAY.toString(),
                        TODAY.minusDays(1).toString(), TODAY.minusDays(1).toString())))
                .andExpect(jsonPath("$[*].start", contains("10:00", "09:00", "15:00", "09:00")))
                .andExpect(jsonPath("$[0].status").value("Cancelled"))
                .andExpect(jsonPath("$[1].roomName").value("Study Room A"));
    }

    @Test
    void aReservationIsPastFromItsEndTimeOn() throws Exception {
        save("aylin", TODAY, "10:00");
        setTime("10:59");
        history("aylin").andExpect(jsonPath("$", hasSize(0)));
        setTime("11:00");
        history("aylin").andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void theReasonOfTheAdminIsShown() throws Exception {
        Reservation reservation = save("aylin", TODAY.plusDays(1), "10:00");
        reservation.cancelByAdmin(CancellationReason.Other, "Water damage");
        reservations.save(reservation);
        history("aylin").andExpect(jsonPath("$[0].cancellationReason").value("Other"))
                .andExpect(jsonPath("$[0].cancellationNote").value("Water damage"));
    }

    @Test
    void studentsSeeOnlyTheirOwnReservations() throws Exception {
        save("mehmet", TODAY, "09:00");
        cancelled("mehmet", TODAY.plusDays(1), "09:00");
        history("aylin").andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(0)));
        mvc.perform(get("/api/reservations/past")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/reservations/past").with(user("facilities").roles("ADMIN")))
                .andExpect(status().isForbidden());
    }

    @Test
    void onlyStudentsCanOpenThePage() throws Exception {
        mvc.perform(get("/history.html").with(user("aylin").roles("STUDENT"))).andExpect(status().isOk());
        mvc.perform(get("/history.html").with(user("facilities").roles("ADMIN"))).andExpect(status().isForbidden());
    }
    @Test // H4
    void completedReservationIsShownInPastReservationsWithCompletedStatus() throws Exception {
        Reservation reservation = save("aylin", TODAY, "09:00");
        reservation.checkIn(TODAY.atTime(9, 5));
        reservation.transitionTo(ReservationStatus.Completed);
        reservations.save(reservation);

        history("aylin")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].status").value("Completed"))
                .andExpect(jsonPath("$[0].checkedInAt").value("09:05"))
                .andExpect(jsonPath("$[0].roomName").value("Study Room A"))
                .andExpect(jsonPath("$[0].date").value(TODAY.toString()))
                .andExpect(jsonPath("$[0].start").value("09:00"));
    }

    private void setTime(String time) {
        ZoneId zone = ZoneId.systemDefault();
        when(clock.getZone()).thenReturn(zone);
        when(clock.instant()).thenReturn(TODAY.atTime(LocalTime.parse(time)).atZone(zone).toInstant());
    }

    private Reservation save(String owner, LocalDate date, String start) {
        LocalTime from = LocalTime.parse(start);
        Reservation reservation = new Reservation(room, owner, date, from, from.plusHours(1));
        reservation.transitionTo(ReservationStatus.Confirmed);
        return reservations.save(reservation);
    }

    private void cancelled(String owner, LocalDate date, String start) {
        Reservation reservation = save(owner, date, start);
        reservation.transitionTo(ReservationStatus.Cancelled);
        reservations.save(reservation);
    }

    private ResultActions history(String student) throws Exception {
        return mvc.perform(get("/api/reservations/past").with(user(student).roles("STUDENT")));
    }
}
