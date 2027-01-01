package com.campusdesk.admin;

import java.time.LocalDate;
import java.time.LocalTime;

import com.campusdesk.account.AccountRepository;
import com.campusdesk.account.AccountService;
import com.campusdesk.reservation.Reservation;
import com.campusdesk.reservation.ReservationRepository;
import com.campusdesk.reservation.ReservationStatus;
import com.campusdesk.reservation.Room;
import com.campusdesk.reservation.RoomRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** CD-28: admin list and filter (SR-13), closing a room (SR-14) and access (SR-15), on PostgreSQL 16. */
@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class AdminControllerTest {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    private static final LocalDate TOMORROW = LocalDate.now().plusDays(1);
    private static final LocalDate LATER = TOMORROW.plusDays(1);

    @Autowired
    private MockMvc mvc;

    @Autowired
    private RoomRepository rooms;

    @Autowired
    private ReservationRepository reservations;

    @Autowired
    private AccountRepository accounts;

    @Autowired
    private AccountService accountService;

    private Room roomA;
    private Room lab;

    @BeforeEach
    void resetDatabase() {
        reservations.deleteAll();
        rooms.deleteAll();
        accounts.deleteAll();
        roomA = rooms.save(new Room("Study Room A", true));
        lab = rooms.save(new Room("Lab 2", true));
    }

    @Test
    void adminSeesTheReservationsOfAllStudentsInTimeOrder() throws Exception {
        seed(lab, "mehmet", LATER, 9, ReservationStatus.Confirmed);
        seed(roomA, "aylin", TOMORROW, 14, ReservationStatus.Cancelled);
        seed(lab, "mehmet", TOMORROW, 10, ReservationStatus.Confirmed);

        list("")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].start", contains("10:00", "14:00", "09:00")))
                .andExpect(jsonPath("$[*].student", contains("mehmet", "aylin", "mehmet")))
                .andExpect(jsonPath("$[1].roomName").value("Study Room A"))
                .andExpect(jsonPath("$[1].date").value(TOMORROW.toString()))
                .andExpect(jsonPath("$[1].status").value("Cancelled"));
    }

    @Test
    void onlyTheAdminSeesThePhoneNumberOfARegisteredStudent() throws Exception {
        String temporary = accountService.create("B2021.01", "Leyla Kaya", "leyla@uni.edu.tr").temporaryPassword();
        accountService.changePassword("b2021.01", temporary, "correct-horse");
        accountService.changePhone("b2021.01", "+905321234567");
        seed(lab, "b2021.01", TOMORROW, 10, ReservationStatus.Confirmed);
        seed(lab, "aylin", TOMORROW, 12, ReservationStatus.Confirmed);

        list("")
                .andExpect(jsonPath("$[0].phone").value("+905321234567"))
                .andExpect(jsonPath("$[0].studentNumber").value("B2021.01"))
                .andExpect(jsonPath("$[0].studentName").value("Leyla Kaya"))
                .andExpect(jsonPath("$[1].phone").isEmpty());

        mvc.perform(get("/api/admin/reservations").with(user("aylin").roles("STUDENT")))
                .andExpect(status().isForbidden());
        for (String path : new String[] {"/api/reservations/mine", "/api/rooms/" + lab.getId() + "/availability?date=" + TOMORROW}) {
            String answer = mvc.perform(get(path).with(user("b2021.01").roles("STUDENT"))).andExpect(status().isOk())
                    .andReturn().getResponse().getContentAsString();
            assertThat(answer).doesNotContain("5321234567");
        }
    }

    @Test
    void adminSeesTheReasonOfACancellation() throws Exception {
        Reservation reservation = seed(lab, "aylin", TOMORROW, 10, ReservationStatus.Confirmed);
        seed(lab, "aylin", TOMORROW, 12, ReservationStatus.Cancelled);

        mvc.perform(post("/api/admin/reservations/{id}/cancel", reservation.getId())
                .with(csrf()).with(user("facilities").roles("ADMIN"))
                .contentType(MediaType.APPLICATION_JSON).content("{\"reason\": \"Event\"}")).andExpect(status().isOk());

        list("")
                .andExpect(jsonPath("$[0].cancellationReason").value("Event"))
                .andExpect(jsonPath("$[1].status").value("Cancelled"))
                .andExpect(jsonPath("$[1].cancellationReason").isEmpty());
    }

    @Test
    void adminFiltersByRoomDateAndStatusAloneAndTogether() throws Exception {
        seed(lab, "aylin", TOMORROW, 10, ReservationStatus.Confirmed);
        seed(lab, "aylin", TOMORROW, 12, ReservationStatus.Cancelled);
        seed(lab, "mehmet", LATER, 14, ReservationStatus.Confirmed);
        seed(roomA, "mehmet", TOMORROW, 16, ReservationStatus.Confirmed);

        list("?roomId=" + lab.getId()).andExpect(jsonPath("$[*].start", contains("10:00", "12:00", "14:00")));
        list("?date=" + TOMORROW).andExpect(jsonPath("$[*].start", contains("10:00", "12:00", "16:00")));
        list("?status=Confirmed").andExpect(jsonPath("$[*].start", contains("10:00", "16:00", "14:00")));
        list("?roomId=" + lab.getId() + "&date=" + TOMORROW + "&status=Confirmed")
                .andExpect(jsonPath("$[*].start", contains("10:00")));
    }
    @Test // H3
    void completedReservationAppearsOnlyWhenFilteredByCompleted() throws Exception {
        Reservation completed = seed(lab, "aylin", TOMORROW, 10, ReservationStatus.Completed);

        list("?status=Completed")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id").value(completed.getId()))
                .andExpect(jsonPath("$[0].status").value("Completed"));

        list("?status=Confirmed")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void adminListsTheReservationsOfAPeriod() throws Exception {
        seed(lab, "aylin", TOMORROW.minusDays(1), 9, ReservationStatus.Confirmed);
        seed(lab, "aylin", TOMORROW, 10, ReservationStatus.Confirmed);
        seed(roomA, "mehmet", LATER, 14, ReservationStatus.Cancelled);
        seed(lab, "mehmet", LATER.plusDays(1), 16, ReservationStatus.Confirmed);

        list("?from=" + TOMORROW + "&to=" + LATER).andExpect(jsonPath("$[*].start", contains("10:00", "14:00")));
        list("?from=" + LATER).andExpect(jsonPath("$[*].start", contains("14:00", "16:00")));
        list("?to=" + TOMORROW).andExpect(jsonPath("$[*].start", contains("09:00", "10:00")));
        list("?from=" + TOMORROW + "&to=" + LATER + "&roomId=" + lab.getId())
                .andExpect(jsonPath("$[*].start", contains("10:00")));
    }

    @Test
    void emptyFiltersMeanNoFilterAndUnknownValuesAreRejected() throws Exception {
        seed(lab, "aylin", TOMORROW, 10, ReservationStatus.Confirmed);

        list("?roomId=&date=&status=").andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(1)));
        list("?status=Unknown").andExpect(status().isBadRequest());
    }

    @Test
    void closedRoomRejectsNewBookingsAndKeepsExistingOnesUntilItIsReopened() throws Exception {
        Reservation existing = seed(lab, "aylin", TOMORROW, 10, ReservationStatus.Confirmed);

        changeRoom(lab.getId(), "close").andExpect(status().isOk()).andExpect(jsonPath("$.open").value(false));

        book(lab, "mehmet").andExpect(status().isUnprocessableEntity());
        assertThat(reservations.count()).isEqualTo(1);
        assertThat(reservations.findById(existing.getId()).orElseThrow().getStatus())
                .isEqualTo(ReservationStatus.Confirmed);

        changeRoom(lab.getId(), "reopen").andExpect(status().isOk()).andExpect(jsonPath("$.open").value(true));
        book(lab, "mehmet").andExpect(status().isCreated());
    }

    @Test
    void changingAnUnknownRoomReturnsNotFound() throws Exception {
        changeRoom(-1L, "close").andExpect(status().isNotFound());
    }

    @Test
    void studentsAreDeniedEveryAdminFunction() throws Exception {
        mvc.perform(get("/api/admin/reservations").with(user("aylin").roles("STUDENT")))
                .andExpect(status().isForbidden());
        mvc.perform(get("/admin").with(user("aylin").roles("STUDENT"))).andExpect(status().isForbidden());
        for (String action : new String[] {"close", "reopen"}) {
            mvc.perform(post("/api/admin/rooms/{id}/" + action, lab.getId())
                    .with(csrf()).with(user("aylin").roles("STUDENT"))).andExpect(status().isForbidden());
        }
        assertThat(rooms.findById(lab.getId()).orElseThrow().isOpen()).isTrue();
    }

    @Test
    void anonymousUsersMustSignIn() throws Exception {
        mvc.perform(get("/api/admin/reservations")).andExpect(status().isUnauthorized());
        mvc.perform(get("/admin").accept(MediaType.TEXT_HTML)).andExpect(status().is3xxRedirection());
    }

    @ParameterizedTest
    @ValueSource(strings = {"/admin", "/admin/index.html", "/admin/overview.js", "/admin/rooms.html",
            "/admin/reservations.html", "/admin/panel.css", "/api/admin/rooms"})
    void adminCanOpenTheAdminPage(String path) throws Exception {
        mvc.perform(get(path).with(user("facilities").roles("ADMIN"))).andExpect(status().isOk());
    }

    @Test
    void sessionTellsThePageWhoIsAdmin() throws Exception {
        mvc.perform(get("/api/admin/session").with(user("facilities").roles("ADMIN")))
                .andExpect(jsonPath("$.admin").value(true));
        mvc.perform(get("/api/session").with(user("aylin").roles("STUDENT")))
                .andExpect(jsonPath("$.admin").value(false));
    }

    private ResultActions list(String query) throws Exception {
        return mvc.perform(get("/api/admin/reservations" + query).with(user("facilities").roles("ADMIN")));
    }

    private ResultActions changeRoom(Long id, String action) throws Exception {
        return mvc.perform(post("/api/admin/rooms/{id}/" + action, id)
                .with(csrf()).with(user("facilities").roles("ADMIN")));
    }

    private ResultActions book(Room room, String student) throws Exception {
        return mvc.perform(post("/api/reservations").with(csrf()).with(user(student).roles("STUDENT"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"roomId": %d, "date": "%s", "start": "15:00", "end": "16:00"}
                        """.formatted(room.getId(), TOMORROW)));
    }

    private Reservation seed(Room room, String student, LocalDate date, int hour, ReservationStatus status) {
        Reservation reservation = new Reservation(room, student, date, LocalTime.of(hour, 0), LocalTime.of(hour + 1, 0));
        reservation.transitionTo(ReservationStatus.Confirmed);
                if (status == ReservationStatus.Cancelled || status == ReservationStatus.Completed) {
            reservation.transitionTo(status);
        }
        return reservations.save(reservation);
    }
}
