package com.campusdesk.availability;

import java.time.LocalDate;
import java.time.LocalTime;

import com.campusdesk.reservation.Reservation;
import com.campusdesk.reservation.ReservationRepository;
import com.campusdesk.reservation.ReservationStatus;
import com.campusdesk.reservation.Room;
import com.campusdesk.reservation.RoomRepository;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Profile("availability-demo")
class AvailabilityDemoData implements ApplicationRunner {

    private final RoomRepository rooms;
    private final ReservationRepository reservations;

    AvailabilityDemoData(RoomRepository rooms, ReservationRepository reservations) {
        this.rooms = rooms;
        this.reservations = reservations;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (rooms.count() != 0) {
            return;
        }

        Room studyRoom = rooms.save(new Room("Study Room A", true));
        Room laboratory = rooms.save(new Room("Computer Lab", true, 12));
        rooms.save(new Room("Study Room B", false, 4));

        LocalDate today = LocalDate.now();
        saveBooking(studyRoom, null, today, LocalTime.of(10, 0), LocalTime.of(11, 0), ReservationStatus.Confirmed);
        saveBooking(studyRoom, null, today, LocalTime.of(12, 0), LocalTime.of(13, 0), ReservationStatus.Cancelled);
        saveBooking(laboratory, 5, today, LocalTime.of(14, 30), LocalTime.of(15, 30), ReservationStatus.Confirmed);
    }

    private void saveBooking(Room room, Integer seat, LocalDate date, LocalTime start, LocalTime end,
            ReservationStatus status) {
        Reservation reservation = new Reservation(room, seat, "availability-demo", date, start, end);
        reservation.transitionTo(ReservationStatus.Confirmed);
        if (status == ReservationStatus.Cancelled) {
            reservation.transitionTo(status);
        }
        reservations.save(reservation);
    }
}
