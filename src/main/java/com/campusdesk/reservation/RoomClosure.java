package com.campusdesk.reservation;

import java.time.LocalDate;
import java.util.Objects;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** Days on which a room, or every room, takes no new reservations (SR-25). */
@Entity
@Table(name = "room_closures")
public class RoomClosure {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "room_id")
    private Room room;

    @Column(name = "first_day", nullable = false)
    private LocalDate firstDay;

    @Column(name = "last_day", nullable = false)
    private LocalDate lastDay;

    @Column(nullable = false, length = 100)
    private String reason;

    protected RoomClosure() {
    }

    /** Without a room, the closure applies to all rooms. */
    public RoomClosure(Room room, LocalDate firstDay, LocalDate lastDay, String reason) {
        this.room = room;
        this.firstDay = Objects.requireNonNull(firstDay, "firstDay");
        this.lastDay = Objects.requireNonNull(lastDay, "lastDay");
        this.reason = Objects.requireNonNull(reason, "reason");
    }

    public Long getId() {
        return id;
    }

    /** The closed room, or null for all rooms. */
    public Room getRoom() {
        return room;
    }

    public LocalDate getFirstDay() {
        return firstDay;
    }

    public LocalDate getLastDay() {
        return lastDay;
    }

    public String getReason() {
        return reason;
    }
}
