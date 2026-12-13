package com.campusdesk;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

/** Deliberately failing test: shows that CI blocks the merge (CD-8). Never merge. */
class CiFailureDemoTest {

    @Test
    void deliberatelyFails() {
        assertEquals(1, 2, "deliberate failure to show that CI blocks the merge");
    }
}
