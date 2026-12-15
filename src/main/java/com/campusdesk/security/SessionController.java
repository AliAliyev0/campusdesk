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
            return new SessionDetails(null, false, null, null, timeZone);
        }

        boolean student = user.getAuthorities().stream()
                .anyMatch(role -> role.getAuthority().equals("ROLE_STUDENT"));
        return new SessionDetails(user.getUsername(), student, csrf.getHeaderName(), csrf.getToken(), timeZone);
    }

    record SessionDetails(String username, boolean student, String csrfHeader, String csrfToken, String timeZone) {
    }
}
