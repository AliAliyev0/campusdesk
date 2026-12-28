package com.campusdesk.security;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;

import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.HtmlUtils;

/** The sign-in page. It is not a static file because the form needs the CSRF token of the session. */
@RestController
public class LoginPageController {

    private final String page;

    LoginPageController() throws IOException {
        page = new ClassPathResource("pages/login.html").getContentAsString(StandardCharsets.UTF_8);
    }

    @GetMapping(path = "/login", produces = MediaType.TEXT_HTML_VALUE)
    String login(CsrfToken csrf, @RequestParam Map<String, String> parameters) {
        return page.replace("{{csrf}}", HtmlUtils.htmlEscape(csrf.getToken()))
                .replace("{{error}}", message(parameters));
    }

    private static String message(Map<String, String> parameters) {
        if (parameters.containsKey("expired")) {
            return "This page was open for too long. Please sign in again.";
        }
        return parameters.containsKey("error") ? "The username or password is wrong." : "";
    }
}
