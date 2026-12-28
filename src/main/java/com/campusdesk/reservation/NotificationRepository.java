package com.campusdesk.reservation;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    @EntityGraph(attributePaths = "reservation.room")
    List<Notification> findByReservationStudentUsernameAndReadAtIsNullOrderByIdDesc(String studentUsername);

    Optional<Notification> findByIdAndReservationStudentUsername(Long id, String studentUsername);
}
