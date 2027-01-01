package com.campusdesk.security;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.Base64;
import java.util.Locale;
import java.util.UUID;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.web.util.WebUtils;

/**
 * Remembers in a signed cookie that a browser has signed in to an account before. Its wrong passwords are counted apart
 * from those of all other browsers, so a stranger cannot keep the owner out. The cookie does not replace the password.
 *
 * <p>The network address is not used: behind Docker or a campus network, many people share one. The key is new after each
 * start, like the counts of {@link SignInAttempts}.
 */
class KnownBrowsers {

    private static final String COOKIE = "CAMPUSDESK_BROWSER";
    private static final Duration KEPT = Duration.ofDays(180);

    private final String loginPage;
    private final SecretKeySpec key;

    KnownBrowsers(String loginPage) {
        this.loginPage = loginPage;
        byte[] secret = new byte[32];
        new SecureRandom().nextBytes(secret);
        this.key = new SecretKeySpec(secret, "HmacSHA256");
    }

    /** One name for all spellings of a username that open the same account. */
    static String account(String username) {
        return username.strip().toLowerCase(Locale.ROOT);
    }

    /** The mark of this browser for the account, or an empty text when it has none. */
    String markOf(HttpServletRequest request, String username) {
        Cookie cookie = WebUtils.getCookie(request, COOKIE);
        if (cookie == null) {
            return "";
        }
        int dot = cookie.getValue().indexOf('.');
        if (dot < 0) {
            return "";
        }
        String id = cookie.getValue().substring(0, dot);
        byte[] found = cookie.getValue().substring(dot + 1).getBytes(StandardCharsets.UTF_8);
        byte[] expected = sign(id, username).getBytes(StandardCharsets.UTF_8);
        return MessageDigest.isEqual(expected, found) ? id : "";
    }

    void remember(HttpServletRequest request, HttpServletResponse response, String username) {
        String id = markOf(request, username);
        if (id.isEmpty()) {
            id = UUID.randomUUID().toString();
        }
        Cookie cookie = new Cookie(COOKIE, id + "." + sign(id, username));
        cookie.setPath(loginPage);
        cookie.setHttpOnly(true);
        cookie.setSecure(request.isSecure());
        cookie.setAttribute("SameSite", "Lax");
        cookie.setMaxAge((int) KEPT.toSeconds());
        response.addCookie(cookie);
    }

    private String sign(String id, String username) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(key);
            byte[] signature = mac.doFinal((id + "\n" + account(username)).getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(signature);
        } catch (GeneralSecurityException impossible) {
            throw new IllegalStateException(impossible);
        }
    }
}
