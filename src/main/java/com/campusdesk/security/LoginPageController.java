package com.campusdesk.security;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.Principal;
import java.util.Map;
import java.util.Optional;

import com.campusdesk.account.Account;
import com.campusdesk.account.AccountRepository;

import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.HtmlUtils;

/** The sign-in and the password page. They are not static files because their forms need the CSRF token of the session. */
@RestController
public class LoginPageController {

    private static final String FIRST = "You signed in with a temporary password. Choose a password of your own"
            + " to continue.";
    private static final String LATER = "You need the new password from your next sign-in on.";

    private final AccountRepository accounts;
    private final String page;
    private final String adminPage;
    private final String passwordPage;

    LoginPageController(AccountRepository accounts) throws IOException {
        this.accounts = accounts;
        page = read("login.html");
        adminPage = read("admin-login.html");
        passwordPage = read("password.html");
    }

    private static String read(String name) throws IOException {
        return new ClassPathResource("pages/" + name).getContentAsString(StandardCharsets.UTF_8);
    }

    @GetMapping(path = "/login", produces = MediaType.TEXT_HTML_VALUE)
    String login(CsrfToken csrf, @RequestParam Map<String, String> parameters) {
        return fill(page, csrf, parameters, "The student number or password is wrong.");
    }

    /** The admin panel has its own sign-in page, and only the account of the office works there. */
    @GetMapping(path = "/admin/login", produces = MediaType.TEXT_HTML_VALUE)
    String adminLogin(CsrfToken csrf, @RequestParam Map<String, String> parameters) {
        return fill(adminPage, csrf, parameters, "The username or password is wrong.");
    }

    private static String fill(String page, CsrfToken csrf, Map<String, String> parameters, String wrong) {
        return page.replace("{{csrf}}", HtmlUtils.htmlEscape(csrf.getToken()))
                .replace("{{error}}", message(parameters, wrong));
    }

    @GetMapping(path = "/password", produces = MediaType.TEXT_HTML_VALUE)
    ResponseEntity<String> password(CsrfToken csrf, Principal user) {
        Optional<Account> account = accounts.findByUsername(user.getName());
        if (account.isEmpty()) {
            return ResponseEntity.status(HttpStatus.FOUND).header(HttpHeaders.LOCATION, "/").build();
        }
        boolean first = account.get().isPasswordChangeRequired();
        return ResponseEntity.ok(passwordPage.replace("{{csrf}}", HtmlUtils.htmlEscape(csrf.getToken()))
                .replace("{{username}}", HtmlUtils.htmlEscape(user.getName()))
                .replace("{{title}}", first ? "Choose your password" : "Change your password")
                .replace("{{lead}}", first ? FIRST : LATER)
                .replace("{{current}}", first ? "Temporary password" : "Current password")
                .replace("{{back}}", first ? "hidden" : ""));
    }

    private static String message(Map<String, String> parameters, String wrong) {
        if (parameters.containsKey("expired")) {
            return "This page was open for too long. Please sign in again.";
        }
        if (parameters.containsKey("paused")) {
            return "Too many wrong passwords. Please wait 5 minutes and try again.";
        }
        return parameters.containsKey("error") ? wrong : "";
    }
}
