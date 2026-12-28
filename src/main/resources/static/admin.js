import { $, api, button, dayName, element, notify, post, startSession } from '/common.js';
import { byPlace, createScene, placeOf } from '/scene.js';

const filters = $('#filters');
const roomFilter = $('#room');
const roomsNotice = $('#rooms-notice');
const table = $('#reservations');
const reservationsNotice = $('#reservations-notice');

const scene = createScene($('#stage'));

let listRequest;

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

function renderActions(reservation) {
    const actions = element('div', 'row-actions');
    if (reservation.status !== 'Confirmed') {
        return actions;
    }
    const name = reservation.student + ', ' + reservation.roomName + ', ' + dayName(reservation.date) + ', '
        + reservation.start;
    const ask = button('Cancel', () => {
        const yes = button('Yes, cancel', () => cancelReservation(reservation, yes),
            { className: 'solid-danger', label: 'Yes, cancel reservation of ' + name });
        const keep = button('Keep', () => {
            actions.replaceChildren(ask);
            ask.focus();
        }, { label: 'Keep reservation of ' + name });
        actions.replaceChildren(yes, keep);
        keep.focus();
    }, { className: 'danger', label: 'Cancel reservation of ' + name });
    actions.append(ask);
    return actions;
}

function renderReservation(reservation) {
    const row = element('tr');
    row.dataset.status = reservation.status;
    const action = element('td');
    action.append(renderActions(reservation));
    row.append(element('td', '', dayName(reservation.date)),
        element('td', '', reservation.start + ' – ' + reservation.end), element('td', '', reservation.roomName),
        element('td', '', reservation.student), element('td', '', reservation.status), action);
    return row;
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
        table.tBodies[0].replaceChildren(...reservations.map(renderReservation));
        table.hidden = !reservations.length;
        notify(reservationsNotice, reservations.length ? '' : 'No reservations match these filters.');
    } catch (error) {
        if (!signal.aborted) {
            table.hidden = true;
            notify(reservationsNotice, error.message, 'error');
        }
    }
}

async function cancelReservation(reservation, control) {
    control.disabled = true;
    let result = ['The reservation of ' + reservation.student + ' is cancelled.', 'success'];
    try {
        await post('/api/reservations/' + reservation.id + '/cancel');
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
} catch (error) {
    notify(roomsNotice, error.message, 'error');
}
