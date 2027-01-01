package com.campusdesk.account;

/** A value of an account breaks a rule. The message is shown to the user. */
public class InvalidAccountException extends RuntimeException {

    public InvalidAccountException(String message) {
        super(message);
    }
}
