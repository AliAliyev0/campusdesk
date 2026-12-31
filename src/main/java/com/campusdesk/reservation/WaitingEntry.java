package com.campusdesk.reservation;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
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

/** A student who waits for a taken time. The ids show the order of joining. */
@Entity
@Table(name = "waiting_entries")
public class WaitingEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "room_id", nullable = false)
    private Room room;

    @Column(name = "student_username", nullable = false)
    private String studentUsername;

    @Column(name = "wanted_date", nullable = false)
    private LocalDate date;

    @Column(name = "start_time", nullable = false)
    private LocalTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalTime endTime;

    @Column(nullable = false)
    private boolean informed;

    protected WaitingEntry() {
    }

    public WaitingEntry(Room room, String studentUsername, LocalDate date, LocalTime startTime, LocalTime endTime) {
        this.room = Objects.requireNonNull(room, "room");
        this.studentUsername = Objects.requireNonNull(studentUsername, "studentUsername");
        this.date = Objects.requireNonNull(date, "date");
        this.startTime = Objects.requireNonNull(startTime, "startTime");
        this.endTime = Objects.requireNonNull(endTime, "endTime");
    }

    /** Whether the wanted time has not started yet. */
    public boolean isUpcoming(LocalDateTime now) {
        return now.isBefore(LocalDateTime.of(date, startTime));
    }

    public void setInformed(boolean informed) {
        this.informed = informed;
    }

    public Long getId() {
        return id;
    }

    public Room getRoom() {
        return room;
    }

    public String getStudentUsername() {
        return studentUsername;
    }

    public LocalDate getDate() {
        return date;
    }

    public LocalTime getStartTime() {
        return startTime;
    }

    public LocalTime getEndTime() {
        return endTime;
    }

    /** Whether the student has been told that the time is free. */
    public boolean isInformed() {
        return informed;
    }
}
