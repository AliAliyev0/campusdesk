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
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

/** The campus view has no build step, so nothing else notices a file that is missing or not public. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "spring.datasource.url=jdbc:h2:mem:campusdesk-campus-files")
@AutoConfigureMockMvc
@ActiveProfiles({"test", "availability-demo"})
class CampusFilesTest {

    private static final String LIBRARY = "/vendor/three/three.module.min.js";
    private static final Pattern COMMENT = Pattern.compile("(?s)/\\*.*?\\*/|(?m)^\\s*//.*$");
    private static final Pattern IMPORT = Pattern.compile("\\b(?:from|import)\\s*\\(?\\s*[\"']([\\w@./-]+)[\"']");
    private static final Pattern FILE = Pattern.compile("[\"'`(](/[\\w./-]+\\.[a-z0-9]+)[\"'`)?#]");
    private static final Pattern IMPORT_MAP = Pattern.compile("(?s)<script type=\"importmap\">(.*?)</script>");
    private static final Pattern MAPPED_NAME = Pattern.compile("\"([^\"]+)\"\\s*:\\s*\"([^\"]+)\"");

    @Autowired
    private MockMvc mvc;

    @LocalServerPort
    private int port;

    @Test
    void everyFileOfTheCampusViewExistsAndCanBeOpened() throws Exception {
        Deque<String> open = new ArrayDeque<>(List.of("/index.html"));
        for (Resource script : new PathMatchingResourcePatternResolver().getResources("classpath:static/campus/*.js")) {
            open.add("/campus/" + script.getFilename());
        }
        Set<String> seen = new LinkedHashSet<>(open);
        List<String> problems = new ArrayList<>();

        while (!open.isEmpty()) {
            String path = open.remove();
            if (!new ClassPathResource("static" + path).exists()) {
                problems.add(path + " does not exist");
                continue;
            }
            int status = mvc.perform(request(path)).andReturn().getResponse().getStatus();
            if (status != 200) {
                problems.add(path + " answers with " + status);
            }
            if (belongsToTheCampus(path)) {
                references(path).stream().filter(seen::add).forEach(open::add);
            }
        }

        assertEquals(List.of(), problems);
        assertTrue(seen.containsAll(List.of("/campus/campus.css", "/common.js", LIBRARY,
                "/vendor/three/three.core.min.js", "/fonts/instrument-sans-latin.woff2")), "Not found: " + seen);
    }

    @Test
    void theLibraryIsSentCompressed() throws Exception {
        HttpResponse<Void> response = send(HttpRequest.newBuilder(uri(LIBRARY)).header("Accept-Encoding", "gzip"));

        assertEquals("gzip", response.headers().firstValue("Content-Encoding").orElse("not compressed"));
    }

    @Test
    void anUnchangedFileIsNotSentAgain() throws Exception {
        HttpResponse<Void> first = send(HttpRequest.newBuilder(uri(LIBRARY)));
        assertEquals("no-cache", first.headers().firstValue("Cache-Control").orElseThrow());

        String modified = first.headers().firstValue("Last-Modified").orElseThrow();
        assertEquals(304, send(HttpRequest.newBuilder(uri(LIBRARY)).header("If-Modified-Since", modified)).statusCode());
    }

    /** Other pages may need an account. Everything that the campus view loads itself must open without one. */
    private static MockHttpServletRequestBuilder request(String path) {
        MockHttpServletRequestBuilder request = get(path);
        return path.endsWith(".html") && !path.equals("/index.html")
                ? request.with(user("anyone").roles("STUDENT", "ADMIN")) : request;
    }

    private static boolean belongsToTheCampus(String path) {
        return path.equals("/index.html") || path.endsWith(".js") || path.endsWith(".css");
    }

    private static List<String> references(String path) throws IOException {
        String text = read(path);
        List<String> found = new ArrayList<>();
        if (path.endsWith(".js")) {
            text = COMMENT.matcher(text).replaceAll("");
            for (Matcher imported = IMPORT.matcher(text); imported.find();) {
                found.add(resolve(path, imported.group(1)));
            }
        }
        for (Matcher file = FILE.matcher(text); file.find();) {
            found.add(file.group(1));
        }
        return found;
    }

    /** Finds the file of an import as the browser does: by its path, or by its name in the import map. */
    private static String resolve(String path, String name) throws IOException {
        if (name.startsWith("/") || name.startsWith("./") || name.startsWith("../")) {
            return URI.create(path).resolve(name).getPath();
        }
        Matcher map = IMPORT_MAP.matcher(read("/index.html"));
        if (map.find()) {
            for (Matcher entry = MAPPED_NAME.matcher(map.group(1)); entry.find();) {
                if (entry.group(1).equals(name)) {
                    return entry.group(2);
                }
            }
        }
        return "/" + name + " (imported by " + path + ", not in the import map)";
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
