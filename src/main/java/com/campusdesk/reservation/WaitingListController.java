package com.campusdesk.reservation;

import java.security.Principal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.List;

import com.campusdesk.reservation.WaitingListService.WaitingDetails;
import com.campusdesk.reservation.rules.ReservationRuleViolation;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/waiting")
public class WaitingListController {

    private final WaitingListService waitingList;

    public WaitingListController(WaitingListService waitingList) {
        this.waitingList = waitingList;
    }

    @GetMapping
    List<WaitingDetails> own(Principal student) {
        return waitingList.listOwn(student.getName());
    }

    @PostMapping
    ResponseEntity<WaitingDetails> join(@RequestBody WaitingRequest request, Principal student) {
        if (request.roomId() == null || request.date() == null || request.start() == null || request.end() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Room, date, start and end are required.");
        }
        if (!isWholeMinute(request.start()) || !isWholeMinute(request.end())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Start and end must use whole minutes.");
        }
        return waitingList.join(request.roomId(), student.getName(), request.date(), request.start(), request.end())
                .map(entry -> ResponseEntity.status(HttpStatus.CREATED).body(entry))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Room not found."));
    }

    @DeleteMapping("/{id}")
    ResponseEntity<Void> leave(@PathVariable Long id, Principal student) {
        return waitingList.leave(id, student.getName()) ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }

    private static boolean isWholeMinute(LocalTime time) {
        return time.equals(time.truncatedTo(ChronoUnit.MINUTES));
    }

    @ExceptionHandler(ReservationRuleViolation.class)
    ProblemDetail notPossible(ReservationRuleViolation exception) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.UNPROCESSABLE_ENTITY, exception.getMessage());
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ProblemDetail malformedRequest() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "The request contains an invalid value.");
    }

    @ExceptionHandler(ResponseStatusException.class)
    ProblemDetail invalidRequest(ResponseStatusException exception) {
        return exception.getBody();
    }

    record WaitingRequest(Long roomId, LocalDate date, LocalTime start, LocalTime end) {
    }
}
