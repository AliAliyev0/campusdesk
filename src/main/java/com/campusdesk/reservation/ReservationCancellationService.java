package com.campusdesk.reservation;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import com.campusdesk.reservation.rules.Actor;
import com.campusdesk.reservation.rules.CancellationRule;
import com.campusdesk.reservation.rules.ReservationRuleViolation;
import com.fasterxml.jackson.annotation.JsonFormat;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReservationCancellationService {

    private final ReservationRepository reservations;
    private final CancellationRule rule;

    public ReservationCancellationService(ReservationRepository reservations, CancellationRule rule) {
        this.reservations = reservations;
        this.rule = rule;
    }

    @Transactional(readOnly = true)
    public List<ReservationDetails> listOwnReservations(String username) {
        return reservations.findByStudentUsernameOrderByDateAscStartTimeAscIdAsc(username)
                .stream().map(ReservationDetails::from).toList();
    }

    @Transactional
    public Optional<ReservationDetails> cancel(Long reservationId, Actor actor) {
        return reservations.findForCancellationById(reservationId).map(reservation -> {
            rule.check(actor, reservation.getStudentUsername(),
                    LocalDateTime.of(reservation.getDate(), reservation.getStartTime()), LocalDateTime.now());
            if (reservation.getStatus() != ReservationStatus.Confirmed) {
                throw new ReservationRuleViolation("Only confirmed reservations can be cancelled.");
            }

            reservation.transitionTo(ReservationStatus.Cancelled);
            return ReservationDetails.from(reservation);
        });
    }

    public record ReservationDetails(Long id, Long roomId, String roomName, LocalDate date,
            @JsonFormat(pattern = "HH:mm") LocalTime start, @JsonFormat(pattern = "HH:mm") LocalTime end,
            ReservationStatus status) {

        private static ReservationDetails from(Reservation reservation) {
            Room room = reservation.getRoom();
            return new ReservationDetails(reservation.getId(), room.getId(), room.getName(), reservation.getDate(),
                    reservation.getStartTime(), reservation.getEndTime(), reservation.getStatus());
        }
    }
}
