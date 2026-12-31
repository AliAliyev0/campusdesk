package com.campusdesk.reservation;

import java.security.Principal;
import java.util.List;

import com.campusdesk.reservation.NotificationService.UnreadNotification;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class NotificationController {

    private final NotificationService notifications;

    public NotificationController(NotificationService notifications) {
        this.notifications = notifications;
    }

    @GetMapping("/api/notifications")
    List<UnreadNotification> unread(Principal student) {
        return notifications.listUnread(student.getName());
    }

    @PostMapping("/api/notifications/{id}/read")
    ResponseEntity<Void> read(@PathVariable Long id, Principal student) {
        return notifications.read(id, student.getName()) ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }
}
