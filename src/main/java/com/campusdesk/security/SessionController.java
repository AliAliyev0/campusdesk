package com.campusdesk.security;

import java.time.ZoneId;

import com.campusdesk.account.Account;
import com.campusdesk.account.AccountRepository;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class SessionController {

    private final AccountRepository accounts;

    SessionController(AccountRepository accounts) {
        this.accounts = accounts;
    }

    /** The second address answers for the admin panel, which has a sign-in and a CSRF token of its own. */
    @GetMapping({"/api/session", "/api/admin/session"})
    SessionDetails session(@AuthenticationPrincipal UserDetails user, CsrfToken csrf) {
        String timeZone = ZoneId.systemDefault().getId();
        if (user == null) {
            return new SessionDetails(null, null, false, false, null, null, timeZone);
        }

        return new SessionDetails(user.getUsername(), nameOf(user), hasRole(user, "ROLE_STUDENT"), hasRole(user, "ROLE_ADMIN"),
                csrf.getHeaderName(), csrf.getToken(), timeZone);
    }

    /** The office has only a username. */
    private String nameOf(UserDetails user) {
        return accounts.findByUsername(user.getUsername()).map(Account::getFullName).orElse(user.getUsername());
    }

    private static boolean hasRole(UserDetails user, String role) {
        return user.getAuthorities().stream().anyMatch(authority -> authority.getAuthority().equals(role));
    }

    record SessionDetails(String username, String name, boolean student, boolean admin, String csrfHeader, String csrfToken,
            String timeZone) {
    }
}
