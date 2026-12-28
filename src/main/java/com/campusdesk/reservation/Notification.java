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

/** A message to a student about a reservation or, for TimeFree, about a time the student waits for. */
@Entity
@Table(name = "notifications")
public class Notification {

    public enum Kind {
        /** An admin cancelled the reservation. */
        Cancelled,
        /** The reservation starts soon. */
        Reminder,
        /** The room of the reservation was closed; the reservation is kept. */
        RoomClosed,
        /** A time the student waits for is free. */
        TimeFree
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reservation_id")
    private Reservation reservation;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "waiting_entry_id")
    private WaitingEntry waitingEntry;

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

    public Notification(WaitingEntry waitingEntry, LocalDateTime createdAt) {
        this.waitingEntry = Objects.requireNonNull(waitingEntry, "waitingEntry");
        this.kind = Kind.TimeFree;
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
        if (kind == Kind.TimeFree) {
            return waitingEntry.isUpcoming(now);
        }
        return kind == Kind.Cancelled || reservation.isUpcoming(now);
    }

    public Long getId() {
        return id;
    }

    public Reservation getReservation() {
        return reservation;
    }

    public WaitingEntry getWaitingEntry() {
        return waitingEntry;
    }

    public Kind getKind() {
        return kind;
    }
}
