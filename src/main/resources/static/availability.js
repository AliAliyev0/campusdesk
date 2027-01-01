import { $, api, button, campusNow, CHECK_IN, clock, dayName, element, loadNotifications, locale, minutes, notify, post, session, shiftDate, startSession, t, translateMessage } from '/common.js';
import { byPlace, detailsOf, hasBoard } from '/rooms.js';

const OPENING = 8 * 60;
const CLOSING = 22 * 60;
const STEP = 30;
/** As in BookingPeriodRule. */
const DAYS_AHEAD = 60;
const PARTS = [['Morning', OPENING, 12 * 60], ['Afternoon', 12 * 60, 18 * 60], ['Evening', 18 * 60, CLOSING]];

const roomList = $('#rooms');
const dialog = $('#booking');
const form = $('#booking form');
const weeks = $('#weeks');
const notice = $('#notice');

let date = '';
let firstDay = '';
let days = [];
let bookings = [];
let waits = [];
let length = 60;
/** The time in the open dialog: { day, start, end, state }, or null. */
let choice = null;
/** The dates that can be booked every week, once they were checked. */
let series = null;
let dayRequest;
let busy = false;

function span(from, to) {
    return clock(from) + ' – ' + clock(to);
}

/** The seats that are free for all of this time. A booking without a seat holds the whole room. */
function freeSeats({ room, seatBookings }, from, to) {
    const taken = seatBookings.filter(entry => minutes(entry.start) < to && from < minutes(entry.end)).map(entry => entry.seat);
    return taken.includes(null) ? []
        : Array.from({ length: room.seats }, (_, index) => index + 1).filter(seat => !taken.includes(seat));
}

/** What a time means: free, taken by somebody else, the student's own booking, or not possible. */
function judge(day, from, to) {
    const { room, slots, closedReason } = day;
    const now = campusNow();
    if (!room.open || closedReason || to > CLOSING || date < now.date || (date === now.date && from <= now.minute)) {
        return 'impossible';
    }
    if (bookings.some(booking => booking.status === 'Confirmed' && booking.roomId === room.id && booking.date === date
        && minutes(booking.start) < to && from < minutes(booking.end))) {
        return 'own';
    }
    const free = room.seats ? freeSeats(day, from, to).length
        : !slots.some(slot => slot.booked && minutes(slot.start) < to && from < minutes(slot.end));
    return free ? 'free' : 'taken';
}

/* ---- days ---- */

function format(value, parts) {
    return new Intl.DateTimeFormat(locale, parts).format(new Date(value + 'T00:00:00'));
}

function renderDays() {
    const today = campusNow().date;
    $('#earlier').disabled = firstDay <= today;
    const last = shiftDate(today, DAYS_AHEAD);
    $('#later').disabled = shiftDate(firstDay, 7) > last;
    $('#other-day').min = today;
    $('#other-day').max = last;
    $('#other-day').value = date;
    $('#days').replaceChildren(...Array.from({ length: 7 }, (_, index) => {
        const value = shiftDate(firstDay, index);
        const control = button('', () => showDay(value), { label: dayName(value, true) });
        control.append(element('small', '', value === today ? t('Today') : format(value, { weekday: 'short' })),
            element('span', '', format(value, { day: 'numeric', month: 'short' })));
        control.setAttribute('aria-pressed', value === date);
        control.disabled = value > last;
        return control;
    }));
}

function showDay(value) {
    if (busy || !value) {
        return;
    }
    const focused = $('#days').contains(document.activeElement);
    const today = campusNow().date;
    const last = shiftDate(today, DAYS_AHEAD);
    date = value < today ? today : value > last ? last : value;
    if (date < firstDay || date > shiftDate(firstDay, 6)) {
        firstDay = date;
    }
    renderDays();
    if (focused) {
        $('#days [aria-pressed="true"]')?.focus();
    }
    loadDay();
}

/* ---- rooms ---- */

const LABELS = {
    free: '{0}, {1}, free',
    taken: '{0}, {1}, taken',
    own: '{0}, {1}, your booking',
    impossible: '{0}, {1}, not enough time for this length'
};

function timeButton(day, start) {
    // The colour is that of the half hour itself. A free one may still be too short for the chosen length.
    const now = judge(day, start, start + STEP);
    const state = now === 'free' ? judge(day, start, start + length) === 'free' ? 'free' : 'impossible' : now;
    const left = day.room.seats && state === 'free' ? freeSeats(day, start, start + length).length : 0;
    const control = button(clock(start), () => openDialog(day, start, start + length), { className: 'time',
        label: t(LABELS[state], t(day.room.name), span(start, start + length)) + (left ? ', ' + t('{0} seats free', left) : '') });
    if (day.room.seats) {
        control.append(element('small', '', left ? t('{0} free', left) : state === 'taken' ? t('Full') : state === 'own' ? t('Yours') : '–'));
    }
    control.dataset.state = state;
    control.dataset.key = day.room.id + ' ' + start;
    control.disabled = !session?.student || state === 'own' || state === 'impossible';
    return control;
}

function renderRoom(day) {
    const { room, closedReason } = day;
    const card = element('section', 'room');
    card.append(element('h3', '', t(room.name)), element('p', 'muted small', [t(detailsOf(room)),
        t(room.seats ? 'You choose your seat' : 'Booked as a whole')].filter(Boolean).join(' · ')));
    if (!room.open || closedReason) {
        card.append(element('p', 'room-closed', closedReason ? t('Closed: {0}', closedReason) : t('Closed for bookings')));
        return card;
    }
    const now = campusNow();
    const first = date === now.date ? now.minute + 1 : OPENING;
    PARTS.forEach(([name, from, to]) => {
        const times = element('div', 'times');
        for (let start = from; start < to; start += STEP) {
            if (start >= first) {
                times.append(timeButton(day, start));
            }
        }
        if (times.childElementCount) {
            card.append(element('h4', '', t(name)), times);
        }
    });
    if (!card.querySelector('.time')) {
        card.append(element('p', 'room-closed', t('No more times today')));
    }
    return card;
}

function renderRooms() {
    const focused = document.activeElement?.dataset?.key;
    roomList.replaceChildren(...days.map(renderRoom));
    if (focused) {
        roomList.querySelector('[data-key="' + focused + '"]')?.focus({ preventScroll: true });
    }
    $('#help').hidden = !days.length;
    $('#help').textContent = session?.student
        ? t('Crossed-out times are taken. Click one to be told when it becomes free. Dark blue times are yours. Pale times are too short for the chosen length.')
        : t('Only students can book rooms.');
}

/* ---- dialog ---- */

function openDialog(day, start, end) {
    choice = { day, start, end, state: judge(day, start, end), seat: null };
    series = null;
    weeks.value = 1;
    notify(notice, '');
    renderPlan();
    renderDialog();
    dialog.showModal();
    $('#booking-title').focus();
}

function isWaiting({ day, start, end }) {
    return waits.some(entry => entry.roomId === day.room.id && entry.date === date
        && entry.start === clock(start) && entry.end === clock(end));
}

function checkInRule({ day, start }) {
    return t(day.room.seats ? 'Check in between {0} and {1}, or the seat is given away.'
        : 'Check in between {0} and {1}, or the room is given away.', clock(start - CHECK_IN), clock(start + CHECK_IN));
}

/** The seats of the room as they stand, two on each side of the aisle. */
function renderPlan() {
    const { day, start, end } = choice;
    const free = day.room.seats ? freeSeats(day, start, end) : [];
    $('#board').hidden = !hasBoard(day.room);
    $('#plan').replaceChildren(...Array.from({ length: day.room.seats }, (_, index) => {
        const seat = index + 1;
        const label = element('label');
        const input = element('input');
        input.type = 'radio';
        input.name = 'seat';
        input.value = seat;
        input.disabled = !free.includes(seat);
        input.checked = choice.seat === seat;
        input.setAttribute('aria-label', t(input.disabled ? 'Seat {0}, taken' : 'Seat {0}', seat));
        label.append(input, element('span', '', String(seat)));
        return label;
    }));
}

function renderDialog() {
    const { day, start, end, state, seat } = choice;
    const seats = day.room.seats > 0;
    const free = state === 'free';
    const taken = state === 'taken';
    const waiting = taken && isWaiting(choice);
    $('#booking-title').textContent = t(free ? seats ? 'Choose your seat' : 'Book this room?' : taken ? seats ? 'No seat is free at this time' : 'This time is taken' : 'This time cannot be booked');
    $('#chosen-room').textContent = t(day.room.name);
    $('#chosen-day').textContent = dayName(date, true);
    $('#chosen-time').textContent = span(start, end);
    $('#seats').hidden = !free || !seats;
    showSeat(free && seats ? seat ?? '–' : null);
    $('#repeat').hidden = !free;
    $('#series').hidden = !series;
    $('#hint').textContent = free ? checkInRule(choice)
        : taken ? t('You are told here when it becomes free. The first to book gets it.') : '';
    $('#done-link').hidden = true;
    const submit = $('#submit');
    submit.hidden = !free && !taken;
    submit.disabled = busy || waiting || series?.length === 0 || (free && seats && !seat);
    submit.textContent = free && seats && !seat ? t('Choose a seat') : taken ? t(waiting ? 'You are on the waiting list' : 'Tell me when it is free')
        : series ? (series.length > 1 ? t('Book these {0} days', series.length) : t(series.length ? 'Book this day' : 'No day is free'))
            : Number(weeks.value) > 1 ? t('Check the {0} weeks', weeks.value) : t('Book');
}

function showSeat(seat) {
    $('#chosen-seat').textContent = seat ?? '';
    $('#chosen-seat').hidden = !seat;
    $('#chosen-seat-label').hidden = !seat;
}

/** The same dialog then says what was done. */
function finish(title, text, link = t('See my bookings')) {
    choice = null;
    $('#booking-title').textContent = title;
    $('#hint').textContent = text;
    $('#done-link').textContent = link;
    $('#done-link').hidden = false;
    [$('#seats'), $('#repeat'), $('#series'), $('#submit')].forEach(node => { node.hidden = true; });
    $('#booking-title').focus();
}

/** Shows which weeks can be booked. Nothing is booked before the student confirms. */
async function checkWeeks(request) {
    const result = await post('/api/reservations/weekly/check', { ...request, weeks: Number(weeks.value) });
    series = result.filter(week => !week.problem).map(week => week.date);
    $('#series').replaceChildren(...result.map(week => {
        const item = element('li', week.problem ? 'bad' : '');
        item.append(element('strong', '', dayName(week.date)), element('span', '', week.problem ? translateMessage(week.problem) : t('Free')));
        return item;
    }));
}

async function send() {
    const { day, start, end, state, seat } = choice;
    const booked = t(seat ? 'Your seat is booked' : 'Your room is booked');
    const rule = checkInRule(choice);
    const request = { roomId: day.room.id, seat, date, start: clock(start), end: clock(end) };
    if (state === 'taken') {
        await post('/api/waiting', request);
        finish(t('You are on the waiting list'), t('You are told here when it becomes free. The first to book gets it.'),
            t('See my waiting list'));
    } else if (series) {
        const dates = series;
        await post('/api/reservations/weekly', { roomId: request.roomId, seat, dates, start: request.start, end: request.end });
        $('#chosen-day').textContent = dates.map(value => dayName(value)).join(', ');
        finish(booked, t('You can cancel each day on its own.'));
    } else if (Number(weeks.value) > 1) {
        await checkWeeks(request);
        return;
    } else {
        await post('/api/reservations', request);
        finish(booked, rule);
    }
    await refresh();
}

function setBusy(value) {
    busy = value;
    $('#seats').disabled = value;
    form.querySelectorAll('button, select').forEach(control => { control.disabled = value; });
}

/** After a rejected booking, the plan shows what is free now. */
function updateChoice() {
    const day = days.find(({ room }) => room.id === choice?.day.room.id);
    if (!day) {
        return;
    }
    const { start, end, seat } = choice;
    const kept = day.room.seats && freeSeats(day, start, end).includes(seat) ? seat : null;
    choice = { day, start, end, state: judge(day, start, end), seat: kept };
    renderPlan();
}

async function submit() {
    if (busy || !choice) {
        return;
    }
    setBusy(true);
    notify(notice, '');
    let problem = '';
    try {
        await send();
    } catch (error) {
        problem = error.message.replace(/\.$/, '') + '.' + (series ? ' ' + t('Nothing was booked. Check the weeks again.') : '');
        series = null;
        await refresh();
        updateChoice();
    }
    setBusy(false);
    if (choice) {
        renderDialog();
    }
    notify(notice, problem, 'error');
}

/* ---- data ---- */

async function loadDay() {
    dayRequest?.abort();
    dayRequest = new AbortController();
    const { signal } = dayRequest;
    const wanted = date;
    $('#day-title').textContent = dayName(date, true);
    roomList.setAttribute('aria-busy', 'true');
    try {
        const rooms = await api('/api/rooms', { signal });
        const loaded = await Promise.all(rooms.sort(byPlace).map(room =>
            api('/api/rooms/' + room.id + '/availability?date=' + wanted, { signal })));
        if (signal.aborted) {
            return;
        }
        days = loaded;
        notify($('#load-notice'), days.length ? '' : t('There are no rooms yet.'));
    } catch (error) {
        if (signal.aborted) {
            return;
        }
        days = [];
        notify($('#load-notice'), t('The rooms could not be loaded.') + ' ' + error.message, 'error');
    }
    renderRooms();
    roomList.setAttribute('aria-busy', 'false');
}

async function loadBookings() {
    if (session?.student) {
        [bookings, waits] = await Promise.all([api('/api/reservations/mine').catch(() => bookings),
            api('/api/waiting').catch(() => waits)]);
    }
}

async function refresh() {
    await loadBookings();
    await loadDay();
}

/** Keeps an open page up to date, but never while the dialog is open. */
async function update() {
    loadNotifications();
    if (busy || document.hidden || dialog.open) {
        return;
    }
    const today = campusNow().date;
    if (date < today) {
        showDay(today);
        return;
    }
    await refresh();
}

form.addEventListener('submit', event => {
    event.preventDefault();
    submit();
});
$('#plan').addEventListener('change', event => {
    choice.seat = Number(event.target.value);
    series = null;
    notify(notice, '');
    renderDialog();
});
weeks.addEventListener('change', () => {
    series = null;
    notify(notice, '');
    renderDialog();
});
$('#close').addEventListener('click', () => dialog.close());
dialog.addEventListener('cancel', event => {
    if (busy) {
        event.preventDefault();
    }
});
dialog.addEventListener('close', () => {
    if (!dialog.open) {
        choice = null;
    }
});
$('#lengths').addEventListener('change', event => {
    length = Number(event.target.value);
    renderRooms();
});
$('#earlier').addEventListener('click', () => {
    const today = campusNow().date;
    const first = shiftDate(firstDay, -7);
    firstDay = first < today ? today : first;
    showDay(firstDay);
});
$('#later').addEventListener('click', () => {
    firstDay = shiftDate(firstDay, 7);
    showDay(firstDay);
});
$('#other-day').addEventListener('change', event => showDay(event.target.value));

await startSession().catch(() => {});
// A link of a notification names the room and the time.
const wanted = new URLSearchParams(location.search);
history.replaceState(null, '', '/');
await Promise.all([loadBookings(), loadNotifications()]);
firstDay = campusNow().date;
// Shortly before closing time nothing can be booked today, so the plan starts with tomorrow.
date = firstDay;
date = (/^\d{4}-\d\d-\d\d$/.test(wanted.get('date')) && wanted.get('date')) || (campusNow().minute >= CLOSING - STEP ? shiftDate(firstDay, 1) : firstDay);
showDay(date);
if (wanted.has('room')) {
    await loadDay();
    const day = days.find(({ room }) => room.id === Number(wanted.get('room')));
    const [start, end] = ['start', 'end'].map(name => minutes(wanted.get(name) ?? ''));
    if (day && session?.student && start < end) {
        openDialog(day, start, end);
    }
}
setInterval(update, 30000);
