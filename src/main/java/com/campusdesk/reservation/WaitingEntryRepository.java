package com.campusdesk.reservation;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WaitingEntryRepository extends JpaRepository<WaitingEntry, Long> {

    List<WaitingEntry> findByRoomIdAndDateGreaterThanEqualOrderById(Long roomId, LocalDate date);

    @EntityGraph(attributePaths = "room")
    List<WaitingEntry> findByStudentUsernameAndDateGreaterThanEqualOrderByDateAscStartTimeAscIdAsc(
            String studentUsername, LocalDate date);

    /** The room of an entry, to lock it before the entry is deleted. */
    @Query("select entry.room.id from WaitingEntry entry where entry.id = :id")
    Optional<Long> findRoomId(@Param("id") Long id);

    @Modifying
    @Query("delete from WaitingEntry entry where entry.id = :id and entry.studentUsername = :student")
    int deleteOwn(@Param("id") Long id, @Param("student") String student);

    boolean existsByRoomIdAndStudentUsernameAndDateAndStartTimeAndEndTime(
            Long roomId, String studentUsername, LocalDate date, LocalTime startTime, LocalTime endTime);

    /** The entries of a student that overlap a time. */
    List<WaitingEntry> findByRoomIdAndStudentUsernameAndDateAndStartTimeLessThanAndEndTimeGreaterThan(
            Long roomId, String studentUsername, LocalDate date, LocalTime end, LocalTime start);
}
