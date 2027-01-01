package com.campusdesk.reservation;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import com.campusdesk.reservation.rules.Actor;
import com.campusdesk.reservation.rules.CancellationReason;
import com.campusdesk.reservation.rules.CancellationReasonRule;
import com.campusdesk.reservation.rules.CancellationRule;
import com.campusdesk.reservation.rules.CheckInRule;
import com.campusdesk.reservation.rules.ReservationRuleViolation;
import com.fasterxml.jackson.annotation.JsonFormat;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReservationCancellationService {

    private final ReservationRepository reservations;
    private final CancellationRule rule;
    private final CancellationReasonRule reasonRule;
    private final NotificationService notifications;
    private final RoomRepository rooms;
    private final WaitingListService waitingList;
    private final Clock clock;

    public ReservationCancellationService(ReservationRepository reservations, CancellationRule rule,
            CancellationReasonRule reasonRule, NotificationService notifications,
            RoomRepository rooms, WaitingListService waitingList, Clock clock) {
        this.reservations = reservations;
        this.rule = rule;
        this.reasonRule = reasonRule;
        this.notifications = notifications;
        this.rooms = rooms;
        this.waitingList = waitingList;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<ReservationDetails> listOwnReservations(String username) {
        return reservations.findByStudentUsernameOrderByDateAscStartTimeAscIdAsc(username)
                .stream().map(ReservationDetails::from).toList();
    }

    /** The student's reservations that are cancelled or whose end time has passed, newest first (SR-28). */
    @Transactional(readOnly = true)
    public List<ReservationDetails> listPastReservations(String username) {
        LocalDateTime now = LocalDateTime.now(clock);
        return reservations.findByStudentUsernameOrderByDateAscStartTimeAscIdAsc(username).reversed().stream()
                .filter(reservation -> reservation.getStatus() == ReservationStatus.Cancelled
                        || !reservation.isUpcoming(now))
                .map(ReservationDetails::from).toList();
    }

    /**
     * Cancels a reservation. The reason and note are for an admin; for a student they are ignored. It
     * locks the room first, like a booking, because waiting students are told about the free time.
     */
    @Transactional
    public Optional<ReservationDetails> cancel(Long reservationId, Actor actor, CancellationReason reason,
            String note) {
        reservations.findRoomId(reservationId).ifPresent(rooms::findForBookingById);
        return reservations.findForChangeById(reservationId).map(reservation -> {
            rule.check(actor, reservation.getStudentUsername(),
                    LocalDateTime.of(reservation.getDate(), reservation.getStartTime()), LocalDateTime.now(clock));
            if (reservation.getStatus() != ReservationStatus.Confirmed) {
                throw new ReservationRuleViolation("Only confirmed reservations can be cancelled.");
            }
            reasonRule.check(actor, reason, note);

            if (actor.admin()) {
                reservation.cancelByAdmin(reason, note);
                notifications.cancelledByAdmin(reservation);
            } else {
                reservation.transitionTo(ReservationStatus.Cancelled);
            }
            waitingList.update(reservation.getRoom());
            return ReservationDetails.from(reservation);
        });
    }

    public record ReservationDetails(Long id, Long roomId, String roomName, Integer seat, LocalDate date,
            @JsonFormat(pattern = "HH:mm") LocalTime start, @JsonFormat(pattern = "HH:mm") LocalTime end,
            ReservationStatus status, CancellationReason cancellationReason, String cancellationNote,
            @JsonFormat(pattern = "HH:mm") LocalTime checkInFrom, @JsonFormat(pattern = "HH:mm") LocalTime checkInUntil,
            @JsonFormat(pattern = "HH:mm") LocalDateTime checkedInAt, boolean missed) {

        static ReservationDetails from(Reservation reservation) {
            Room room = reservation.getRoom();
            return new ReservationDetails(reservation.getId(), room.getId(), room.getName(), reservation.getSeat(),
                    reservation.getDate(),
                    reservation.getStartTime(), reservation.getEndTime(), reservation.getStatus(),
                    reservation.getCancellationReason(), reservation.getCancellationNote(),
                    reservation.getStartTime().minus(CheckInRule.PERIOD),
                    CheckInRule.closes(LocalDateTime.of(reservation.getDate(), reservation.getStartTime()),
                            LocalDateTime.of(reservation.getDate(), reservation.getEndTime())).toLocalTime(),
                    reservation.getCheckedInAt(), reservation.isMissed());
        }
    }
}
