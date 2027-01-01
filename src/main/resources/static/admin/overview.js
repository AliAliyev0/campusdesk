import { $, api, campusNow, dayName, element, minutes, notify, placeName, startSession, t } from '/common.js';
import { byPlace } from '/rooms.js';
import { closedToday, isOpen, studentCell } from '/admin/shared.js';

/** What the office needs to know about a reservation of today: its badge colour and text. */
function stateOf(booking, minute) {
    if (booking.status === 'Cancelled') {
        return ['off', booking.missed ? 'No check-in' : 'Cancelled'];
    }
    if (booking.status === 'Completed' || minute >= minutes(booking.end)) {
        return ['over', 'Completed'];
    }
    if (minute >= minutes(booking.start)) {
        return booking.checkedInAt ? ['on', 'In the room'] : ['waiting', 'Not here yet'];
    }
    return booking.checkedInAt ? ['on', 'Checked in'] : ['next', 'Coming'];
}

function figure(name, value, note = '') {
    const box = element('div');
    const number = element('dd', '', String(value));
    if (note) {
        number.append(element('small', '', note));
    }
    box.append(element('dt', '', t(name)), number);
    return box;
}

function renderBooking(booking, minute) {
    const row = element('tr');
    const [state, text] = stateOf(booking, minute);
    row.dataset.state = state;
    const status = element('td');
    status.append(element('span', 'badge', t(text)));
    row.append(element('td', '', booking.start + ' – ' + booking.end), element('td', '', placeName(booking)),
        studentCell(booking), status);
    return row;
}

/** How many students are in the room now, out of its places. */
function renderRoom(room, closures, running) {
    const item = element('li');
    const closure = room.open && closedToday(room, closures);
    const here = running.filter(booking => booking.roomId === room.id);
    const open = isOpen(room, closures);
    item.dataset.state = !open ? 'off' : here.length ? 'on' : 'next';
    const taken = here.some(booking => !booking.seat) ? Math.max(1, room.seats) : here.length;
    item.append(element('strong', '', t(room.name)), element('span', 'badge', closure
        ? t('Closed until {0}', dayName(closure.lastDay)) : !open ? t('Closed')
            : room.seats ? t('{0} of {1} seats taken', taken, room.seats) : t(taken ? 'Taken' : 'Free')));
    return item;
}

async function load() {
    const { date, minute } = campusNow();
    const [bookings, rooms, closures] = await Promise.all([api('/api/admin/reservations?' + new URLSearchParams({ date })),
        api('/api/admin/rooms'), api('/api/admin/closures')]);
    bookings.sort((first, second) => first.start.localeCompare(second.start) || first.id - second.id);
    const held = bookings.filter(booking => booking.status !== 'Cancelled');
    const running = held.filter(booking => booking.status === 'Confirmed'
        && minutes(booking.start) <= minute && minute < minutes(booking.end));
    $('#today').textContent = dayName(date, true, true);
    $('#figures').replaceChildren(
        figure('Reservations today', held.length),
        figure('Running now', running.length, t('{0} checked in', running.filter(booking => booking.checkedInAt).length)),
        figure('Still to come', held.filter(booking => booking.status === 'Confirmed' && minutes(booking.start) > minute).length),
        figure('Cancelled today', bookings.length - held.length, t('{0} without check-in', bookings.filter(booking => booking.missed).length)),
        figure('Open rooms', rooms.filter(room => isOpen(room, closures)).length + ' / ' + rooms.length));
    $('#figures').hidden = false;
    $('#agenda').hidden = !bookings.length;
    $('#empty').hidden = bookings.length > 0;
    $('#agenda tbody').replaceChildren(...bookings.map(booking => renderBooking(booking, minute)));
    $('#rooms').replaceChildren(...rooms.sort(byPlace).map(room => renderRoom(room, closures, running)));
    notify($('#notice'), '');
}

function reload() {
    return load().catch(error => notify($('#notice'), error.message, 'error'));
}

await startSession().catch(() => {});
await reload();
setInterval(() => document.hidden || reload(), 30000);
