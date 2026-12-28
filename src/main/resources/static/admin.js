const roomList = document.querySelector('#rooms');
const roomsMessage = document.querySelector('#rooms-message');
const filters = document.querySelector('#filters');
const roomFilter = document.querySelector('#room');
const reservationList = document.querySelector('#reservations');
const reservationsMessage = document.querySelector('#reservations-message');

let session;
let listRequest;

function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
}

function button(text, label, onClick, className = '') {
    const node = element('button', className, text);
    node.type = 'button';
    node.setAttribute('aria-label', label);
    node.addEventListener('click', onClick);
    return node;
}

function setMessage(target, text, state = '') {
    target.textContent = text;
    target.dataset.state = state;
}

async function request(url, options) {
    const response = await fetch(url, options);
    if (response.status === 401 || response.status === 403) {
        throw new Error('Sign in again with an administrator account.');
    }
    if (!response.ok) {
        const problem = await response.json().catch(() => ({}));
        throw new Error(problem.detail || 'The request failed. Please try again.');
    }
    return response.json();
}

function post(url) {
    return request(url, { method: 'POST', headers: { [session.csrfHeader]: session.csrfToken } });
}

function renderRoom(room) {
    const row = element('li', 'slot', '');
    const state = element('span', 'room-state', room.open ? 'Open for booking' : 'Closed for booking');
    state.dataset.open = String(room.open);
    const action = room.open ? 'Close' : 'Reopen';
    const change = button(action, action + ' ' + room.name, () => changeRoom(room, change), 'secondary');
    const actions = element('div', 'slot-actions', '');
    actions.append(state, change);
    row.append(element('strong', '', room.name), actions);
    return row;
}

async function loadRooms() {
    const rooms = await request('/api/rooms');
    roomList.replaceChildren(...rooms.map(renderRoom));
    const selected = roomFilter.value;
    roomFilter.replaceChildren(new Option('All rooms', ''), ...rooms.map(room => new Option(room.name, room.id)));
    roomFilter.value = selected;
    setMessage(roomsMessage, rooms.length ? '' : 'There are no rooms.');
}

async function changeRoom(room, control) {
    control.disabled = true;
    try {
        const changed = await post('/api/admin/rooms/' + room.id + (room.open ? '/close' : '/reopen'));
        await loadRooms();
        setMessage(roomsMessage, changed.name + (changed.open ? ' is open for booking again.'
            : ' is closed. Existing reservations are kept.'), 'success');
    } catch (error) {
        setMessage(roomsMessage, error.message, 'error');
        control.disabled = false;
    }
}

function renderReservation(reservation) {
    const row = element('li', 'slot', '');
    const time = reservation.date + ' · ' + reservation.start + ' – ' + reservation.end;
    const detail = element('div', 'reservation-detail', '');
    detail.append(element('strong', '', reservation.roomName),
        element('span', 'reservation-date', time + ' · ' + reservation.student));

    const status = element('span', 'slot-status reservation-status', reservation.status);
    status.dataset.status = reservation.status;
    const actions = element('div', 'slot-actions', '');
    actions.append(status);

    if (reservation.status === 'Confirmed') {
        const name = reservation.student + ', ' + reservation.roomName + ', ' + time;
        const ask = button('Cancel booking', 'Cancel booking of ' + name, () => {
            const yes = button('Yes, cancel', 'Yes, cancel booking of ' + name,
                () => cancelReservation(reservation, yes), 'cancel-booking');
            const keep = button('Keep', 'Keep booking of ' + name, () => {
                actions.replaceChildren(status, ask);
                ask.focus();
            }, 'secondary');
            actions.replaceChildren(status, yes, keep);
            keep.focus();
        }, 'cancel-booking');
        actions.append(ask);
    }
    row.append(detail, actions);
    return row;
}

async function loadReservations() {
    listRequest?.abort();
    listRequest = new AbortController();
    const signal = listRequest.signal;
    try {
        const query = new URLSearchParams(new FormData(filters));
        const reservations = await request('/api/admin/reservations?' + query, { signal });
        if (signal.aborted) {
            return;
        }
        reservationList.replaceChildren(...reservations.map(renderReservation));
        setMessage(reservationsMessage, reservations.length ? '' : 'No reservations match these filters.');
    } catch (error) {
        if (!signal.aborted) {
            reservationList.replaceChildren();
            setMessage(reservationsMessage, error.message, 'error');
        }
    }
}

async function cancelReservation(reservation, control) {
    control.disabled = true;
    try {
        await post('/api/reservations/' + reservation.id + '/cancel');
        await loadReservations();
        setMessage(reservationsMessage, 'Booking of ' + reservation.student + ' cancelled.', 'success');
    } catch (error) {
        await loadReservations();
        setMessage(reservationsMessage, error.message, 'error');
    }
}

filters.addEventListener('submit', event => event.preventDefault());
filters.addEventListener('change', loadReservations);

request('/api/session').then(details => {
    session = details;
    document.querySelector('#account-name').textContent = session.username;
    return Promise.all([loadRooms(), loadReservations()]);
}).catch(error => setMessage(roomsMessage, error.message, 'error'));
