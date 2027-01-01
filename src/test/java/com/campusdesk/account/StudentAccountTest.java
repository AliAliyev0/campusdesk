package com.campusdesk.account;

import java.time.LocalDate;
import java.util.Locale;

import com.campusdesk.account.AccountService.IssuedAccount;
import com.campusdesk.reservation.Room;
import com.campusdesk.reservation.RoomRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.NoOpPasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestBuilders.formLogin;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.security.test.web.servlet.response.SecurityMockMvcResultMatchers.authenticated;
import static org.springframework.security.test.web.servlet.response.SecurityMockMvcResultMatchers.unauthenticated;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The office creates the account, the student replaces the temporary password and then uses number and password. */
@SpringBootTest(properties = {"spring.datasource.url=jdbc:h2:mem:campusdesk-student-accounts",
        "campusdesk.admin-password=office-password"})
@AutoConfigureMockMvc
@ActiveProfiles("test")
class StudentAccountTest {

    private static final String NUMBER = "B2105.010024";
    private static final String EMAIL = "leyla.kaya@uni.edu.tr";
    private static final String OWN = "correct-horse";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private AccountRepository accounts;

    @Autowired
    private AccountService service;

    @Autowired
    private RoomRepository rooms;

    @Autowired
    private ObjectMapper json;

    @BeforeEach
    void removeAccounts() {
        accounts.deleteAll();
    }

    @Test
    void theOfficeCreatesAnAccountWithATemporaryPassword() throws Exception {
        String answer = office("", "{\"studentNumber\": \" b2105.010024 \", \"fullName\": \"Leyla Kaya\","
                + "\"email\": \"Leyla.Kaya@Uni.EDU.TR\"}").andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        JsonNode issued = json.readTree(answer);
        assertEquals(NUMBER, issued.get("studentNumber").asText());
        assertEquals(EMAIL, issued.get("email").asText());
        String password = issued.get("temporaryPassword").asText();
        assertEquals(10, password.length());
        String stored = account().getPasswordHash();
        assertTrue(stored.startsWith("{bcrypt}"));
        assertFalse(stored.contains(password));
        mvc.perform(get("/api/admin/students").with(user("facilities").roles("ADMIN")))
                .andExpect(content().string(not(containsString(password))))
                .andExpect(content().string(not(containsString("bcrypt"))));
    }

    @Test
    void aTemporaryPasswordOpensOnlyThePasswordPage() throws Exception {
        MockHttpSession session = signIn(NUMBER, issue().temporaryPassword());

        for (String path : new String[] {"/", "/history.html", "/profile.html"}) {
            mvc.perform(get(path).session(session)).andExpect(redirectedUrl("/password"));
        }
        for (String path : new String[] {"/api/rooms", "/api/reservations/mine", "/api/account"}) {
            mvc.perform(get(path).session(session)).andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.detail").value("Choose your own password first."));
        }
        mvc.perform(post("/api/reservations").session(session).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{}")).andExpect(status().isForbidden());
        mvc.perform(get("/password").session(session)).andExpect(status().isOk())
                .andExpect(content().string(containsString("signed in with a temporary password")));
    }

    @Test
    void afterTheChangeOnlyTheNewPasswordWorks() throws Exception {
        String temporary = issue().temporaryPassword();
        MockHttpSession session = signIn(NUMBER, temporary);

        change(session, temporary, OWN).andExpect(status().isNoContent());

        mvc.perform(get("/api/rooms").session(session)).andExpect(status().isOk());
        mvc.perform(get("/").session(session)).andExpect(status().isOk());
        mvc.perform(formLogin().user(NUMBER).password(temporary)).andExpect(unauthenticated());
        MockHttpSession next = signIn(NUMBER.toLowerCase(Locale.ROOT), OWN);
        mvc.perform(get("/api/session").session(next)).andExpect(jsonPath("$.name").value("Leyla Kaya"))
                .andExpect(jsonPath("$.student").value(true));
        mvc.perform(get("/password").session(next)).andExpect(content().string(containsString("Current password")));
        mvc.perform(get("/api/admin/students").session(next)).andExpect(status().isUnauthorized());
    }

    @Test
    void aNewPasswordThatBreaksARuleChangesNothing() throws Exception {
        String temporary = issue().temporaryPassword();
        MockHttpSession session = signIn(NUMBER, temporary);

        rejected(change(session, "wrong", OWN), "The current password is wrong.");
        rejected(change(session, temporary, "1234567"), "The password needs at least 8 characters.");
        rejected(change(session, temporary, "ş".repeat(37)), "The password is too long.");
        rejected(change(session, temporary, temporary), "Choose a password that differs from the current one.");
        rejected(change(session, temporary, "b2105.010024"),
                "Do not use your student number or e-mail address as the password.");
        rejected(change(session, temporary, EMAIL),
                "Do not use your student number or e-mail address as the password.");
        assertTrue(account().isPasswordChangeRequired());
    }

    @Test
    void aResetAppliesToAStudentWhoIsSignedIn() throws Exception {
        MockHttpSession session = studentWithOwnPassword();

        String answer = office("/" + account().getId() + "/password", "{}").andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        mvc.perform(get("/").session(session)).andExpect(redirectedUrl("/login"));
        mvc.perform(formLogin().user(NUMBER).password(OWN)).andExpect(unauthenticated());
        signIn(NUMBER, json.readTree(answer).get("temporaryPassword").asText());
    }

    @Test
    void aNewPasswordEndsTheOtherSignIns() throws Exception {
        MockHttpSession session = studentWithOwnPassword();
        MockHttpSession lostPhone = signIn(NUMBER, OWN);

        change(session, OWN, "another-horse").andExpect(status().isNoContent());

        mvc.perform(get("/api/rooms").session(session)).andExpect(status().isOk());
        mvc.perform(get("/api/rooms").session(lostPhone)).andExpect(status().isUnauthorized());
        mvc.perform(get("/").session(lostPhone).accept(MediaType.TEXT_HTML))
                .andExpect(redirectedUrl("http://localhost/login"));
    }

    @Test
    void afterTenWrongPasswordsAlsoTheRightOneHasToWait() throws Exception {
        studentWithOwnPassword();
        for (int attempt = 0; attempt < 10; attempt++) {
            mvc.perform(formLogin().user(NUMBER).password("guess")).andExpect(redirectedUrl("/login?error"));
        }
        mvc.perform(formLogin().user(" " + NUMBER.toLowerCase(Locale.ROOT)).password(OWN))
                .andExpect(redirectedUrl("/login?paused")).andExpect(unauthenticated());
        mvc.perform(get("/login?paused")).andExpect(content().string(containsString("wait 5 minutes")));
    }

    @ParameterizedTest
    @ValueSource(strings = {"İrem", "irem", "IREM", "Işık", "IŞIK", "ışık"})
    void theSearchFindsNamesWithAnyFormOfTheTurkishI(String text) throws Exception {
        service.create("20210009", "İrem Işık", "irem@uni.edu.tr");
        mvc.perform(get("/api/admin/students").param("search", text).with(user("facilities").roles("ADMIN")))
                .andExpect(jsonPath("$.total").value(1));
    }

    @Test
    void aStudentWithAForgottenPasswordKeepsReservationsAndDetails() throws Exception {
        MockHttpSession before = studentWithOwnPassword();
        service.changePhone(account().getUsername(), "0532 123 45 67");
        Room room = rooms.save(new Room("Reset Room", true));
        mvc.perform(post("/api/reservations").session(before).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"roomId\": %d, \"date\": \"%s\", \"start\": \"10:00\", \"end\": \"11:00\"}"
                        .formatted(room.getId(), LocalDate.now().plusDays(1)))).andExpect(status().isCreated());

        String temporary = service.resetPassword(account().getId()).orElseThrow().temporaryPassword();
        MockHttpSession session = signIn(NUMBER, temporary);
        mvc.perform(get("/").session(session)).andExpect(redirectedUrl("/password"));
        change(session, temporary, "another-horse").andExpect(status().isNoContent());

        mvc.perform(get("/api/reservations/mine").session(signIn(NUMBER, "another-horse")))
                .andExpect(jsonPath("$", hasSize(1))).andExpect(jsonPath("$[0].status").value("Confirmed"));
        Account after = account();
        assertEquals("Leyla Kaya", after.getFullName());
        assertEquals(EMAIL, after.getEmail());
        assertEquals("+905321234567", after.getPhone());
    }

    @Test
    void aDeactivatedStudentIsSignedOutUntilTheAccountIsActivated() throws Exception {
        MockHttpSession session = studentWithOwnPassword();
        MockHttpSession second = signIn(NUMBER, OWN);
        Long id = account().getId();

        office("/" + id + "/deactivate", "{}").andExpect(jsonPath("$.active").value(false));

        mvc.perform(get("/").session(session)).andExpect(redirectedUrl("/login"));
        mvc.perform(get("/api/rooms").session(second)).andExpect(status().isUnauthorized());
        mvc.perform(formLogin().user(NUMBER).password(OWN)).andExpect(unauthenticated());
        assertThrows(InvalidAccountException.class, () -> service.changePassword(NUMBER.toLowerCase(Locale.ROOT), OWN, "another-one"));

        office("/" + id + "/activate", "{}").andExpect(jsonPath("$.active").value(true));
        signIn(NUMBER, OWN);
    }

    @Test
    void aListCreatesAllAccountsOrNone() throws Exception {
        rejected(list("20210001, Ali Demir, ali@uni.edu.tr\\n\\n20210002; Ayşe Öz; ayse@gmail.com"),
                "Line 3: Enter an e-mail address of the university.");
        rejected(list("20210001, Ali Demir"), "Line 1: Write the number, the name and the e-mail address.");
        rejected(list(" \\n "), "The list is empty.");
        rejected(list("20210001, Ali Demir, ali@uni.edu.tr\\n".repeat(101)), "Add at most 100 students at once.");
        list("20210001, Ali Demir, ali@uni.edu.tr\\n20210001, Ayşe Öz, ayse@uni.edu.tr").andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Line 2: There is already an account with this student number."));
        assertEquals(0, accounts.count());

        list("20210001\\tAli Demir\\tali@uni.edu.tr\\n20210002;Ayşe Öz;ayse@uni.edu.tr").andExpect(status().isCreated())
                .andExpect(jsonPath("$", hasSize(2))).andExpect(jsonPath("$[1].fullName").value("Ayşe Öz"));
        assertEquals(2, accounts.count());
    }

    @Test
    void aNumberOrAddressHasOneAccount() {
        issue();

        assertThrows(AccountExistsException.class, () -> service.create("b2105.010024", "Murad Ali", "murad@uni.edu.tr"));
        assertThrows(AccountExistsException.class, () -> service.create("20210002", "Murad Ali", EMAIL.toUpperCase(Locale.ROOT)));
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "123", "abcdef", "2021 0001", "123456789012345678901"})
    void anInvalidNumberIsRejected(String number) {
        assertThrows(InvalidAccountException.class, () -> service.create(number, "Leyla Kaya", EMAIL));
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "L", "<b>Leyla</b>", "Leyla 2"})
    void anInvalidNameIsRejected(String name) {
        assertThrows(InvalidAccountException.class, () -> service.create(NUMBER, name, EMAIL));
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "leyla", "leyla@gmail.com", "leyla@edu.tr", "leyla@uni.edu.tr.example.com",
            "a@b@uni.edu.tr", "leyla k@uni.edu.tr", "@uni.edu.tr"})
    void anAddressThatIsNotOfAUniversityIsRejected(String email) {
        assertThrows(InvalidAccountException.class, () -> service.create(NUMBER, "Leyla Kaya", email));
    }

    @ParameterizedTest
    @CsvSource({"leyla@uni.edu.tr, true", "leyla@std.uni.edu.tr, true", "leyla@other.edu.tr, false",
            "leyla@fakeuni.edu.tr, false"})
    void aConfiguredDomainAcceptsOnlyThatUniversity(String email, boolean accepted) {
        AccountService strict = new AccountService(accounts, NoOpPasswordEncoder.getInstance(), "uni.edu.tr");

        if (accepted) {
            assertEquals(email, strict.create(NUMBER, "Leyla Kaya", email).email());
        } else {
            assertThrows(InvalidAccountException.class, () -> strict.create(NUMBER, "Leyla Kaya", email));
        }
    }

    @Test
    void theOfficeFindsAStudentByNumberNameOrAddress() throws Exception {
        issue();
        service.create("20210002", "Murad Ali", "murad@uni.edu.tr");

        for (String search : new String[] {"b2105", "KAYA", "leyla.kaya@"}) {
            mvc.perform(get("/api/admin/students").param("search", search).with(user("facilities").roles("ADMIN")))
                    .andExpect(jsonPath("$.total").value(1))
                    .andExpect(jsonPath("$.students[0].studentNumber").value(NUMBER));
        }
        mvc.perform(get("/api/admin/students").with(user("facilities").roles("ADMIN")))
                .andExpect(jsonPath("$.students", hasSize(2)));
    }

    @ParameterizedTest
    @CsvSource({"0532 123 45 67, +905321234567", "5321234567, +905321234567", "(0532) 123-45-67, +905321234567",
            "+994 50 123 45 67, +994501234567", "00994501234567, +994501234567"})
    void aStudentEntersAPhoneNumber(String phone, String stored) throws Exception {
        MockHttpSession session = studentWithOwnPassword();

        phone(session, phone).andExpect(jsonPath("$.phone").value(stored));
        phone(session, " ").andExpect(jsonPath("$.phone").isEmpty());
    }

    @ParameterizedTest
    @ValueSource(strings = {"12", "phone", "0212 123 45 67", "+0123456789", "+1234567890123456"})
    void anInvalidPhoneNumberIsRejected(String phone) throws Exception {
        rejected(phone(studentWithOwnPassword(), phone),
                "Enter a valid phone number, with the country code if it is not Turkish.");
    }

    @Test
    void theOfficeHasItsOwnPasswordOutsideTheDemo() throws Exception {
        mvc.perform(formLogin("/admin/login").user("facilities").password("office-password"))
                .andExpect(authenticated().withRoles("ADMIN"));
        mvc.perform(formLogin("/admin/login").user("facilities").password("campusdesk-demo")).andExpect(unauthenticated());
        mvc.perform(formLogin().user("20270001").password("campusdesk-demo")).andExpect(unauthenticated());
    }

    @Test
    void nobodyCanRegister() throws Exception {
        mvc.perform(post("/api/register").with(csrf())).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/admin/students").with(csrf()).with(user("aylin").roles("STUDENT"))
                .contentType(MediaType.APPLICATION_JSON).content("{}")).andExpect(status().isForbidden());
    }

    @Test
    void everyTemporaryPasswordIsDifferent() {
        assertNotEquals(issue().temporaryPassword(),
                service.create("20210002", "Murad Ali", "murad@uni.edu.tr").temporaryPassword());
    }

    private IssuedAccount issue() {
        return service.create(NUMBER, "Leyla Kaya", EMAIL);
    }

    private Account account() {
        return accounts.findByUsername(NUMBER.toLowerCase(Locale.ROOT)).orElseThrow();
    }

    private MockHttpSession studentWithOwnPassword() throws Exception {
        service.changePassword(NUMBER.toLowerCase(Locale.ROOT), issue().temporaryPassword(), OWN);
        return signIn(NUMBER, OWN);
    }

    private MockHttpSession signIn(String number, String password) throws Exception {
        return (MockHttpSession) mvc.perform(formLogin().user(number).password(password))
                .andExpect(authenticated().withRoles("STUDENT")).andReturn().getRequest().getSession(false);
    }

    private ResultActions change(MockHttpSession session, String current, String chosen) throws Exception {
        return mvc.perform(post("/api/account/password").session(session).with(csrf())
                .param("current", current).param("password", chosen));
    }

    private ResultActions phone(MockHttpSession session, String phone) throws Exception {
        return mvc.perform(post("/api/account/phone").session(session).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"phone\": \"" + phone + "\"}"));
    }

    private ResultActions list(String lines) throws Exception {
        return office("/import", "{\"list\": \"" + lines + "\"}");
    }

    private ResultActions office(String path, String body) throws Exception {
        return mvc.perform(post("/api/admin/students" + path).with(csrf()).with(user("facilities").roles("ADMIN"))
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private static void rejected(ResultActions answer, String message) throws Exception {
        answer.andExpect(status().isUnprocessableEntity()).andExpect(jsonPath("$.detail").value(message));
    }
}
