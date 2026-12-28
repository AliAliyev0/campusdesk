package com.campusdesk.admin;

import java.time.LocalDate;
import java.util.List;

import com.campusdesk.admin.AdminService.AdminReservation;
import com.campusdesk.admin.AdminService.RoomState;
import com.campusdesk.reservation.ReservationStatus;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Functions of the facilities office. SecurityConfiguration allows /api/admin/** for ADMIN only (SR-15). */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService admin;

    public AdminController(AdminService admin) {
        this.admin = admin;
    }

    @GetMapping("/reservations")
    List<AdminReservation> reservations(
            @RequestParam(required = false) Long roomId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) ReservationStatus status) {
        return admin.listReservations(roomId, date, status);
    }

    @PostMapping("/rooms/{id}/close")
    ResponseEntity<RoomState> close(@PathVariable Long id) {
        return ResponseEntity.of(admin.setRoomOpen(id, false));
    }

    @PostMapping("/rooms/{id}/reopen")
    ResponseEntity<RoomState> reopen(@PathVariable Long id) {
        return ResponseEntity.of(admin.setRoomOpen(id, true));
    }
}
