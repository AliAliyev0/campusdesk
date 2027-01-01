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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** CD-49: rooms closed from a first to a last day (SR-25), with a clock set by the tests. */
@SpringBootTest(properties = {"campusdesk.release-missed.cron=-", "campusdesk.remind.cron=-", "campusdesk.complete-ended.cron=-"})
@AutoConfigureMockMvc
@Testcontainers
class RoomClosureTest {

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
        if (tableExists()) {
            database.update("delete from room_closures");
        }
        reservations.deleteAll();
        rooms.deleteAll();
        roomA = rooms.save(new Room("Study Room A", true));
        lab = rooms.save(new Room("Lab 2", true));
        ZoneId zone = ZoneId.systemDefault();
        when(clock.getZone()).thenReturn(zone);
        when(clock.instant()).thenReturn(TODAY.atTime(LocalTime.of(9, 0)).atZone(zone).toInstant());
    }

    @Test
    void aRoomCannotBeBookedFromTheFirstToTheLastDay() throws Exception {
        close(roomA.getId(), 2, 4, "Exam week").andExpect(status().isCreated())
                .andExpect(jsonPath("$.roomName").value("Study Room A"));

        book(roomA, 1).andExpect(status().isCreated());
        book(roomA, 2).andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detail").value("This room is closed on this day: Exam week"));
        book(roomA, 4).andExpect(status().isUnprocessableEntity());
        book(roomA, 5).andExpect(status().isCreated());
        book(lab, 2).andExpect(status().isCreated());
    }

    @Test
    void allRoomsCanBeClosedInOneStep() throws Exception {
        close(null, 2, 2, "Holiday").andExpect(status().isCreated()).andExpect(jsonPath("$.roomName").isEmpty());
        book(roomA, 2).andExpect(status().isUnprocessableEntity());
        book(lab, 2).andExpect(status().isUnprocessableEntity());
        book(lab, 3).andExpect(status().isCreated());
    }

    @Test
    void theStudentSeesTheReasonOnClosedDaysOnly() throws Exception {
        close(roomA.getId(), 2, 4, "Exam week");
        availability(roomA, 1).andExpect(jsonPath("$.closedReason").isEmpty());
        availability(roomA, 2).andExpect(jsonPath("$.closedReason").value("Exam week"));
        availability(roomA, 4).andExpect(jsonPath("$.closedReason").value("Exam week"));
        availability(roomA, 5).andExpect(jsonPath("$.closedReason").isEmpty());
        availability(lab, 2).andExpect(jsonPath("$.closedReason").isEmpty());
    }

    @Test
    void existingReservationsAreKept() throws Exception {
        book(roomA, 2).andExpect(status().isCreated());
        close(roomA.getId(), 2, 2, "Holiday").andExpect(status().isCreated());
        mvc.perform(get("/api/reservations/mine").with(user("aylin").roles("STUDENT")))
                .andExpect(jsonPath("$[*].status", contains("Confirmed")));
    }

    @Test
    void aRemovedClosureNoLongerApplies() throws Exception {
        String body = close(roomA.getId(), 2, 4, "Exam week").andReturn().getResponse().getContentAsString();
        Integer id = JsonPath.read(body, "$.id");
        remove(id, "ADMIN").andExpect(status().isNoContent());
        remove(id, "ADMIN").andExpect(status().isNotFound());
        book(roomA, 2).andExpect(status().isCreated());
    }

    @Test
    void theListShowsCurrentAndLaterClosuresByFirstDay() throws Exception {
        close(lab.getId(), 5, 6, "Later");
        close(null, 0, 0, "Today");
        database.update("insert into room_closures (first_day, last_day, reason) values (?, ?, 'Over')",
                TODAY.minusDays(3), TODAY.minusDays(1));
        list("ADMIN").andExpect(status().isOk()).andExpect(jsonPath("$[*].reason", contains("Today", "Later")))
                .andExpect(jsonPath("$[1].firstDay").value(TODAY.plusDays(5).toString()))
                .andExpect(jsonPath("$[1].lastDay").value(TODAY.plusDays(6).toString()));
    }

    @Test
    void impossibleClosuresAreRejected() throws Exception {
        close(roomA.getId(), 4, 2, "Exam week").andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detail").value("The last day must not be before the first day"));
        close(roomA.getId(), -3, -1, "Exam week").andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detail").value("The last day has already passed"));
        close(roomA.getId(), 1, 1, "  ").andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detail").value("Give a reason for closing"));
        close(roomA.getId(), 1, 1, "x".repeat(101)).andExpect(status().isUnprocessableEntity());
        close(roomA.getId(), 1, 1, "x".repeat(100)).andExpect(status().isCreated());
        close(Long.MAX_VALUE, 1, 1, "Exam week").andExpect(status().isNotFound());
        send("{\"reason\": \"Exam week\"}").andExpect(status().isBadRequest());
        list("ADMIN").andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void onlyAnAdminManagesClosures() throws Exception {
        list("STUDENT").andExpect(status().isForbidden());
        remove(1, "STUDENT").andExpect(status().isForbidden());
        mvc.perform(post("/api/admin/closures").with(csrf()).with(user("aylin").roles("STUDENT")))
                .andExpect(status().isForbidden());
        list("ADMIN").andExpect(status().isOk());
    }

    // B4: The room is closed, and there is also a closed day -> Room is closed
    @Test
    void closedRoomWithClosedDayReturnsRoomIsClosed() throws Exception {
        Room closed = rooms.save(new Room("Closed Room", false));
        close(closed.getId(), 2, 2, "Exam week").andExpect(status().isCreated());

        book(closed, 2)
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detail").value("Room is closed"));
    }

    private boolean tableExists() {
        return database.queryForObject(
                "select count(*) from information_schema.tables where table_name = 'room_closures'", Integer.class) > 0;
    }

    private ResultActions close(Long roomId, int first, int last, String reason) throws Exception {
        return send("{\"roomId\": %s, \"firstDay\": \"%s\", \"lastDay\": \"%s\", \"reason\": \"%s\"}"
                .formatted(roomId, TODAY.plusDays(first), TODAY.plusDays(last), reason));
    }

    private ResultActions send(String body) throws Exception {
        return mvc.perform(post("/api/admin/closures").with(csrf()).with(user("facilities").roles("ADMIN"))
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions list(String role) throws Exception {
        return mvc.perform(get("/api/admin/closures").with(user("someone").roles(role)));
    }

    private ResultActions remove(int id, String role) throws Exception {
        return mvc.perform(delete("/api/admin/closures/{id}", id).with(csrf()).with(user("someone").roles(role)));
    }

    private ResultActions book(Room room, int day) throws Exception {
        return mvc.perform(post("/api/reservations").with(csrf()).with(user("aylin").roles("STUDENT"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"roomId\": %d, \"date\": \"%s\", \"start\": \"10:00\", \"end\": \"11:00\"}"
                        .formatted(room.getId(), TODAY.plusDays(day))));
    }

    private ResultActions availability(Room room, int day) throws Exception {
        return mvc.perform(get("/api/rooms/{id}/availability", room.getId())
                .param("date", TODAY.plusDays(day).toString())
                .with(user("aylin").roles("STUDENT")));
    }
}
