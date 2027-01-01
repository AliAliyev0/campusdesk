import { $, api, button, campusNow, CANCELLATION_REASONS, cancellationReason, dayName, element, notify, placeName, post, shiftDate, startSession, t } from '/common.js';
import { byPlace } from '/rooms.js';
import { studentCell, studentName } from '/admin/shared.js';

const filters = $('#filters');
const table = $('#reservations');
const reservationsNotice = $('#reservations-notice');

let listRequest;
let shown = '';

/** The reservations that match the filters. A chosen date replaces the period. Past ones start with the latest. */
async function findReservations(options) {
    const { roomId, date, status, period } = Object.fromEntries(new FormData(filters));
    const today = campusNow().date;
    $('#period').disabled = Boolean(date);
    const days = date ? { date } : period === 'coming' ? { from: today } : period === 'past' ? { to: shiftDate(today, -1) } : {};
    const found = await api('/api/admin/reservations?' + new URLSearchParams({ roomId, status, ...days }), options);
    return !date && period === 'past' ? found.reverse() : found;
}

async function loadRoomFilter() {
    const rooms = await api('/api/admin/rooms');
    $('#room').append(...rooms.sort(byPlace).map(room => new Option(t(room.name), room.id)));
}

/** The form below a reservation in which the admin says why it is cancelled. */
function renderCancellation(reservation, name, close) {
    const row = element('tr', 'cancellation');
    const cell = element('td');
    cell.colSpan = 6;
    const form = element('form');
    const reason = element('select');
    reason.required = true;
    reason.setAttribute('aria-label', t('Reason for cancelling the reservation of {0}', name));
    reason.append(new Option(t('Choose a reason'), ''),
        ...Object.entries(CANCELLATION_REASONS).map(([value, text]) => new Option(t(text), value)));
    const note = element('input');
    note.placeholder = t('What is the reason?');
    note.maxLength = 200;
    note.setAttribute('aria-label', t('Note for the student'));
    note.hidden = true;
    reason.addEventListener('change', () => {
        note.hidden = reason.value !== 'Other';
        note.required = !note.hidden;
        if (!note.hidden) {
            note.focus();
        }
    });
    const submit = element('button', 'solid-danger', t('Cancel reservation'));
    form.append(reason, note, submit, button(t('Keep'), close, { label: t('Keep reservation of {0}', name) }));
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
    const name = studentName(reservation) + ', ' + placeName(reservation) + ', ' + dayName(reservation.date) + ', '
        + reservation.start;
    const ask = button(t('Cancel'), () => {
        const cancellation = renderCancellation(reservation, name, () => {
            cancellation.remove();
            ask.hidden = false;
            ask.focus();
        });
        ask.hidden = true;
        row.after(cancellation);
        cancellation.querySelector('select').focus();
    }, { className: 'danger', label: t('Cancel reservation of {0}', name) });
    return ask;
}

function renderReservation(reservation) {
    const row = element('tr');
    row.dataset.status = reservation.status;
    const status = element('td');
    status.append(element('span', 'badge', t(reservation.status)));
    const detail = cancellationReason(reservation) || (reservation.missed && t('No check-in'))
        || (reservation.checkedInAt && t('Checked in at {0}', reservation.checkedInAt));
    if (detail) {
        status.append(element('small', '', detail));
    }
    const actions = element('td', 'row-action');
    if (reservation.status === 'Confirmed') {
        actions.append(renderAction(reservation, row));
    }
    row.append(element('td', '', dayName(reservation.date)),
        element('td', '', reservation.start + ' – ' + reservation.end), element('td', '', placeName(reservation)),
        studentCell(reservation), status, actions);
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
    const reservations = await findReservations().catch(() => null);
    if (reservations && request === listRequest && !working() && JSON.stringify(reservations) !== shown) {
        showReservations(reservations);
        notify(reservationsNotice, reservations.length ? '' : t('No reservations match these filters.'));
    }
}

async function loadReservations() {
    listRequest?.abort();
    listRequest = new AbortController();
    const { signal } = listRequest;
    try {
        const reservations = await findReservations({ signal });
        if (signal.aborted) {
            return;
        }
        showReservations(reservations);
        notify(reservationsNotice, reservations.length ? '' : t('No reservations match these filters.'));
    } catch (error) {
        if (!signal.aborted) {
            table.hidden = true;
            notify(reservationsNotice, error.message, 'error');
        }
    }
}

async function cancelReservation(reservation, reason, control) {
    control.disabled = true;
    let result = [t('The reservation of {0} is cancelled.', studentName(reservation)), 'success'];
    try {
        await post('/api/admin/reservations/' + reservation.id + '/cancel', reason);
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
    await Promise.all([loadRoomFilter(), loadReservations()]);
    setInterval(updateReservations, 15000);
} catch (error) {
    notify(reservationsNotice, error.message, 'error');
}
