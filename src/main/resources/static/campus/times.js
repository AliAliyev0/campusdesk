/* Times and texts about bookings. Times are minutes after midnight, days are texts such as 2026-12-29. */
import { campusNow, cancellationReason, dayName, shiftDate } from '/common.js';
import { CLOSING, OPENING } from './stage.js';

export const CHECK_IN = 15;
export const CANCEL_BEFORE = 60;
export const LENGTHS = [[30, '30 min'], [60, '1 hour'], [90, '1.5 h'], [120, '2 h']];

export function minutes(time) {
    const [hours, rest] = time.split(':').map(Number);
    return hours * 60 + rest;
}

export function clock(total) {
    return [Math.floor(total / 60), Math.floor(total % 60)].map(part => String(part).padStart(2, '0')).join(':');
}

export const span = (start, end) => clock(start) + ' to ' + clock(end);
export const times = ({ start, end }) => start + ' to ' + end;

export function relativeDay(date) {
    const today = campusNow().date;
    return date === today ? 'Today' : date === shiftDate(today, 1) ? 'Tomorrow' : dayName(date);
}

export function monday(date) {
    const [year, month, day] = date.split('-').map(Number);
    return shiftDate(date, -((new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7));
}

export function format(date, options) {
    return new Intl.DateTimeFormat('en-GB', options).format(new Date(date + 'T00:00:00'));
}

export const capital = text => text.charAt(0).toUpperCase() + text.slice(1);
export const words = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
export const sentence = text => text.replace(/\.?$/, '.');

export function count(number, one, more = one + 's') {
    return (words[number] ?? number) + ' ' + (number === 1 ? one : more);
}

/** "2 h", "1 h 30 min" or "45 min". */
export function duration(total) {
    const hours = Math.floor(total / 60);
    const rest = total % 60;
    return rest ? (hours ? hours + ' h ' : '') + rest + ' min' : hours + ' h';
}

/** The first minute of a day that can still be booked, rounded up to a quarter of an hour. */
export function firstBookable(date) {
    const now = campusNow();
    if (date !== now.date) {
        return date < now.date ? CLOSING : OPENING;
    }
    return Math.max(OPENING, Math.ceil((now.minute + 1) / 15) * 15);
}

/** Whether a booking has not ended yet. */
export function isComing(booking) {
    const now = campusNow();
    return booking.date > now.date || (booking.date === now.date && minutes(booking.end) > now.minute);
}

/** What a student can do with an own booking now. */
export function bookingState(booking) {
    const now = campusNow();
    const today = booking.date === now.date;
    if (booking.status !== 'Confirmed') {
        return 'gone';
    }
    if (booking.checkedInAt) {
        return 'here';
    }
    if (today && now.minute >= minutes(booking.checkInFrom)) {
        return now.minute < minutes(booking.checkInUntil) ? 'open' : 'late';
    }
    const early = booking.date > now.date || now.minute <= minutes(booking.start) - CANCEL_BEFORE;
    return early ? 'early' : 'soon';
}

/** What a notification says: a short headline and the details. */
export function notificationText(notification) {
    const { kind, roomName, date, start, closedReason } = notification;
    const from = minutes(start);
    if (kind === 'TimeFree') {
        return [roomName + ' is free', relativeDay(date) + ', ' + times(notification) + '. The first to book gets it.'];
    }
    if (kind === 'Reminder') {
        const last = from - CANCEL_BEFORE;
        const now = campusNow();
        return ['Your booking starts at ' + start, roomName + '. Tap “I’m here” between ' + clock(from - CHECK_IN) + ' and '
            + clock(from + CHECK_IN) + '.' + (date === now.date && now.minute < last ? ' You can cancel until ' + clock(last) + '.' : '')];
    }
    if (kind === 'RoomClosed') {
        return [roomName + ' is closed for new bookings', (closedReason ? 'Reason: ' + sentence(closedReason) + ' ' : '')
            + 'Your booking stays valid: ' + relativeDay(date) + ', ' + times(notification) + '.'];
    }
    return ['Facilities cancelled your booking',
        roomName + ', ' + relativeDay(date) + ', ' + times(notification) + '. Reason: ' + sentence(cancellationReason(notification))];
}
