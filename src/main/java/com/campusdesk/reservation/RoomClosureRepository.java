package com.campusdesk.reservation;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RoomClosureRepository extends JpaRepository<RoomClosure, Long> {

    @EntityGraph(attributePaths = "room")
    List<RoomClosure> findByLastDayGreaterThanEqualOrderByFirstDayAscIdAsc(LocalDate day);

    /** Returns 0 when somebody else removed it first. */
    @Modifying
    @Query("delete from RoomClosure closure where closure.id = :id")
    int remove(@Param("id") Long id);

    /** The closures that apply to a room on a day, including those of all rooms. */
    @Query("""
            select closure from RoomClosure closure
            where (closure.room is null or closure.room.id = :roomId)
                and closure.firstDay <= :day
                and closure.lastDay >= :day
            order by closure.id
            """)
    List<RoomClosure> findApplying(@Param("roomId") Long roomId, @Param("day") LocalDate day);
}
