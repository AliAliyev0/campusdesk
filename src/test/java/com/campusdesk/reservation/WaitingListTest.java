package com.campusdesk.reservation;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;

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
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import static org.assertj.core.api.Assertions.assertThat;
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

/** CD-51: waiting for a taken time (SR-27), with a clock set by the tests. */
@SpringBootTest(properties = {"campusdesk.release-missed.cron=-", "campusdesk.remind.cron=-", "campusdesk.complete-ended.cron=-"})
@AutoConfigureMockMvc
@Testcontainers
class WaitingListTest {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    private static final LocalDate TODAY = LocalDate.of(2027, 3, 10);

    private static final LocalDate DAY = TODAY.plusDays(2);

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

    @Autowired
    private CheckInService checkIns;

    private Room roomA;

    @BeforeEach
    void resetDatabase() {
        database.update("delete from room_closures");
        reservations.deleteAll();
        rooms.deleteAll();
        roomA = rooms.save(new Room("Study Room A", true));
        setTime("09:00");
    }

    @Test
    void allWaitingStudentsAreToldInTheOrderOfJoiningWhenTheTimeBecomesFree() throws Exception {
        Integer taken = book("zeynep", "10:00", "11:00");
        wait("mehmet", "10:00", "11:00").andExpect(status().isCreated());
        wait("aylin", "10:30", "11:30").andExpect(status().isCreated());
        unread("mehmet").andExpect(jsonPath("$", hasSize(0)));

        cancel(taken, "zeynep").andExpect(status().isOk());
        unread("mehmet").andExpect(jsonPath("$[*].kind", contains("TimeFree")))
                .andExpect(jsonPath("$[0].roomId").value(roomA.getId().intValue()))
                .andExpect(jsonPath("$[0].roomName").value("Study Room A"))
                .andExpect(jsonPath("$[0].date").value(DAY.toString()))
                .andExpect(jsonPath("$[0].start").value("10:00")).andExpect(jsonPath("$[0].end").value("11:00"));
        unread("aylin").andExpect(jsonPath("$[*].start", contains("10:30")));
        assertThat(database.queryForList("select e.student_username from notifications n join waiting_entries e "
                + "on e.id = n.waiting_entry_id order by n.id", String.class)).containsExactly("mehmet", "aylin");
    }

    @Test
    void nobodyIsToldWhileAPartOfTheTimeIsStillTaken() throws Exception {
        Integer first = book("zeynep", "10:00", "11:00");
        Integer second = book("zeynep", "11:00", "12:00");
        wait("aylin", "10:00", "12:00").andExpect(status().isCreated());
        cancel(first, "zeynep");
        unread("aylin").andExpect(jsonPath("$", hasSize(0)));
        cancel(second, "zeynep");
        unread("aylin").andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void twoCancellationsAtTheSameMomentAreNotMissed() throws Exception {
        for (int round = 0; round < 5; round++) {
            Integer first = book("zeynep", "10:00", "11:00");
            Integer second = book("mehmet", "11:00", "12:00");
            wait("aylin", "10:00", "12:00").andExpect(status().isCreated());
            List<Callable<Integer>> requests = List.of(
                    () -> cancel(first, "zeynep").andReturn().getResponse().getStatus(),
                    () -> cancel(second, "mehmet").andReturn().getResponse().getStatus());
            try (var pool = Executors.newFixedThreadPool(2)) {
                for (var result : pool.invokeAll(requests)) {
                    assertThat(result.get()).isEqualTo(200);
                }
            }
            unread("aylin").andExpect(jsonPath("$", hasSize(1)));
            database.update("delete from waiting_entries");
        }
    }

    @Test
    void theFirstToBookGetsTheTimeAndTheOthersKeepWaiting() throws Exception {
        Integer taken = book("zeynep", "10:00", "11:00");
        wait("mehmet", "10:00", "11:00");
        wait("aylin", "10:00", "11:00");
        cancel(taken, "zeynep");

        Integer second = book("aylin", "10:00", "11:00");
        waiting("aylin").andExpect(jsonPath("$", hasSize(0)));
        unread("aylin").andExpect(jsonPath("$", hasSize(0)));
        waiting("mehmet").andExpect(jsonPath("$", hasSize(1)));
        unread("mehmet").andExpect(jsonPath("$", hasSize(0)));

        cancel(second, "aylin");
        unread("mehmet").andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void aMissedCheckInFreesTheTimeForWaitingStudents() throws Exception {
        book("zeynep", "10:00", "12:00");
        wait("aylin", "11:00", "12:00").andExpect(status().isCreated());
        when(clock.instant()).thenReturn(DAY.atTime(10, 16).atZone(ZoneId.systemDefault()).toInstant());
        assertThat(checkIns.releaseMissed()).isEqualTo(1);
        unread("aylin").andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void aClosedRoomIsNotFreeUntilItIsReopened() throws Exception {
        Integer taken = book("zeynep", "10:00", "11:00");
        wait("aylin", "10:00", "11:00");
        change("close");
        cancel(taken, "zeynep");
        unread("aylin").andExpect(jsonPath("$", hasSize(0)));
        change("reopen");
        unread("aylin").andExpect(jsonPath("$", hasSize(1)));
        change("close");
        unread("aylin").andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void aRemovedClosureFreesTheTime() throws Exception {
        Integer taken = book("zeynep", "10:00", "11:00");
        wait("aylin", "10:00", "11:00");
        String closure = admin(post("/api/admin/closures").contentType(MediaType.APPLICATION_JSON)
                .content("{\"firstDay\": \"%s\", \"lastDay\": \"%s\", \"reason\": \"Holiday\"}".formatted(DAY, DAY)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        cancel(taken, "zeynep");
        unread("aylin").andExpect(jsonPath("$", hasSize(0)));
        admin(delete("/api/admin/closures/{id}", (Integer) JsonPath.read(closure, "$.id")))
                .andExpect(status().isNoContent());
        unread("aylin").andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void aStudentCanLeaveTheListAndOnlyTheirOwnEntry() throws Exception {
        Integer taken = book("zeynep", "10:00", "11:00");
        Integer id = JsonPath.read(wait("aylin", "10:00", "11:00").andReturn().getResponse().getContentAsString(),
                "$.id");
        leave(id, "mehmet").andExpect(status().isNotFound());
        waiting("mehmet").andExpect(jsonPath("$", hasSize(0)));
        waiting("aylin").andExpect(jsonPath("$[*].roomName", contains("Study Room A")));
        leave(id, "aylin").andExpect(status().isNoContent());
        leave(id, "aylin").andExpect(status().isNotFound());
        cancel(taken, "zeynep");
        unread("aylin").andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void onlyATimeTakenBySomeoneElseCanBeWaitedForOnce() throws Exception {
        wait("aylin", "10:00", "11:00").andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detail").value("This time is free. You can book it now"));
        book("zeynep", "10:00", "11:00");
        book("aylin", "11:00", "12:00");
        wait("aylin", "10:30", "11:30").andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detail").value("You have already booked a part of this time"));
        wait("aylin", "10:00", "11:00").andExpect(status().isCreated());
        wait("aylin", "10:00", "11:00").andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detail").value("You are already waiting for this time"));
        wait("aylin", "10:00", "12:30").andExpect(status().isUnprocessableEntity());
        wait("aylin", "07:30", "08:30").andExpect(status().isUnprocessableEntity());
        change("close");
        wait("mehmet", "10:00", "11:00").andExpect(status().isUnprocessableEntity());
    }

    @Test
    void aTimeThatHasStartedIsOver() throws Exception {
        Integer taken = book("zeynep", "10:00", "11:00");
        wait("aylin", "10:00", "11:00");
        when(clock.instant()).thenReturn(DAY.atTime(10, 0).atZone(ZoneId.systemDefault()).toInstant());
        waiting("aylin").andExpect(jsonPath("$", hasSize(0)));
        admin(post("/api/admin/reservations/{id}/cancel", taken).contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\": \"Event\"}")).andExpect(status().isOk());
        unread("aylin").andExpect(jsonPath("$", hasSize(0)));
        wait("mehmet", "10:00", "11:00").andExpect(status().isUnprocessableEntity());
    }

    @Test
    void onlyStudentsUseTheWaitingList() throws Exception {
        admin(get("/api/waiting")).andExpect(status().isForbidden());
        admin(post("/api/waiting")).andExpect(status().isForbidden());
        admin(delete("/api/waiting/1")).andExpect(status().isForbidden());
        send("/api/waiting", "aylin", "{}").andExpect(status().isBadRequest());
        send("/api/waiting", "aylin", body(Long.MAX_VALUE, "10:00", "11:00")).andExpect(status().isNotFound());
    }

    private void setTime(String time) {
        ZoneId zone = ZoneId.systemDefault();
        when(clock.getZone()).thenReturn(zone);
        when(clock.instant()).thenReturn(TODAY.atTime(LocalTime.parse(time)).atZone(zone).toInstant());
    }

    private Integer book(String student, String start, String end) throws Exception {
        return JsonPath.read(send("/api/reservations", student, body(roomA.getId(), start, end))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(), "$.id");
    }

    private ResultActions wait(String student, String start, String end) throws Exception {
        return send("/api/waiting", student, body(roomA.getId(), start, end));
    }

    private static String body(Long roomId, String start, String end) {
        return "{\"roomId\": %d, \"date\": \"%s\", \"start\": \"%s\", \"end\": \"%s\"}"
                .formatted(roomId, DAY, start, end);
    }

    private ResultActions cancel(Integer id, String student) throws Exception {
        return send("/api/reservations/" + id + "/cancel", student, "{}");
    }

    private void change(String action) throws Exception {
        admin(post("/api/admin/rooms/{id}/" + action, roomA.getId())).andExpect(status().isOk());
    }

    private ResultActions admin(MockHttpServletRequestBuilder request) throws Exception {
        return mvc.perform(request.with(csrf()).with(user("facilities").roles("ADMIN")));
    }

    private ResultActions leave(Integer id, String student) throws Exception {
        return mvc.perform(delete("/api/waiting/{id}", id).with(csrf()).with(user(student).roles("STUDENT")));
    }

    private ResultActions waiting(String student) throws Exception {
        return mvc.perform(get("/api/waiting").with(user(student).roles("STUDENT")));
    }

    private ResultActions unread(String student) throws Exception {
        return mvc.perform(get("/api/notifications").with(user(student).roles("STUDENT")));
    }

    private ResultActions send(String path, String student, String body) throws Exception {
        return mvc.perform(post(path).with(csrf()).with(user(student).roles("STUDENT"))
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }
}
