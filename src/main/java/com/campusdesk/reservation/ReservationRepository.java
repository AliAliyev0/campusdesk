package com.campusdesk.reservation;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    List<Reservation> findByRoomIdAndDateAndStatusOrderByStartTimeAsc(
            Long roomId, LocalDate date, ReservationStatus status);

    @Query("""
            select exists (
                select 1 from Reservation booking
                where booking.room = :room
                    and booking.date = :date
                    and booking.status = com.campusdesk.reservation.ReservationStatus.Confirmed
                    and booking.startTime < :end
                    and booking.endTime > :start
            )
            """)
    boolean hasConfirmedOverlap(
            @Param("room") Room room,
            @Param("date") LocalDate date,
            @Param("start") LocalTime start,
            @Param("end") LocalTime end);
}
