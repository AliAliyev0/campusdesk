package com.campusdesk.reservation;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.stream.IntStream;

import com.campusdesk.admin.UsageStatisticsService;
import com.campusdesk.admin.UsageStatisticsService.RoomUsage;
import com.campusdesk.reservation.rules.Actor;
import com.campusdesk.reservation.rules.ReservationRuleViolation;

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
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.contains;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Booking one seat of a room, on PostgreSQL 16. */
@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class SeatBookingTest {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    private static final LocalDate DAY = LocalDate.now().plusDays(2);
    private static final LocalTime TEN = LocalTime.of(10, 0);
    private static final LocalTime ELEVEN = LocalTime.of(11, 0);
    private static final LocalTime TWELVE = LocalTime.of(12, 0);

    @Autowired
    private MockMvc mvc;

    @Autowired
    private RoomRepository rooms;

    @Autowired
    private ReservationRepository reservations;

    @Autowired
    private WaitingEntryRepository waiting;

    @Autowired
    private NotificationRepository notifications;

    @Autowired
    private ReservationBookingService booking;

    @Autowired
    private ReservationCancellationService cancellation;

    @Autowired
    private UsageStatisticsService statistics;

    private Room lab;

    @BeforeEach
    void resetDatabase() {
        notifications.deleteAll();
        waiting.deleteAll();
        reservations.deleteAll();
        rooms.deleteAll();
        lab = rooms.save(new Room("Lab", true, 2));
    }

    @Test
    void twoStudentsBookDifferentSeatsAtTheSameTime() {
        booking.reserve(lab, 1, "aylin", DAY, TEN, ELEVEN);
        booking.reserve(lab, 2, "mehmet", DAY, TEN, ELEVEN);

        assertThat(reservations.findAll()).extracting(Reservation::getSeat).containsExactlyInAnyOrder(1, 2);
    }

    @Test
    void aTakenSeatIsRejectedOnlyForTheOverlappingTime() {
        booking.reserve(lab, 1, "aylin", DAY, TEN, ELEVEN);

        assertThatThrownBy(() -> booking.reserve(lab, 1, "mehmet", DAY, LocalTime.of(10, 30), LocalTime.of(11, 30)))
                .isInstanceOf(ReservationOverlapException.class)
                .hasMessage("This seat is already booked 10:00–11:00");
        booking.reserve(lab, 1, "mehmet", DAY, ELEVEN, TWELVE);
    }

    @Test
    void aStudentCannotHoldTwoSeatsAtOnce() {
        booking.reserve(lab, 1, "aylin", DAY, TEN, ELEVEN);

        assertThatThrownBy(() -> booking.reserve(lab, 2, "aylin", DAY, TEN, ELEVEN))
                .isInstanceOf(ReservationRuleViolation.class).hasMessageContaining("already booked a seat");
    }

    @Test
    void aRoomWithSeatsNeedsAnExistingSeat() {
        for (Integer seat : new Integer[] {null, 0, -1, 3}) {
            assertThatThrownBy(() -> booking.reserve(lab, seat, "aylin", DAY, TEN, ELEVEN))
                    .isInstanceOf(ReservationRuleViolation.class);
        }
        Room groupRoom = rooms.save(new Room("Group room", true));
        assertThatThrownBy(() -> booking.reserve(groupRoom, 1, "aylin", DAY, TEN, ELEVEN))
                .isInstanceOf(ReservationRuleViolation.class);
        assertThat(reservations.count()).isZero();
    }

    @Test
    void anOlderReservationOfTheWholeRoomHoldsEverySeat() throws Exception {
        Reservation whole = new Reservation(lab, "mehmet", DAY, TEN, ELEVEN);
        whole.transitionTo(ReservationStatus.Confirmed);
        reservations.save(whole);

        assertThatThrownBy(() -> booking.reserve(lab, 2, "aylin", DAY, TEN, ELEVEN))
                .isInstanceOf(ReservationOverlapException.class).hasMessageStartingWith("Room is already booked");
        availability().andExpect(jsonPath("$.slots[*].booked", contains(false, true, false)));
    }

    @Test
    void aTimeIsBookedOnlyWhileNoSeatIsFree() throws Exception {
        booking.reserve(lab, 1, "aylin", DAY, TEN, TWELVE);
        booking.reserve(lab, 2, "mehmet", DAY, ELEVEN, LocalTime.of(13, 0));

        availability().andExpect(jsonPath("$.room.seats").value(2))
                .andExpect(jsonPath("$.slots[*].start", contains("08:00", "11:00", "12:00")))
                .andExpect(jsonPath("$.slots[*].end", contains("11:00", "12:00", "22:00")))
                .andExpect(jsonPath("$.slots[*].booked", contains(false, true, false)))
                .andExpect(jsonPath("$.seatBookings[*].seat", contains(1, 2)))
                .andExpect(jsonPath("$.seatBookings[0].student").doesNotExist());
    }

    @Test
    void waitingStudentsAreToldWhenAnySeatBecomesFree() throws Exception {
        booking.reserve(lab, 1, "aylin", DAY, TEN, ELEVEN);
        send("leyla", "/api/waiting", "").andExpect(status().isUnprocessableEntity());
        Reservation second = booking.reserve(lab, 2, "mehmet", DAY, TEN, ELEVEN);
        send("leyla", "/api/waiting", "").andExpect(status().isCreated()).andExpect(jsonPath("$.seats").value(true));

        cancellation.cancel(second.getId(), new Actor("mehmet", false), null, null);

        mvc.perform(get("/api/notifications").with(user("leyla").roles("STUDENT")))
                .andExpect(jsonPath("$[0].kind").value("TimeFree")).andExpect(jsonPath("$[0].seats").value(true));
        send("leyla", "/api/reservations", "\"seat\": 2,").andExpect(status().isCreated())
                .andExpect(jsonPath("$.seat").value(2));
        assertThat(waiting.count()).isZero();
        mvc.perform(get("/api/reservations/mine").with(user("leyla").roles("STUDENT")))
                .andExpect(jsonPath("$[0].seat").value(2));
    }

    @Test
    void aWeeklySeriesKeepsTheSeat() {
        booking.reserve(lab, 1, "mehmet", DAY.plusWeeks(1), TEN, ELEVEN);

        assertThat(booking.checkWeekly(lab, 1, "aylin", DAY, TEN, ELEVEN, 2)).extracting("problem")
                .containsExactly(null, "This seat is already booked 10:00–11:00");
        List<Reservation> series = booking.reserveWeekly(lab, 2, "aylin", List.of(DAY, DAY.plusWeeks(1)), TEN, ELEVEN);
        assertThat(series).extracting(Reservation::getSeat).containsExactly(2, 2);
    }

    @Test
    void everySeatCountsInTheStatistics() {
        booking.reserve(lab, 1, "aylin", DAY, TEN, ELEVEN);
        booking.reserve(lab, 2, "mehmet", DAY, TEN, ELEVEN);

        RoomUsage usage = statistics.calculate(DAY, DAY).rooms().getFirst();
        assertThat(usage.bookedMinutes()).isEqualTo(120);
        assertThat(usage.openingMinutes()).isEqualTo(2 * 14 * 60);
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    void simultaneousRequestsGiveEachSeatToOneStudent(boolean sameSeat) throws Exception {
        int students = 8;
        Room large = rooms.save(new Room("Large lab", true, students));
        CountDownLatch start = new CountDownLatch(1);
        try (ExecutorService pool = Executors.newFixedThreadPool(students)) {
            List<Future<Boolean>> results = IntStream.rangeClosed(1, students).mapToObj(number -> pool.submit(() -> {
                start.await();
                try {
                    booking.reserve(large, sameSeat ? 1 : number, "student-" + number, DAY, TEN, ELEVEN);
                    return true;
                } catch (ReservationOverlapException taken) {
                    return false;
                }
            })).toList();
            start.countDown();
            int booked = 0;
            for (Future<Boolean> result : results) {
                booked += result.get() ? 1 : 0;
            }
            assertThat(booked).isEqualTo(sameSeat ? 1 : students);
        }
        assertThat(reservations.count()).isEqualTo(sameSeat ? 1 : students);
    }

    private ResultActions availability() throws Exception {
        return mvc.perform(get("/api/rooms/{id}/availability", lab.getId()).param("date", DAY.toString())
                .with(user("leyla").roles("STUDENT"))).andExpect(status().isOk());
    }

    private ResultActions send(String student, String path, String seat) throws Exception {
        return mvc.perform(post(path).with(csrf()).with(user(student).roles("STUDENT"))
                .contentType(MediaType.APPLICATION_JSON).content("{\"roomId\": " + lab.getId() + ", " + seat
                        + "\"date\": \"" + DAY + "\", \"start\": \"10:00\", \"end\": \"11:00\"}"));
    }
}
