package com.campusdesk.reservation;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import com.campusdesk.reservation.ReservationCancellationService.ReservationDetails;
import com.campusdesk.reservation.rules.CheckInRule;
import com.campusdesk.reservation.rules.ReservationRuleViolation;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Check-in of students, and release of the rooms of students who did not come (SR-21). */
@Service
public class CheckInService {

    private final ReservationRepository reservations;
    private final CheckInRule rule;
    private final RoomRepository rooms;
    private final WaitingListService waitingList;
    private final Clock clock;

    public CheckInService(ReservationRepository reservations, CheckInRule rule, RoomRepository rooms,
            WaitingListService waitingList, Clock clock) {
        this.reservations = reservations;
        this.rule = rule;
        this.rooms = rooms;
        this.waitingList = waitingList;
        this.clock = clock;
    }

    @Transactional
    public Optional<ReservationDetails> checkIn(Long reservationId, String username) {
        return reservations.findForChangeById(reservationId).map(reservation -> {
            LocalDateTime now = LocalDateTime.now(clock);
            rule.check(username, reservation.getStudentUsername(),
                    LocalDateTime.of(reservation.getDate(), reservation.getStartTime()),
                    LocalDateTime.of(reservation.getDate(), reservation.getEndTime()), now);
            if (reservation.getStatus() != ReservationStatus.Confirmed) {
                throw new ReservationRuleViolation("Only confirmed reservations can be checked in to.");
            }
            if (reservation.getCheckedInAt() != null) {
                throw new ReservationRuleViolation("You have already checked in");
            }
            reservation.checkIn(now);
            return ReservationDetails.from(reservation);
        });
    }

    /**
     * Cancels the running reservations nobody checked in to and returns how many there were. Reservations that have
     * already ended are left alone: there is no room to free. It locks the rows, so a check-in at the same moment is
     * either seen here or rejected afterwards. The rooms are locked first, like in a booking.
     */
    @Scheduled(cron = "${campusdesk.release-missed.cron:5 * * * * *}")
    @Transactional
    public int releaseMissed() {
        LocalDateTime now = LocalDateTime.now(clock);
        LocalDate today = now.toLocalDate();
        LocalDateTime latestStart = now.minus(CheckInRule.PERIOD);
        if (!latestStart.toLocalDate().equals(today)) {
            return 0;
        }
        reservations.findBookedRoomIds(today).forEach(rooms::findForBookingById);
        List<Reservation> missed = reservations.findRunningWithoutCheckIn(
                today, latestStart.toLocalTime(), now.toLocalTime());
        missed.forEach(reservation -> reservation.miss(now));
        missed.stream().map(Reservation::getRoom).distinct().forEach(waitingList::update);
        return missed.size();
    }
}
