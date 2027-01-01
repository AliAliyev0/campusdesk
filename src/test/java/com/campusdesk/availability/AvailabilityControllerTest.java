package com.campusdesk.availability;

import java.time.LocalDate;
import java.time.LocalTime;

import com.campusdesk.reservation.Reservation;
import com.campusdesk.reservation.ReservationRepository;
import com.campusdesk.reservation.ReservationStatus;
import com.campusdesk.reservation.Room;
import com.campusdesk.reservation.RoomRepository;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class AvailabilityControllerTest {

    private static final LocalDate DATE = LocalDate.of(2026, 12, 18);

    @Autowired
    private MockMvc mvc;

    @Autowired
    private RoomRepository rooms;

    @Autowired
    private ReservationRepository reservations;

    @Test
    void listsRoomsInNameOrderAndIncludesClosureStatus() throws Exception {
        rooms.save(new Room("Study Room B", false));
        Room studyRoom = rooms.save(new Room("Study Room A", true));

        mvc.perform(get("/api/rooms").with(user("aylin").roles("STUDENT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].id").value(studyRoom.getId().intValue()))
                .andExpect(jsonPath("$[0].name").value("Study Room A"))
                .andExpect(jsonPath("$[0].open").value(true))
                .andExpect(jsonPath("$[1].open").value(false));
    }

    @Test
    void onlyConfirmedBookingsForTheSelectedRoomAndDayOccupySlots() throws Exception {
        Room room = rooms.save(new Room("Study Room A", true));
        Room otherRoom = rooms.save(new Room("Study Room B", true));
        save(room, DATE, "10:00", "11:00", ReservationStatus.Confirmed);
        save(room, DATE, "13:00", "14:00", ReservationStatus.Confirmed);
        save(room, DATE, "11:30", "12:30", ReservationStatus.Cancelled);
        save(room, DATE, "15:00", "16:00", ReservationStatus.Requested);
        save(room, DATE, "16:00", "17:00", ReservationStatus.Completed);
        save(otherRoom, DATE, "09:00", "10:00", ReservationStatus.Confirmed);
        save(room, DATE.plusDays(1), "08:00", "09:00", ReservationStatus.Confirmed);

        ResultActions result = availability(room)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.date").value(DATE.toString()))
                .andExpect(jsonPath("$.room.name").value("Study Room A"))
                .andExpect(jsonPath("$.slots", hasSize(5)))
                .andExpect(jsonPath("$.slots[1].studentUsername").doesNotExist());
        expectSlot(result, 0, "08:00", "10:00", false);
        expectSlot(result, 1, "10:00", "11:00", true);
        expectSlot(result, 2, "11:00", "13:00", false);
        expectSlot(result, 3, "13:00", "14:00", true);
        expectSlot(result, 4, "14:00", "22:00", false);
    }

    @Test
    void emptyClosedRoomStillIndicatesThatItCannotAcceptBookings() throws Exception {
        Room room = rooms.save(new Room("Closed study room", false));

        ResultActions result = availability(room)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.room.open").value(false))
                .andExpect(jsonPath("$.slots", hasSize(1)));
        expectSlot(result, 0, "08:00", "22:00", false);
    }

    @Test
    void overlappingBookingsLeaveNoFalseGapInTheDisplayedSchedule() throws Exception {
        Room room = rooms.save(new Room("Study Room A", true));
        save(room, DATE, "07:00", "09:00", ReservationStatus.Confirmed);
        save(room, DATE, "08:30", "10:00", ReservationStatus.Confirmed);
        save(room, DATE, "21:00", "23:00", ReservationStatus.Confirmed);

        ResultActions result = availability(room)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slots", hasSize(4)));
        expectSlot(result, 0, "08:00", "09:00", true);
        expectSlot(result, 1, "09:00", "10:00", true);
        expectSlot(result, 2, "10:00", "21:00", false);
        expectSlot(result, 3, "21:00", "22:00", true);
    }

    @Test
    void unknownRoomReturnsNotFound() throws Exception {
        mvc.perform(get("/api/rooms/{id}/availability", Long.MAX_VALUE).param("date", DATE.toString())
                .with(user("aylin").roles("STUDENT")))
                .andExpect(status().isNotFound());
    }

    @Test
    void malformedDateReturnsBadRequest() throws Exception {
        Room room = rooms.save(new Room("Study Room A", true));

        mvc.perform(get("/api/rooms/{id}/availability", room.getId()).param("date", "tomorrow")
                .with(user("aylin").roles("STUDENT")))
                .andExpect(status().isBadRequest());
    }

    private ResultActions availability(Room room) throws Exception {
        return mvc.perform(get("/api/rooms/{id}/availability", room.getId()).param("date", DATE.toString())
                .with(user("aylin").roles("STUDENT")));
    }

    private void expectSlot(ResultActions result, int index, String start, String end, boolean booked)
            throws Exception {
        String slot = "$.slots[" + index + "]";
        result.andExpect(jsonPath(slot + ".start").value(start))
                .andExpect(jsonPath(slot + ".end").value(end))
                .andExpect(jsonPath(slot + ".booked").value(booked));
    }

    private void save(Room room, LocalDate date, String start, String end, ReservationStatus status) {
        Reservation reservation =
                new Reservation(room, "demo-student", date, LocalTime.parse(start), LocalTime.parse(end));
        if (status != ReservationStatus.Requested) {
            reservation.transitionTo(ReservationStatus.Confirmed);
        }
        if (status == ReservationStatus.Cancelled || status == ReservationStatus.Completed) {
            reservation.transitionTo(status);
        }
        reservations.save(reservation);
    }
}
