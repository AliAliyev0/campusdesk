import { $, api, button, CANCELLATION_REASONS, cancellationReason, dayName, element, notify, post, startSession } from '/common.js';
import { byPlace, createScene, placeOf } from '/scene.js';

const filters = $('#filters');
const roomFilter = $('#room');
const roomsNotice = $('#rooms-notice');
const table = $('#reservations');
const reservationsNotice = $('#reservations-notice');

const scene = createScene($('#stage'));

let listRequest;
let shown = '';

function renderRoom(room) {
    const item = element('li');
    item.dataset.place = placeOf(room);
    const label = element('div', 'room-label');
    label.dataset.state = room.open ? 'lit' : 'closed';
    label.append(element('strong', '', room.name), element('span', '', room.open ? 'Open' : 'Closed'));
    const change = button('', () => changeRoom(room, change), { className: 'switch', label: room.name + ' open for booking' });
    change.id = 'room-' + room.id;
    change.setAttribute('role', 'switch');
    change.setAttribute('aria-checked', room.open);
    item.append(label, change);
    return item;
}

function headline(rooms) {
    const open = rooms.filter(room => room.open).length;
    if (open === rooms.length) {
        return 'All rooms are open';
    }
    const count = ['No', 'One', 'Two', 'Three', 'Four', 'Five'][open] ?? open;
    return count + (open === 1 ? ' room is open' : ' rooms are open');
}

async function loadRooms() {
    const rooms = (await api('/api/rooms')).sort(byPlace);
    rooms.forEach(room => scene.show(room, room.open ? 'lit' : 'closed'));
    $('#rooms').replaceChildren(...rooms.filter(room => placeOf(room) >= 0).map(renderRoom));
    $('#more-rooms').replaceChildren(...rooms.filter(room => placeOf(room) < 0).map(renderRoom));
    $('#headline').textContent = rooms.length ? headline(rooms) : 'There are no rooms yet';
    const selected = roomFilter.value;
    roomFilter.replaceChildren(new Option('All rooms', ''), ...rooms.map(room => new Option(room.name, room.id)));
    roomFilter.value = selected;
}

async function changeRoom(room, control) {
    control.disabled = true;
    try {
        const changed = await post('/api/admin/rooms/' + room.id + (room.open ? '/close' : '/reopen'));
        await loadRooms();
        $('#' + control.id)?.focus({ preventScroll: true });
        notify(roomsNotice, changed.name + (changed.open ? ' is open for booking again.'
            : ' is closed. Existing reservations are kept.'), 'success');
    } catch (error) {
        notify(roomsNotice, error.message, 'error');
        control.disabled = false;
    }
}

/** The form below a reservation in which the admin says why it is cancelled. */
function renderCancellation(reservation, name, close) {
    const row = element('tr', 'cancellation');
    const cell = element('td');
    cell.colSpan = 6;
    const form = element('form');
    const reason = element('select');
    reason.required = true;
    reason.setAttribute('aria-label', 'Reason for cancelling the reservation of ' + name);
    reason.append(new Option('Choose a reason', ''),
        ...Object.entries(CANCELLATION_REASONS).map(([value, text]) => new Option(text, value)));
    const note = element('input');
    note.placeholder = 'What is the reason?';
    note.maxLength = 200;
    note.setAttribute('aria-label', 'Note for the student');
    note.hidden = true;
    reason.addEventListener('change', () => {
        note.hidden = reason.value !== 'Other';
        note.required = !note.hidden;
        if (!note.hidden) {
            note.focus();
        }
    });
    const submit = element('button', 'solid-danger', 'Cancel reservation');
    form.append(reason, note, submit, button('Keep', close, { label: 'Keep reservation of ' + name }));
    form.addEventListener('submit', event => {
        event.preventDefault();
        cancelReservation(reservation, { reason: reason.value, note: note.value }, submit);
    });
    form.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            close();
        }
    });
    cell.append(form);
    row.append(cell);
    return row;
}

function renderAction(reservation, row) {
    const name = reservation.student + ', ' + reservation.roomName + ', ' + dayName(reservation.date) + ', '
        + reservation.start;
    const ask = button('Cancel', () => {
        const cancellation = renderCancellation(reservation, name, () => {
            cancellation.remove();
            ask.hidden = false;
            ask.focus();
        });
        ask.hidden = true;
        row.after(cancellation);
        cancellation.querySelector('select').focus();
    }, { className: 'danger', label: 'Cancel reservation of ' + name });
    return ask;
}

function renderReservation(reservation) {
    const row = element('tr');
    row.dataset.status = reservation.status;
    const status = element('td', '', reservation.status);
    const detail = cancellationReason(reservation) || (reservation.missed && 'No check-in')
        || (reservation.checkedInAt && 'Checked in at ' + reservation.checkedInAt);
    if (detail) {
        status.append(element('small', '', detail));
    }
    const actions = element('td', 'row-action');
    if (reservation.status === 'Confirmed') {
        actions.append(renderAction(reservation, row));
    }
    row.append(element('td', '', dayName(reservation.date)),
        element('td', '', reservation.start + ' – ' + reservation.end), element('td', '', reservation.roomName),
        element('td', '', reservation.student), status, actions);
    return row;
}

function showReservations(reservations) {
    shown = JSON.stringify(reservations);
    table.tBodies[0].replaceChildren(...reservations.map(renderReservation));
    table.hidden = !reservations.length;
}

/** Shows new bookings and check-ins without a reload, but never replaces a list the admin is working in. */
async function updateReservations() {
    const working = () => document.hidden || $('.cancellation') || table.contains(document.activeElement);
    const request = listRequest;
    if (working()) {
        return;
    }
    const query = new URLSearchParams(new FormData(filters));
    const reservations = await api('/api/admin/reservations?' + query).catch(() => null);
    if (reservations && request === listRequest && !working() && JSON.stringify(reservations) !== shown) {
        showReservations(reservations);
        notify(reservationsNotice, reservations.length ? '' : 'No reservations match these filters.');
    }
}

async function loadReservations() {
    listRequest?.abort();
    listRequest = new AbortController();
    const { signal } = listRequest;
    try {
        const query = new URLSearchParams(new FormData(filters));
        const reservations = await api('/api/admin/reservations?' + query, { signal });
        if (signal.aborted) {
            return;
        }
        showReservations(reservations);
        notify(reservationsNotice, reservations.length ? '' : 'No reservations match these filters.');
    } catch (error) {
        if (!signal.aborted) {
            table.hidden = true;
            notify(reservationsNotice, error.message, 'error');
        }
    }
}

async function cancelReservation(reservation, reason, control) {
    control.disabled = true;
    let result = ['The reservation of ' + reservation.student + ' is cancelled.', 'success'];
    try {
        await post('/api/reservations/' + reservation.id + '/cancel', reason);
    } catch (error) {
        result = [error.message, 'error'];
    }
    await loadReservations();
    notify(reservationsNotice, ...result);
}

filters.addEventListener('submit', event => event.preventDefault());
filters.addEventListener('change', loadReservations);

try {
    await startSession();
    await Promise.all([loadRooms(), loadReservations()]);
    setInterval(updateReservations, 15000);
} catch (error) {
    notify(roomsNotice, error.message, 'error');
}
