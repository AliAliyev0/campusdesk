package com.campusdesk.security;

import java.io.IOException;
import java.util.Optional;
import java.util.Set;

import com.campusdesk.account.Account;
import com.campusdesk.account.AccountRepository;
import com.campusdesk.account.SignedInStudent;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Looks at the account on every request, so that a change by the office also applies to a student who is signed in:
 * a deactivated account and one with a newer password are signed out, and one with a temporary password can only
 * replace it.
 */
class AccountStateFilter extends OncePerRequestFilter {

    /** What the password page and the sign-in page need. None of it shows data of the rooms. */
    private static final Set<String> ALWAYS_ALLOWED = Set.of("/password", "/api/account/password", "/login", "/logout",
            "/account.js", "/theme.js", "/language.js", "/common.js", "/pages.css", "/app.css", "/api/session",
            "/actuator/health");

    private final AccountRepository accounts;

    AccountStateFilter(AccountRepository accounts) {
        this.accounts = accounts;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = pathOf(request);
        return ALWAYS_ALLOWED.contains(path) || path.startsWith("/fonts/");
    }

    private static boolean hasOldPassword(Authentication user, Account account) {
        return user.getPrincipal() instanceof SignedInStudent student && !student.isCurrent(account);
    }

    private static String pathOf(HttpServletRequest request) {
        return request.getRequestURI().substring(request.getContextPath().length());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        Authentication user = SecurityContextHolder.getContext().getAuthentication();
        Optional<Account> account = user == null || user.getAuthorities().stream()
                .noneMatch(authority -> "ROLE_STUDENT".equals(authority.getAuthority()))
                ? Optional.empty() : accounts.findByUsername(user.getName());
        boolean data = pathOf(request).startsWith("/api/");

        if (account.isPresent() && (!account.get().isActive() || hasOldPassword(user, account.get()))) {
            SecurityConfiguration.signOut().logout(request, response, user);
            if (data) {
                response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            } else {
                response.sendRedirect("/login");
            }
        } else if (account.isPresent() && account.get().isPasswordChangeRequired()) {
            if (data) {
                response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
                response.getWriter().write("{\"status\":403,\"detail\":\"Choose your own password first.\"}");
            } else {
                response.sendRedirect("/password");
            }
        } else {
            chain.doFilter(request, response);
        }
    }
}
