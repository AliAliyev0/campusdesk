package com.campusdesk.admin;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;

import com.campusdesk.reservation.ReservationRepository;
import com.campusdesk.reservation.Room;
import com.campusdesk.reservation.RoomRepository;
import com.jayway.jsonpath.JsonPath;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** CD-48: the effect of closing a room on upcoming reservations (SR-24), with a clock set by the tests. */
@SpringBootTest(properties = {"campusdesk.release-missed.cron=-", "campusdesk.remind.cron=-", "campusdesk.complete-ended.cron=-"})
@AutoConfigureMockMvc
@Testcontainers
class AffectedReservationsTest {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    private static final LocalDate TODAY = LocalDate.of(2027, 3, 10);

    @MockitoBean
    private Clock clock;

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JdbcTemplate database;

    @Autowired
    private RoomRepository rooms;

    @Autowired
    private ReservationRepository reservations;

    private Room roomA;
    private Room lab;

    @BeforeEach
    void resetDatabase() {
        database.update("delete from room_closures");
        reservations.deleteAll();
        rooms.deleteAll();
        roomA = rooms.save(new Room("Study Room A", true));
        lab = rooms.save(new Room("Lab 2", true));
        setTime("09:00");
    }

    @Test
    void theAdminSeesHowManyUpcomingReservationsAreAffected() throws Exception {
        book(roomA, 0, "10:00", "aylin");
        book(roomA, 2, "10:00", "aylin");
        book(roomA, 2, "12:00", "mehmet");
        book(roomA, 3, "10:00", "mehmet");
        book(lab, 2, "14:00", "zeynep");
        setTime("11:00");

        affected("?roomId=" + roomA.getId()).andExpect(status().isOk())
                .andExpect(jsonPath("$.reservations").value(3)).andExpect(jsonPath("$.students").value(2));
        affected("?roomId=" + roomA.getId() + "&from=" + TODAY.plusDays(2) + "&to=" + TODAY.plusDays(2))
                .andExpect(jsonPath("$.reservations").value(2));
        affected("?from=" + TODAY.plusDays(2) + "&to=" + TODAY.plusDays(3))
                .andExpect(jsonPath("$.reservations").value(4)).andExpect(jsonPath("$.students").value(3));
        affected("?roomId=" + lab.getId() + "&from=" + TODAY.plusDays(3))
                .andExpect(jsonPath("$.reservations").value(0)).andExpect(jsonPath("$.students").value(0));
    }

    @Test
    void cancelledReservationsAreNotAffected() throws Exception {
        Integer id = JsonPath.read(book(roomA, 2, "10:00", "aylin").andReturn().getResponse().getContentAsString(),
                "$.id");
        mvc.perform(post("/api/reservations/{id}/cancel", id).with(csrf()).with(user("aylin").roles("STUDENT")))
                .andExpect(status().isOk());
        affected("?roomId=" + roomA.getId()).andExpect(jsonPath("$.reservations").value(0));
        change("close");
        unread("aylin").andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void closingARoomInformsTheStudentsWithAnUpcomingReservation() throws Exception {
        book(roomA, 0, "10:00", "mehmet");
        book(roomA, 2, "10:00", "aylin");
        book(lab, 2, "10:00", "zeynep");
        setTime("11:00");
        change("close");

        unread("aylin").andExpect(jsonPath("$[*].kind", contains("RoomClosed")))
                .andExpect(jsonPath("$[0].roomName").value("Study Room A"))
                .andExpect(jsonPath("$[0].date").value(TODAY.plusDays(2).toString()))
                .andExpect(jsonPath("$[0].closedReason").isEmpty());
        unread("mehmet").andExpect(jsonPath("$", hasSize(0)));
        unread("zeynep").andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void closingAClosedRoomInformsNobodyAgain() throws Exception {
        book(roomA, 2, "10:00", "aylin");
        change("close");
        change("close");
        unread("aylin").andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void theNotificationDisappearsWhenTheRoomIsReopened() throws Exception {
        book(roomA, 2, "10:00", "aylin");
        change("close");
        change("reopen");
        unread("aylin").andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void theStudentSeesOneMessageWhenTheRoomIsClosedAgain() throws Exception {
        book(roomA, 2, "10:00", "aylin");
        change("close");
        change("reopen");
        change("close");
        unread("aylin").andExpect(jsonPath("$", hasSize(1)));

        String unread = unread("aylin").andReturn().getResponse().getContentAsString();
        mvc.perform(post("/api/notifications/{id}/read", (Integer) JsonPath.read(unread, "$[0].id")).with(csrf())
                .with(user("aylin").roles("STUDENT"))).andExpect(status().is2xxSuccessful());
        change("reopen");
        change("close");
        unread("aylin").andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void closingDaysInformsTheStudentsOfTheseDaysWithTheReason() throws Exception {
        book(roomA, 2, "10:00", "aylin");
        book(roomA, 3, "10:00", "mehmet");
        close(null, 2, 2, "Holiday").andExpect(status().isCreated());
        unread("aylin").andExpect(jsonPath("$[*].kind", contains("RoomClosed")))
                .andExpect(jsonPath("$[0].closedReason").value("Holiday"));
        unread("mehmet").andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void onlyAnAdminSeesTheEffect() throws Exception {
        mvc.perform(get("/api/admin/affected").with(user("aylin").roles("STUDENT"))).andExpect(status().isForbidden());
    }

    private void setTime(String time) {
        ZoneId zone = ZoneId.systemDefault();
        when(clock.getZone()).thenReturn(zone);
        when(clock.instant()).thenReturn(TODAY.atTime(LocalTime.parse(time)).atZone(zone).toInstant());
    }

    private ResultActions affected(String query) throws Exception {
        return mvc.perform(get("/api/admin/affected" + query).with(user("facilities").roles("ADMIN")));
    }

    private void change(String action) throws Exception {
        mvc.perform(post("/api/admin/rooms/{id}/" + action, roomA.getId()).with(csrf())
                .with(user("facilities").roles("ADMIN"))).andExpect(status().isOk());
    }

    private ResultActions unread(String student) throws Exception {
        return mvc.perform(get("/api/notifications").with(user(student).roles("STUDENT")));
    }

    private ResultActions close(Long roomId, int first, int last, String reason) throws Exception {
        return mvc.perform(post("/api/admin/closures").with(csrf()).with(user("facilities").roles("ADMIN"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"roomId\": %s, \"firstDay\": \"%s\", \"lastDay\": \"%s\", \"reason\": \"%s\"}"
                        .formatted(roomId, TODAY.plusDays(first), TODAY.plusDays(last), reason)));
    }

    private ResultActions book(Room room, int day, String start, String student) throws Exception {
        return mvc.perform(post("/api/reservations").with(csrf()).with(user(student).roles("STUDENT"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"roomId\": %d, \"date\": \"%s\", \"start\": \"%s\", \"end\": \"%s\"}"
                        .formatted(room.getId(), TODAY.plusDays(day), start, LocalTime.parse(start).plusHours(1))))
                .andExpect(status().isCreated());
    }
}
