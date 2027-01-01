package com.campusdesk.reservation;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;
import java.util.stream.Collectors;
import java.util.stream.Stream;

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

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** CD-50: the same room and time for several weeks (SR-26), with a clock set by the tests. */
@SpringBootTest(properties = {"campusdesk.release-missed.cron=-", "campusdesk.remind.cron=-", "campusdesk.complete-ended.cron=-"})
@AutoConfigureMockMvc
@Testcontainers
class WeeklyReservationTest {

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
    void everyWeekThatIsNotPossibleIsShownWithItsReason() throws Exception {
        book(roomA, 7, "10:30", "mehmet").andExpect(status().isCreated());
        book(lab, 14, "08:00", "aylin").andExpect(status().isCreated());
        book(lab, 14, "09:00", "aylin").andExpect(status().isCreated());
        database.update("insert into room_closures (first_day, last_day, reason) values (?, ?, 'Holiday')",
                TODAY.plusDays(21), TODAY.plusDays(21));

        check(0, "10:00", "11:00", 4).andExpect(status().isOk())
                .andExpect(jsonPath("$[*].date", contains(TODAY.toString(), TODAY.plusDays(7).toString(),
                        TODAY.plusDays(14).toString(), TODAY.plusDays(21).toString())))
                .andExpect(jsonPath("$[*].problem", contains(null, "Room is already booked 10:30–11:30",
                        "Daily booking limit reached (2 per day)", "This room is closed on this day: Holiday")));
        assertThat(reservations.count()).isEqualTo(3);
    }

    @Test
    void theConfirmedWeeksAreBookedAndCanBeCancelledOnTheirOwn() throws Exception {
        String body = reserve("aylin", "10:00", "11:00", 0, 14, 21).andExpect(status().isCreated())
                .andExpect(jsonPath("$[*].date", contains(TODAY.toString(), TODAY.plusDays(14).toString(),
                        TODAY.plusDays(21).toString())))
                .andReturn().getResponse().getContentAsString();
        Integer second = JsonPath.read(body, "$[1].id");
        mvc.perform(post("/api/reservations/{id}/cancel", second).with(csrf()).with(user("aylin").roles("STUDENT")))
                .andExpect(status().isOk());
        mvc.perform(get("/api/reservations/mine").with(user("aylin").roles("STUDENT")))
                .andExpect(jsonPath("$[*].status", contains("Confirmed", "Cancelled", "Confirmed")));
    }

    @Test
    void nothingIsBookedWhenAWeekWasTakenInTheMeantime() throws Exception {
        book(roomA, 14, "10:30", "mehmet").andExpect(status().isCreated());
        reserve("aylin", "10:00", "11:00", 0, 7, 14).andExpect(status().isConflict());
        assertThat(reservations.count()).isEqualTo(1);
    }

    @Test
    void aSeriesHasAtMostFourWeeksOfTheSameWeekday() throws Exception {
        check(0, "10:00", "11:00", 5).andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detail").value("Choose at most 4 weeks"));
        check(0, "10:00", "11:00", 0).andExpect(status().isUnprocessableEntity());
        reserve("aylin", "10:00", "11:00", 0, 28).andExpect(status().isUnprocessableEntity());
        reserve("aylin", "10:00", "11:00", 0, 1).andExpect(status().isUnprocessableEntity());
        reserve("aylin", "10:00", "11:00", 7, 7).andExpect(status().isUnprocessableEntity());
        reserve("aylin", "10:00", "11:00").andExpect(status().isUnprocessableEntity());
        assertThat(reservations.count()).isZero();
        reserve("aylin", "10:00", "11:00", 0, 7, 14, 21).andExpect(status().isCreated());
    }

    @Test
    void theRulesForTheTimeApplyToTheSeries() throws Exception {
        check(0, "10:00", "12:15", 2).andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detail").value("Maximum duration is 2 hours"));
        reserve("aylin", "21:30", "22:30", 0, 7).andExpect(status().isUnprocessableEntity());
        setTime("10:01");
        check(0, "10:00", "11:00", 2)
                .andExpect(jsonPath("$[*].problem", contains("The reservation start time has already passed.", null)));
        reserve("aylin", "10:00", "11:00", 0, 7).andExpect(status().isUnprocessableEntity());
        assertThat(reservations.count()).isZero();
    }

    @Test
    void ofSeveralSeriesAtTheSameMomentExactlyOneIsBookedCompletely() throws Exception {
        List<Callable<Integer>> requests = new ArrayList<>();
        for (int i = 0; i < 8; i++) {
            String student = "student" + i;
            requests.add(() -> reserve(student, "10:00", "11:00", 0, 7, 14, 21)
                    .andReturn().getResponse().getStatus());
        }
        List<Integer> results = new ArrayList<>();
        try (var pool = Executors.newFixedThreadPool(8)) {
            for (var result : pool.invokeAll(requests)) {
                results.add(result.get());
            }
        }
        assertThat(results).containsOnlyOnce(201);
        assertThat(results.stream().filter(status -> status == 409)).hasSize(7);
        assertThat(reservations.count()).isEqualTo(4);
    }

    @Test
    void incompleteRequestsAndOtherUsersAreRejected() throws Exception {
        for (String path : List.of("/api/reservations/weekly", "/api/reservations/weekly/check")) {
            mvc.perform(post(path).with(csrf()).with(user("aylin").roles("STUDENT"))
                    .contentType(MediaType.APPLICATION_JSON).content("{}")).andExpect(status().isBadRequest());
            mvc.perform(post(path).with(csrf()).with(user("facilities").roles("ADMIN"))
                    .contentType(MediaType.APPLICATION_JSON).content("{}")).andExpect(status().isForbidden());
        }
    }

    // B5: Closed room checked for 3 weeks -> every week shows Room is closed, nothing saved
    @Test
    void closedRoomShowsRoomIsClosedForAllThreeWeeks() throws Exception {
        Room closed = rooms.save(new Room("Closed Room", false));

        send("/api/reservations/weekly/check", "aylin",
                "{\"roomId\": %d, \"date\": \"%s\", \"start\": \"10:00\", \"end\": \"11:00\", \"weeks\": 3}"
                        .formatted(closed.getId(), TODAY))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].problem", contains("Room is closed", "Room is closed", "Room is closed")));

        assertThat(reservations.count()).isZero();
    }

    @Test
    void roomsCanBeBookedSixtyDaysAhead() throws Exception {
        String tooFar = "Rooms can be booked at most 60 days ahead";
        book(roomA, 60, "10:00", "aylin").andExpect(status().isCreated());
        book(roomA, 61, "10:00", "aylin").andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detail").value(tooFar));
        check(53, "12:00", "13:00", 3).andExpect(jsonPath("$[*].problem", contains(null, null, tooFar)));
        send("/api/waiting", "mehmet", "{\"roomId\": %d, \"date\": \"%s\", \"start\": \"10:00\", \"end\": \"11:00\"}"
                .formatted(roomA.getId(), TODAY.plusDays(61))).andExpect(jsonPath("$.detail").value(tooFar));
    }

    @Test
    void aDateThatTheDatabaseCannotHoldIsAnInvalidRequest() throws Exception {
        String body = "{\"roomId\": %d, \"date\": \"+999999999-12-31\", \"start\": \"10:00\", \"end\": \"11:00\", \"weeks\": 4}"
                .formatted(roomA.getId());
        for (String path : new String[] {"/api/reservations", "/api/reservations/weekly/check", "/api/waiting"}) {
            send(path, "aylin", body).andExpect(status().isUnprocessableEntity());
        }
        for (String date : new String[] {"+999999999-12-31", "tomorrow"}) {
            mvc.perform(get("/api/rooms/{id}/availability", roomA.getId()).param("date", date)
                    .with(user("aylin").roles("STUDENT"))).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.detail").value("The request contains an invalid value."));
        }
    }

    @Test
    void aStudentCannotBeInTwoRoomsAtTheSameTime() throws Exception {
        book(roomA, 7, "10:00", "aylin").andExpect(status().isCreated());
        book(lab, 7, "10:30", "aylin").andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detail").value("You already have a booking in another room at this time"));
        book(lab, 7, "10:30", "mehmet").andExpect(status().isCreated());
        book(lab, 7, "11:30", "aylin").andExpect(status().isCreated());
    }

    private void setTime(String time) {
        ZoneId zone = ZoneId.systemDefault();
        when(clock.getZone()).thenReturn(zone);
        when(clock.instant()).thenReturn(TODAY.atTime(LocalTime.parse(time)).atZone(zone).toInstant());
    }

    private ResultActions check(int day, String start, String end, int weeks) throws Exception {
        return send("/api/reservations/weekly/check", "aylin",
                "{\"roomId\": %d, \"date\": \"%s\", \"start\": \"%s\", \"end\": \"%s\", \"weeks\": %d}"
                        .formatted(roomA.getId(), TODAY.plusDays(day), start, end, weeks));
    }

    private ResultActions reserve(String student, String start, String end, Integer... days) throws Exception {
        String dates = Stream.of(days).map(day -> "\"" + TODAY.plusDays(day) + "\"").collect(Collectors.joining(", "));
        return send("/api/reservations/weekly", student,
                "{\"roomId\": %d, \"dates\": [%s], \"start\": \"%s\", \"end\": \"%s\"}"
                        .formatted(roomA.getId(), dates, start, end));
    }

    private ResultActions book(Room room, int day, String start, String student) throws Exception {
        return send("/api/reservations", student,
                "{\"roomId\": %d, \"date\": \"%s\", \"start\": \"%s\", \"end\": \"%s\"}"
                        .formatted(room.getId(), TODAY.plusDays(day), start, LocalTime.parse(start).plusHours(1)));
    }

    private ResultActions send(String path, String student, String body) throws Exception {
        return mvc.perform(post(path).with(csrf()).with(user(student).roles("STUDENT"))
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }
}
