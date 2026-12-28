package com.campusdesk.admin;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.function.Predicate;
import java.util.stream.Collectors;

import com.campusdesk.reservation.Reservation;
import com.campusdesk.reservation.ReservationRepository;
import com.campusdesk.reservation.ReservationStatus;
import com.campusdesk.reservation.Room;
import com.campusdesk.reservation.RoomRepository;
import com.campusdesk.reservation.rules.OpeningHoursRule;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** How much each room is used (SR-22). Every figure is calculated from the stored reservations. */
@Service
public class UsageStatisticsService {

    private final RoomRepository rooms;
    private final ReservationRepository reservations;

    public UsageStatisticsService(RoomRepository rooms, ReservationRepository reservations) {
        this.rooms = rooms;
        this.reservations = reservations;
    }

    /** The figures of all rooms, also closed ones, for the reservations from the first to the last day. */
    @Transactional(readOnly = true)
    public Usage calculate(LocalDate from, LocalDate to) {
        long openingMinutes = (ChronoUnit.DAYS.between(from, to) + 1) * OpeningHoursRule.OPEN_PER_DAY.toMinutes();
        List<Room> allRooms = rooms.findAll(Sort.by("name", "id"));
        List<Reservation> inPeriod = reservations.findByDateBetween(from, to);
        Map<Long, List<Reservation>> byRoom = inPeriod.stream()
                .collect(Collectors.groupingBy(reservation -> reservation.getRoom().getId()));
        List<RoomUsage> usage = allRooms.stream()
                .map(room -> RoomUsage.of(room.getName(), byRoom.getOrDefault(room.getId(), List.of()), openingMinutes))
                .toList();
        return new Usage(from, to, usage, RoomUsage.of("All rooms", inPeriod, openingMinutes * allRooms.size()), List.of());
    }

    public record Usage(LocalDate from, LocalDate to, List<RoomUsage> rooms, RoomUsage total,
            List<WeekdayUsage> weekdays) {
    }

    /** The booked minutes of all rooms in each opening hour of a weekday, and how many minutes such an hour has. */
    public record WeekdayUsage(DayOfWeek day, long openingMinutesPerHour, List<Long> bookedMinutes) {
    }

    /**
     * Booked is the time of Confirmed and Completed reservations; Cancelled ones hold no room. Missed ones are part of
     * the cancelled ones. The share is rounded to one decimal.
     */
    public record RoomUsage(String roomName, long bookedMinutes, long openingMinutes, BigDecimal sharePercent,
            long confirmed, long completed, long cancelled, long missed, long checkedIn) {

        private static RoomUsage of(String name, Collection<Reservation> reservations, long openingMinutes) {
            long booked = reservations.stream()
                    .filter(reservation -> reservation.getStatus() == ReservationStatus.Confirmed
                            || reservation.getStatus() == ReservationStatus.Completed)
                    .mapToLong(reservation -> Duration.between(
                            reservation.getStartTime(), reservation.getEndTime()).toMinutes())
                    .sum();
            BigDecimal share = openingMinutes == 0 ? BigDecimal.ZERO : BigDecimal.valueOf(booked * 100)
                    .divide(BigDecimal.valueOf(openingMinutes), 1, RoundingMode.HALF_UP);
            return new RoomUsage(name, booked, openingMinutes, share,
                    count(reservations, reservation -> reservation.getStatus() == ReservationStatus.Confirmed),
                    count(reservations, reservation -> reservation.getStatus() == ReservationStatus.Completed),
                    count(reservations, reservation -> reservation.getStatus() == ReservationStatus.Cancelled),
                    count(reservations, Reservation::isMissed),
                    count(reservations, reservation -> reservation.getCheckedInAt() != null));
        }

        private static long count(Collection<Reservation> reservations, Predicate<Reservation> condition) {
            return reservations.stream().filter(condition).count();
        }
    }
}
