package com.campusdesk.security;

import jakarta.servlet.http.Cookie;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;

/** Wrong passwords of a stranger must not keep the owner of the account out (review of #71). */
@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:campusdesk-sign-in-pause")
@AutoConfigureMockMvc
@ActiveProfiles({"test", "availability-demo"})
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
class SignInPauseTest {

    private static final String PASSWORD = "campusdesk-demo";
    private static final String ADMIN = "/admin/login";
    private static final Cookie[] STRANGER = {};

    @Autowired
    private MockMvc mvc;

    @ParameterizedTest
    @CsvSource({"/admin/login, facilities, /admin", "/login, 20270001, /"})
    void aStrangerDoesNotKeepTheOwnerOut(String page, String username, String home) throws Exception {
        Cookie[] owner = signIn(page, username, PASSWORD, STRANGER, home);
        guessTenTimes(page, username, STRANGER);

        signIn(page, username, PASSWORD, STRANGER, page + "?paused");
        signIn(page, username, PASSWORD, owner, home);
        signIn(page, username, PASSWORD, STRANGER, page + "?paused");
    }

    @Test
    void theBrowserOfTheOwnerHasALimitToo() throws Exception {
        Cookie[] owner = signIn(ADMIN, "facilities", PASSWORD, STRANGER, "/admin");
        guessTenTimes(ADMIN, "facilities", owner);

        signIn(ADMIN, "facilities", PASSWORD, owner, ADMIN + "?paused");
        signIn(ADMIN, "facilities", PASSWORD, STRANGER, "/admin");
    }

    @Test
    void theMarkOfAnotherAccountOrAnInventedOneDoesNotHelp() throws Exception {
        Cookie[] student = signIn("/login", "20270001", PASSWORD, STRANGER, "/");
        Cookie[] owner = signIn(ADMIN, "facilities", PASSWORD, STRANGER, "/admin");
        assertEquals(1, student.length);
        assertEquals(1, owner.length);
        guessTenTimes(ADMIN, "facilities", STRANGER);

        for (Cookie mark : student) {
            for (Cookie own : owner) {
                signIn(ADMIN, "facilities", PASSWORD, new Cookie[] {new Cookie(own.getName(), mark.getValue())},
                        ADMIN + "?paused");
            }
        }
        for (Cookie own : owner) {
            for (String invented : new String[] {"", ".", "abc", "abc.def", "x" + own.getValue()}) {
                signIn(ADMIN, "facilities", PASSWORD, new Cookie[] {new Cookie(own.getName(), invented)},
                        ADMIN + "?paused");
            }
        }
    }

    private void guessTenTimes(String page, String username, Cookie[] browser) throws Exception {
        for (int attempt = 0; attempt < SignInAttempts.LIMIT; attempt++) {
            signIn(page, username, "guess", browser, page + "?error");
        }
    }

    private Cookie[] signIn(String page, String username, String password, Cookie[] browser, String target)
            throws Exception {
        MockHttpServletRequestBuilder form = post(page).with(csrf())
                .param("username", username).param("password", password);
        if (browser.length > 0) {
            form.cookie(browser);
        }
        return mvc.perform(form).andExpect(redirectedUrl(target)).andReturn().getResponse().getCookies();
    }
}
