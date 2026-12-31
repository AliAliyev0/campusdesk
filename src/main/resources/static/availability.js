import { $, api, button, campusNow, cancellationReason, dayName, element, notify, outcome, post, send, session, shiftDate, startSession } from '/common.js';
import { byPlace, createScene, detailsOf, placeOf } from '/scene.js';

const OPENING = 8 * 60;
const CLOSING = 22 * 60;
const CHECK_IN = 15;
const CANCEL_BEFORE = 60;

const form = $('#booking');
const range = $('#start');
const notice = $('#notice');
const loadNotice = $('#load-notice');
const bookingsNotice = $('#my-bookings-notice');
const stage = $('#stage');

let date = '';
let days = [];
let bookings = [];
let waits = [];
let shownBookings = '';
let shownNotifications = '[]';
let shownWaits = '[]';
const dismissed = new Set();
let labels = new Map();
let selected = null;
let start = null;
let length = 60;
let dayRequest;
let busy = false;
let series = [];
let confirmingId = null;
let refocusId = null;

const scene = createScene(stage, place => {
    const day = days.find(({ room }) => placeOf(room) === place);
    if (day) {
        pick(day);
    }
});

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

/** The first minute of the chosen day that can still be booked, rounded up to a quarter of an hour. */
function firstBookable() {
    const now = campusNow();
    if (date !== now.date) {
        return date < now.date ? CLOSING : OPENING;
    }
    return Math.max(OPENING, Math.ceil((now.minute + 1) / 15) * 15);
}

function isOwn(room, slot) {
    return bookings.some(booking => booking.status === 'Confirmed' && booking.roomId === room.id
        && booking.date === date && booking.start === slot.start);
}

/** Describes a room at the chosen time: its state in the picture, a short note and a sentence. */
function describe({ room, slots, closedReason }, from = start) {
    const to = from + length;
        if (!room.open || closedReason) {
        const reasonText = closedReason ? ': ' + closedReason : '';
        return {
            state: 'closed',
            note: 'Closed' + reasonText,
            sentence: room.name + ' is closed' + reasonText
        };
    }

    if (from < firstBookable()) {
        return { state: 'dark', note: 'Over', sentence: clock(from) + ' is over' };
    }
    const taken = slots.filter(slot => slot.booked)
        .map(slot => ({ from: minutes(slot.start), to: minutes(slot.end), own: isOwn(room, slot) }));
    const next = taken.find(slot => slot.to > from);
    if (next && next.from <= from) {
        let until = next.to;
        if (!next.own) {
            taken.forEach(slot => { until = slot.from === until && !slot.own ? slot.to : until; });
        }
        return { state: 'dark', note: (next.own ? 'Yours until ' : 'Taken until ') + clock(until),
            own: next.own, taken: !next.own,
            sentence: room.name + (next.own ? ' is yours at ' : ' is taken at ') + clock(from) };
    }
    const until = clock(next?.from ?? CLOSING);
    if (next && next.from < to) {
        return { state: 'dark', note: 'Free only until ' + until, taken: !next.own, sentence: room.name + ' is free only until ' + until };
    }
    return { state: 'lit', note: 'Free until ' + until, sentence: room.name + ' is free at ' + clock(from) };
}

/** Daylight outside: sunrise around 08:00, sunset around 18:00. */
function daylight(time) {
    const rise = (time - 7 * 60) / 120;
    const set = (18.5 * 60 - time) / 150;
    return Math.min(Math.max(Math.min(rise, set), 0), 1);
}

/** The next time after the chosen one at which the chosen room is free for the chosen length. */
function nextFreeTime() {
    for (let time = Math.floor(start / 30) * 30 + 30; time <= CLOSING - length; time += 30) {
        if (describe(selected, time).state === 'lit') {
            return time;
        }
    }
    return null;
}

/** Moves the choice to the next time at which a room is free, preferably the room chosen before. */
function chooseFreeTime() {
    const isFree = (day, time) => describe(day, time).state === 'lit';
    const rooms = selected ? [selected, ...days.filter(day => day !== selected)] : days;
    const bookable = firstBookable();
    const latest = CLOSING - length;
    const times = start === null ? [] : [start];
    for (let time = bookable; time <= latest; time = Math.floor(time / 30) * 30 + 30) {
        times.push(time);
    }
    for (const time of times) {
        const free = rooms.find(day => isFree(day, time));
        if (free) {
            selected = free;
            start = time;
            return;
        }
    }
    selected ??= days[0];
    start = Math.min(start ?? bookable, latest);
}

function place(node, from, to) {
    const scale = 100 / (CLOSING - OPENING);
    node.style.left = (from - OPENING) * scale + '%';
    node.style.width = (to - from) * scale + '%';
    return node;
}

function drawTicks() {
    for (let time = OPENING; time <= CLOSING; time += 30) {
        const tick = place(element('i', time % 60 ? 'half' : ''), time, time);
        tick.style.width = '';
        $('#ticks').append(tick);
    }
    for (let time = OPENING; time <= CLOSING; time += 120) {
        const hour = place(element('span', '', clock(time).slice(0, 2)), time, time);
        hour.style.width = '';
        hour.append(element('small', '', ':00'));
        $('#ticks').append(hour);
    }
}

function renderWeek() {
    const [year, month, day] = date.split('-').map(Number);
    const monday = shiftDate(date, -((new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7));
    const today = campusNow().date;
    $('#month').textContent = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' })
        .format(new Date(date + 'T00:00:00'));
    $('#today').hidden = date === today;
    $('#days').replaceChildren(...Array.from({ length: 7 }, (_, index) => {
        const value = shiftDate(monday, index);
        const choice = button('', () => showDay(value, true), { label: dayName(value, true) });
        choice.append(element('small', '', dayName(value).slice(0, 3)),
            element('span', '', String(Number(value.slice(8)))));
        choice.setAttribute('aria-pressed', value === date);
        if (value === today) {
            choice.setAttribute('aria-current', 'date');
        }
        return choice;
    }));
}

function renderSchedule() {
    const { room, slots, closedReason } = selected;
    $('#schedule-title').textContent = room.name + ', ' + dayName(date, true)
        + (closedReason ? '. Closed: ' + closedReason : '');
    const now = campusNow();
    const items = slots.filter(slot => slot.booked).map(slot => {
        const own = isOwn(room, slot);
        const item = place(element('li', own ? 'own' : ''), minutes(slot.start), minutes(slot.end));
        item.dataset.start = slot.start;
        item.title = slot.start + ' – ' + slot.end;
        item.setAttribute('aria-label', (own ? 'Yours, ' : 'Taken, ') + item.title);
        item.append(element('span', '', own ? 'Yours' : 'Taken'));
        return item;
    });
    if (date === now.date && now.minute > OPENING && now.minute < CLOSING) {
        const mark = place(element('li', 'now'), now.minute, now.minute);
        mark.style.width = '';
        mark.setAttribute('aria-label', 'Now, ' + clock(now.minute));
        items.push(mark);
    }
    $('#schedule').replaceChildren(...items);
}

/** Shows the chosen room, start and length everywhere on the page. */
function render() {
    range.min = OPENING;
    range.max = CLOSING - length;
    start = Math.min(start, CLOSING - length);
    range.value = start;
    range.style.setProperty('--thumb', length / (CLOSING - OPENING) * 100 + 'cqw');
    place($('#pick'), start, start + length);
    $('#pick span').textContent = clock(start);

    days.forEach(day => {
        const { state, note } = describe(day);
        const label = labels.get(day.room.id);
        label.dataset.state = state;
        label.setAttribute('aria-pressed', day === selected);
        label.querySelector('span').textContent = note;
        scene.show(day.room, state);
    });
    scene.focus(selected.room);
    scene.daylight(daylight(start + length / 2));

    const { state, sentence, own, taken } = describe(selected);
    $('#headline').textContent = sentence;
    range.setAttribute('aria-valuetext', span(start, start + length) + ', ' + sentence);
    $('#pick').classList.toggle('blocked', state !== 'lit');
    $('#pick').classList.toggle('own', Boolean(own));
    const next = state === 'lit' ? null : nextFreeTime();
    // Instead of booking a taken time, a student can wait for it.
    const waitable = Boolean(taken && session?.student);
    $('#wait').hidden = !waitable;
    $('#book').hidden = waitable || !session?.student;
    $('#weeks').hidden = $('#book').hidden;
    $('#wait').disabled = busy || waits.some(isChosen);
    $('#wait').textContent = waits.some(isChosen) ? 'You are on the waiting list' : 'Tell me when it is free';
    $('#next-free').hidden = next === null;
    $('#next-free').textContent = next === null ? '' : 'Next free: ' + clock(next);
    $('#book').textContent = (Number($('#weeks').value) > 1 ? 'Check the weeks, ' : 'Book ') + span(start, start + length);
    $('#book').disabled = busy || state !== 'lit';
}

/** Whether a waiting list entry is about the chosen room and time. */
function isChosen(entry) {
    return entry.roomId === selected.room.id && entry.date === date
        && entry.start === clock(start) && entry.end === clock(start + length);
}

async function joinWaitingList() {
    if (busy) {
        return;
    }
    setBusy(true);
    let result = ['You are on the waiting list. You get a notification here when it is free. The first to book gets it.', 'success'];
    try {
        await post('/api/waiting', { roomId: selected.room.id, date, start: clock(start), end: clock(start + length) });
    } catch (error) {
        result = [error.message.replace(/\.$/, '') + '.', 'error'];
    }
    await refresh();
    setBusy(false);
    notify(notice, ...result);
    notice.focus({ preventScroll: true });
}

async function leaveWaitingList(entry) {
    if (busy) {
        return;
    }
    setBusy(true);
    let result = ['You no longer wait for ' + entry.roomName + ', ' + entry.start + ' – ' + entry.end + '.', 'success'];
    try {
        await send('DELETE', '/api/waiting/' + entry.id);
    } catch (error) {
        result = [error.message, 'error'];
    }
    await loadBookings();
    setBusy(false);
    notify(bookingsNotice, ...result);
    loadNotifications();
}

/** Loads the waiting list. When that fails, the list stays as it was. */
async function loadWaits() {
    waits = await api('/api/waiting').catch(() => waits);
    const key = JSON.stringify(waits);
    if (key === shownWaits) {
        return;
    }
    shownWaits = key;
    $('#waiting').hidden = !waits.length;
    $('#waiting ol').replaceChildren(...waits.map(entry => {
        const row = element('li', 'booking-row');
        const actions = element('div', 'row-actions');
        const name = entry.roomName + ', ' + dayName(entry.date) + ', ' + entry.start;
        if (entry.free) {
            actions.append(button('Show', () => showTime(entry), { label: 'Show ' + name }));
        }
        actions.append(button('Leave', () => leaveWaitingList(entry), {
            className: 'danger', label: 'Leave the waiting list for ' + name
        }));
        const room = element('strong', '', entry.roomName);
        room.append(element('small', '', entry.free ? 'Free now' : 'Still taken'));
        row.append(element('span', '', dayName(entry.date)), element('span', '', entry.start + ' – ' + entry.end),
            room, actions);
        return row;
    }));
}

/** Chooses the room, day and time of a waiting list entry. */
async function showTime(entry) {
    if (busy) {
        return;
    }
    length = minutes(entry.end) - minutes(entry.start);
    form.elements.namedItem('length').value = length;
    $('#weeks').value = 1;
    start = minutes(entry.start);
    selected = { room: { id: entry.roomId } };
    date = entry.date;
    showHint();
    renderWeek();
    await loadDay();
    form.scrollIntoView({ block: 'end' });
    $('#book').focus({ preventScroll: true });
}

function choose(day) {
    if (busy) {
        return;
    }
    selected = day;
    showHint();
    renderSchedule();
    render();
}

/** Chooses a room and moves the view to it. */
function pick(day) {
    if (busy) {
        return;
    }
    scene.zoom(day.room);
    choose(day);
}

function renderLabels() {
    labels = new Map(days.map(day => {
        const label = button('', () => pick(day), { className: 'room-label' });
        label.append(element('strong', '', day.room.name), element('span'),
            element('small', 'details', detailsOf(day.room)));
        return [day.room.id, label];
    }));
    const items = shown => days.filter(({ room }) => (placeOf(room) >= 0) === shown).map(({ room }) => {
        const item = element('li');
        item.dataset.place = placeOf(room);
        item.append(labels.get(room.id));
        return item;
    });
    $('#rooms').replaceChildren(...items(true));
    $('#more-rooms').replaceChildren(...items(false));
}

/** Every change of the choice ends here: a list of weeks that was checked before no longer fits. */
function showHint() {
    $('#series').hidden = true;
    notify(notice, 'Drag the time. The lights show which rooms are free.');
}

async function loadDay() {
    dayRequest?.abort();
    dayRequest = new AbortController();
    const { signal } = dayRequest;
    const wanted = date;
    stage.setAttribute('aria-busy', 'true');
    try {
        const rooms = await api('/api/rooms', { signal });
        const loaded = await Promise.all(rooms.sort(byPlace).map(room =>
            api('/api/rooms/' + room.id + '/availability?date=' + wanted, { signal })));
        if (signal.aborted) {
            return;
        }
        days = loaded;
        selected = days.find(day => day.room.id === selected?.room.id) ?? null;
        form.hidden = !days.length;
        notify(loadNotice, days.length ? '' : 'There are no rooms yet.');
        renderLabels();
        if (days.length) {
            chooseFreeTime();
            renderSchedule();
            render();
        }
    } catch (error) {
        if (signal.aborted) {
            return;
        }
        form.hidden = true;
        notify(loadNotice, 'The rooms could not be loaded. ' + error.message, 'error');
    }
    stage.setAttribute('aria-busy', 'false');
}

function showDay(value, keepFocus = false) {
    if (busy) {
        return;
    }
    date = value;
    showHint();
    renderWeek();
    if (keepFocus) {
        $('#days [aria-pressed="true"]').focus();
    }
    loadDay();
}

function setBusy(value) {
    busy = value;
    form.querySelectorAll('button, input, select').forEach(control => { control.disabled = value; });
    if (!value && selected) {
        render();
    }
}

async function book() {
    if (busy || !session?.student || describe(selected).state !== 'lit') {
        return;
    }
    const { room } = selected;
    const time = span(start, start + length);
    setBusy(true);
    let result = [room.name + ' is booked for you, ' + time + '. Check in between '
        + clock(start - CHECK_IN) + ' and ' + clock(start + CHECK_IN) + ', or the room is given away.', 'success'];
    try {
        await post('/api/reservations',
            { roomId: room.id, date, start: clock(start), end: clock(start + length) });
        await refresh();
    } catch (error) {
        result = [error.message, 'error'];
        if (error.status === 409) {
            result[0] += '. Choose another time.';
            await refresh();
        }
    } finally {
        setBusy(false);
    }
    if (result[1] === 'success') {
        $('#schedule').querySelector('[data-start="' + clock(start) + '"]')?.classList.add('settle');
    }
    notify(notice, ...result);
    notice.focus({ preventScroll: true });
}

/** Shows which weeks can be booked. Nothing is booked before the student confirms. */
async function checkSeries() {
    if (busy || !session?.student || describe(selected).state !== 'lit') {
        return;
    }
    const { room } = selected;
    setBusy(true);
    try {
        const weeks = await post('/api/reservations/weekly/check', { roomId: room.id, date,
            start: clock(start), end: clock(start + length), weeks: Number($('#weeks').value) });
        series = weeks.filter(week => !week.problem).map(week => week.date);
        $('#series-heading').textContent = room.name + ', ' + span(start, start + length);
        $('#series ul').replaceChildren(...weeks.map(week => {
            const item = element('li', week.problem ? 'bad' : '');
            item.append(element('strong', '', dayName(week.date)), element('span', '', week.problem ?? 'Free'));
            return item;
        }));
        $('#book-series').hidden = !series.length;
        $('#book-series').textContent = series.length === weeks.length ? 'Book all ' + weeks.length + ' weeks'
            : 'Book the ' + series.length + ' free ' + (series.length === 1 ? 'week' : 'weeks');
        $('#series').hidden = false;
        notify(notice, '');
    } catch (error) {
        notify(notice, error.message, 'error');
    }
    setBusy(false);
    if (!$('#series').hidden) {
        $('#series-heading').focus({ preventScroll: true });
        $('#series').scrollIntoView({ block: 'nearest' });
    }
}

async function bookSeries() {
    if (busy) {
        return;
    }
    const { room } = selected;
    setBusy(true);
    let result = [room.name + ' is booked for you, ' + span(start, start + length) + ', on '
        + series.map(day => dayName(day)).join(', ') + '. You can cancel each day on its own.', 'success'];
    try {
        await post('/api/reservations/weekly',
            { roomId: room.id, dates: series, start: clock(start), end: clock(start + length) });
        $('#weeks').value = 1;
    } catch (error) {
        result = [error.message.replace(/\.$/, '') + '. Nothing was booked. Check the weeks again.', 'error'];
    }
    $('#series').hidden = true;
    await refresh();
    setBusy(false);
    notify(notice, ...result);
    notice.focus({ preventScroll: true });
}

/** Loads the data again without moving the chosen time. */
async function refresh() {
    const kept = { start, id: selected?.room.id };
    await loadBookings();
    loadNotifications();
    await loadDay();
    start = kept.start;
    selected = days.find(day => day.room.id === kept.id) ?? selected;
    if (selected) {
        renderSchedule();
        render();
    }
}

/** What the student can do with a booking now, or what has happened to it. */
function stateOf(booking) {
    if (booking.missed) {
        return 'missed';
    }
    if (cancellationReason(booking)) {
        return 'cancelled by the admin';
    }
    const now = campusNow();
    if (booking.status !== 'Confirmed' || booking.date !== now.date) {
        return booking.status;
    }
    if (booking.checkedInAt) {
        return 'checked in';
    }
    if (now.minute >= minutes(booking.checkInFrom)) {
        return now.minute < minutes(booking.checkInUntil) ? 'check-in open' : 'late';
    }
    return now.minute > minutes(booking.start) - CANCEL_BEFORE ? 'soon' : booking.status;
}

function renderBooking(booking) {
    const row = element('li', 'booking-row');
    const actions = element('div', 'row-actions');
    const name = booking.roomName + ', ' + dayName(booking.date) + ', ' + booking.start + ' – ' + booking.end;
    const state = stateOf(booking);
    const say = (text, detail) => {
        actions.classList.add('told');
        actions.append(element('span', '', text), element('small', '', detail));
    };
    if (state === 'missed' || state === 'cancelled by the admin') {
        actions.classList.add('bad');
        say(...outcome(booking));
    } else if (state === 'checked in') {
        say('You are checked in', 'Since ' + booking.checkedInAt);
    } else if (state === 'check-in open') {
        actions.append(button('I’m here', () => checkIn(booking), {
            className: 'primary', label: 'I’m here: check in to ' + name
        }));
    } else if (state === 'Confirmed') {
        if (confirmingId === booking.id) {
            const box = element('div', 'closing');
            const question = element('p', '', 'Cancel ' + name + '?');
            const keepBtn = button('Keep booking', () => {
                confirmingId = null;
                refocusId = booking.id;
                renderBookings();
            }, { label: 'Keep booking of ' + name });
            const yesBtn = button('Yes, cancel it', () => {
                confirmingId = null;
                cancelBooking(booking);
            }, { className: 'danger', label: 'Yes, cancel ' + name });
            yesBtn.disabled = busy;
            keepBtn.disabled = busy;
            box.append(question, keepBtn, yesBtn);
            actions.append(box);
            queueMicrotask(() => keepBtn.focus({ preventScroll: true }));
        } else {
            const cancelBtn = button('Cancel booking', () => {
                confirmingId = booking.id;
                renderBookings();
            }, { className: 'danger', label: 'Cancel booking of ' + name });
            cancelBtn.disabled = busy;
            actions.append(cancelBtn);
            if (refocusId === booking.id) {
                refocusId = null;
                queueMicrotask(() => cancelBtn.focus({ preventScroll: true }));
            }
        }
    }
    const room = element('strong', '', booking.roomName);
    if (booking.status === 'Confirmed' && !booking.checkedInAt) {
        room.append(element('small', '', 'Check in ' + booking.checkInFrom + ' – ' + booking.checkInUntil));
    }
    row.append(element('span', '', dayName(booking.date)), element('span', '', booking.start + ' – ' + booking.end),
        room, actions);
    return row;
}

/** Renders the bookings if they, or what can be done with them, have changed. Returns the bookings to come. */
function renderBookings() {
    const now = campusNow();
    // A coming booking that was cancelled for the student stays in the list, so that the student notices it.
    const isCurrent = booking => (booking.status === 'Confirmed' || booking.missed || cancellationReason(booking))
        && (booking.date > now.date || (booking.date === now.date && minutes(booking.end) > now.minute));
    const current = bookings.filter(isCurrent);
    if (confirmingId !== null && !current.some(b => b.id === confirmingId && stateOf(b) === 'Confirmed')) {
        confirmingId = null;
    }
    const key = JSON.stringify([bookings, current.map(stateOf), current.length, confirmingId, busy]);
    if (key === shownBookings) {
        return current;
    }
    shownBookings = key;
    $('#upcoming').replaceChildren(...current.map(renderBooking));
    return current;
}

async function loadBookings() {
    if (!session?.student) {
        return;
    }
    $('#my-bookings').hidden = false;
    $('#bookings-link').hidden = false;
    try {
        bookings = await api('/api/reservations/mine');
        await loadWaits();
    } catch (error) {
        notify(bookingsNotice, 'Your bookings could not be loaded. ' + error.message, 'error');
        return;
    }
    const current = renderBookings();
    notify(bookingsNotice, current.some(booking => booking.status === 'Confirmed') ? ''
        : 'You have no upcoming bookings. Choose a lit room above to book it.');
}

/** Keeps an open page up to date: the check-in opens and closes, and the admin may cancel a booking. */
async function updateBookings() {
    if (!session?.student || busy || document.hidden) {
        return;
    }
    const before = bookings;
    await loadWaits();
    const latest = await api('/api/reservations/mine').catch(() => null);
    if (latest && !busy && bookings === before) {
        bookings = latest;
        renderBookings();
    }
}

/** What a notification says: a short headline and the details. */
function notificationText({ kind, roomName, date: day, start: from, end, closedReason, ...reason }) {
    const time = from + ' – ' + end;
    if (kind === 'TimeFree') {
        return [roomName + ' is free', dayName(day, true) + ', ' + time + '. The first to book gets it.'];
    }
    if (kind === 'Reminder') {
        const lastCancellation = minutes(from) - CANCEL_BEFORE;
        return ['Your booking starts at ' + from, roomName + ', ' + time + '. Check in between '
            + clock(minutes(from) - CHECK_IN) + ' and ' + clock(minutes(from) + CHECK_IN) + '.'
            + (campusNow().minute < lastCancellation
                ? ' If you cannot come, cancel it before ' + clock(lastCancellation) + '.' : '')];
    }
    if (kind === 'RoomClosed') {
        return [roomName + ' is closed for new bookings', (closedReason ? 'Reason: ' + closedReason + '. ' : '')
            + 'Your booking is still valid: ' + dayName(day, true) + ', ' + time + '.'];
    }
    return ['The admin cancelled your booking', roomName + ', ' + dayName(day, true) + ', ' + time + '. Reason: '
        + cancellationReason(reason)];
}

function renderNotification(notification) {
    const [headline, details] = notificationText(notification);
    const row = element('li');
    row.dataset.kind = notification.kind;
    const text = element('p');
    text.append(element('strong', '', headline), element('span', '', details));
    row.append(text);
    if (notification.kind === 'TimeFree') {
        row.append(button('Show', () => showTime(notification), { label: 'Show ' + headline + ', ' + details }));
    }
    row.append(button('Got it', () => dismiss(notification, row), { label: 'Got it: ' + headline }));
    return row;
}

/** Shows the unread notifications. Nothing is redrawn without a change, so that screen readers read each one once. */
async function loadNotifications() {
    if (!session?.student || document.hidden) {
        return;
    }
    const loaded = await api('/api/notifications').catch(() => null);
    if (!loaded) {
        return;
    }
    const unread = loaded.filter(({ id }) => !dismissed.has(id));
    const key = JSON.stringify(unread.map(notificationText));
    if (key !== shownNotifications) {
        shownNotifications = key;
        $('#notifications').hidden = !unread.length;
        $('#notifications ul').replaceChildren(...unread.map(renderNotification));
    }
}

async function dismiss({ id }, row) {
    const control = row.querySelector('button:last-child');
    control.disabled = true;
    try {
        await post('/api/notifications/' + id + '/read');
    } catch (error) {
        control.disabled = false;
        row.querySelector('span').textContent = 'This could not be saved. ' + error.message;
        shownNotifications = '';
        return;
    }
    dismissed.add(id);
    await loadNotifications();
    ($('#notifications button') ?? $('#bookings-link')).focus({ preventScroll: true });
}

async function checkIn(booking) {
    if (busy) {
        return;
    }
    setBusy(true);
    let result = ['You are checked in. ' + booking.roomName + ' is yours until ' + booking.end + '.', 'success'];
    try {
        await post('/api/reservations/' + booking.id + '/check-in');
    } catch (error) {
        result = [error.message, 'error'];
    }
    await loadBookings();
    notify(bookingsNotice, ...result);
    setBusy(false);
}

async function cancelBooking(booking) {
    if (busy) {
        return;
    }
    setBusy(true);
    try {
        await post('/api/reservations/' + booking.id + '/cancel');
        await refresh();
        showHint();
        notify(bookingsNotice, booking.roomName + ', ' + booking.start + ' – ' + booking.end + ' is cancelled.', 'success');
    } catch (error) {
        notify(bookingsNotice, error.message, 'error');
    } finally {
        setBusy(false);
    }
}

form.addEventListener('submit', event => {
    event.preventDefault();
    if (Number($('#weeks').value) > 1) {
        checkSeries();
    } else {
        book();
    }
});
range.addEventListener('input', () => {
    start = Number(range.value);
    showHint();
    render();
});
form.querySelectorAll('[name="length"]').forEach(input => input.addEventListener('change', () => {
    length = Number(input.value);
    showHint();
    render();
}));
$('#wait').addEventListener('click', joinWaitingList);
$('#weeks').addEventListener('change', () => {
    showHint();
    render();
});
$('#book-series').addEventListener('click', bookSeries);
$('#close-series').addEventListener('click', () => {
    showHint();
    $('#book').focus({ preventScroll: true });
});
$('#next-free').addEventListener('click', () => {
    const marker = $('#pick');
    marker.classList.add('gliding');
    setTimeout(() => marker.classList.remove('gliding'), 500);
    start = nextFreeTime() ?? start;
    showHint();
    render();
    range.focus({ preventScroll: true });
});
$('#previous-week').addEventListener('click', () => showDay(shiftDate(date, -7)));
$('#next-week').addEventListener('click', () => showDay(shiftDate(date, 7)));
$('#today').addEventListener('click', () => showDay(campusNow().date, true));

drawTicks();
stage.classList.add('opening');
setTimeout(() => stage.classList.remove('opening'), 1500);
form.elements.namedItem('length').value = length;
$('#weeks').value = 1;
await startSession().catch(() => {});
$('#sign-in-to-book').hidden = Boolean(session?.username);
await Promise.all([loadBookings(), loadNotifications()]);
showDay(campusNow().date);
setInterval(() => {
    updateBookings();
    loadNotifications();
}, 30000);
