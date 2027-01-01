package com.campusdesk.reservation;

import java.time.LocalTime;
import java.time.format.DateTimeFormatter;

public class ReservationOverlapException extends RuntimeException {

    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm");

    public ReservationOverlapException(LocalTime start, LocalTime end) {
        this("Room", start, end);
    }

    private ReservationOverlapException(String place, LocalTime start, LocalTime end) {
        super(place + " is already booked " + TIME.format(start) + "–" + TIME.format(end));
    }

    public static ReservationOverlapException ofSeat(LocalTime start, LocalTime end) {
        return new ReservationOverlapException("This seat", start, end);
    }
}
