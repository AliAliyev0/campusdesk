package com.campusdesk.security;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Stops guessing: after {@link #LIMIT} wrong passwords in a row, a username cannot sign in for {@link #PAUSE}. Names
 * without an account are counted too, so that the answer does not show which ones exist.
 */
class SignInAttempts {

    static final int LIMIT = 10;
    static final Duration PAUSE = Duration.ofMinutes(5);
    /** The oldest names are forgotten, so that invented ones cannot fill the memory. */
    private static final int MAX_NAMES = 10_000;

    private final Clock clock;
    private final Map<String, Failures> failures = new LinkedHashMap<>() {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, Failures> eldest) {
            return size() > MAX_NAMES;
        }
    };

    SignInAttempts(Clock clock) {
        this.clock = clock;
    }

    synchronized boolean arePaused(String username) {
        Failures found = failures.get(username);
        return found != null && found.count() >= LIMIT && clock.instant().isBefore(found.last().plus(PAUSE));
    }

    synchronized void failed(String username) {
        Instant now = clock.instant();
        Failures before = failures.remove(username);
        boolean goesOn = before != null && now.isBefore(before.last().plus(PAUSE));
        failures.put(username, new Failures(goesOn ? before.count() + 1 : 1, now));
    }

    synchronized void succeeded(String username) {
        failures.remove(username);
    }

    private record Failures(int count, Instant last) {
    }
}
