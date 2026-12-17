const roomSelect = document.querySelector('#room');
const dateInput = document.querySelector('#date');
const filters = document.querySelector('.filters');
const schedule = document.querySelector('.schedule');
const heading = document.querySelector('#schedule-heading');
const scheduleDate = document.querySelector('#schedule-date');
const roomState = document.querySelector('#room-state');
const slots = document.querySelector('#slots');
const statusMessage = document.querySelector('#status-message');
const accountName = document.querySelector('#account-name');
const signIn = document.querySelector('#sign-in');
const signOut = document.querySelector('#sign-out');
const booking = document.querySelector('.booking');
const bookingSelection = document.querySelector('#booking-selection');
const bookingForm = document.querySelector('#booking-form');
const bookingFields = document.querySelector('#booking-fields');
const bookingStart = document.querySelector('#booking-start');
const bookingEnd = document.querySelector('#booking-end');
const bookingMessage = document.querySelector('#booking-message');

let request;
let session;
let submitting = false;

function campusDateTime() {
    const formatter = new Intl.DateTimeFormat('en-GB', {
        timeZone: session?.timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    });
    const parts = Object.fromEntries(formatter.formatToParts(new Date()).map(part => [part.type, part.value]));
    return { date: [parts.year, parts.month, parts.day].join('-'), time: parts.hour + ':' + parts.minute };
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

function minutes(time) {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
}

function clockTime(total) {
    return [Math.floor(total / 60), total % 60].map(part => String(part).padStart(2, '0')).join(':');
}

function firstBookableMinute(date) {
    const now = campusDateTime();
    if (date < now.date) {
        return 24 * 60;
    }
    if (date > now.date) {
        return 0;
    }
    return minutes(now.time) + 1;
}

function selectInterval(room, date, start, end) {
    bookingSelection.textContent = room.name + ' · ' + date;
    bookingStart.value = clockTime(start);
    bookingEnd.value = clockTime(Math.min(start + 60, end));
    setBookingMessage('');
    bookingForm.hidden = false;
    booking.hidden = false;
    bookingStart.focus();
}

function renderSlot({ start, end, booked }, room, date, firstMinuteOfDay) {
    const row = document.createElement('li');
    row.className = 'slot';
    row.dataset.booked = String(booked);

    const time = document.createElement('span');
    time.className = 'slot-time';
    time.textContent = start + ' – ' + end;

    const status = document.createElement('span');
    status.className = 'slot-status';
    status.textContent = booked ? 'Booked' : 'Free';

    const actions = document.createElement('div');
    actions.className = 'slot-actions';
    actions.append(status);

    const firstMinute = Math.max(minutes(start), firstMinuteOfDay);
    const lastMinute = minutes(end);
    if (!booked && room.open && session?.student && firstMinute < lastMinute) {
        const select = document.createElement('button');
        select.type = 'button';
        select.disabled = submitting;
        select.dataset.slotStart = start;
        select.textContent = 'Select';
        select.setAttribute('aria-label', 'Select free interval ' + start + ' to ' + end);
        select.addEventListener('click', () => selectInterval(room, date, firstMinute, lastMinute));
        actions.append(select);
    }

    row.append(time, actions);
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
    const firstMinute = firstBookableMinute(date);
    slots.replaceChildren(...daySlots.map(slot => renderSlot(slot, room, date, firstMinute)));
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

async function loadSession() {
    try {
        session = await readJson('/api/session');
        if (session.username) {
            accountName.textContent = session.username;
            accountName.hidden = false;
            signIn.hidden = true;
            signOut.hidden = false;
        }
    } catch {
        session = null;
    }
}

function setBookingMessage(message, state = '') {
    bookingMessage.textContent = message;
    bookingMessage.dataset.state = state;
}

function changeSchedule() {
    booking.hidden = true;
    setBookingMessage('');
    loadAvailability();
}

bookingForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (submitting) {
        return;
    }

    const start = bookingStart.value;
    const end = bookingEnd.value;
    submitting = true;
    bookingFields.disabled = true;
    roomSelect.disabled = true;
    dateInput.disabled = true;
    slots.querySelectorAll('button').forEach(button => { button.disabled = true; });
    setBookingMessage('Confirming booking…');

    try {
        const response = await fetch('/api/reservations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', [session.csrfHeader]: session.csrfToken },
            body: JSON.stringify({
                roomId: Number(roomSelect.value), date: dateInput.value, start, end
            })
        });
        if (response.status === 401 || response.status === 403) {
            signIn.hidden = false;
            setBookingMessage('Sign in again with a student account to book this time.', 'error');
            return;
        }
        if (!response.ok) {
            const problem = await response.json();
            setBookingMessage(problem.detail || 'The booking could not be confirmed.', 'error');
            if (response.status === 409) {
                await loadAvailability();
            }
            return;
        }

        const result = await response.json();
        bookingForm.hidden = true;
        setBookingMessage(result.status + ' · ' + start + ' – ' + end + ' · Booking #' + result.id, 'success');
        await loadAvailability();
    } catch {
        setBookingMessage('The booking could not be confirmed. Check the schedule and try again.', 'error');
    } finally {
        submitting = false;
        bookingFields.disabled = false;
        roomSelect.disabled = false;
        dateInput.disabled = false;
        slots.querySelectorAll('button').forEach(button => { button.disabled = false; });
    }
});

filters.addEventListener('submit', event => {
    event.preventDefault();
    changeSchedule();
});
filters.addEventListener('change', changeSchedule);
loadSession().then(() => {
    dateInput.value = campusDateTime().date;
    return loadRooms();
});
