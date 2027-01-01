package com.campusdesk.admin;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import java.util.stream.LongStream;
import java.util.stream.Stream;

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

    /**
     * The figures of all rooms, also closed ones, for the reservations from the first to the last day. In a room with
     * seats, every seat counts like a room of its own.
     */
    @Transactional(readOnly = true)
    public Usage calculate(LocalDate from, LocalDate to) {
        long openingMinutes = (ChronoUnit.DAYS.between(from, to) + 1) * OpeningHoursRule.OPEN_PER_DAY.toMinutes();
        List<Room> allRooms = rooms.findAll(Sort.by("name", "id"));
        List<Reservation> inPeriod = reservations.findByDateBetween(from, to);
        Map<Long, List<Reservation>> byRoom = inPeriod.stream()
                .collect(Collectors.groupingBy(reservation -> reservation.getRoom().getId()));
        List<RoomUsage> usage = allRooms.stream()
                .map(room -> RoomUsage.of(room.getName(), byRoom.getOrDefault(room.getId(), List.of()),
                        openingMinutes * room.getPlaces()))
                .toList();
        int places = allRooms.stream().mapToInt(Room::getPlaces).sum();
        return new Usage(from, to, usage, RoomUsage.of("All rooms", inPeriod, openingMinutes * places),
                weekdays(from, to, places, inPeriod));
    }

    private static List<WeekdayUsage> weekdays(LocalDate from, LocalDate to, int places, List<Reservation> inPeriod) {
        Map<DayOfWeek, Long> days = from.datesUntil(to.plusDays(1))
                .collect(Collectors.groupingBy(LocalDate::getDayOfWeek, Collectors.counting()));
        Map<DayOfWeek, List<Reservation>> booked = inPeriod.stream().filter(UsageStatisticsService::isBooked)
                .collect(Collectors.groupingBy(reservation -> reservation.getDate().getDayOfWeek()));
        return Stream.of(DayOfWeek.values())
                .map(day -> new WeekdayUsage(day, days.getOrDefault(day, 0L) * places * 60,
                        minutesPerHour(booked.getOrDefault(day, List.of()))))
                .toList();
    }

    /** A reservation from 10:30 to 12:00 adds 30 minutes to the hour of 10:00 and 60 minutes to the hour of 11:00. */
    private static List<Long> minutesPerHour(List<Reservation> booked) {
        return LongStream.range(0, OpeningHoursRule.OPEN_PER_DAY.toHours())
                .map(hour -> OpeningHoursRule.OPENING_TIME.toSecondOfDay() / 60 + hour * 60)
                .map(start -> booked.stream().mapToLong(reservation -> reservation.getPlaces() * Math.max(0,
                        Math.min(minuteOfDay(reservation.getEndTime()), start + 60)
                                - Math.max(minuteOfDay(reservation.getStartTime()), start))).sum())
                .boxed().toList();
    }

    private static long minuteOfDay(LocalTime time) {
        return time.toSecondOfDay() / 60;
    }

    private static boolean isBooked(Reservation reservation) {
        return reservation.getStatus() == ReservationStatus.Confirmed
                || reservation.getStatus() == ReservationStatus.Completed;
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
                    .filter(UsageStatisticsService::isBooked)
                    .mapToLong(reservation -> reservation.getPlaces() * Duration.between(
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
