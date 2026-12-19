package com.campusdesk.reservation.rules;

/** The user who performs an action: a username and whether they have the ADMIN role (SR-16). */
public record Actor(String username, boolean admin) {

    public static Actor student(String username) {
        return new Actor(username, false);
    }

    public static Actor admin(String username) {
        return new Actor(username, true);
    }
}
