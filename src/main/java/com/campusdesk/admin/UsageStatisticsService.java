package com.campusdesk.admin;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.springframework.stereotype.Service;

/** How much each room is used (SR-22). */
@Service
public class UsageStatisticsService {

    public Usage calculate(LocalDate from, LocalDate to) {
        return new Usage(from, to, List.of(), null);
    }

    public record Usage(LocalDate from, LocalDate to, List<RoomUsage> rooms, RoomUsage total) {
    }

    public record RoomUsage(String roomName, long bookedMinutes, long openingMinutes, BigDecimal sharePercent,
            long confirmed, long completed, long cancelled, long missed, long checkedIn) {
    }
}
