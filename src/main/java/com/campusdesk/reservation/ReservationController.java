package com.campusdesk.reservation;

import java.security.Principal;
import java.time.LocalDate;
import java.time.LocalTime;

import com.campusdesk.reservation.rules.ReservationRuleViolation;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class ReservationController {

    private final RoomRepository rooms;
    private final ReservationBookingService booking;

    public ReservationController(RoomRepository rooms, ReservationBookingService booking) {
        this.rooms = rooms;
        this.booking = booking;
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
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Enter a valid room, date and time.");
    }

    @ExceptionHandler(ResponseStatusException.class)
    ProblemDetail invalidRequest(ResponseStatusException exception) {
        return exception.getBody();
    }

    record BookingRequest(Long roomId, LocalDate date, LocalTime start, LocalTime end) {
    }

    record BookingResult(Long id, Long roomId, LocalDate date, LocalTime start, LocalTime end,
            ReservationStatus status) {
    }
}
