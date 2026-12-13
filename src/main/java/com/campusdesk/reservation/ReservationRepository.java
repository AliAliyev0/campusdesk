package com.campusdesk.reservation;

import java.time.LocalDate;
import java.time.LocalTime;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    boolean existsByRoomAndDateAndStatusAndStartTimeLessThanAndEndTimeGreaterThan(
            Room room, LocalDate date, ReservationStatus status, LocalTime requestedEnd, LocalTime requestedStart);
}
