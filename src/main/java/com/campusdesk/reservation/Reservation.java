package com.campusdesk.reservation;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Objects;

import com.campusdesk.reservation.rules.CancellationReason;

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

@Entity
@Table(name = "reservations")
public class Reservation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "room_id", nullable = false)
    private Room room;

    @Column(name = "student_username", nullable = false)
    private String studentUsername;

    @Column(name = "reservation_date", nullable = false)
    private LocalDate date;

    @Column(name = "start_time", nullable = false)
    private LocalTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalTime endTime;

    /** The booked seat, or null when the reservation holds the whole room. */
    @Column
    private Integer seat;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 16)
    private ReservationStatus status;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "cancellation_reason", length = 16)
    private CancellationReason cancellationReason;

    @Column(name = "cancellation_note", length = 200)
    private String cancellationNote;

    @Column(name = "checked_in_at")
    private LocalDateTime checkedInAt;

    @Column(name = "missed_at")
    private LocalDateTime missedAt;

    @Column(name = "remind_at")
    private LocalDateTime remindAt;

    protected Reservation() {
    }

    public Reservation(Room room, String studentUsername, LocalDate date, LocalTime startTime, LocalTime endTime) {
        this(room, null, studentUsername, date, startTime, endTime);
    }

    public Reservation(Room room, Integer seat, String studentUsername, LocalDate date, LocalTime startTime,
            LocalTime endTime) {
        this.seat = seat;
        this.room = Objects.requireNonNull(room, "room");
        this.studentUsername = Objects.requireNonNull(studentUsername, "studentUsername");
        this.date = Objects.requireNonNull(date, "date");
        this.startTime = Objects.requireNonNull(startTime, "startTime");
        this.endTime = Objects.requireNonNull(endTime, "endTime");
        this.status = ReservationStatus.Requested;
    }

    public void transitionTo(ReservationStatus next) {
        if (!status.canTransitionTo(next)) {
            throw new IllegalStateException("Cannot transition reservation from " + status + " to " + next);
        }
        status = next;
    }

    /** Cancels the reservation for the facilities office. The note is kept only for the reason Other. */
    public void cancelByAdmin(CancellationReason reason, String note) {
        transitionTo(ReservationStatus.Cancelled);
        cancellationReason = Objects.requireNonNull(reason, "reason");
        cancellationNote = reason == CancellationReason.Other ? note.strip() : null;
    }

    public void checkIn(LocalDateTime time) {
        checkedInAt = Objects.requireNonNull(time, "time");
    }

    /** Cancels the reservation because nobody checked in. */
    public void miss(LocalDateTime time) {
        transitionTo(ReservationStatus.Cancelled);
        missedAt = Objects.requireNonNull(time, "time");
    }

    /** Sets when the student is due to be reminded, or null for no reminder. */
    public void remindAt(LocalDateTime time) {
        remindAt = time;
    }

    /** Whether it holds its room now or later. */
    public boolean isUpcoming(LocalDateTime now) {
        return status == ReservationStatus.Confirmed && now.isBefore(LocalDateTime.of(date, endTime));
    }

    public Long getId() {
        return id;
    }

    public Room getRoom() {
        return room;
    }

    public Integer getSeat() {
        return seat;
    }

    /** How many places of the room it holds. */
    public int getPlaces() {
        return seat == null ? room.getPlaces() : 1;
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

    public ReservationStatus getStatus() {
        return status;
    }

    /** Why an admin cancelled the reservation, or null when no admin did. */
    public CancellationReason getCancellationReason() {
        return cancellationReason;
    }

    public String getCancellationNote() {
        return cancellationNote;
    }

    /** When the student checked in, or null. */
    public LocalDateTime getCheckedInAt() {
        return checkedInAt;
    }

    /** Whether it was cancelled because nobody checked in. */
    public boolean isMissed() {
        return missedAt != null;
    }
}
