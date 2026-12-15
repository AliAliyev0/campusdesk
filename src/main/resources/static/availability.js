const roomSelect = document.querySelector('#room');
const dateInput = document.querySelector('#date');
const filters = document.querySelector('.filters');
const schedule = document.querySelector('.schedule');
const heading = document.querySelector('#schedule-heading');
const scheduleDate = document.querySelector('#schedule-date');
const roomState = document.querySelector('#room-state');
const slots = document.querySelector('#slots');
const statusMessage = document.querySelector('#status-message');

let request;

function localDate() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return [now.getFullYear(), month, day].join('-');
}

async function readJson(url, signal) {
    const response = await fetch(url, { signal });
    if (!response.ok) {
        throw new Error('The availability request failed');
    }
    return response.json();
}

function showMessage(message, busy = false) {
    schedule.setAttribute('aria-busy', String(busy));
    heading.textContent = 'Daily schedule';
    scheduleDate.hidden = true;
    roomState.hidden = true;
    slots.hidden = true;
    statusMessage.hidden = false;
    statusMessage.textContent = message;
}

function renderSlot({ start, end, booked }) {
    const row = document.createElement('li');
    row.className = 'slot';
    row.dataset.booked = String(booked);

    const time = document.createElement('span');
    time.className = 'slot-time';
    time.textContent = start + ' – ' + end;

    const status = document.createElement('span');
    status.className = 'slot-status';
    status.textContent = booked ? 'Booked' : 'Free';

    row.append(time, status);
    return row;
}

function showAvailability({ room, date, slots: daySlots }) {
    heading.textContent = room.name;
    scheduleDate.textContent = new Intl.DateTimeFormat('en', { dateStyle: 'full' })
        .format(new Date(date + 'T00:00:00'));
    scheduleDate.hidden = false;
    roomState.dataset.open = String(room.open);
    roomState.textContent = room.open ? 'Open for booking' : 'Closed for booking';
    roomState.hidden = false;
    statusMessage.hidden = true;
    slots.replaceChildren(...daySlots.map(renderSlot));
    slots.hidden = false;
    schedule.setAttribute('aria-busy', 'false');
}

async function loadAvailability() {
    request?.abort();
    if (!roomSelect.value || !dateInput.value) {
        showMessage('Select a room and date to view availability.');
        return;
    }

    request = new AbortController();
    const signal = request.signal;
    const query = new URLSearchParams({ date: dateInput.value });
    showMessage('Loading availability…', true);

    try {
        const url = '/api/rooms/' + encodeURIComponent(roomSelect.value) + '/availability?' + query;
        const data = await readJson(url, signal);
        if (!signal.aborted) {
            showAvailability(data);
        }
    } catch (error) {
        if (!signal.aborted) {
            showMessage('Availability is unavailable right now. Change the room or date to try again.');
        }
    }
}

async function loadRooms() {
    try {
        const rooms = await readJson('/api/rooms');
        if (!rooms.length) {
            roomSelect.replaceChildren(new Option('No rooms available', ''));
            showMessage('There are no rooms to display.');
            return;
        }

        roomSelect.replaceChildren(...rooms.map(room => new Option(room.name, String(room.id))));
        roomSelect.disabled = false;
        await loadAvailability();
    } catch (error) {
        roomSelect.replaceChildren(new Option('Rooms unavailable', ''));
        showMessage('Rooms could not be loaded. Refresh the page to try again.');
    }
}

dateInput.value = localDate();
filters.addEventListener('submit', event => {
    event.preventDefault();
    loadAvailability();
});
filters.addEventListener('change', loadAvailability);
loadRooms();
