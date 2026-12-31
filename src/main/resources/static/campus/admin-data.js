/* What the facilities office knows about a day, how the building shows it, and the texts its screens share. */
import { api, campusNow, cancellationReason, dayName } from '/common.js';
import { byPlace } from '/scene.js';
import * as stage from './stage.js';
import * as building from './building.js';
import { capital, CHECK_IN, clock, isComing, minutes, times } from './times.js';

/** The students' names as a person would write them. */
export const nameOf = booking => capital(booking.student);

/** Every room, in the order of the floors. */
export const loadRooms = async () => (await api('/api/rooms')).sort(byPlace);

/** The bookings that match { roomId, date, from, to, status }. Empty values do not limit the list. */
export function loadBookings(filter) {
    return api('/api/admin/reservations?' + new URLSearchParams(Object.entries(filter).filter(([, value]) => value)));
}

/** Loads all rooms of a day with their closures and bookings, also the cancelled ones. */
export async function loadAdminDay(date) {
    const [day, bookings, closures] = await Promise.all([
        building.loadDay(date), loadBookings({ date }), api('/api/admin/closures')]);
    // Rooms without a floor cannot be seen on the building, but they can still be managed.
    const rooms = building.otherRooms ? [...day.floors, ...(await loadRooms()).slice(stage.FLOORS)] : day.floors;
    return {
        date, bookings,
        rooms: rooms.map(room => ({ ...room, ...closing(room, date, closures) }))
    };
}

/** Why a room is closed on a day: { shut, title, reason }. Rooms that are open have no title. */
function closing({ id, open, closedReason = '' }, date, closures) {
    const shut = !open && date >= campusNow().date;
    const closure = closures.find(({ roomId, firstDay, lastDay }) => (roomId === null || roomId === id)
        && firstDay <= date && date <= lastDay);
    if (shut) {
        return { shut, title: 'Closed for new bookings', reason: closure?.reason ?? '', closure };
    }
    if (closure) {
        return { shut, title: closureTitle(closure), reason: closure.reason, closure };
    }
    return closedReason ? { shut, title: 'Closed this day', reason: closedReason } : { shut };
}

export function closureTitle({ firstDay, lastDay }) {
    return firstDay === lastDay ? 'Closed on ' + dayName(firstDay) : 'Closed until ' + dayName(lastDay);
}

export const holds = booking => booking.status !== 'Cancelled';

/** A booking is completed as soon as its time is over, also when the server still keeps it as confirmed. */
export function statusOf(booking) {
    return booking.status === 'Confirmed' && !isComing(booking) ? 'Completed' : booking.status;
}

/** Whether the student came, or why the booking was cancelled. */
export function arrival(booking) {
    if (booking.missed) {
        return { text: 'No check-in', warn: true };
    }
    if (booking.status === 'Cancelled') {
        return { text: cancellationReason(booking) || 'Cancelled by the student', warn: true };
    }
    if (booking.checkedInAt) {
        return { text: 'Arrived ' + booking.checkedInAt, came: true };
    }
    const now = campusNow();
    const start = minutes(booking.start);
    if (booking.date < now.date || (booking.date === now.date
        && now.minute > Math.min(start + CHECK_IN, minutes(booking.end)))) {
        return { text: 'No check-in', warn: true };
    }
    return booking.date === now.date && now.minute >= start - CHECK_IN ? { text: 'Not here yet' }
        : { text: 'Check-in from ' + clock(start - CHECK_IN), early: true };
}

/** What closing means for bookings: how many there are from now on in a room, or in all rooms, on some days. */
export function loadEffect(filter) {
    return api('/api/admin/affected?' + new URLSearchParams(Object.entries(filter).filter(([, value]) => value)));
}

export const amount = (number, one) => number + ' ' + one + (number === 1 ? '' : 's');

/** "today", "tomorrow" or "on Fri 1 Jan". */
export function onDay(date, relative) {
    return ['Today', 'Tomorrow'].includes(relative) ? relative.toLowerCase() : 'on ' + dayName(date);
}

export const floorOf = (day, roomId) => day.rooms.slice(0, stage.FLOORS).findIndex(({ id }) => id === roomId);

/**
 * Shows a day on the building: a lit window is free, a window with its blind down is booked, a cloth says that the room
 * is closed. While the office decides about closing a room, its upcoming bookings glow and the rest of it is dim.
 */
export function showAdminDay(day, { closingRoom = null } = {}) {
    const floors = day.rooms.slice(0, stage.FLOORS).map(room => ({
        ...room, bookings: day.bookings.filter(booking => booking.roomId === room.id && holds(booking))
    }));
    stage.showOwn([]);
    stage.showWindows((number, slot) => {
        const floor = floors[number];
        if (!floor) {
            return { closed: 1 };
        }
        const time = stage.OPENING + slot * 30;
        const halves = [time, time + 15].map(from => floor.bookings
            .find(({ start, end }) => minutes(start) < from + 15 && minutes(end) > from));
        const asked = floor.id === closingRoom;
        const light = asked ? 0.25 : floor.title ? 0 : 1;
        if (!halves[0] && !halves[1]) {
            return { light };
        }
        if (asked && halves.some(booking => booking && isComing(booking))) {
            return { light: 1, used: 1 };
        }
        return halves[0] && halves[1] ? { closed: 1 }
            : { light, closed: 1, from: halves[0] ? 0 : 0.5, to: halves[0] ? 0.5 : 1 };
    });
    for (let number = 0; number < stage.FLOORS; number += 1) {
        stage.showClosed(number, floors[number]?.title, floors[number]?.reason);
    }
}

/** Puts the frame around a booking, or takes it away. */
export function frame(day, booking) {
    const floor = booking ? floorOf(day, booking.roomId) : -1;
    if (floor < 0) {
        stage.select(null);
    } else {
        stage.select(floor, minutes(booking.start), minutes(booking.end));
    }
    return floor;
}

export const describeBooking = booking => booking.roomName + ', ' + times(booking) + ', ' + nameOf(booking);
