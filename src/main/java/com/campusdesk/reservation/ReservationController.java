package com.campusdesk.reservation;

import java.security.Principal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import com.campusdesk.reservation.ReservationCancellationService.ReservationDetails;
import com.campusdesk.reservation.rules.Actor;
import com.campusdesk.reservation.rules.NotOwnerException;
import com.campusdesk.reservation.rules.CancellationReason;
import com.campusdesk.reservation.rules.ReservationRuleViolation;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class ReservationController {

    private final RoomRepository rooms;
    private final ReservationBookingService booking;
    private final ReservationCancellationService cancellation;
    private final CheckInService checkIns;

    public ReservationController(RoomRepository rooms, ReservationBookingService booking,
            ReservationCancellationService cancellation, CheckInService checkIns) {
        this.rooms = rooms;
        this.booking = booking;
        this.cancellation = cancellation;
        this.checkIns = checkIns;
    }

    @PostMapping("/api/reservations")
    ResponseEntity<BookingResult> reserve(@RequestBody BookingRequest request, Principal student) {
        if (request.roomId() == null || request.date() == null || request.start() == null || request.end() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Room, date, start and end are required.");
        }
        if (request.start().getSecond() != 0 || request.start().getNano() != 0
                || request.end().getSecond() != 0 || request.end().getNano() != 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Start and end must use whole minutes.");
        }

        Room room = rooms.findById(request.roomId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Room not found."));
        Reservation saved = booking.reserve(room, student.getName(), request.date(), request.start(), request.end());
        BookingResult result = new BookingResult(saved.getId(), room.getId(), saved.getDate(),
                saved.getStartTime(), saved.getEndTime(), saved.getStatus());
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    @GetMapping("/api/reservations/mine")
    List<ReservationDetails> ownReservations(Principal student) {
        return cancellation.listOwnReservations(student.getName());
    }

    @GetMapping("/api/reservations/past")
    List<ReservationDetails> pastReservations(Principal student) {
        return cancellation.listPastReservations(student.getName());
    }

    @PostMapping("/api/reservations/{id}/cancel")
    ReservationDetails cancel(@PathVariable Long id, @RequestBody(required = false) CancellationRequest request,
            Authentication authentication) {
        boolean admin = authentication.getAuthorities().stream()
                .anyMatch(role -> role.getAuthority().equals("ROLE_ADMIN"));
        Actor actor = new Actor(authentication.getName(), admin);
        CancellationReason reason = request == null ? null : request.reason();
        String note = request == null ? null : request.note();
        return cancellation.cancel(id, actor, reason, note)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Reservation not found."));
    }

    @PostMapping("/api/reservations/{id}/check-in")
    ReservationDetails checkIn(@PathVariable Long id, Principal student) {
        return checkIns.checkIn(id, student.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Reservation not found."));
    }

    @ExceptionHandler(NotOwnerException.class)
    ProblemDetail notOwner(NotOwnerException exception) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.FORBIDDEN, exception.getMessage());
    }

    @ExceptionHandler(ReservationOverlapException.class)
    ProblemDetail overlap(ReservationOverlapException exception) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, exception.getMessage());
    }

    @ExceptionHandler(ReservationRuleViolation.class)
    ProblemDetail invalidBooking(ReservationRuleViolation exception) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.UNPROCESSABLE_ENTITY, exception.getMessage());
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ProblemDetail malformedBooking() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "The request contains an invalid value.");
    }

    @ExceptionHandler(ResponseStatusException.class)
    ProblemDetail invalidRequest(ResponseStatusException exception) {
        return exception.getBody();
    }

    record BookingRequest(Long roomId, LocalDate date, LocalTime start, LocalTime end) {
    }

    record CancellationRequest(CancellationReason reason, String note) {
    }

    record BookingResult(Long id, Long roomId, LocalDate date, LocalTime start, LocalTime end,
            ReservationStatus status) {
    }
}
