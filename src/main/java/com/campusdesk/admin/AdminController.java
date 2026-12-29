package com.campusdesk.admin;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

import com.campusdesk.admin.AdminService.AdminReservation;
import com.campusdesk.admin.AdminService.RoomState;
import com.campusdesk.admin.ClosingEffectService.Effect;
import com.campusdesk.admin.UsageStatisticsService.Usage;
import com.campusdesk.reservation.ReservationStatus;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/** Functions of the facilities office. SecurityConfiguration allows /api/admin/** for ADMIN only (SR-15). */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private static final int MAX_DAYS = 366;

    private final AdminService admin;
    private final UsageStatisticsService statistics;
    private final ClosingEffectService effect;

    public AdminController(AdminService admin, UsageStatisticsService statistics, ClosingEffectService effect) {
        this.admin = admin;
        this.statistics = statistics;
        this.effect = effect;
    }

    @GetMapping("/reservations")
    List<AdminReservation> reservations(
            @RequestParam(required = false) Long roomId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) ReservationStatus status) {
        return admin.listReservations(roomId, date, from, to, status);
    }

    @PostMapping("/rooms/{id}/close")
    ResponseEntity<RoomState> close(@PathVariable Long id) {
        return ResponseEntity.of(admin.setRoomOpen(id, false));
    }

    @PostMapping("/rooms/{id}/reopen")
    ResponseEntity<RoomState> reopen(@PathVariable Long id) {
        return ResponseEntity.of(admin.setRoomOpen(id, true));
    }

    /** How many upcoming reservations closing a room, or all rooms, would affect (SR-24). */
    @GetMapping("/affected")
    Effect affected(@RequestParam(required = false) Long roomId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return effect.calculate(roomId, from, to);
    }

    @GetMapping("/usage")
    Usage usage(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        if (to.isBefore(from)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The last day must not be before the first day.");
        }
        if (ChronoUnit.DAYS.between(from, to) >= MAX_DAYS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Choose a period of at most " + MAX_DAYS + " days.");
        }
        return statistics.calculate(from, to);
    }

    @ExceptionHandler(ResponseStatusException.class)
    ProblemDetail invalidRequest(ResponseStatusException exception) {
        return exception.getBody();
    }
}
