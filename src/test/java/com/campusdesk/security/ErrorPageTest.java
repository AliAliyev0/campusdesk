package com.campusdesk.security;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse;
import java.net.http.HttpResponse.BodyHandlers;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** What a visitor sees when a request fails. It needs a real server, because error pages are a second dispatch. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "spring.datasource.url=jdbc:h2:mem:campusdesk-error-page")
@ActiveProfiles({"test", "availability-demo"})
class ErrorPageTest {

    @LocalServerPort
    private int port;

    @Test
    void anOutdatedSignInFormReturnsToThePageWithAnExplanation() throws Exception {
        HttpResponse<String> response = submit("/login", "text/html");

        assertEquals(302, response.statusCode());
        URI location = URI.create(response.headers().firstValue("Location").orElseThrow());
        assertEquals("/login?expired", location.getPath() + "?" + location.getQuery());
        assertTrue(send(HttpRequest.newBuilder(uri("/login?expired")).build()).body()
                .contains("This page was open for too long. Please sign in again."));
    }

    @Test
    void aFailedPageRequestShowsAReadablePage() throws Exception {
        HttpResponse<String> response = submit("/admin", "text/html");

        assertEquals(403, response.statusCode());
        assertTrue(response.body().contains("This page is not available"));
        assertFalse(response.body().contains("Whitelabel"));
    }

    @Test
    void aFailedApiRequestStaysJson() throws Exception {
        HttpResponse<String> response = submit("/api/reservations", "application/json");

        assertEquals(403, response.statusCode());
        assertTrue(response.headers().firstValue("Content-Type").orElseThrow().startsWith("application/json"));
    }

    /** Sends a form without a valid CSRF token, as an old page does after the session has ended. */
    private HttpResponse<String> submit(String path, String accept) throws Exception {
        return send(HttpRequest.newBuilder(uri(path)).header("Accept", accept)
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(BodyPublishers.ofString("username=aylin&password=any&_csrf=outdated")).build());
    }

    private URI uri(String path) {
        return URI.create("http://localhost:" + port + path);
    }

    private static HttpResponse<String> send(HttpRequest request) throws Exception {
        return HttpClient.newHttpClient().send(request, BodyHandlers.ofString());
    }
}
