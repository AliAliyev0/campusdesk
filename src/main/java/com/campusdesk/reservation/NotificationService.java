package com.campusdesk.reservation;

import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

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
    private final Clock clock;

    public NotificationService(NotificationRepository notifications, ReservationRepository reservations, Clock clock) {
        this.notifications = notifications;
        this.reservations = reservations;
        this.clock = clock;
    }

    /** Tells the owner that an admin cancelled the reservation. It is saved together with the cancellation. */
    @Transactional
    public void cancelledByAdmin(Reservation reservation) {
        notifications.save(new Notification(reservation, Notification.Kind.Cancelled, LocalDateTime.now(clock)));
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
        return notifications.findByReservationStudentUsernameAndReadAtIsNullOrderByIdDesc(username).stream()
                .filter(notification -> notification.isRelevant(now)).map(UnreadNotification::from).toList();
    }

    /** Marks a notification as read and returns whether the student has such a notification. */
    @Transactional
    public boolean read(Long id, String username) {
        return notifications.findByIdAndReservationStudentUsername(id, username).map(notification -> {
            notification.read(LocalDateTime.now(clock));
            return true;
        }).orElse(false);
    }

    public record UnreadNotification(Long id, Notification.Kind kind, String roomName, LocalDate date,
            @JsonFormat(pattern = "HH:mm") LocalTime start, @JsonFormat(pattern = "HH:mm") LocalTime end,
            CancellationReason cancellationReason, String cancellationNote) {

        private static UnreadNotification from(Notification notification) {
            Reservation reservation = notification.getReservation();
            return new UnreadNotification(notification.getId(), notification.getKind(),
                    reservation.getRoom().getName(), reservation.getDate(), reservation.getStartTime(),
                    reservation.getEndTime(), reservation.getCancellationReason(), reservation.getCancellationNote());
        }
    }
}
