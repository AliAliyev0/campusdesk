import { $, api, button, dayName, element, notify, post, session, startSession } from '/common.js';

const OPENING = 8 * 60;
const CLOSING = 22 * 60;
const LENGTHS = [30, 60, 90, 120];

const board = $('#board');
const dateInput = $('#date');
const notice = $('#notice');
const bookingsNotice = $('#my-bookings-notice');

let days = [];
let bookings = [];
let selection = null;
let boardRequest;
let busy = false;

function minutes(time) {
    const [hours, rest] = time.split(':').map(Number);
    return hours * 60 + rest;
}

function clock(total) {
    return [Math.floor(total / 60), total % 60].map(part => String(part).padStart(2, '0')).join(':');
}

function span(start, end) {
    return clock(start) + ' – ' + clock(end);
}

/** Date and time on campus, which can differ from the visitor's own time zone. */
function campusNow() {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
        timeZone: session?.timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date()).map(part => [part.type, part.value]));
    return { date: [parts.year, parts.month, parts.day].join('-'), minute: minutes(parts.hour + ':' + parts.minute) };
}

/** The first minute of the chosen day that can still be booked, rounded up to a quarter of an hour. */
function firstBookable() {
    const now = campusNow();
    if (dateInput.value !== now.date) {
        return dateInput.value < now.date ? CLOSING : OPENING;
    }
    return Math.max(OPENING, Math.ceil((now.minute + 1) / 15) * 15);
}

function place(node, start, end) {
    const scale = 100 / (CLOSING - OPENING);
    node.style.left = (start - OPENING) * scale + '%';
    node.style.width = (end - start) * scale + '%';
    return node;
}

/** A decorative line at one point in time. */
function mark(tag, className, time, text = '') {
    const node = place(element(tag, className, text), time, time);
    node.style.width = '';
    node.setAttribute('aria-hidden', 'true');
    return node;
}

function startTimes({ from, to }) {
    const times = [from];
    for (let time = Math.floor(from / 30) * 30 + 30; time < to; time += 30) {
        times.push(time);
    }
    return times;
}

function chooseStart(start) {
    const left = selection.to - start;
    selection.start = start;
    selection.length = Math.min(selection.length, 120, left);
    if (left >= 30 && !LENGTHS.includes(selection.length)) {
        selection.length = LENGTHS.findLast(length => length <= left);
    }
}

function select(room, from, to, event) {
    if (busy) {
        return;
    }
    selection = { room, from, to, start: from, length: 60 };
    let start = from;
    if (event.detail) {
        const box = event.currentTarget.getBoundingClientRect();
        const clicked = from + (event.clientX - box.left) / box.width * (to - from);
        start = startTimes(selection).findLast(time => time <= clicked) ?? from;
    }
    chooseStart(start);
    notify(notice, '');
    renderBoard();
    $('#start').focus({ preventScroll: true });
}

function clearSelection() {
    selection = null;
    renderBoard();
}

function renderSlot(room, slot, bookable) {
    const start = minutes(slot.start);
    const end = minutes(slot.end);
    if (slot.booked) {
        const own = bookings.some(booking => booking.status === 'Confirmed' && booking.roomId === room.id
            && booking.date === dateInput.value && booking.start === slot.start);
        const block = place(element('li', own ? 'block own' : 'block'), start, end);
        block.setAttribute('aria-label', (own ? 'Your booking, ' : 'Taken, ') + span(start, end));
        block.append(element('span', '', own ? 'Yours' : 'Taken'));
        block.title = span(start, end);
        return [block];
    }

    const from = room.open ? Math.min(Math.max(start, bookable), end) : end;
    const items = [];
    if (start < from) {
        const label = (room.open ? 'Over' : 'Closed') + ', ' + span(start, from);
        const past = place(element('li', 'unavailable'), start, from);
        past.setAttribute('aria-label', label);
        items.push(past);
    }
    if (from < end) {
        const free = place(element('li', 'free'), from, end);
        const freeLabel = element('span', '', selection?.room.id === room.id ? '' : 'Free');
        if (session?.student) {
            const choose = button('', event => select(room, from, end, event),
                { label: 'Book ' + room.name + ', free ' + span(from, end) });
            choose.append(freeLabel);
            free.append(choose);
        } else {
            free.append(freeLabel);
            free.setAttribute('aria-label', 'Free, ' + span(from, end));
        }
        items.push(free);
    }
    return items;
}

function renderPicker() {
    const form = element('form', 'picker');
    const start = element('select');
    start.id = 'start';
    start.append(...startTimes(selection).map(time => new Option(clock(time), time)));
    start.value = selection.start;
    start.addEventListener('change', () => {
        chooseStart(Number(start.value));
        renderBoard();
        $('#start').focus({ preventScroll: true });
    });
    const startLabel = element('label', '', 'Start');
    startLabel.htmlFor = 'start';
    const startField = element('div', 'start');
    startField.append(startLabel, start);

    const left = selection.to - selection.start;
    const choices = left < 30 ? [left] : LENGTHS;
    const lengths = element('div', 'lengths');
    lengths.append(...choices.map(length => {
        const input = element('input');
        input.type = 'radio';
        input.name = 'length';
        input.value = length;
        input.checked = length === selection.length;
        input.disabled = length > left;
        input.addEventListener('change', () => {
            selection.length = length;
            renderBoard();
            $('.lengths input:checked').focus({ preventScroll: true });
        });
        const label = element('label');
        label.append(input, element('span', '', length < 60 ? length + ' min' : length / 60 + ' h'));
        return label;
    }));
    const lengthField = element('fieldset');
    lengthField.append(element('legend', '', 'Length'), lengths);

    const submit = element('button', 'primary', 'Book ' + span(selection.start, selection.start + selection.length));
    const actions = element('div', 'picker-actions');
    actions.append(submit, button('Discard', clearSelection));
    const message = element('p', 'notice');
    message.setAttribute('role', 'status');
    form.append(startField, lengthField, actions, message);
    form.addEventListener('submit', event => {
        event.preventDefault();
        book(form, message);
    });
    return form;
}

function renderRoom({ room, slots }, bookable, now) {
    const row = element('section', 'room');
    row.setAttribute('aria-label', room.name);
    const heading = element('div', 'room-heading');
    heading.append(element('div', 'room-name', room.name));
    if (!room.open) {
        heading.append(element('div', 'room-note', 'Closed for booking'));
    }

    const track = element('ol', 'track');
    for (let hour = OPENING; hour <= CLOSING; hour += 60) {
        track.append(mark('li', 'hour', hour));
    }
    track.append(...slots.flatMap(slot => renderSlot(room, slot, bookable)));
    if (dateInput.value === now.date && now.minute > OPENING && now.minute < CLOSING) {
        track.append(mark('li', 'now', now.minute));
    }
    const line = element('div', 'board-line');
    line.append(heading, track);
    row.append(line);

    if (selection?.room.id === room.id) {
        const pick = place(element('li', 'pick'), selection.start, selection.start + selection.length);
        pick.setAttribute('aria-hidden', 'true');
        track.append(pick);
        row.append(renderPicker());
    }
    return row;
}

function renderBoard() {
    const axis = element('div', 'axis');
    axis.setAttribute('aria-hidden', 'true');
    for (let hour = OPENING; hour <= CLOSING; hour += 120) {
        const label = mark('span', '', hour, clock(hour).slice(0, 2));
        label.append(element('small', '', ':00'));
        axis.append(label);
    }
    const line = element('div', 'board-line');
    line.append(element('div'), axis);
    const bookable = firstBookable();
    const now = campusNow();
    board.replaceChildren(line, ...days.map(day => renderRoom(day, bookable, now)));
}

async function loadBoard() {
    boardRequest?.abort();
    boardRequest = new AbortController();
    const { signal } = boardRequest;
    const date = dateInput.value;
    board.setAttribute('aria-busy', 'true');
    try {
        const rooms = await api('/api/rooms', { signal });
        const loaded = await Promise.all(rooms.map(room =>
            api('/api/rooms/' + room.id + '/availability?date=' + date, { signal })));
        if (signal.aborted) {
            return;
        }
        days = loaded;
        renderBoard();
        board.hidden = !days.length;
        if (!days.length) {
            notify(notice, 'There are no rooms yet.');
        }
    } catch (error) {
        if (signal.aborted) {
            return;
        }
        board.hidden = true;
        notify(notice, 'The rooms could not be loaded. ' + error.message, 'error');
    }
    board.setAttribute('aria-busy', 'false');
}

function showDay() {
    if (!dateInput.value) {
        return;
    }
    selection = null;
    notify(notice, '');
    $('#day').textContent = dayName(dateInput.value, true);
    $('#today').disabled = dateInput.value === campusNow().date;
    loadBoard();
}

function moveDay(offset) {
    const [year, month, day] = (dateInput.value || campusNow().date).split('-').map(Number);
    dateInput.value = new Date(Date.UTC(year, month - 1, day + offset)).toISOString().slice(0, 10);
    showDay();
}

async function book(form, message) {
    if (busy) {
        return;
    }
    const { room, start, length } = selection;
    busy = true;
    form.querySelectorAll('button, input, select').forEach(control => { control.disabled = true; });
    try {
        await post('/api/reservations',
            { roomId: room.id, date: dateInput.value, start: clock(start), end: clock(start + length) });
        selection = null;
        await loadBookings();
        await loadBoard();
        notify(notice, room.name + ' is booked for you, ' + span(start, start + length) + '.', 'success');
        notice.focus();
    } catch (error) {
        if (error.status === 409) {
            selection = null;
            await loadBoard();
            notify(notice, error.message + '. Choose another time.', 'error');
            notice.focus();
        } else {
            renderBoard();
            notify(board.querySelector('.picker .notice') ?? message, error.message, 'error');
        }
    } finally {
        busy = false;
    }
}

function renderBooking(booking, current) {
    const row = element('li', current ? 'booking-row' : 'booking-row quiet');
    const actions = element('div', 'row-actions');
    if (current) {
        actions.append(button('Cancel booking', () => cancelBooking(booking), {
            className: 'danger',
            label: 'Cancel booking of ' + booking.roomName + ', ' + dayName(booking.date) + ', ' + booking.start
        }));
    } else {
        actions.append(element('span', '', booking.status === 'Confirmed' ? 'Over' : booking.status));
    }
    row.append(element('span', '', dayName(booking.date)), element('span', '', booking.start + ' – ' + booking.end),
        element(current ? 'strong' : 'span', '', booking.roomName), actions);
    return row;
}

async function loadBookings() {
    if (!session?.student) {
        return;
    }
    $('#my-bookings').hidden = false;
    try {
        bookings = await api('/api/reservations/mine');
    } catch (error) {
        notify(bookingsNotice, 'Your bookings could not be loaded. ' + error.message, 'error');
        return;
    }
    const now = campusNow();
    const isCurrent = booking => booking.status === 'Confirmed'
        && (booking.date > now.date || (booking.date === now.date && minutes(booking.end) > now.minute));
    const current = bookings.filter(isCurrent);
    const earlier = bookings.filter(booking => !isCurrent(booking)).reverse();
    $('#upcoming').replaceChildren(...current.map(booking => renderBooking(booking, true)));
    $('#earlier').hidden = !earlier.length;
    $('#earlier summary').textContent = 'Past and cancelled (' + earlier.length + ')';
    $('#earlier ol').replaceChildren(...earlier.map(booking => renderBooking(booking, false)));
    notify(bookingsNotice, current.length ? '' : 'You have no upcoming bookings. Choose a free time above to book a room.');
}

async function cancelBooking(booking) {
    if (busy) {
        return;
    }
    busy = true;
    try {
        await post('/api/reservations/' + booking.id + '/cancel');
        selection = null;
        await loadBookings();
        await loadBoard();
        notify(bookingsNotice, booking.roomName + ', ' + booking.start + ' – ' + booking.end + ' is cancelled.', 'success');
    } catch (error) {
        notify(bookingsNotice, error.message, 'error');
    } finally {
        busy = false;
    }
}

$('#date-form').addEventListener('submit', event => event.preventDefault());
dateInput.addEventListener('change', showDay);
$('#previous-day').addEventListener('click', () => moveDay(-1));
$('#next-day').addEventListener('click', () => moveDay(1));
$('#today').addEventListener('click', () => {
    dateInput.value = campusNow().date;
    showDay();
});

await startSession().catch(() => {});
$('#hint').textContent = session?.student ? 'Choose a free time in a room to book it.'
    : session?.username ? '' : 'Sign in to book a free time.';
dateInput.value = campusNow().date;
await loadBookings();
showDay();
