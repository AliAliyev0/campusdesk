package com.campusdesk.admin;

import java.time.LocalDate;
import java.util.List;

import com.campusdesk.admin.RoomClosureService.ClosureDetails;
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
@RequestMapping("/api/admin/closures")
public class RoomClosureController {

    private final RoomClosureService closures;

    public RoomClosureController(RoomClosureService closures) {
        this.closures = closures;
    }

    @GetMapping
    List<ClosureDetails> list() {
        return closures.listCurrent();
    }

    @PostMapping
    ResponseEntity<ClosureDetails> close(@RequestBody ClosureRequest request) {
        if (request.firstDay() == null || request.lastDay() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The first and the last day are required.");
        }
        return closures.close(request.roomId(), request.firstDay(), request.lastDay(), request.reason())
                .map(closure -> ResponseEntity.status(HttpStatus.CREATED).body(closure))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Room not found."));
    }

    @DeleteMapping("/{id}")
    ResponseEntity<Void> remove(@PathVariable Long id) {
        return closures.remove(id) ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build();
    }

    @ExceptionHandler(ReservationRuleViolation.class)
    ProblemDetail invalidClosure(ReservationRuleViolation exception) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.UNPROCESSABLE_ENTITY, exception.getMessage());
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ProblemDetail malformedClosure() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "The request contains an invalid value.");
    }

    @ExceptionHandler(ResponseStatusException.class)
    ProblemDetail invalidRequest(ResponseStatusException exception) {
        return exception.getBody();
    }

    record ClosureRequest(Long roomId, LocalDate firstDay, LocalDate lastDay, String reason) {
    }
}
