package com.campusdesk.security;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Stops guessing: after {@link #LIMIT} wrong passwords in a row, a username cannot sign in for {@link #PAUSE}. Each
 * browser that has signed in to the account before has its own count ({@link KnownBrowsers}); all others share one. Names
 * without an account are counted too, so that the answer does not show which ones exist.
 */
class SignInAttempts {

    static final int LIMIT = 10;
    static final Duration PAUSE = Duration.ofMinutes(5);
    /** The oldest names are forgotten, so that invented ones cannot fill the memory. */
    private static final int MAX_NAMES = 10_000;

    private final Clock clock;
    private final Map<Source, Failures> failures = new LinkedHashMap<>() {
        @Override
        protected boolean removeEldestEntry(Map.Entry<Source, Failures> eldest) {
            return size() > MAX_NAMES;
        }
    };

    SignInAttempts(Clock clock) {
        this.clock = clock;
    }

    synchronized boolean arePaused(Source source) {
        Failures found = failures.get(source);
        return found != null && found.count() >= LIMIT && clock.instant().isBefore(found.last().plus(PAUSE));
    }

    synchronized void failed(Source source) {
        Instant now = clock.instant();
        Failures before = failures.remove(source);
        boolean goesOn = before != null && now.isBefore(before.last().plus(PAUSE));
        failures.put(source, new Failures(goesOn ? before.count() + 1 : 1, now));
    }

    synchronized void succeeded(Source source) {
        failures.remove(source);
    }

    /** Who tries: the username, and the mark of a known browser or an empty text. */
    record Source(String username, String browser) {
    }

    private record Failures(int count, Instant last) {
    }
}
