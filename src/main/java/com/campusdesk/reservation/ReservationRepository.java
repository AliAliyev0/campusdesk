package com.campusdesk.reservation;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.domain.Limit;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReservationRepository extends JpaRepository<Reservation, Long>,
        JpaSpecificationExecutor<Reservation> {

    @Override
    @EntityGraph(attributePaths = "room")
    List<Reservation> findAll(Specification<Reservation> filter, Sort sort);

    List<Reservation> findByDateBetween(LocalDate first, LocalDate last);

    List<Reservation> findByStatusAndDateBetweenOrderById(ReservationStatus status, LocalDate first, LocalDate last);

    List<Reservation> findByStudentUsernameOrderByDateAscStartTimeAscIdAsc(String studentUsername);

    /** The room of a reservation, to lock it before the reservation. */
    @Query("select booking.room.id from Reservation booking where booking.id = :id")
    Optional<Long> findRoomId(@Param("id") Long id);

    /** The rooms with a confirmed reservation on a day, in the order in which rooms are locked. */
    @Query("""
            select distinct booking.room.id from Reservation booking
            where booking.status = com.campusdesk.reservation.ReservationStatus.Confirmed and booking.date = :date
            order by booking.room.id
            """)
    List<Long> findBookedRoomIds(@Param("date") LocalDate date);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Reservation> findForChangeById(Long id);

    List<Reservation> findByRoomIdAndDateAndStatusOrderByStartTimeAsc(
            Long roomId, LocalDate date, ReservationStatus status);

    @Query("""
            select booking from Reservation booking
            where booking.room = :room
                and booking.date = :date
                and booking.status = com.campusdesk.reservation.ReservationStatus.Confirmed
                and booking.startTime < :end
                and booking.endTime > :start
            order by booking.startTime, booking.id
            """)
    List<Reservation> findConfirmedOverlaps(
            @Param("room") Room room,
            @Param("date") LocalDate date,
            @Param("start") LocalTime start,
            @Param("end") LocalTime end,
            Limit limit);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select booking from Reservation booking
            where booking.status = com.campusdesk.reservation.ReservationStatus.Confirmed
                and booking.checkedInAt is null
                and booking.date = :date
                and booking.startTime < :startedBefore
                and booking.endTime > :now
            order by booking.id
            """)
    List<Reservation> findRunningWithoutCheckIn(
            @Param("date") LocalDate date,
            @Param("startedBefore") LocalTime startedBefore,
            @Param("now") LocalTime now);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select booking from Reservation booking
            where booking.status = com.campusdesk.reservation.ReservationStatus.Confirmed
                and booking.remindAt <= :now
                and (booking.date > :today or (booking.date = :today and booking.startTime > :time))
            order by booking.id
            """)
    List<Reservation> findToRemind(
            @Param("now") LocalDateTime now,
            @Param("today") LocalDate today,
            @Param("time") LocalTime time);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select booking from Reservation booking
            where booking.status = com.campusdesk.reservation.ReservationStatus.Confirmed
                and (booking.date < :today or (booking.date = :today and booking.endTime <= :time))
            order by booking.id
            """)
    List<Reservation> findEndedConfirmed(
            @Param("today") LocalDate today,
            @Param("time") LocalTime time);

    @Query(value = "select id from reservation_quota_locks where id = :id for update", nativeQuery = true)
    int lockQuotaBucket(@Param("id") int id);

    /** Whether the student has a reservation that overlaps a time, in any room. */
    boolean existsByStudentUsernameAndDateAndStatusAndStartTimeLessThanAndEndTimeGreaterThan(
            String studentUsername, LocalDate date, ReservationStatus status, LocalTime end, LocalTime start);

    long countByStudentUsernameAndDateAndStatus(String studentUsername, LocalDate date, ReservationStatus status);
}
