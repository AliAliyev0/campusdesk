package com.campusdesk.reservation;

import java.time.LocalDate;
import java.time.LocalTime;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
class ReservationPersistenceTest {

    @PersistenceContext
    private EntityManager entityManager;

    @Test
    void storesRoomOwnerSlotAndTextStatus() {
        Room room = new Room("Study Room A", true);
        entityManager.persist(room);

        LocalDate date = LocalDate.of(2026, 12, 18);
        LocalTime start = LocalTime.of(10, 0);
        LocalTime end = LocalTime.of(11, 0);
        Reservation reservation = new Reservation(room, "student-demo", date, start, end);
        reservation.transitionTo(ReservationStatus.Confirmed);
        entityManager.persist(reservation);

        entityManager.flush();
        entityManager.clear();

        Reservation saved = entityManager.find(Reservation.class, reservation.getId());
        assertThat(saved.getRoom().getId()).isEqualTo(room.getId());
        assertThat(saved.getRoom().getName()).isEqualTo("Study Room A");
        assertThat(saved.getRoom().isOpen()).isTrue();
        assertThat(saved.getStudentUsername()).isEqualTo("student-demo");
        assertThat(saved.getDate()).isEqualTo(date);
        assertThat(saved.getStartTime()).isEqualTo(start);
        assertThat(saved.getEndTime()).isEqualTo(end);
        assertThat(saved.getStatus()).isEqualTo(ReservationStatus.Confirmed);
        assertThat(entityManager.createNativeQuery("SELECT status FROM reservations WHERE id = :id")
                .setParameter("id", reservation.getId())
                .getSingleResult()).isEqualTo("Confirmed");
    }
}
