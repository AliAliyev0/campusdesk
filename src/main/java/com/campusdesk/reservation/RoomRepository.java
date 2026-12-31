package com.campusdesk.reservation;

import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

public interface RoomRepository extends JpaRepository<Room, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Room> findForBookingById(Long id);

    /** Locks all rooms, always in the same order. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    List<Room> findForChangeByOrderById();
}
