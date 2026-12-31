package com.campusdesk.reservation;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    @Query("""
            select message from Notification message
            left join fetch message.reservation reservation left join fetch reservation.room
            left join fetch message.waitingEntry entry left join fetch entry.room
            where message.readAt is null
                and (reservation.studentUsername = :student or entry.studentUsername = :student)
            order by message.id desc
            """)
    List<Notification> findUnread(@Param("student") String student);

    @Query("""
            select message from Notification message
            left join message.reservation reservation left join message.waitingEntry entry
            where message.id = :id
                and (reservation.studentUsername = :student or entry.studentUsername = :student)
            """)
    Optional<Notification> findOwn(@Param("id") Long id, @Param("student") String student);

    boolean existsByReservationAndKindAndReadAtIsNull(Reservation reservation, Notification.Kind kind);

    List<Notification> findByWaitingEntry(WaitingEntry waitingEntry);
}
