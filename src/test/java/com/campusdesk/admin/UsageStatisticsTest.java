package com.campusdesk.admin;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.Clock;
import java.time.ZoneId;
  


import com.campusdesk.reservation.Reservation;
import com.campusdesk.reservation.ReservationCompletionService;
import com.campusdesk.reservation.ReservationRepository;
import com.campusdesk.reservation.ReservationStatus;
import com.campusdesk.reservation.Room;
import com.campusdesk.reservation.RoomRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.ResultActions;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import static org.hamcrest.Matchers.contains;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** CD-46: the usage figures of known reservations, calculated by hand (SR-22), on PostgreSQL 16. */
@SpringBootTest(properties = {"campusdesk.release-missed.cron=-", "campusdesk.complete-ended.cron=-"})
@AutoConfigureMockMvc
@Testcontainers
class UsageStatisticsTest {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    private static final LocalDate MONDAY = LocalDate.of(2027, 1, 11);
    private static final LocalDate SUNDAY = MONDAY.plusDays(6);

    @Autowired
    private MockMvc mvc;

    @Autowired
    private RoomRepository rooms;

    @Autowired
    private ReservationRepository reservations;

    @Autowired
    private ReservationCompletionService completions;

    @MockitoBean
    private Clock clock;


    private Room lab;
    private Room study;

    @BeforeEach
    void resetDatabase() {
        reservations.deleteAll();
        rooms.deleteAll();
        study = rooms.save(new Room("Study Room A", true));
        lab = rooms.save(new Room("Computer Lab", false));
    }

    @Test
    void countsBookedTimeAndReservationsPerRoomAndInTotal() throws Exception {
        save(confirmed(lab, MONDAY, "10:00", "12:00"));
        save(confirmed(lab, MONDAY, "12:00", "12:45"));
        Reservation completed = confirmed(lab, SUNDAY, "20:30", "22:00");
        completed.checkIn(SUNDAY.atTime(20, 25));
        completed.transitionTo(ReservationStatus.Completed);
        save(completed);
        Reservation cancelled = confirmed(lab, MONDAY, "14:00", "16:00");
        cancelled.transitionTo(ReservationStatus.Cancelled);
        save(cancelled);
        Reservation missed = confirmed(lab, MONDAY, "16:00", "18:00");
        missed.miss(MONDAY.atTime(16, 16));
        save(missed);
        save(confirmed(study, MONDAY, "08:00", "09:00"));

        // Lab: 120 + 45 + 90 = 255 min of 7 * 14 h = 5880 min = 4.336... %
        usage(MONDAY, SUNDAY)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.from").value("2027-01-11"))
                .andExpect(jsonPath("$.to").value("2027-01-17"))
                .andExpect(jsonPath("$.rooms[*].roomName", contains("Computer Lab", "Study Room A")))
                .andExpect(jsonPath("$.rooms[0].bookedMinutes").value(255))
                .andExpect(jsonPath("$.rooms[0].openingMinutes").value(5880))
                .andExpect(jsonPath("$.rooms[0].sharePercent").value(4.3))
                .andExpect(jsonPath("$.rooms[0].confirmed").value(2))
                .andExpect(jsonPath("$.rooms[0].completed").value(1))
                .andExpect(jsonPath("$.rooms[0].cancelled").value(2))
                .andExpect(jsonPath("$.rooms[0].missed").value(1))
                .andExpect(jsonPath("$.rooms[0].checkedIn").value(1))
                // Study room: 60 of 5880 min = 1.02... %
                .andExpect(jsonPath("$.rooms[1].bookedMinutes").value(60))
                .andExpect(jsonPath("$.rooms[1].sharePercent").value(1.0))
                // Both: 315 of 11760 min = 2.678... %
                .andExpect(jsonPath("$.total.bookedMinutes").value(315))
                .andExpect(jsonPath("$.total.openingMinutes").value(11760))
                .andExpect(jsonPath("$.total.sharePercent").value(2.7))
                .andExpect(jsonPath("$.total.confirmed").value(3))
                .andExpect(jsonPath("$.total.cancelled").value(2));
    }

    @Test
    void sharesTheBookedTimeOutToTheHoursOfEachWeekday() throws Exception {
        save(confirmed(lab, MONDAY, "10:00", "12:00"));
        save(confirmed(lab, MONDAY.plusDays(7), "10:30", "11:15"));
        save(confirmed(study, MONDAY, "08:00", "09:00"));
        save(confirmed(lab, SUNDAY, "20:30", "22:00"));
        Reservation cancelled = confirmed(study, MONDAY, "10:00", "12:00");
        cancelled.transitionTo(ReservationStatus.Cancelled);
        save(cancelled);

        // 8 days: two Mondays and one of every other weekday; each hour of a day has 60 min in each of the 2 rooms
        usage(MONDAY, MONDAY.plusDays(7))
                .andExpect(jsonPath("$.weekdays[*].day", contains("MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY",
                        "FRIDAY", "SATURDAY", "SUNDAY")))
                .andExpect(jsonPath("$.weekdays[*].openingMinutesPerHour", contains(240, 120, 120, 120, 120, 120, 120)))
                .andExpect(jsonPath("$.weekdays[0].bookedMinutes",
                        contains(60, 0, 60 + 30, 60 + 15, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)))
                .andExpect(jsonPath("$.weekdays[6].bookedMinutes",
                        contains(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 30, 60)));
    }

    @Test
    void weekdaysOutsideThePeriodHaveNoOpeningTime() throws Exception {
        usage(MONDAY, MONDAY)
                .andExpect(jsonPath("$.weekdays[*].openingMinutesPerHour", contains(120, 0, 0, 0, 0, 0, 0)));
    }

    @Test
    void aFullyBookedDayIsExactlyAHundredPercent() throws Exception {
        for (int hour = 8; hour < 22; hour += 2) {
            save(confirmed(lab, MONDAY, LocalTime.of(hour, 0).toString(), LocalTime.of(hour + 2, 0).toString()));
        }
        usage(MONDAY, MONDAY)
                .andExpect(jsonPath("$.rooms[0].bookedMinutes").value(840))
                .andExpect(jsonPath("$.rooms[0].sharePercent").value(100.0));
    }

    @Test
    void onlyReservationsFromTheFirstToTheLastDayCount() throws Exception {
        save(confirmed(lab, MONDAY.minusDays(1), "10:00", "11:00"));
        save(confirmed(lab, MONDAY, "10:00", "11:00"));
        save(confirmed(lab, SUNDAY, "10:00", "11:00"));
        save(confirmed(lab, SUNDAY.plusDays(1), "10:00", "11:00"));

        usage(MONDAY, SUNDAY).andExpect(jsonPath("$.total.confirmed").value(2));
    }

    @Test
    void anEmptyPeriodShowsZeroForEveryRoom() throws Exception {
        usage(MONDAY, SUNDAY)
                .andExpect(jsonPath("$.rooms[*].bookedMinutes", contains(0, 0)))
                .andExpect(jsonPath("$.rooms[*].sharePercent", contains(0.0, 0.0)))
                .andExpect(jsonPath("$.rooms[*].confirmed", contains(0, 0)))
                .andExpect(jsonPath("$.total.bookedMinutes").value(0));
    }

    @Test
    void withoutRoomsTheTotalIsZero() throws Exception {
        rooms.deleteAll();
        usage(MONDAY, SUNDAY).andExpect(jsonPath("$.rooms").isEmpty())
                .andExpect(jsonPath("$.total.sharePercent").value(0.0));
    }

    @Test
    void anImpossibleOrVeryLongPeriodIsRejected() throws Exception {
        usage(SUNDAY, MONDAY).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("The last day must not be before the first day."));
        usage(MONDAY, MONDAY.plusDays(365)).andExpect(status().isOk());
        usage(MONDAY, MONDAY.plusDays(366)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Choose a period of at most 366 days."));
        mvc.perform(get("/api/admin/usage").with(user("facilities").roles("ADMIN"))).andExpect(status().isBadRequest());
    }

    @Test
    void onlyTheAdminCanOpenTheStatistics() throws Exception {
        for (String path : new String[] {"/api/admin/usage?from=2027-01-11&to=2027-01-17", "/admin/usage.html",
                "/admin/usage.js"}) {
            mvc.perform(get(path).with(user("facilities").roles("ADMIN"))).andExpect(status().isOk());
            mvc.perform(get(path).with(user("aylin").roles("STUDENT"))).andExpect(status().isForbidden());
        }
        mvc.perform(get("/admin/usage.html").accept(MediaType.TEXT_HTML)).andExpect(status().is3xxRedirection());
    }
    @Test // E14
    void bookedHoursStayTheSameWhenJobCompletesReservation() throws Exception {
        ZoneId zone = ZoneId.systemDefault();
        when(clock.getZone()).thenReturn(zone);
        when(clock.instant()).thenReturn(MONDAY.atTime(11, 0).atZone(zone).toInstant());

        save(confirmed(lab, MONDAY, "10:00", "11:00"));

        usage(MONDAY, MONDAY)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total.bookedMinutes").value(60))
                .andExpect(jsonPath("$.total.confirmed").value(1))
                .andExpect(jsonPath("$.total.completed").value(0));

        completions.completeEnded();

        usage(MONDAY, MONDAY)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total.bookedMinutes").value(60))
                .andExpect(jsonPath("$.total.confirmed").value(0))
                .andExpect(jsonPath("$.total.completed").value(1));
    }

    private ResultActions usage(LocalDate from, LocalDate to) throws Exception {
        return mvc.perform(get("/api/admin/usage").param("from", from.toString()).param("to", to.toString())
                .with(user("facilities").roles("ADMIN")));
    }

    private void save(Reservation reservation) {
        reservations.save(reservation);
    }

    private static Reservation confirmed(Room room, LocalDate date, String start, String end) {
        Reservation reservation = new Reservation(room, "aylin", date, LocalTime.parse(start), LocalTime.parse(end));
        reservation.transitionTo(ReservationStatus.Confirmed);
        return reservation;
    }
}
