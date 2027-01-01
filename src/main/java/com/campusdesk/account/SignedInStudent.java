package com.campusdesk.account;

import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.userdetails.User;

/** A student in the session, with the number of the password that was used to sign in. */
public class SignedInStudent extends User {

    private static final long serialVersionUID = 1L;

    private volatile int passwordVersion;

    public SignedInStudent(Account account) {
        super(account.getUsername(), account.getPasswordHash(), account.isActive(), true, true, true,
                AuthorityUtils.createAuthorityList("ROLE_STUDENT"));
        passwordVersion = account.getPasswordVersion();
    }

    /** False when the account got a new password after this sign-in. */
    public boolean isCurrent(Account account) {
        return passwordVersion == account.getPasswordVersion();
    }

    /** Keeps the sign-in in which the student chose the new password. */
    void continueWith(Account account) {
        passwordVersion = account.getPasswordVersion();
    }
}
