package com.campusdesk.reservation;

import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Objects;

import com.campusdesk.reservation.rules.CancellationReason;
import com.fasterxml.jackson.annotation.JsonFormat;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Tells students about cancelled and upcoming reservations (SR-23). */
@Service
public class NotificationService {

    /** How long before the start a student is reminded. */
    public static final Duration REMINDER = Duration.ofHours(2);

    private final NotificationRepository notifications;
    private final ReservationRepository reservations;
    private final RoomClosureRepository closures;
    private final Clock clock;

    public NotificationService(NotificationRepository notifications, ReservationRepository reservations,
            RoomClosureRepository closures, Clock clock) {
        this.notifications = notifications;
        this.reservations = reservations;
        this.closures = closures;
        this.clock = clock;
    }

    /** Tells the owner that an admin cancelled the reservation. It is saved together with the cancellation. */
    @Transactional
    public void cancelledByAdmin(Reservation reservation) {
        notifications.save(new Notification(reservation, Notification.Kind.Cancelled, LocalDateTime.now(clock)));
    }

    /**
     * Tells the owner that the room was closed. It is saved together with the closure. An unread message from an earlier
     * closing is shown again, so there is no second one.
     */
    @Transactional
    public void roomClosed(Reservation reservation) {
        if (!notifications.existsByReservationAndKindAndReadAtIsNull(reservation, Notification.Kind.RoomClosed)) {
            notifications.save(new Notification(reservation, Notification.Kind.RoomClosed, LocalDateTime.now(clock)));
        }
    }

    /** Tells a waiting student that the time is free. */
    @Transactional
    public void timeFree(WaitingEntry entry) {
        notifications.save(new Notification(entry, LocalDateTime.now(clock)));
    }

    /** Takes back that the time is free. */
    @Transactional
    public void withdraw(WaitingEntry entry) {
        notifications.deleteAll(notifications.findByWaitingEntry(entry));
    }

    /**
     * Creates the reminders that are due and returns how many there were. Reminders that were not created in time, for
     * example while the application was down, are made up for until the reservation starts.
     */
    @Scheduled(cron = "${campusdesk.remind.cron:10 * * * * *}")
    @Transactional
    public int remind() {
        LocalDateTime now = LocalDateTime.now(clock);
        List<Reservation> due = reservations.findToRemind(now, now.toLocalDate(), now.toLocalTime());
        due.forEach(reservation -> {
            reservation.remindAt(null);
            notifications.save(new Notification(reservation, Notification.Kind.Reminder, now));
        });
        return due.size();
    }

    /** The unread notifications of a student, newest first. */
    @Transactional(readOnly = true)
    public List<UnreadNotification> listUnread(String username) {
        LocalDateTime now = LocalDateTime.now(clock);
        return notifications.findUnread(username).stream()
                .filter(notification -> notification.isRelevant(now)).map(this::describe)
                .filter(Objects::nonNull).toList();
    }

    /** Returns null for the news of a closed room that takes reservations again. */
    private UnreadNotification describe(Notification notification) {
        if (notification.getKind() == Notification.Kind.TimeFree) {
            return UnreadNotification.of(notification.getId(), notification.getWaitingEntry());
        }
        if (notification.getKind() != Notification.Kind.RoomClosed) {
            return UnreadNotification.of(notification, null);
        }
        Reservation reservation = notification.getReservation();
        Room room = reservation.getRoom();
        String reason = closures.findApplying(room.getId(), reservation.getDate()).stream()
                .findFirst().map(RoomClosure::getReason).orElse(null);
        return room.isOpen() && reason == null ? null : UnreadNotification.of(notification, reason);
    }

    /** Marks a notification as read and returns whether the student has such a notification. */
    @Transactional
    public boolean read(Long id, String username) {
        return notifications.findOwn(id, username).map(notification -> {
            notification.read(LocalDateTime.now(clock));
            return true;
        }).orElse(false);
    }

    public record UnreadNotification(Long id, Notification.Kind kind, Long roomId, String roomName, Integer seat,
            boolean seats, LocalDate date,
            @JsonFormat(pattern = "HH:mm") LocalTime start, @JsonFormat(pattern = "HH:mm") LocalTime end,
            CancellationReason cancellationReason, String cancellationNote, String closedReason) {

        private static UnreadNotification of(Long id, WaitingEntry entry) {
            return new UnreadNotification(id, Notification.Kind.TimeFree, entry.getRoom().getId(),
                    entry.getRoom().getName(), null, entry.getRoom().hasSeats(), entry.getDate(), entry.getStartTime(), entry.getEndTime(), null, null,
                    null);
        }

        private static UnreadNotification of(Notification notification, String closedReason) {
            Reservation reservation = notification.getReservation();
            return new UnreadNotification(notification.getId(), notification.getKind(),
                    reservation.getRoom().getId(), reservation.getRoom().getName(), reservation.getSeat(),
                    reservation.getRoom().hasSeats(), reservation.getDate(), reservation.getStartTime(),
                    reservation.getEndTime(), reservation.getCancellationReason(), reservation.getCancellationNote(),
                    closedReason);
        }
    }
}
