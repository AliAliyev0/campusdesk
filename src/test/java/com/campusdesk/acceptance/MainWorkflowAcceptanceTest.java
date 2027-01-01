package com.campusdesk.acceptance;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.net.CookieManager;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.StreamSupport;

import com.campusdesk.account.AccountService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * CD-29: the main workflow as students and the admin (CD-28) use it. The application runs on a real port with PostgreSQL 16,
 * and the tests only use HTTP: they sign in with the login form and call the API with that session.
 * Scenarios and their requirements: docs/requirements/acceptance-tests.md.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("availability-demo")
@Testcontainers
class MainWorkflowAcceptanceTest {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    /** The student of the demo profile. */
    private static final String AYLIN = "20270001";
    private static final String MEHMET = "20270002";
    private static final String PASSWORD = "campusdesk-demo";
    private static final String TOMORROW = LocalDate.now().plusDays(1).toString();
    private static final ObjectMapper JSON = new ObjectMapper();

    @LocalServerPort
    private int port;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private AccountService accounts;

    @BeforeEach
    void startWithoutReservations() {
        jdbc.update("DELETE FROM reservations");
    }

    @BeforeEach
    void addASecondStudent() {
        if (jdbc.queryForObject("SELECT count(*) FROM accounts WHERE username = ?", Integer.class, MEHMET) == 0) {
            String temporary = accounts.create(MEHMET, "Mehmet Kaya", "mehmet.kaya@ornek.edu.tr").temporaryPassword();
            accounts.changePassword(MEHMET, temporary, PASSWORD);
        }
    }

    @Test
    @DisplayName("AT-1 A student finds a free slot and books it (UR-1, UR-2)")
    void studentBooksAFreeSlot() throws Exception {
        User aylin = new User(AYLIN);
        long room = aylin.roomId("Study Room A");
        assertThat(aylin.isBooked(room, "11:00")).as("free before the booking").isFalse();

        HttpResponse<String> booking = aylin.book(room, "11:00", "12:30");

        assertThat(booking.statusCode()).isEqualTo(201);
        assertThat(json(booking).get("status").asText()).isEqualTo("Confirmed");
        assertThat(aylin.isBooked(room, "11:00")).as("booked after the booking").isTrue();
        assertThat(aylin.reservations()).hasSize(1);
        assertThat(aylin.reservations().get(0).get("start").asText()).isEqualTo("11:00");
    }

    @Test
    @DisplayName("AT-2 A conflicting booking is rejected with the reason, and nothing is stored (UR-3, SR-6, SR-8)")
    void conflictingBookingIsRejectedWithTheReason() throws Exception {
        User aylin = new User(AYLIN);
        User mehmet = new User(MEHMET);
        long room = aylin.roomId("Study Room A");
        assertThat(aylin.book(room, "10:00", "11:00").statusCode()).isEqualTo(201);

        HttpResponse<String> conflict = mehmet.book(room, "10:30", "11:30");

        assertThat(conflict.statusCode()).isEqualTo(409);
        assertThat(json(conflict).get("detail").asText()).isEqualTo("Room is already booked 10:00–11:00");
        assertThat(mehmet.reservations()).isEmpty();
        assertThat(mehmet.isBooked(room, "11:00")).as("the rejected request holds no slot").isFalse();
    }

    @Test
    @DisplayName("AT-3 A cancelled slot can be booked by another student (UR-5, SR-9, SR-12)")
    void cancelledSlotCanBeBookedByAnotherStudent() throws Exception {
        User aylin = new User(AYLIN);
        User mehmet = new User(MEHMET);
        long room = aylin.roomId("Study Room A");
        long reservation = json(aylin.book(room, "14:00", "15:00")).get("id").asLong();
        assertThat(mehmet.book(room, "14:00", "15:00").statusCode()).as("taken before the cancellation").isEqualTo(409);

        HttpResponse<String> cancellation = aylin.post("/api/reservations/" + reservation + "/cancel", "");

        assertThat(cancellation.statusCode()).isEqualTo(200);
        assertThat(aylin.reservations().get(0).get("status").asText()).isEqualTo("Cancelled");
        assertThat(mehmet.isBooked(room, "14:00")).as("free after the cancellation").isFalse();
        assertThat(mehmet.book(room, "14:00", "15:00").statusCode()).isEqualTo(201);
        assertThat(mehmet.isBooked(room, "14:00")).isTrue();
    }

    @Test
    @DisplayName("AT-4 The admin cancels a room's bookings, closes it and reopens it (UR-6, UR-7, UR-8)")
    void adminClosesARoomForMaintenance() throws Exception {
        User admin = new User("facilities");
        User aylin = new User(AYLIN);
        User mehmet = new User(MEHMET);
        long lab = aylin.roomId("Computer Lab");
        aylin.book(lab, 1, "10:00", "11:00");
        mehmet.book(lab, 1, "13:00", "14:00");
        mehmet.book(aylin.roomId("Study Room A"), "10:00", "11:00");
        String confirmedInLab = "/api/admin/reservations?roomId=" + lab + "&date=" + TOMORROW + "&status=Confirmed";
        assertThat(aylin.send(aylin.request(confirmedInLab).GET()).statusCode()).as("student").isEqualTo(401);

        JsonNode bookings = admin.get(confirmedInLab);
        assertThat(bookings).hasSize(2);
        for (JsonNode booking : bookings) {
            assertThat(admin.post("/api/admin/reservations/" + booking.get("id").asLong() + "/cancel",
                    "{\"reason\": \"Maintenance\"}").statusCode()).isEqualTo(200);
        }
        assertThat(aylin.reservations().get(0).get("cancellationReason").asText()).as("the student sees the reason")
                .isEqualTo("Maintenance");
        assertThat(admin.get(confirmedInLab)).isEmpty();

        assertThat(admin.post("/api/admin/rooms/" + lab + "/close", "").statusCode()).isEqualTo(200);
        assertThat(aylin.book(lab, 1, "15:00", "16:00").statusCode()).as("closed room").isEqualTo(422);
        assertThat(admin.get(confirmedInLab)).isEmpty();

        assertThat(admin.post("/api/admin/rooms/" + lab + "/reopen", "").statusCode()).isEqualTo(200);
        assertThat(aylin.book(lab, 1, "15:00", "16:00").statusCode()).as("reopened room").isEqualTo(201);
    }

    private static JsonNode json(HttpResponse<String> response) throws IOException {
        return JSON.readTree(response.body());
    }

    /** A user in their own browser session, signed in through the login form. */
    private final class User {

        private static final Pattern CSRF_FIELD = Pattern.compile("name=\"_csrf\"[^>]*value=\"([^\"]+)\"");

        private final HttpClient browser = HttpClient.newBuilder()
                .cookieHandler(new CookieManager()).followRedirects(HttpClient.Redirect.NORMAL).build();
        private final JsonNode session;

        User(String username) throws Exception {
            String panel = username.equals("facilities") ? "/admin" : "";
            Matcher csrf = CSRF_FIELD.matcher(send(request(panel + "/login").GET()).body());
            assertThat(csrf.find()).as("CSRF field on the login page").isTrue();
            String form = "username=" + username + "&password=" + PASSWORD + "&_csrf="
                    + URLEncoder.encode(csrf.group(1), StandardCharsets.UTF_8);
            send(request(panel + "/login").header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString(form)));
            session = get("/api" + panel + "/session");
            assertThat(session.get("username").asText()).isEqualTo(username);
        }

        long roomId(String name) throws Exception {
            return StreamSupport.stream(get("/api/rooms").spliterator(), false)
                    .filter(room -> room.get("name").asText().equals(name))
                    .findFirst().orElseThrow().get("id").asLong();
        }

        HttpResponse<String> book(long room, String start, String end) throws Exception {
            return book(room, null, start, end);
        }

        HttpResponse<String> book(long room, Integer seat, String start, String end) throws Exception {
            return post("/api/reservations", """
                    {"roomId": %d, "seat": %s, "date": "%s", "start": "%s", "end": "%s"}
                    """.formatted(room, seat, TOMORROW, start, end));
        }

        /** Whether tomorrow's schedule shows the given time as booked. Times are HH:mm, so text order is time order. */
        boolean isBooked(long room, String time) throws Exception {
            JsonNode slots = get("/api/rooms/" + room + "/availability?date=" + TOMORROW).get("slots");
            return StreamSupport.stream(slots.spliterator(), false)
                    .filter(slot -> slot.get("start").asText().compareTo(time) <= 0
                            && slot.get("end").asText().compareTo(time) > 0)
                    .findFirst().orElseThrow().get("booked").asBoolean();
        }

        JsonNode reservations() throws Exception {
            return get("/api/reservations/mine");
        }

        HttpResponse<String> post(String path, String body) throws Exception {
            return send(request(path).header("Content-Type", "application/json")
                    .header(session.get("csrfHeader").asText(), session.get("csrfToken").asText())
                    .POST(HttpRequest.BodyPublishers.ofString(body)));
        }

        private JsonNode get(String path) throws Exception {
            HttpResponse<String> response = send(request(path).GET());
            assertThat(response.statusCode()).as(path).isEqualTo(200);
            return json(response);
        }

        private HttpRequest.Builder request(String path) {
            return HttpRequest.newBuilder(URI.create("http://localhost:" + port + path));
        }

        private HttpResponse<String> send(HttpRequest.Builder request) throws Exception {
            return browser.send(request.build(), HttpResponse.BodyHandlers.ofString());
        }
    }
}
