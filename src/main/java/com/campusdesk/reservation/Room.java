package com.campusdesk.reservation;

import java.util.Collection;
import java.util.Objects;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "rooms")
public class Room {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(name = "is_open", nullable = false)
    private boolean open;

    /** Students book one of these seats. Zero means that the room is booked as a whole. */
    @Column(nullable = false)
    private int seats;

    protected Room() {
    }

    /** A room that is booked as a whole. */
    public Room(String name, boolean open) {
        this(name, open, 0);
    }

    public Room(String name, boolean open, int seats) {
        this.name = Objects.requireNonNull(name, "name");
        this.open = open;
        this.seats = seats;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public int getSeats() {
        return seats;
    }

    public boolean hasSeats() {
        return seats > 0;
    }

    /** How many students can book the same time: one per seat, or one for the whole room. */
    public int getPlaces() {
        return Math.max(1, seats);
    }

    /** How many places the given reservations of one time leave free. One without a seat holds the whole room. */
    public int countFreePlaces(Collection<Reservation> atThisTime) {
        if (atThisTime.stream().anyMatch(reservation -> reservation.getSeat() == null)) {
            return 0;
        }
        return getPlaces() - (int) atThisTime.stream().map(Reservation::getSeat).distinct().count();
    }

    public boolean isOpen() {
        return open;
    }

    public void setOpen(boolean open) {
        this.open = open;
    }
}
