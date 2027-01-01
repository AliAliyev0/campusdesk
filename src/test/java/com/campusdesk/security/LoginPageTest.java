package com.campusdesk.security;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.matchesPattern;
import static org.hamcrest.Matchers.not;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestBuilders.formLogin;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestBuilders.logout;
import static org.springframework.security.test.web.servlet.response.SecurityMockMvcResultMatchers.unauthenticated;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:campusdesk-login-page")
@AutoConfigureMockMvc
@ActiveProfiles({"test", "availability-demo"})
class LoginPageTest {

    private static final String WRONG = "The student number or password is wrong.";

    @Autowired
    private MockMvc mvc;

    @Test
    void loginPageContainsTheCsrfTokenAndNoError() throws Exception {
        mvc.perform(get("/login"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("text/html"))
                .andExpect(content().string(matchesPattern("(?s).*name=\"_csrf\"[^>]*value=\"[^\"{]+\".*")))
                .andExpect(content().string(not(containsString(WRONG))));
    }

    @Test
    void wrongPasswordReturnsToThePageWithAnExplanation() throws Exception {
        mvc.perform(formLogin().user("aylin").password("wrong"))
                .andExpect(redirectedUrl("/login?error"))
                .andExpect(unauthenticated());
        mvc.perform(get("/login?error")).andExpect(content().string(containsString(WRONG)));
    }

    @Test
    void signingOutReturnsToTheStartPage() throws Exception {
        mvc.perform(logout()).andExpect(redirectedUrl("/")).andExpect(unauthenticated());
    }

    @ParameterizedTest
    @ValueSource(strings = {"/app.css", "/pages.css", "/common.js", "/language.js", "/theme.js", "/account.js", "/rooms.js",
            "/fonts/instrument-sans-latin.woff2"})
    void pageFilesArePublic(String path) throws Exception {
        mvc.perform(get(path)).andExpect(status().isOk());
    }

    @ParameterizedTest
    @ValueSource(strings = {"/", "/index.html", "/availability.js", "/rooms.html", "/history.html",
            "/profile.html", "/profile.js", "/password"})
    void pagesAskAVisitorToSignIn(String path) throws Exception {
        mvc.perform(get(path).accept(MediaType.TEXT_HTML)).andExpect(redirectedUrl("http://localhost/login"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/api/rooms", "/api/rooms/1/availability?date=2027-01-02", "/api/admin/reservations",
            "/api/admin/closures", "/api/admin/usage", "/api/admin/students", "/api/account"})
    void dataIsNotPublic(String path) throws Exception {
        mvc.perform(get(path)).andExpect(status().isUnauthorized());
    }
}
