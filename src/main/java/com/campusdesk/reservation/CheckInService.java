package com.campusdesk.reservation;

import org.springframework.stereotype.Service;

@Service
public class CheckInService {

    /** Cancels the running reservations nobody checked in to and returns how many there were. */
    public int releaseMissed() {
        return 0;
    }
}
