package com.campusdesk.account;

/** The student number or e-mail address belongs to another account. */
public class AccountExistsException extends RuntimeException {

    public AccountExistsException(String message) {
        super(message);
    }
}
