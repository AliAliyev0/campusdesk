package com.campusdesk.reservation;

public enum ReservationStatus {
    Requested,
    Confirmed,
    Cancelled,
    Completed;

    public boolean canTransitionTo(ReservationStatus next) {
        return switch (this) {
            case Requested -> next == Confirmed;
            case Confirmed -> next == Cancelled || next == Completed;
            case Cancelled, Completed -> false;
        };
    }
}
