package com.campusdesk.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.time.LocalDate;
import java.time.ZoneId;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestBuilders.formLogin;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:campusdesk-demo-login")
@AutoConfigureMockMvc
@ActiveProfiles({"test", "availability-demo"})
class DemoSignInTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper json;

    @Test
    void demoStudentCanSignInAndBookWithTheSessionToken() throws Exception {
        MockHttpSession session = (MockHttpSession) mvc.perform(formLogin().user("20270001").password("campusdesk-demo"))
                .andExpect(redirectedUrl("/"))
                .andReturn().getRequest().getSession(false);

        JsonNode studentSession = json.readTree(mvc.perform(get("/api/session").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("20270001"))
                .andExpect(jsonPath("$.student").value(true))
                .andExpect(jsonPath("$.timeZone").value(ZoneId.systemDefault().getId()))
                .andReturn().getResponse().getContentAsString());
        JsonNode rooms = json.readTree(mvc.perform(get("/api/rooms").session(session))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString());

        mvc.perform(post("/api/reservations").session(session)
                .header(studentSession.get("csrfHeader").asText(), studentSession.get("csrfToken").asText())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"roomId": %d, "seat": 3, "date": "%s", "start": "10:00", "end": "11:00"}
                        """.formatted(rooms.get(0).get("id").asLong(), LocalDate.now().plusDays(1))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("Confirmed"));
    }
}
