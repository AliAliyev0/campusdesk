package com.campusdesk.reservation;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;

import com.jayway.jsonpath.JsonPath;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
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

/** CD-47: notifications about cancelled and upcoming reservations (SR-23), with a clock set by the tests. */
@SpringBootTest(properties = {"campusdesk.release-missed.cron=-", "campusdesk.remind.cron=-", "campusdesk.complete-ended.cron=-"})
@AutoConfigureMockMvc
@Testcontainers
class NotificationControllerTest {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    /** Later than the real date, because cancelling still uses the real time. */
    private static final LocalDate TODAY = LocalDate.now().plusYears(1);

    @MockitoBean
    private Clock clock;

    @Autowired
    private MockMvc mvc;

    @Autowired
    private RoomRepository rooms;

    @Autowired
    private ReservationRepository reservations;

    @Autowired
    private NotificationService notifications;

    private Room room;

    @BeforeEach
    void resetDatabase() {
        reservations.deleteAll();
        rooms.deleteAll();
        room = rooms.save(new Room("Study Room A", true));
        setTime("07:00:00");
    }

    @Test
    void theOwnerIsToldThatAndWhyTheAdminCancelled() throws Exception {
        cancel(book("aylin", "10:00", "11:00"), "facilities", "ADMIN",
                "{\"reason\": \"Other\", \"note\": \"Water damage\"}").andExpect(status().isOk());

        unread("aylin").andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].kind").value("Cancelled"))
                .andExpect(jsonPath("$[0].roomName").value("Study Room A"))
                .andExpect(jsonPath("$[0].date").value(TODAY.toString()))
                .andExpect(jsonPath("$[0].start").value("10:00"))
                .andExpect(jsonPath("$[0].end").value("11:00"))
                .andExpect(jsonPath("$[0].cancellationReason").value("Other"))
                .andExpect(jsonPath("$[0].cancellationNote").value("Water damage"));
        unread("mehmet").andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void cancellingYourOwnReservationCreatesNoNotification() throws Exception {
        cancel(book("aylin", "10:00", "11:00"), "aylin", "STUDENT", "{}").andExpect(status().isOk());
        unread("aylin").andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void aReminderIsCreatedOnceTwoHoursBeforeTheStart() throws Exception {
        book("aylin", "10:00", "11:00");
        setTime("07:59:59");
        assertThat(notifications.remind()).isZero();
        setTime("08:00:00");
        assertThat(notifications.remind()).isEqualTo(1);
        assertThat(notifications.remind()).isZero();

        unread("aylin").andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].kind").value("Reminder"))
                .andExpect(jsonPath("$[0].start").value("10:00"))
                .andExpect(jsonPath("$[0].cancellationReason").isEmpty());
        unread("mehmet").andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void aReminderIsMadeUpForUntilTheStart() throws Exception {
        book("aylin", "10:00", "11:00");
        book("mehmet", "12:00", "13:00");
        setTime("10:30:00");
        assertThat(notifications.remind()).isEqualTo(1);
        unread("aylin").andExpect(jsonPath("$", hasSize(0)));
        unread("mehmet").andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void aReservationMadeLessThanTwoHoursBeforeTheStartNeedsNoReminder() throws Exception {
        setTime("08:30:00");
        book("aylin", "10:00", "11:00");
        setTime("08:31:00");
        assertThat(notifications.remind()).isZero();
    }

    @Test
    void aCancelledOrFinishedReservationHasNoReminder() throws Exception {
        Long cancelledBefore = book("aylin", "10:00", "11:00");
        cancel(cancelledBefore, "aylin", "STUDENT", "{}").andExpect(status().isOk());
        Long cancelledAfter = book("aylin", "11:00", "12:00");
        book("mehmet", "10:00", "11:00");
        setTime("09:00:00");
        assertThat(notifications.remind()).isEqualTo(2);

        cancel(cancelledAfter, "aylin", "STUDENT", "{}").andExpect(status().isOk());
        unread("aylin").andExpect(jsonPath("$", hasSize(0)));
        setTime("10:59:59");
        unread("mehmet").andExpect(jsonPath("$", hasSize(1)));
        setTime("11:00:00");
        unread("mehmet").andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void aNotificationIsShownUntilItsOwnerHasReadIt() throws Exception {
        cancel(book("aylin", "10:00", "11:00"), "facilities", "ADMIN", "{\"reason\": \"Event\"}");
        cancel(book("aylin", "12:00", "13:00"), "facilities", "ADMIN", "{\"reason\": \"Event\"}");
        String body = unread("aylin").andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].start").value("12:00"))
                .andReturn().getResponse().getContentAsString();
        Integer id = JsonPath.read(body, "$[0].id");

        read(id, "mehmet", "STUDENT").andExpect(status().isNotFound());
        unread("aylin").andExpect(jsonPath("$", hasSize(2)));
        read(id, "aylin", "STUDENT").andExpect(status().isNoContent());
        read(id, "aylin", "STUDENT").andExpect(status().isNoContent());
        unread("aylin").andExpect(jsonPath("$", hasSize(1))).andExpect(jsonPath("$[0].start").value("10:00"));
    }

    @Test
    void onlyStudentsHaveNotifications() throws Exception {
        mvc.perform(get("/api/notifications")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/notifications").with(user("facilities").roles("ADMIN"))).andExpect(status().isForbidden());
        read(1, "facilities", "ADMIN").andExpect(status().isForbidden());
        read(Integer.MAX_VALUE, "aylin", "STUDENT").andExpect(status().isNotFound());
    }

    private void setTime(String time) {
        ZoneId zone = ZoneId.systemDefault();
        when(clock.getZone()).thenReturn(zone);
        when(clock.instant()).thenReturn(TODAY.atTime(LocalTime.parse(time)).atZone(zone).toInstant());
    }

    private Long book(String owner, String start, String end) throws Exception {
        String body = mvc.perform(post("/api/reservations").with(csrf()).with(user(owner).roles("STUDENT"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"roomId\": %d, \"date\": \"%s\", \"start\": \"%s\", \"end\": \"%s\"}"
                        .formatted(roomFor(owner).getId(), TODAY, start, end)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return ((Integer) JsonPath.read(body, "$.id")).longValue();
    }

    /** Each student books an own room, so that times may overlap. */
    private Room roomFor(String owner) {
        return owner.equals("aylin") ? room : rooms.save(new Room("Room of " + owner, true));
    }

    private ResultActions cancel(Long id, String actor, String role, String body) throws Exception {
        String area = role.equals("ADMIN") ? "/api/admin" : "/api";
        return mvc.perform(post(area + "/reservations/{id}/cancel", id).with(csrf()).with(user(actor).roles(role))
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions unread(String student) throws Exception {
        return mvc.perform(get("/api/notifications").with(user(student).roles("STUDENT")));
    }

    private ResultActions read(int id, String actor, String role) throws Exception {
        return mvc.perform(post("/api/notifications/{id}/read", id).with(csrf()).with(user(actor).roles(role)));
    }
}
