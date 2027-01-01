package com.campusdesk.security;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpResponse.BodyHandlers;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.io.ClassPathResource;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

/** The pages have no build step, so nothing else notices a file that is missing or not public. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "spring.datasource.url=jdbc:h2:mem:campusdesk-page-files")
@AutoConfigureMockMvc
@ActiveProfiles({"test", "availability-demo"})
class PageFilesTest {

    private static final List<String> PAGES = List.of("/index.html", "/history.html", "/profile.html",
            "/admin/index.html", "/admin/reservations.html", "/admin/rooms.html", "/admin/students.html", "/admin/usage.html");
    private static final String SCRIPT = "/language.js";
    private static final Pattern COMMENT = Pattern.compile("(?s)/\\*.*?\\*/|(?m)^\\s*//.*$");
    private static final Pattern IMPORT = Pattern.compile("\\b(?:from|import)\\s*\\(?\\s*[\"']([\\w@./-]+)[\"']");
    private static final Pattern FILE = Pattern.compile("[\"'`(](/[\\w./-]+\\.[a-z0-9]+)[\"'`)?#]");

    @Autowired
    private MockMvc mvc;

    @LocalServerPort
    private int port;

    @Test
    void everyFileOfThePagesExistsAndCanBeOpened() throws Exception {
        Deque<String> open = new ArrayDeque<>(PAGES);
        Set<String> seen = new LinkedHashSet<>(open);
        List<String> problems = new ArrayList<>();

        while (!open.isEmpty()) {
            String path = open.remove();
            if (!new ClassPathResource("static" + path).exists()) {
                problems.add(path + " does not exist");
                continue;
            }
            int status = mvc.perform(get(path).with(user("anyone").roles("STUDENT", "ADMIN"))).andReturn().getResponse().getStatus();
            if (status != 200) {
                problems.add(path + " answers with " + status);
            }
            if (path.matches(".*\\.(html|js|css)")) {
                references(path).stream().filter(seen::add).forEach(open::add);
            }
        }

        assertEquals(List.of(), problems);
        assertTrue(seen.containsAll(List.of("/app.css", "/common.js", "/language.js", "/theme.js", "/rooms.js",
                "/fonts/instrument-sans-latin.woff2")), "Not found: " + seen);
    }

    @Test
    void aScriptIsSentCompressed() throws Exception {
        HttpResponse<Void> response = send(HttpRequest.newBuilder(uri(SCRIPT)).header("Accept-Encoding", "gzip"));

        assertEquals("gzip", response.headers().firstValue("Content-Encoding").orElse("not compressed"));
    }

    @Test
    void anUnchangedFileIsNotSentAgain() throws Exception {
        HttpResponse<Void> first = send(HttpRequest.newBuilder(uri(SCRIPT)));
        assertEquals("no-cache", first.headers().firstValue("Cache-Control").orElseThrow());

        String modified = first.headers().firstValue("Last-Modified").orElseThrow();
        assertEquals(304, send(HttpRequest.newBuilder(uri(SCRIPT)).header("If-Modified-Since", modified)).statusCode());
    }

    private static List<String> references(String path) throws IOException {
        String text = read(path);
        List<String> found = new ArrayList<>();
        if (path.endsWith(".js")) {
            text = COMMENT.matcher(text).replaceAll("");
            for (Matcher imported = IMPORT.matcher(text); imported.find();) {
                found.add(URI.create(path).resolve(imported.group(1)).getPath());
            }
        }
        for (Matcher file = FILE.matcher(text); file.find();) {
            found.add(file.group(1));
        }
        return found;
    }

    private static String read(String path) throws IOException {
        return new ClassPathResource("static" + path).getContentAsString(StandardCharsets.UTF_8);
    }

    private URI uri(String path) {
        return URI.create("http://localhost:" + port + path);
    }

    private static HttpResponse<Void> send(HttpRequest.Builder request) throws Exception {
        return HttpClient.newHttpClient().send(request.build(), BodyHandlers.discarding());
    }
}
