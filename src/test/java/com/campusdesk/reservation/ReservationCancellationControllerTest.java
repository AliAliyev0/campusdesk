package com.campusdesk.reservation;

import java.time.LocalDate;
import java.time.LocalTime;

import com.fasterxml.jackson.databind.ObjectMapper;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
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
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "campusdesk.complete-ended.cron=-")
@AutoConfigureMockMvc
@Testcontainers
class ReservationCancellationControllerTest {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired
    private MockMvc mvc;

    @Autowired
    private RoomRepository rooms;

    @Autowired
    private ReservationRepository reservations;

    @Autowired
    private NotificationRepository notifications;


    @Autowired
    private ObjectMapper json;

    private Room room;
    private final LocalDate tomorrow = LocalDate.now().plusDays(1);

    @BeforeEach
    void resetDatabase() {
        reservations.deleteAll();
        rooms.deleteAll();
        room = rooms.save(new Room("Study Room A", true));
    }

    @Test
    void cancellingAConfirmedBookingFreesTheIntervalForAnotherStudent() throws Exception {
        Long id = createBooking("aylin");
        availability().andExpect(jsonPath("$.slots[1].booked").value(true));

        cancel(id, "aylin", "STUDENT")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("Cancelled"));
        assertThat(reservations.findById(id).orElseThrow().getStatus()).isEqualTo(ReservationStatus.Cancelled);
        availability()
                .andExpect(jsonPath("$.slots", hasSize(1)))
                .andExpect(jsonPath("$.slots[0].booked").value(false));

        Long replacement = createBooking("mehmet");
        assertThat(replacement).isNotEqualTo(id);
        assertThat(reservations.count()).isEqualTo(2);
        assertThat(reservations.findByRoomIdAndDateAndStatusOrderByStartTimeAsc(
                room.getId(), tomorrow, ReservationStatus.Confirmed))
                .extracting(Reservation::getStudentUsername).containsExactly("mehmet");
        availability().andExpect(jsonPath("$.slots[1].booked").value(true));
    }

    @Test
    void studentsCanOnlyListTheirOwnReservations() throws Exception {
        Long ownId = createBooking("aylin");
        seed("mehmet", tomorrow.plusDays(1));

        mvc.perform(get("/api/reservations/mine").with(user("aylin").roles("STUDENT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id").value(ownId.intValue()))
                .andExpect(jsonPath("$[0].roomName").value("Study Room A"))
                .andExpect(jsonPath("$[0].start").value("10:00"))
                .andExpect(jsonPath("$[0].studentUsername").doesNotExist());
    }

    @Test
    void anotherStudentCannotCancelAndDoesNotChangeTheStoredStatus() throws Exception {
        Long id = createBooking("aylin");
        cancel(id, "mehmet", "STUDENT")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value("You can only cancel your own reservations"));
        assertThat(reservations.findById(id).orElseThrow().getStatus()).isEqualTo(ReservationStatus.Confirmed);
    }

    @Test
    void lateCancellationIsRejectedForOwnerButAllowedForAdmin() throws Exception {
        Long id = seed("aylin", LocalDate.now().minusDays(1));
        cancel(id, "aylin", "STUDENT")
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detail").value("Cancellation is only possible until 1 hour before start"));
        assertThat(reservations.findById(id).orElseThrow().getStatus()).isEqualTo(ReservationStatus.Confirmed);

        cancelAsAdmin(id, "{\"reason\": \"Maintenance\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("Cancelled"));
        assertThat(reservations.findById(id).orElseThrow().getStatus()).isEqualTo(ReservationStatus.Cancelled);
    }

    @Test
    void ownerSeesThatTheAdminCancelledAndWhy() throws Exception {
        Long maintenance = createBooking("aylin");
        Long other = seed("aylin", tomorrow.plusDays(1));

        cancelAsAdmin(maintenance, "{\"reason\": \"Maintenance\", \"note\": \"not needed\"}").andExpect(status().isOk());
        cancelAsAdmin(other, "{\"reason\": \"Other\", \"note\": \" Fire drill \"}").andExpect(status().isOk());

        ownReservations()
                .andExpect(jsonPath("$[0].cancellationReason").value("Maintenance"))
                .andExpect(jsonPath("$[0].cancellationNote").isEmpty())
                .andExpect(jsonPath("$[1].cancellationReason").value("Other"))
                .andExpect(jsonPath("$[1].cancellationNote").value("Fire drill"));
    }

    @Test
    void adminCannotCancelWithoutAReason() throws Exception {
        Long id = createBooking("aylin");
        for (String body : new String[] {"", "{}", "{\"reason\": \"Other\"}"}) {
            cancelAsAdmin(id, body).andExpect(status().isUnprocessableEntity());
        }
        assertThat(reservations.findById(id).orElseThrow().getStatus()).isEqualTo(ReservationStatus.Confirmed);
    }

    @Test
    void aStudentsOwnCancellationIsNotShownAsCancelledByTheAdmin() throws Exception {
        Long id = createBooking("aylin");
        mvc.perform(post("/api/reservations/{id}/cancel", id).with(csrf()).with(user("aylin").roles("STUDENT"))
                .contentType(MediaType.APPLICATION_JSON).content("{\"reason\": \"Maintenance\"}"))
                .andExpect(status().isOk());
        ownReservations()
                .andExpect(jsonPath("$[0].status").value("Cancelled"))
                .andExpect(jsonPath("$[0].cancellationReason").isEmpty());
    }

    @Test
    void repeatedCancellationAndMissingIdReturnRuleErrors() throws Exception {
        Long id = createBooking("aylin");
        cancel(id, "aylin", "STUDENT").andExpect(status().isOk());
        cancel(id, "aylin", "STUDENT")
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detail").value("Only confirmed reservations can be cancelled."));
        cancel(Long.MAX_VALUE, "aylin", "STUDENT")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Reservation not found."));
        assertThat(reservations.findById(id).orElseThrow().getStatus()).isEqualTo(ReservationStatus.Cancelled);
    }

    @Test
    void cancellationAndPrivateListRequireAnAuthenticatedSessionAndCsrf() throws Exception {
        Long id = createBooking("aylin");
        mvc.perform(get("/api/reservations/mine")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/reservations/{id}/cancel", id).with(csrf())).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/reservations/{id}/cancel", id).with(user("aylin").roles("STUDENT")))
                .andExpect(status().isForbidden());
        assertThat(reservations.findById(id).orElseThrow().getStatus()).isEqualTo(ReservationStatus.Confirmed);
    }
    @Test // E11
    void adminCannotCancelACompletedReservation() throws Exception {
        Long id = seed("aylin", LocalDate.now().minusDays(1));
        Reservation completed = reservations.findById(id).orElseThrow();
        completed.transitionTo(ReservationStatus.Completed);
        reservations.save(completed);

        cancelAsAdmin(id, "{\"reason\": \"Maintenance\"}")
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detail").value("Only confirmed reservations can be cancelled."));
        assertThat(reservations.findById(id).orElseThrow().getStatus()).isEqualTo(ReservationStatus.Completed);
                assertThat(notifications.findAll()).isEmpty();

    }

    @Test // E12
    void studentCannotCancelACompletedReservation() throws Exception {
        Long id = seed("aylin", LocalDate.now().minusDays(1));
        Reservation completed = reservations.findById(id).orElseThrow();
        completed.transitionTo(ReservationStatus.Completed);
        reservations.save(completed);

        cancel(id, "aylin", "STUDENT")
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detail").value("Cancellation is only possible until 1 hour before start"));
        assertThat(reservations.findById(id).orElseThrow().getStatus()).isEqualTo(ReservationStatus.Completed);
    }

   
    private Long createBooking(String owner) throws Exception {
        String response = mvc.perform(post("/api/reservations").with(csrf()).with(user(owner).roles("STUDENT"))
                .contentType(MediaType.APPLICATION_JSON).content("""
                        {"roomId": %d, "date": "%s", "start": "10:00", "end": "11:00"}
                        """.formatted(room.getId(), tomorrow)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("Confirmed"))
                .andReturn().getResponse().getContentAsString();
        return json.readTree(response).get("id").asLong();
    }

    private Long seed(String owner, LocalDate date) {
        Reservation reservation = new Reservation(room, owner, date, LocalTime.of(10, 0), LocalTime.of(11, 0));
        reservation.transitionTo(ReservationStatus.Confirmed);
        return reservations.save(reservation).getId();
    }

    private ResultActions cancel(Long id, String actor, String role) throws Exception {
        String area = role.equals("ADMIN") ? "/api/admin" : "/api";
        return mvc.perform(post(area + "/reservations/{id}/cancel", id).with(csrf()).with(user(actor).roles(role)));
    }

    private ResultActions cancelAsAdmin(Long id, String body) throws Exception {
        return mvc.perform(post("/api/admin/reservations/{id}/cancel", id).with(csrf()).with(user("facilities").roles("ADMIN"))
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions ownReservations() throws Exception {
        return mvc.perform(get("/api/reservations/mine").with(user("aylin").roles("STUDENT")));
    }

    private ResultActions availability() throws Exception {
        return mvc.perform(get("/api/rooms/{id}/availability", room.getId()).param("date", tomorrow.toString())
                .with(user("aylin").roles("STUDENT")))
                .andExpect(status().isOk());
    }
}
