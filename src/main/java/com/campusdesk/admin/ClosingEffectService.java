package com.campusdesk.admin;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import com.campusdesk.reservation.NotificationService;
import com.campusdesk.reservation.Reservation;
import com.campusdesk.reservation.ReservationRepository;
import com.campusdesk.reservation.ReservationStatus;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** What closing a room means for the reservations that already exist: they are kept and their owners told (SR-24). */
@Service
public class ClosingEffectService {

    private static final LocalDate LATEST = LocalDate.of(9999, 12, 31);

    private final ReservationRepository reservations;
    private final NotificationService notifications;
    private final Clock clock;

    public ClosingEffectService(ReservationRepository reservations, NotificationService notifications, Clock clock) {
        this.reservations = reservations;
        this.notifications = notifications;
        this.clock = clock;
    }

    /** Counts the upcoming reservations in a room, or in all rooms, on the given days. A missing limit is no limit. */
    @Transactional(readOnly = true)
    public Effect calculate(Long roomId, LocalDate from, LocalDate to) {
        List<Reservation> affected = findUpcoming(roomId, from, to);
        return new Effect(affected.size(),
                affected.stream().map(Reservation::getStudentUsername).distinct().count());
    }

    /** Tells the owners of these reservations that the room is closed. */
    @Transactional
    public void inform(Long roomId, LocalDate from, LocalDate to) {
        findUpcoming(roomId, from, to).forEach(notifications::roomClosed);
    }

    private List<Reservation> findUpcoming(Long roomId, LocalDate from, LocalDate to) {
        LocalDateTime now = LocalDateTime.now(clock);
        LocalDate today = now.toLocalDate();
        LocalDate first = from == null || from.isBefore(today) ? today : from;
        return reservations.findByStatusAndDateBetweenOrderById(ReservationStatus.Confirmed, first,
                        to == null ? LATEST : to).stream()
                .filter(reservation -> roomId == null || roomId.equals(reservation.getRoom().getId()))
                .filter(reservation -> reservation.isUpcoming(now)).toList();
    }

    public record Effect(long reservations, long students) {
    }
}
