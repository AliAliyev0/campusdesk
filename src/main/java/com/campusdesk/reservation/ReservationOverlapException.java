package com.campusdesk.reservation;

public class ReservationOverlapException extends RuntimeException {

    public ReservationOverlapException() {
        super("The room is already booked during the requested time slot.");
    }
}
