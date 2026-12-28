package com.campusdesk.reservation.rules;

import java.time.LocalDateTime;

import org.springframework.stereotype.Component;

/** Who may check in to a reservation, and when (SRS SR-21). */
@Component
public class CheckInRule {

    public void check(String username, String ownerUsername, LocalDateTime start, LocalDateTime now) {
    }
}
