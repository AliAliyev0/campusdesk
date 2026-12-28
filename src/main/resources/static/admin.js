import { $, api, button, campusNow, CANCELLATION_REASONS, cancellationReason, dayName, element, notify, post, send, startSession } from '/common.js';
import { byPlace, createScene, placeOf } from '/scene.js';

const filters = $('#filters');
const roomFilter = $('#room');
const roomsNotice = $('#rooms-notice');
const closureForm = $('#closure');
const closing = $('#closing');
const closuresNotice = $('#closures-notice');
const table = $('#reservations');
const reservationsNotice = $('#reservations-notice');

const scene = createScene($('#stage'));

let listRequest;
let shown = '';
let closures = [];

/** The closure that applies to a room today, if any. */
function closedToday(room) {
    const today = campusNow().date;
    return closures.find(({ roomId, firstDay, lastDay }) => (roomId === null || roomId === room.id)
        && firstDay <= today && today <= lastDay);
}

function isOpen(room) {
    return room.open && !closedToday(room);
}

function renderRoom(room) {
    const item = element('li');
    item.dataset.place = placeOf(room);
    const label = element('div', 'room-label');
    label.dataset.state = isOpen(room) ? 'lit' : 'closed';
    const closure = room.open && closedToday(room);
    label.append(element('strong', '', room.name), element('span', '', closure
        ? 'Closed until ' + dayName(closure.lastDay) : room.open ? 'Open' : 'Closed'));
    const change = button('', () => changeRoom(room, change), { className: 'switch', label: room.name + ' open for booking' });
    change.id = 'room-' + room.id;
    change.setAttribute('role', 'switch');
    change.setAttribute('aria-checked', room.open);
    item.append(label, change);
    return item;
}

function headline(rooms) {
    const open = rooms.filter(isOpen).length;
    if (open === rooms.length) {
        return 'All rooms are open';
    }
    const count = ['No', 'One', 'Two', 'Three', 'Four', 'Five'][open] ?? open;
    return count + (open === 1 ? ' room is open' : ' rooms are open');
}

async function loadRooms() {
    const [rooms, current] = await Promise.all([api('/api/rooms'), api('/api/admin/closures')]);
    closures = current;
    rooms.sort(byPlace);
    rooms.forEach(room => scene.show(room, isOpen(room) ? 'lit' : 'closed'));
    $('#rooms').replaceChildren(...rooms.filter(room => placeOf(room) >= 0).map(renderRoom));
    $('#more-rooms').replaceChildren(...rooms.filter(room => placeOf(room) < 0).map(renderRoom));
    $('#headline').textContent = rooms.length ? headline(rooms) : 'There are no rooms yet';
    const selected = roomFilter.value;
    roomFilter.replaceChildren(new Option('All rooms', ''), ...rooms.map(room => new Option(room.name, room.id)));
    roomFilter.value = selected;
    const closing = closureForm.elements.roomId;
    const chosen = closing.value;
    closing.replaceChildren(new Option('All rooms', ''), ...rooms.map(room => new Option(room.name, room.id)));
    closing.value = chosen;
    $('#closures').replaceChildren(...closures.map(renderClosure));
}

/** "3 upcoming reservations of 2 students", or an empty text when there are none. */
async function affected(query) {
    const { reservations, students } = await api('/api/admin/affected?' + new URLSearchParams(query));
    return reservations && reservations + ' upcoming reservation' + (reservations === 1 ? '' : 's') + ' of '
        + students + ' student' + (students === 1 ? '' : 's');
}

let answer = () => {};

/** Shows which reservations closing affects and asks whether to go on. */
function confirmClosing(name, days, reservations) {
    answer(false);
    closing.querySelector('p').textContent = name + (days ? ', ' + days : '') + ': ' + reservations
        + '. The reservations are kept, and the students are told that it is closed.';
    closing.querySelector('[type="submit"]').textContent = 'Close and inform';
    closing.hidden = false;
    closing.querySelector('[type="button"]').focus();
    closing.scrollIntoView({ block: 'nearest' });
    return new Promise(resolve => {
        answer = agreed => {
            closing.hidden = true;
            resolve(agreed);
        };
    });
}

async function changeRoom(room, control) {
    control.disabled = true;
    try {
        const reservations = room.open && await affected({ roomId: room.id });
        if (reservations && !await confirmClosing(room.name, '', reservations)) {
            control.disabled = false;
            control.focus({ preventScroll: true });
            return;
        }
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

function period({ firstDay, lastDay }) {
    return dayName(firstDay) + (firstDay === lastDay ? '' : ' – ' + dayName(lastDay));
}

function renderClosure(closure) {
    const item = element('li');
    const name = closure.roomName ?? 'All rooms';
    item.append(element('span', '', period(closure)), element('strong', '', name),
        element('span', 'muted', closure.reason), button('Remove', () => removeClosure(closure, name), {
            className: 'danger', label: 'Remove closure of ' + name + ', ' + period(closure)
        }));
    return item;
}

async function addClosure() {
    const { roomId, ...days } = Object.fromEntries(new FormData(closureForm));
    const submit = closureForm.querySelector('button');
    submit.disabled = true;
    try {
        const reservations = days.firstDay <= days.lastDay && await affected({ from: days.firstDay, to: days.lastDay, ...(roomId && { roomId }) });
        const name = closureForm.elements.roomId.selectedOptions[0].text;
        if (reservations && !await confirmClosing(name, period(days), reservations)) {
            submit.disabled = false;
            submit.focus();
            return;
        }
        const closure = await post('/api/admin/closures', { roomId: roomId || null, ...days });
        closureForm.reset();
        await loadRooms();
        notify(closuresNotice, (closure.roomName ?? 'All rooms') + ' closed, ' + period(closure)
            + '. Existing reservations are kept.', 'success');
    } catch (error) {
        notify(closuresNotice, error.message, 'error');
    }
    submit.disabled = false;
}

async function removeClosure(closure, name) {
    try {
        await send('DELETE', '/api/admin/closures/' + closure.id);
        await loadRooms();
        notify(closuresNotice, name + ' can be booked again, ' + period(closure) + '.', 'success');
        closuresNotice.focus({ preventScroll: true });
    } catch (error) {
        notify(closuresNotice, error.message, 'error');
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

closing.addEventListener('submit', event => {
    event.preventDefault();
    answer(true);
});
closing.querySelector('[type="button"]').addEventListener('click', () => answer(false));
closureForm.addEventListener('submit', event => {
    event.preventDefault();
    addClosure();
});
closureForm.elements.firstDay.addEventListener('change', ({ target }) => {
    const { lastDay } = closureForm.elements;
    lastDay.min = target.value;
    lastDay.value = lastDay.value < target.value ? target.value : lastDay.value;
});
filters.addEventListener('submit', event => event.preventDefault());
filters.addEventListener('change', loadReservations);

try {
    await startSession();
    await Promise.all([loadRooms(), loadReservations()]);
    setInterval(updateReservations, 15000);
} catch (error) {
    notify(roomsNotice, error.message, 'error');
}
