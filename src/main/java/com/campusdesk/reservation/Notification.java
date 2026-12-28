package com.campusdesk.reservation;

import java.time.LocalDateTime;
import java.util.Objects;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** A message to the owner of a reservation. */
@Entity
@Table(name = "notifications")
public class Notification {

    public enum Kind {
        /** An admin cancelled the reservation. */
        Cancelled,
        /** The reservation starts soon. */
        Reminder,
        /** The room of the reservation was closed; the reservation is kept. */
        RoomClosed
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reservation_id", nullable = false)
    private Reservation reservation;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 16)
    private Kind kind;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "read_at")
    private LocalDateTime readAt;

    protected Notification() {
    }

    public Notification(Reservation reservation, Kind kind, LocalDateTime createdAt) {
        this.reservation = Objects.requireNonNull(reservation, "reservation");
        this.kind = Objects.requireNonNull(kind, "kind");
        this.createdAt = Objects.requireNonNull(createdAt, "createdAt");
    }

    /** Keeps the time of the first reading. */
    public void read(LocalDateTime time) {
        if (readAt == null) {
            readAt = Objects.requireNonNull(time, "time");
        }
    }

    /** Except for a cancellation, a notification is useless once the reservation is cancelled or over. */
    public boolean isRelevant(LocalDateTime now) {
        return kind == Kind.Cancelled || reservation.isUpcoming(now);
    }

    public Long getId() {
        return id;
    }

    public Reservation getReservation() {
        return reservation;
    }

    public Kind getKind() {
        return kind;
    }
}
