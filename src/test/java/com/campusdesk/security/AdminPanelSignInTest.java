package com.campusdesk.security;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The admin panel has its own sign-in, which is independent of the sign-in of the student site. */
@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:campusdesk-admin-sign-in")
@AutoConfigureMockMvc
@ActiveProfiles({"test", "availability-demo"})
class AdminPanelSignInTest {

    private static final String PASSWORD = "campusdesk-demo";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper json;

    private final MockHttpSession browser = new MockHttpSession();

    @ParameterizedTest
    @ValueSource(strings = {"/admin", "/admin/reservations.html", "/admin/rooms.html", "/admin/students.html",
            "/admin/usage.html", "/admin/overview.js"})
    void thePanelAsksForItsOwnSignIn(String path) throws Exception {
        mvc.perform(get(path).accept(MediaType.TEXT_HTML)).andExpect(redirectedUrl("http://localhost/admin/login"));
    }

    @Test
    void theOfficeSignsInToThePanelOnly() throws Exception {
        signIn("/admin/login", "facilities", "/admin");
        mvc.perform(get("/admin").session(browser)).andExpect(status().isOk());
        mvc.perform(get("/api/admin/session").session(browser)).andExpect(jsonPath("$.admin").value(true));

        mvc.perform(get("/api/rooms").session(browser)).andExpect(status().isUnauthorized());
        mvc.perform(get("/").session(browser).accept(MediaType.TEXT_HTML))
                .andExpect(redirectedUrl("http://localhost/login"));
    }

    @Test
    void accountsWorkOnlyOnTheirOwnSignInPage() throws Exception {
        signIn("/login", "facilities", "/login?error");
        signIn("/admin/login", "20270001", "/admin/login?error");
        mvc.perform(get("/admin/login?error")).andExpect(content().string(containsString("The username or password is wrong.")));
    }

    @Test
    void aSignedInStudentIsAStrangerToThePanel() throws Exception {
        signIn("/login", "20270001", "/");
        mvc.perform(get("/admin").session(browser).accept(MediaType.TEXT_HTML))
                .andExpect(redirectedUrl("http://localhost/admin/login"));
        mvc.perform(get("/api/admin/reservations").session(browser)).andExpect(status().isUnauthorized());
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "/admin"})
    void signingOutOfOneKeepsTheOther(String left) throws Exception {
        signIn("/login", "20270001", "/");
        signIn("/admin/login", "facilities", "/admin");
        String kept = left.isEmpty() ? "/admin" : "";

        signOut(left);

        mvc.perform(get("/api" + left + "/session").session(browser)).andExpect(jsonPath("$.username").doesNotExist());
        mvc.perform(get("/api" + left + "/rooms").session(browser)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api" + kept + "/rooms").session(browser)).andExpect(status().isOk());
        signOut(kept);
        mvc.perform(get("/api" + kept + "/rooms").session(browser)).andExpect(status().isUnauthorized());
    }

    @Test
    void addressesOfVersionOneLeadToThePanel() throws Exception {
        mvc.perform(get("/admin.html")).andExpect(redirectedUrl("/admin"));
        mvc.perform(get("/usage.html")).andExpect(redirectedUrl("/admin/usage.html"));
    }

    private void signIn(String page, String username, String target) throws Exception {
        mvc.perform(post(page).session(browser).param("username", username).param("password", PASSWORD)
                .param("_csrf", token(page))).andExpect(redirectedUrl(target));
    }

    private String token(String page) throws Exception {
        String form = mvc.perform(get(page).session(browser)).andReturn().getResponse().getContentAsString();
        return form.replaceAll("(?s).*name=\"_csrf\"[^>]*value=\"([^\"]+)\".*", "$1");
    }

    private void signOut(String area) throws Exception {
        JsonNode session = json.readTree(mvc.perform(get("/api" + area + "/session").session(browser)).andReturn()
                .getResponse().getContentAsString());
        mvc.perform(post(area + "/logout").session(browser)
                .header(session.get("csrfHeader").asText(), session.get("csrfToken").asText()))
                .andExpect(status().is3xxRedirection());
    }
}
