package com.campusdesk.security;

import java.time.ZoneId;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class SessionController {

    @GetMapping("/api/session")
    SessionDetails session(@AuthenticationPrincipal UserDetails user, CsrfToken csrf) {
        String timeZone = ZoneId.systemDefault().getId();
        if (user == null) {
            return new SessionDetails(null, false, false, null, null, timeZone);
        }

        return new SessionDetails(user.getUsername(), hasRole(user, "ROLE_STUDENT"), hasRole(user, "ROLE_ADMIN"),
                csrf.getHeaderName(), csrf.getToken(), timeZone);
    }

    private static boolean hasRole(UserDetails user, String role) {
        return user.getAuthorities().stream().anyMatch(authority -> authority.getAuthority().equals(role));
    }

    record SessionDetails(String username, boolean student, boolean admin, String csrfHeader, String csrfToken,
            String timeZone) {
    }
}
