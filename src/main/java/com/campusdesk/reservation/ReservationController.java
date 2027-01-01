package com.campusdesk.reservation;

import java.security.Principal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Objects;
import java.util.stream.Stream;

import com.campusdesk.reservation.ReservationBookingService.Week;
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
        requireValues(request.roomId(), request.date(), request.start(), request.end());
        requireWholeMinutes(request.start(), request.end());
        Room room = findRoom(request.roomId());
        Reservation saved = booking.reserve(room, request.seat(), student.getName(), request.date(),
                request.start(), request.end());
        return ResponseEntity.status(HttpStatus.CREATED).body(BookingResult.from(saved));
    }

    /** Shows which weeks of a series can be booked, before the student confirms it (SR-26). */
    @PostMapping("/api/reservations/weekly/check")
    List<Week> checkWeekly(@RequestBody WeeklyCheck request, Principal student) {
        requireValues(request.roomId(), request.date(), request.start(), request.end(), request.weeks());
        requireWholeMinutes(request.start(), request.end());
        return booking.checkWeekly(findRoom(request.roomId()), request.seat(), student.getName(), request.date(),
                request.start(), request.end(), request.weeks());
    }

    @PostMapping("/api/reservations/weekly")
    ResponseEntity<List<BookingResult>> reserveWeekly(@RequestBody WeeklyRequest request, Principal student) {
        requireValues(request.roomId(), request.dates(), request.start(), request.end());
        requireValues(request.dates().toArray());
        requireWholeMinutes(request.start(), request.end());
        List<Reservation> saved = booking.reserveWeekly(findRoom(request.roomId()), request.seat(),
                student.getName(), request.dates(), request.start(), request.end());
        return ResponseEntity.status(HttpStatus.CREATED).body(saved.stream().map(BookingResult::from).toList());
    }

    private static void requireValues(Object... values) {
        if (Stream.of(values).anyMatch(Objects::isNull)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Room, date, start and end are required.");
        }
    }

    private static void requireWholeMinutes(LocalTime... times) {
        if (Stream.of(times).anyMatch(time -> !time.equals(time.truncatedTo(ChronoUnit.MINUTES)))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Start and end must use whole minutes.");
        }
    }

    private Room findRoom(Long id) {
        return rooms.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Room not found."));
    }

    @GetMapping("/api/reservations/mine")
    List<ReservationDetails> ownReservations(Principal student) {
        return cancellation.listOwnReservations(student.getName());
    }

    @GetMapping("/api/reservations/past")
    List<ReservationDetails> pastReservations(Principal student) {
        return cancellation.listPastReservations(student.getName());
    }

    /** Students use the first address, the admin panel the second. */
    @PostMapping({"/api/reservations/{id}/cancel", "/api/admin/reservations/{id}/cancel"})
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

    /** The seat is missing for a room that is booked as a whole. */
    record BookingRequest(Long roomId, Integer seat, LocalDate date, LocalTime start, LocalTime end) {
    }

    record WeeklyCheck(Long roomId, Integer seat, LocalDate date, LocalTime start, LocalTime end, Integer weeks) {
    }

    record WeeklyRequest(Long roomId, Integer seat, List<LocalDate> dates, LocalTime start, LocalTime end) {
    }

    record CancellationRequest(CancellationReason reason, String note) {
    }

    record BookingResult(Long id, Long roomId, Integer seat, LocalDate date, LocalTime start, LocalTime end,
            ReservationStatus status) {

        private static BookingResult from(Reservation saved) {
            return new BookingResult(saved.getId(), saved.getRoom().getId(), saved.getSeat(), saved.getDate(),
                    saved.getStartTime(), saved.getEndTime(), saved.getStatus());
        }
    }
}
