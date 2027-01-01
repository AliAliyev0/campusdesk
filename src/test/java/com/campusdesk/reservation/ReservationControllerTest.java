package com.campusdesk.reservation;

import java.time.LocalDate;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class ReservationControllerTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private RoomRepository rooms;

    @Autowired
    private ReservationRepository reservations;

    private Room room;
    private final LocalDate tomorrow = LocalDate.now().plusDays(1);

    @BeforeEach
    void createRoom() {
        room = rooms.save(new Room("Study Room A", true));
    }

    @Test
    void availabilityPageOpensAfterSigningIn() throws Exception {
        mvc.perform(get("/").with(user("aylin").roles("STUDENT")))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("index.html"));
        mvc.perform(get("/index.html").with(user("aylin").roles("STUDENT"))).andExpect(status().isOk());
    }

    @Test
    void confirmedBookingBelongsToTheSignedInStudentAndAppearsInAvailability() throws Exception {
        mvc.perform(booking(room.getId(), tomorrow, "10:00", "11:00").with(user("aylin").roles("STUDENT")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.status").value("Confirmed"));

        assertThat(reservations.findAll()).singleElement().satisfies(saved -> {
            assertThat(saved.getStudentUsername()).isEqualTo("aylin");
            assertThat(saved.getStatus()).isEqualTo(ReservationStatus.Confirmed);
        });

        mvc.perform(get("/api/rooms/{id}/availability", room.getId()).param("date", tomorrow.toString())
                .with(user("aylin").roles("STUDENT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slots[1].booked").value(true))
                .andExpect(jsonPath("$.slots[1].start").value("10:00"))
                .andExpect(jsonPath("$.slots[1].end").value("11:00"));
    }

    @Test
    void conflictingBookingIdentifiesTheOccupiedIntervalAndDoesNotWrite() throws Exception {
        mvc.perform(booking(room.getId(), tomorrow, "10:00", "11:00").with(user("aylin").roles("STUDENT")))
                .andExpect(status().isCreated());

        mvc.perform(booking(room.getId(), tomorrow, "10:30", "11:30").with(user("mehmet").roles("STUDENT")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Room is already booked 10:00–11:00"));

        assertThat(reservations.count()).isEqualTo(1);
    }

    @Test
    void dailyQuotaRejectionReturnsTheReasonWithoutStoringAnotherBooking() throws Exception {
        mvc.perform(booking(room.getId(), tomorrow, "10:00", "11:00").with(user("aylin").roles("STUDENT")))
                .andExpect(status().isCreated());
        mvc.perform(booking(room.getId(), tomorrow, "11:00", "12:00").with(user("aylin").roles("STUDENT")))
                .andExpect(status().isCreated());
        mvc.perform(booking(room.getId(), tomorrow, "12:00", "13:00").with(user("aylin").roles("STUDENT")))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detail").value("Daily booking limit reached (2 per day)"));
        assertThat(reservations.count()).isEqualTo(2);
    }

    @ParameterizedTest
    @CsvSource({
            "10:00, 10:00, End time must be after start time",
            "10:00, 12:01, Maximum duration is 2 hours",
            "07:59, 09:00, Reservations must be within opening hours (08:00–22:00)"
    })
    void invalidTimesReturnTheRuleReasonWithoutWriting(String start, String end, String message) throws Exception {
        mvc.perform(booking(room.getId(), tomorrow, start, end).with(user("aylin").roles("STUDENT")))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detail").value(message));

        assertThat(reservations.count()).isZero();
    }

    @Test
    void closedRoomAndPastTimesCannotBeBooked() throws Exception {
        Room closed = rooms.save(new Room("Closed", false));
        mvc.perform(booking(closed.getId(), tomorrow, "10:00", "11:00").with(user("aylin").roles("STUDENT")))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detail").value("Room is closed"));
        mvc.perform(booking(room.getId(), tomorrow.minusDays(2), "10:00", "11:00")
                .with(user("aylin").roles("STUDENT")))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detail").value("The reservation start time has already passed."));

        assertThat(reservations.count()).isZero();
    }

    @Test
    void unknownRoomAndMissingTimeReturnReadableErrors() throws Exception {
        mvc.perform(booking(Long.MAX_VALUE, tomorrow, "10:00", "11:00").with(user("aylin").roles("STUDENT")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Room not found."));
        mvc.perform(post("/api/reservations").with(csrf()).with(user("aylin").roles("STUDENT"))
                .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Room, date, start and end are required."));

        assertThat(reservations.count()).isZero();
    }

    @Test
    void onlyStudentSessionsWithCsrfCanBook() throws Exception {
        mvc.perform(booking(room.getId(), tomorrow, "10:00", "11:00"))
                .andExpect(status().isUnauthorized());
        mvc.perform(booking(room.getId(), tomorrow, "10:00", "11:00").with(user("facilities").roles("ADMIN")))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/reservations").with(user("aylin").roles("STUDENT")))
                .andExpect(status().isForbidden());

        assertThat(reservations.count()).isZero();
    }

    // B2: The room was closed and is open again -> 201, Confirmed
    @Test
    void reopenedRoomCanBeBooked() throws Exception {
        Room reopened = rooms.save(new Room("Reopened", false));
        reopened.setOpen(true);
        rooms.save(reopened);

        mvc.perform(booking(reopened.getId(), tomorrow, "10:00", "11:00").with(user("aylin").roles("STUDENT")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("Confirmed"));
    }

    // B6: The room is closed and the time is in the past -> Room is closed (checked first)
    @Test
    void closedRoomInPastReturnsRoomIsClosed() throws Exception {
        Room closed = rooms.save(new Room("Closed", false));

        mvc.perform(booking(closed.getId(), tomorrow.minusDays(2), "10:00", "11:00")
                .with(user("aylin").roles("STUDENT")))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detail").value("Room is closed"));

        assertThat(reservations.count()).isZero();
    }

    // B7: The room is closed and the student asks for 3 hours -> Maximum duration is 2 hours
    @Test
    void closedRoomWithThreeHoursReturnsMaximumDuration() throws Exception {
        Room closed = rooms.save(new Room("Closed", false));

        mvc.perform(booking(closed.getId(), tomorrow, "10:00", "13:00")
                .with(user("aylin").roles("STUDENT")))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detail").value("Maximum duration is 2 hours"));

        assertThat(reservations.count()).isZero();
    }

    private MockHttpServletRequestBuilder booking(Long roomId, LocalDate date, String start, String end) {
        return post("/api/reservations").with(csrf()).contentType(MediaType.APPLICATION_JSON).content("""
                {"roomId": %d, "date": "%s", "start": "%s", "end": "%s", "studentUsername": "another-student"}
                """.formatted(roomId, date, start, end));
    }
}
