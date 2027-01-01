package com.campusdesk.availability;

import java.time.LocalDate;
import java.util.List;

import com.campusdesk.availability.AvailabilityService.DayAvailability;
import com.campusdesk.availability.AvailabilityService.RoomSummary;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AvailabilityController {

    private final AvailabilityService availability;

    public AvailabilityController(AvailabilityService availability) {
        this.availability = availability;
    }

    @GetMapping({"/api/rooms", "/api/admin/rooms"})
    public List<RoomSummary> listRooms() {
        return availability.listRooms();
    }

    @GetMapping("/api/rooms/{roomId}/availability")
    public ResponseEntity<DayAvailability> roomAvailability(
            @PathVariable Long roomId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.of(availability.findAvailability(roomId, date));
    }
}
