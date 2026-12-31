package com.campusdesk.reservation;

import java.time.LocalTime;
import java.time.format.DateTimeFormatter;

public class ReservationOverlapException extends RuntimeException {

    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm");

    public ReservationOverlapException(LocalTime start, LocalTime end) {
        super("Room is already booked " + TIME.format(start) + "–" + TIME.format(end));
    }
}
