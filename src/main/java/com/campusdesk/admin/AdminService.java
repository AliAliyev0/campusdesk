package com.campusdesk.admin;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.campusdesk.account.Account;
import com.campusdesk.account.AccountRepository;
import com.campusdesk.reservation.Reservation;
import com.campusdesk.reservation.ReservationRepository;
import com.campusdesk.reservation.ReservationStatus;
import com.campusdesk.reservation.Room;
import com.campusdesk.reservation.RoomRepository;
import com.campusdesk.reservation.WaitingListService;
import com.campusdesk.reservation.rules.CancellationReason;
import com.fasterxml.jackson.annotation.JsonFormat;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminService {

    private static final Sort TIME_ORDER = Sort.by("date", "startTime", "id");

    private final ReservationRepository reservations;
    private final RoomRepository rooms;
    private final ClosingEffectService effect;
    private final WaitingListService waitingList;
    private final AccountRepository accounts;

    public AdminService(ReservationRepository reservations, RoomRepository rooms, ClosingEffectService effect,
            WaitingListService waitingList, AccountRepository accounts) {
        this.reservations = reservations;
        this.rooms = rooms;
        this.effect = effect;
        this.waitingList = waitingList;
        this.accounts = accounts;
    }

    /**
     * All reservations that match the given filters; a filter that is null is not applied (SR-13).
     * The details of the student are for the facilities office only. Demo accounts have none.
     */
    @Transactional(readOnly = true)
    public List<AdminReservation> listReservations(Long roomId, LocalDate date, LocalDate from, LocalDate to,
            ReservationStatus status) {
        Specification<Reservation> filter = (reservation, query, criteria) -> criteria.conjunction();
        if (roomId != null) {
            filter = filter.and((reservation, query, criteria) ->
                    criteria.equal(reservation.get("room").get("id"), roomId));
        }
        if (date != null) {
            filter = filter.and((reservation, query, criteria) -> criteria.equal(reservation.get("date"), date));
        }
        if (from != null) {
            filter = filter.and((reservation, query, criteria) ->
                    criteria.greaterThanOrEqualTo(reservation.get("date"), from));
        }
        if (to != null) {
            filter = filter.and((reservation, query, criteria) ->
                    criteria.lessThanOrEqualTo(reservation.get("date"), to));
        }
        if (status != null) {
            filter = filter.and((reservation, query, criteria) -> criteria.equal(reservation.get("status"), status));
        }
        List<Reservation> found = reservations.findAll(filter, TIME_ORDER);
        Map<String, Account> students = accounts.findByUsernameIn(
                        found.stream().map(Reservation::getStudentUsername).collect(Collectors.toSet())).stream()
                .collect(Collectors.toMap(Account::getUsername, Function.identity()));
        return found.stream().map(reservation ->
                AdminReservation.from(reservation, students.get(reservation.getStudentUsername()))).toList();
    }

    /**
     * Opens or closes a room for new reservations; existing ones are kept (SR-14) and their owners told. It takes the same room lock as a
     * booking, so a booking that is being saved finishes first and every later one sees the new state.
     */
    @Transactional
    public Optional<RoomState> setRoomOpen(Long roomId, boolean open) {
        return rooms.findForBookingById(roomId).map(room -> {
            if (room.isOpen() && !open) {
                effect.inform(roomId, null, null);
            }
            room.setOpen(open);
            waitingList.update(room);
            return new RoomState(room.getId(), room.getName(), room.isOpen());
        });
    }

    public record AdminReservation(Long id, Long roomId, String roomName, Integer seat, String student, String studentNumber,
            String studentName, String phone,
            LocalDate date,
            @JsonFormat(pattern = "HH:mm") LocalTime start, @JsonFormat(pattern = "HH:mm") LocalTime end,
            ReservationStatus status, CancellationReason cancellationReason, String cancellationNote,
            @JsonFormat(pattern = "HH:mm") LocalDateTime checkedInAt, boolean missed) {

        private static AdminReservation from(Reservation reservation, Account account) {
            Room room = reservation.getRoom();
            return new AdminReservation(reservation.getId(), room.getId(), room.getName(), reservation.getSeat(),
                    reservation.getStudentUsername(), account == null ? null : account.getStudentNumber(),
                    account == null ? null : account.getFullName(), account == null ? null : account.getPhone(),
                    reservation.getDate(),
                    reservation.getStartTime(), reservation.getEndTime(), reservation.getStatus(), reservation.getCancellationReason(),
                    reservation.getCancellationNote(), reservation.getCheckedInAt(), reservation.isMissed());
        }
    }

    public record RoomState(Long id, String name, boolean open) {
    }
}
