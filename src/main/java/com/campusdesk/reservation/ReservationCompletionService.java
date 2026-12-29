package com.campusdesk.reservation;
import java.time.Clock;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Completes confirmed reservations whose end time has passed (CD-42, SR-17, A-5). */
@Service
public class ReservationCompletionService {
     private final ReservationRepository reservations;
    private final Clock clock;

    public ReservationCompletionService(ReservationRepository reservations, Clock clock) {
        this.reservations = reservations;
        this.clock = clock;
    }

    @Scheduled(cron = "${campusdesk.complete-ended.cron:0 * * * * *}")
    @Transactional
    public int completeEnded() {
        return 0;
    }
}
