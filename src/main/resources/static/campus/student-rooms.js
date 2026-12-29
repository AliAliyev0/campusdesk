/*
 * The rooms of one day, for students and for visitors who are not signed in yet. A window of the building is chosen with
 * the pointer or with the controls at the bottom, and can then be booked, repeated every week or waited for.
 */
import { $, campusNow, post, session, shiftDate } from '/common.js';
import * as stage from './stage.js';
import { app } from './app.js';
import { clearDay, describe, floorOf, loadDay, nextFree, otherRooms, showDay } from './building.js';
import { book, cancel, checkIn, loadMine, mine, stopWaiting, wait } from './mine.js';
import {
    CANCEL_BEFORE, CHECK_IN, LENGTHS, bookingState, clock, count, firstBookable, format, isComing, minutes, relativeDay,
    sentence, span, times, words
} from './times.js';
import { choices, clear, clearSigns, dock, draw, h, shade, sign, statement, tell, top } from './ui.js';

const { CLOSING, OPENING } = stage;
const REPEATS = [[1, 'Only this day'], [2, '2 weeks'], [3, '3 weeks'], [4, '4 weeks']];
const EVENING = 20 * 60;

/*
 * What the screen shows: "gate" (first visit), "tower" (check-in is open), "choice" (a day and a chosen time), "message"
 * (an answer or a question about the chosen time), "weeks", "room" (after booking) or "problem" (nothing was loaded).
 */
let mode = 'choice';
let date = '';
let day = null;
let roomId = null;
let start = null;
let length = 60;
let repeat = 1;

let busy = false;
let loading = false;
let problem = '';
let remark = '';
let message = null;
let weeks = [];
let visited = null;
let failure = null;
let failures = 0;

/** Counts entering and leaving, and the requests for a day: an answer that comes later than a change is ignored. */
let visit = 0;
let request = 0;
let listeners = null;
let grab = null;
let tagTimer;
let shown = '';
const later = new Set();

/* ---- what is chosen ---- */
const isYours = booking => booking.status === 'Confirmed' || booking.status === 'Completed';
const yours = () => mine.bookings.filter(booking => booking.date === date && isYours(booking));
const floor = () => floorOf(day, roomId);
const roomName = () => day.floors[floor()].name;
const hasDay = () => day?.date === date;
const at = (room, time, duration = length) => describe(day, room, time, duration, yours());
const chosen = () => (hasDay() && start !== null && floor() >= 0 ? at(floor(), start) : null);
const selection = () => ({ date, roomId, start, length });
const waiting = () => mine.waits.find(entry => entry.roomId === roomId && entry.date === date
    && entry.start === clock(start) && entry.end === clock(start + length));
const openCheckIn = () => mine.bookings.find(booking => bookingState(booking) === 'open');

/** Chooses the first time at which a room is free, preferably the time and the room chosen before. */
function chooseFreeTime() {
    const open = day.floors.map((_, room) => room).filter(room => !day.floors[room].closed);
    const begin = firstBookable(date);
    if (!open.length || begin > CLOSING - LENGTHS[0][0]) {
        start = null;
        return;
    }
    open.sort((a, b) => (b === floor()) - (a === floor()));
    const candidates = start === null ? [] : [start];
    for (let time = begin; time <= CLOSING - length; time = Math.floor(time / 30) * 30 + 30) {
        candidates.push(time);
    }
    for (const time of candidates) {
        const free = open.find(room => at(room, time).kind === 'free');
        if (free !== undefined) {
            roomId = day.floors[free].id;
            start = time;
            return;
        }
    }
    roomId = day.floors[open[0]].id;
    start = Math.max(start ?? begin, begin);
}

/** The time that a click on a window means: its half hour, or the quarter when its two halves differ. */
function timeOf(room, minute) {
    const quarter = Math.floor(minute / 15) * 15;
    const half = Math.floor(minute / 30) * 30;
    return at(room, half, 15).kind === at(room, quarter, 15).kind ? half : quarter;
}

/** Chooses the window under the pointer, or the time in it that the student waits for. */
function pick(room, minute) {
    roomId = day.floors[room].id;
    const entry = mine.waits.find(item => item.roomId === roomId && item.date === date
        && minutes(item.start) <= minute && minutes(item.end) > minute);
    if (entry) {
        start = minutes(entry.start);
        length = minutes(entry.end) - start;
    } else {
        start = timeOf(room, minute);
    }
    changed();
}

/** Every change of the choice ends here: an answer about the choice before no longer fits. */
function changed() {
    mode = 'choice';
    message = null;
    problem = '';
    remark = '';
    render();
}

/* ---- loading ---- */
/** Loads the chosen day. Returns whether it is still wanted and could be loaded. */
async function load(quiet = false) {
    const number = ++request;
    loading = !quiet;
    try {
        const loaded = await loadDay(date);
        if (number !== request) {
            return false;
        }
        day = loaded;
        failures = 0;
        return true;
    } catch (error) {
        if (number !== request) {
            return false;
        }
        failures += 1;
        // One failed refresh can be a short break of the connection, so what was loaded before stays.
        if (!quiet || failures > 1) {
            failure = error;
            mode = 'problem';
            stage.flyTo('front');
            render();
            tell(problemText(error).join(' '));
        }
        return false;
    } finally {
        if (number === request) {
            loading = false;
        }
    }
}

async function openDay(exact = false) {
    render();
    if (!await load()) {
        return;
    }
    if (mode === 'problem') {
        mode = 'choice';
    }
    if (exact && floor() < 0) {
        problem = 'This room has no floor on the campus. You find it in the simple view.';
        exact = false;
    }
    if (!exact) {
        chooseFreeTime();
    }
    render();
}

function changeDay(value) {
    const today = campusNow().date;
    date = value < today ? today : value;
    stage.leaveDesk();
    changed();
    openDay();
}

/* ---- the campus ---- */
function paint() {
    const inside = chosen();
    const booking = inside?.booking;
    if (mode === 'problem') {
        clearDay();
        showDay(null);
        stage.select(null);
        stage.light(EVENING);
    } else if (hasDay()) {
        showDay(day, { own: yours() });
        if (inside && mode !== 'weeks') {
            const from = booking ? minutes(booking.start) : start;
            const to = booking ? minutes(booking.end) : Math.min(start + length, CLOSING);
            stage.select(floor(), from, to, { waiting: Boolean(['taken', 'short'].includes(inside.kind) && waiting()) });
        } else {
            stage.select(null);
        }
        if (mode !== 'tower') {
            stage.light(start ?? Math.max(OPENING, Math.min(campusNow().minute, CLOSING)));
        }
    }
    const open = openCheckIn();
    stage.showCheckIn(open ? (minutes(open.checkInUntil) - campusNow().minute) / (2 * CHECK_IN) : 0);
}

/** A sign above a time on the building. */
function tag(room, from, to, text) {
    clearTimeout(tagTimer);
    sign('time', h('span', {}, text), () => stage.timeTop(room, from, to), from >= 17 * 60 ? 'tag before' : 'tag');
}

/** Shows the chosen time above its window for a moment. */
function tagChoice() {
    tag(floor(), start, Math.min(start + length, CLOSING), span(start, Math.min(start + length, CLOSING)));
    tagTimer = setTimeout(() => sign('time'), 1800);
}

const UNTIL = { free: 'Free until ', short: 'Free until ', taken: 'Taken until ', own: 'Yours until ' };
function tagWindow({ room, minute }) {
    const time = timeOf(room, minute);
    const { kind, until } = at(room, time, 15);
    const half = Math.floor(minute / 30) * 30;
    const state = until ? UNTIL[kind] + until : kind === 'over' ? 'Over' : 'Closed';
    tag(room, half, half + 30, day.floors[room].name + ', ' + clock(time) + '. ' + state);
}

/* ---- the days at the top ---- */
function drawDays() {
    if (!['choice', 'message', 'problem'].includes(mode)) {
        clear(top);
        return;
    }
    const today = campusNow().date;
    let first = today;
    while (shiftDate(first, 7) <= date) {
        first = shiftDate(first, 7);
    }
    const step = (offset, text, label) => h('button.choice.step', {
        key: label, 'aria-label': label, onclick: () => changeDay(shiftDate(date, offset))
    }, text);
    const days = Array.from({ length: 7 }, (_, index) => shiftDate(first, index)).map(value => {
        const near = value <= shiftDate(today, 1);
        return [value, near ? relativeDay(value) : format(value, { weekday: 'short' }) + ' ' + Number(value.slice(8)),
            format(value, { weekday: 'long', day: 'numeric', month: 'long' })];
    });
    draw(top, 'days', h('div.days', {},
        h('b', {}, format(date, { month: 'long' })),
        first > today && h('button.choice', { key: 'today', onclick: () => changeDay(today) }, 'Today'),
        first > today && step(-7, '‹', 'Earlier week'),
        choices('Day', days, date, changeDay),
        step(7, '›', 'Later week')));
}

/* ---- the texts and controls at the bottom ---- */
/** A button that waits while a request is running. */
function action(text, onclick, className = 'solid.main') {
    return h('button.' + className, { key: text, disabled: busy || loading, onclick }, text);
}

const showBookings = () => app.go('bookings');

/** A large headline with details and buttons. */
function headline(title, text, ...buttons) {
    const [texts, actions] = statement(title, text, ...buttons);
    texts.classList.add('big');
    if (problem) {
        texts.append(h('p.problem', {}, problem));
    }
    return [texts, actions];
}

/** The parts for the chosen time. They stay on the page, so that a slider or an open list is never replaced. */
const parts = {
    time: h('div.time', { 'aria-hidden': 'true' }),
    heading: h('h2.unseen', { tabindex: -1 }),
    room: h('select.room', { 'aria-label': 'Room', onchange: event => {
        roomId = Number(event.target.value);
        changed();
        tagChoice();
    } }),
    state: h('p'),
    problem: h('p.problem'),
    actions: h('div.actions'),
    start: h('input', { type: 'range', min: OPENING, max: CLOSING - LENGTHS[0][0], step: 15, 'aria-label': 'Start',
        oninput: event => {
            start = Number(event.target.value);
            changed();
            tagChoice();
        } }),
    lengths: h('div.lengths'),
    repeat: h('select', { 'aria-label': 'Repeat', onchange: event => {
        repeat = Number(event.target.value);
        changed();
    } }, REPEATS.map(([value, text]) => h('option', { value }, text))),
    legend: h('p.legend')
};
parts.repeatField = h('label.repeat', {}, 'Repeat', parts.repeat);
const choice = [
    parts.time,
    h('div.statement', {}, parts.heading, parts.room, parts.state, parts.problem),
    parts.actions,
    h('div.tools', {}, h('label.start', {}, 'Start', h('span', { 'aria-hidden': 'true' }, clock(OPENING)), parts.start,
        h('span', { 'aria-hidden': 'true' }, clock(CLOSING - LENGTHS[0][0]))),
    parts.lengths, parts.repeatField, parts.legend)
];

const lengthChoices = () => choices('Length', LENGTHS, length, value => {
    length = value;
    changed();
    tagChoice();
});

/** What can be done with an own booking now: a sentence and buttons. */
function offerOwn(booking) {
    const from = minutes(booking.start);
    const state = bookingState(booking);
    if (booking.status === 'Completed' || !isComing(booking)) {
        return ['This booking is over.' + (booking.checkedInAt ? ' You checked in at ' + booking.checkedInAt + '.' : '')];
    }
    if (state === 'here') {
        return ['Yours until ' + booking.end + '. You are checked in since ' + booking.checkedInAt + '.'];
    }
    if (state === 'open') {
        return ['Yours until ' + booking.end + '. Check in until ' + booking.checkInUntil + '.',
            action('I’m here', () => arrive(booking))];
    }
    if (state === 'late') {
        return ['Check-in was possible until ' + booking.checkInUntil + '. The room becomes free again.'];
    }
    const lastCancel = clock(from - CANCEL_BEFORE);
    if (state === 'soon') {
        return ['Yours until ' + booking.end + '. Check in from ' + booking.checkInFrom
            + '. It can no longer be cancelled: that was possible until ' + lastCancel + '.'];
    }
    return ['Yours until ' + booking.end + '. You can cancel until ' + lastCancel + '.',
        action('Cancel booking', () => askToCancel(booking), 'outline')];
}

/** What can be done with the chosen time: a sentence and buttons. */
function offer({ kind, until, booking }) {
    const { closedReason, open } = day.floors[floor()];
    const next = nextFree(day, floor(), start, length, yours());
    const goNext = next !== null && action('Next free: ' + clock(next), () => {
        start = next;
        changed();
        tagChoice();
        focusHeading();
    }, 'outline');
    if (kind === 'own') {
        return offerOwn(booking);
    }
    if (kind === 'closed') {
        return [(open ? 'Closed this day' : 'Closed') + (closedReason ? ': ' + sentence(closedReason) : '.')
            + (open ? ' Choose another room or day.' : ' Choose another room.')];
    }
    if (kind === 'over') {
        return ['This time is over.' + (next === null ? ' Nothing is free later this day.' : ''), goNext];
    }
    if (kind === 'free') {
        const text = 'Free until ' + until;
        if (!session?.student) {
            return [text, lengthChoices(), action('Sign in to book', () => app.signIn('rooms', selection()))];
        }
        return [text, lengthChoices(), repeat > 1 ? action('Check the weeks', checkWeeks)
            : action('Book ' + clock(start), bookChoice)];
    }
    const entry = waiting();
    if (entry) {
        return ['You are on the waiting list. You get a notification when it is free. The first to book gets it.',
            goNext, action('Stop waiting', () => leaveList(entry), 'outline')];
    }
    const fitting = kind === 'short' ? LENGTHS.filter(([value]) => start + value <= minutes(until)).at(-1) : null;
    const wanted = LENGTHS.find(([value]) => value === length)?.[1];
    const isOwn = yours().some(item => item.roomId === roomId && minutes(item.start) < start + length
        && minutes(item.end) > start);
    const canWait = session?.student && !isOwn && start + length <= CLOSING;
    const text = kind === 'taken' ? 'Taken until ' + until
        : 'Free until ' + until + (wanted ? ', too short for ' + wanted : '');
    return [text + (next === null && !fitting ? '. Nothing is free later this day.' : ''), goNext,
        canWait && action('Tell me when it is free', joinList, fitting ? 'outline' : 'solid.main'),
        fitting && action('Take ' + fitting[1], () => {
            length = fitting[0];
            changed();
            tagChoice();
            focusHeading();
        })];
}

function drawChoice() {
    const inside = chosen();
    if (!inside) {
        draw(dock, 'day', ...(hasDay() && !loading ? wholeDay() : headline('Loading the rooms…', '')));
        return;
    }
    const { booking, kind } = inside;
    const [text, ...buttons] = offer(inside);
    const from = booking ? minutes(booking.start) : start;
    const to = booking ? minutes(booking.end) : Math.min(start + length, CLOSING);
    parts.time.textContent = clock(from);
    parts.heading.textContent = roomName() + ', ' + relativeDay(date) + ', ' + span(from, to);
    const rooms = JSON.stringify(day.floors.map(({ id, name }) => [id, name]));
    if (parts.room.dataset.rooms !== rooms) {
        parts.room.dataset.rooms = rooms;
        parts.room.replaceChildren(...day.floors.map(({ id, name }) => h('option', { value: id }, name)));
    }
    parts.room.value = roomId;
    parts.state.textContent = remark || text;
    parts.problem.textContent = problem;
    parts.problem.hidden = !problem;
    parts.start.value = start;
    parts.start.setAttribute('aria-valuetext', span(from, to) + '. ' + text);
    parts.start.style.setProperty('--done', (start - OPENING) / (parts.start.max - OPENING) * 100 + '%');
    parts.repeat.value = repeat;
    [parts.room, parts.start, parts.repeat].forEach(control => { control.disabled = busy; });
    parts.repeatField.hidden = kind !== 'free' || !session?.student;
    draw(parts.actions, kind, ...buttons);
    draw(parts.lengths, kind, ['taken', 'short'].includes(kind) && lengthChoices());
    drawLegend();
    if (dock.dataset.view !== 'choice') {
        draw(dock, 'choice', ...choice);
    }
}

/** What the windows mean on this day. */
function drawLegend() {
    const entry = (name, text) => h('span.' + name, {}, text);
    draw(parts.legend, 'legend', entry('free', 'Free'), entry('taken', 'Taken'),
        session?.student && entry('yours', 'Yours'),
        firstBookable(date) > OPENING && entry('over', 'Over'),
        otherRooms > 0 && h('a', { href: '/rooms.html' }, count(otherRooms, 'more room') + ' in the simple view'));
}

/** A day on which nothing can be chosen. */
function wholeDay() {
    if (!day.floors.length) {
        return headline('There are no rooms yet.', 'Facilities have not added a room.');
    }
    if (day.floors.every(({ closed }) => closed)) {
        const reasons = new Set(day.floors.map(({ closedReason }) => closedReason ?? ''));
        const [reason] = reasons;
        return headline('All rooms are closed on ' + format(date, { weekday: 'long' }) + '.',
            (reasons.size === 1 && reason ? sentence(reason) + ' ' : '') + 'Choose another day.');
    }
    return headline('Today is over.', 'The rooms open again tomorrow at ' + clock(OPENING) + '.',
        action('Show tomorrow', () => changeDay(shiftDate(date, 1))));
}

function problemText({ status }) {
    return status ? ['Something went wrong on our side.', 'Please try again in a minute.']
        : ['The server cannot be reached.', 'Check your connection and try again. Your bookings are safe.'];
}

function drawGate() {
    const open = hasDay() ? day.floors.filter(({ closed }) => !closed).length : null;
    const rooms = open === null ? '' : open === 0 ? 'All rooms are closed today.'
        : count(open, 'room') + (open === 1 ? ' is' : ' are') + ' open today until ' + clock(CLOSING) + '.';
    draw(dock, 'gate', h('div.gate', {}, h('h1', { tabindex: -1 }, 'See a light? Take a seat.'), h('p', {}, rooms),
        action('Enter campus', enterCampus)));
}

/** The check-in is open: the time that is left as a line, like on the tower. */
function drawTower() {
    const booking = openCheckIn();
    const from = minutes(booking.checkInFrom);
    const until = minutes(booking.checkInUntil);
    const now = campusNow().minute;
    const place = minute => (minute - from + 3) / (until - from + 6) * 100;
    const [texts, actions] = statement(booking.roomName, 'Check in until ' + booking.checkInUntil,
        h('button.plain', { key: 'all', onclick: () => showAll(booking) }, 'See all rooms'),
        action('I’m here', () => arrive(booking)));
    if (problem) {
        texts.append(h('p.problem', {}, problem));
    }
    draw(dock, 'tower', h('div.time', {}, booking.start), texts,
        h('div.strip', { 'aria-hidden': 'true' },
            h('i.left', { style: `left: ${place(now)}%; right: ${100 - place(until)}%` }),
            h('i.now', { style: `left: ${place(now)}%` }),
            h('b', { style: `left: ${place(now)}%` }, until - now + ' min left'),
            [from, minutes(booking.start), until].map(minute =>
                h('span', { style: `left: ${place(minute)}%` }, clock(minute)))),
        actions);
}

const drawings = {
    gate: drawGate,
    tower: drawTower,
    choice: drawChoice,
    message: () => draw(dock, 'message', ...message()),
    weeks: drawWeeks,
    room: drawRoom,
    problem: () => draw(dock, 'problem', ...headline(...problemText(failure), action('Try again', tryAgain)))
};

/** Draws everything again, but only when something has changed: a click must not lose its button. */
function render(force = true) {
    const { minute } = campusNow();
    const key = JSON.stringify([mode, day, mine.bookings, mine.waits, minute]);
    if (!force && key === shown) {
        return;
    }
    shown = key;
    if (mode === 'tower' && !openCheckIn()) {
        mode = 'choice';
    }
    paint();
    drawDays();
    drawings[mode]();
}

/** After an action the keyboard and the screen reader go on at the new headline. */
function focusHeading() {
    dock.querySelector('h1, h2')?.focus({ preventScroll: true });
}

/** Runs a request once. An error is shown beside what the student did, unless the work has its own answer to it. */
async function run(work) {
    if (busy) {
        return;
    }
    const number = visit;
    const isHere = () => number === visit;
    busy = true;
    problem = '';
    render();
    try {
        await work(isHere);
    } catch (error) {
        if (isHere()) {
            app.signedOut(error);
            problem = sentence(error.message);
            tell(problem);
        }
    }
    busy = false;
    if (isHere()) {
        render();
        focusHeading();
    }
}

/** Shows an answer or a question about the chosen time. The function is called again with every drawing. */
function show(answer) {
    mode = 'message';
    message = answer;
}

/* ---- booking ---- */
const place = () => roomName() + ', ' + relativeDay(date) + ', ' + span(start, start + length);
const back = (text = 'Back') => h('button.plain', { key: 'back', disabled: busy, onclick: () => {
    changed();
    focusHeading();
} }, text);

function bookChoice() {
    return run(async isHere => {
        const from = start;
        const to = start + length;
        try {
            await book(roomId, date, clock(from), clock(to));
        } catch (error) {
            if (isHere() && error.status === 409) {
                await sayFaster(isHere);
                return;
            }
            if (isHere() && error.status === 422 && /limit/i.test(error.message)) {
                sayLimit(error);
                return;
            }
            throw error;
        }
        if (!isHere()) {
            return;
        }
        await load(true);
        if (!isHere()) {
            return;
        }
        visited = { room: floor(), name: roomName(), from, to, arrived: false };
        mode = 'room';
        sign('time');
        render();
        await stage.visitRoom(visited.room, from, to);
        if (isHere()) {
            visited.arrived = true;
            tell(visited.name + ' is yours. ' + roomText());
        }
    });
}

async function sayFaster(isHere) {
    const taken = place();
    await loadMine().catch(() => {});
    await load(true);
    if (!isHere() || mode === 'problem') {
        return;
    }
    show(() => {
        const next = nextFree(day, floor(), start, length, yours());
        return headline('Someone was faster.', taken + ' is taken now. Nothing was booked for you.', back(),
            action('Tell me when it is free', joinList, 'outline'),
            next !== null && action('Next free: ' + clock(next), () => {
                start = next;
                changed();
                tagChoice();
                focusHeading();
            }));
    });
    tell('Someone was faster. ' + taken + ' is taken now. Nothing was booked for you.');
}

function sayLimit(error) {
    const text = sentence(error.message) + ' Cancel one to book this time.';
    show(() => headline('You already have two bookings that day.', text, back(), action('Your bookings', showBookings)));
    tell(text);
}

function roomText() {
    const { from, to } = visited;
    const now = campusNow();
    const canCancel = date > now.date || now.minute <= from - CANCEL_BEFORE;
    const isOpen = date === now.date && now.minute >= from - CHECK_IN;
    return relativeDay(date) + ', ' + span(from, to) + '. Tap “I’m here” '
        + (isOpen ? 'until ' : 'between ' + clock(from - CHECK_IN) + ' and ') + clock(from + CHECK_IN)
        + ', or the room is given away.'
        + (canCancel ? ' You can cancel until ' + clock(from - CANCEL_BEFORE) + '.' : '');
}

/** The view from the booked room. The texts come when the camera has arrived. */
function drawRoom() {
    if (!visited.arrived) {
        clear(dock);
        return;
    }
    draw(dock, 'room', ...headline(visited.name + ' is yours.', roomText(),
        action('Your bookings', showBookings, 'outline'), action('Back to campus', leaveRoom)));
}

async function leaveRoom() {
    const number = visit;
    visited.arrived = false;
    render();
    await stage.leaveRoom(visited.room, visited.from);
    if (number === visit) {
        visited = null;
        changed();
        focusHeading();
    }
}

/* ---- the same time in several weeks ---- */
const shortDay = value => format(value, { day: 'numeric', month: 'short' });

/** One or two words for the sign of a week. The sentence of the server is in the text at the bottom. */
function weekState({ problem: reason }) {
    if (!reason) {
        return 'Free';
    }
    return /already booked/i.test(reason) ? 'Taken' : /closed/i.test(reason) ? 'Closed' : /limit/i.test(reason)
        ? 'Limit reached' : 'Not possible';
}

/** "30 Dec, 6 Jan and 20 Jan" */
const list = texts => (texts.length > 1 ? texts.slice(0, -1).join(', ') + ' and ' + texts.at(-1) : texts[0]);

function checkWeeks() {
    return run(async isHere => {
        const answer = await post('/api/reservations/weekly/check',
            { roomId, date, start: clock(start), end: clock(start + length), weeks: repeat });
        if (!isHere()) {
            return;
        }
        weeks = answer.map(week => ({ ...week, own: false }));
        mode = 'weeks';
        sign('time');
        showWeeks();
        stage.flyTo('square');
        tell(weeksTitle() + ' ' + weeksText());
    });
}

function showWeeks() {
    stage.showWeeks(weeks.map(week => ({ taken: Boolean(week.problem), own: week.own })));
    weeks.forEach((week, index) => {
        sign('week' + index, shortDay(week.date), () => stage.weekTop(index), 'week');
        sign('state' + index, week.own ? 'Yours' : weekState(week), () => stage.weekMiddle(index),
            week.problem ? 'inside' : 'inside bright');
    });
}

function closeWeeks() {
    weeks = [];
    stage.showWeeks([]);
    clearSigns();
}

function weeksTitle() {
    const free = weeks.filter(week => !week.problem).length;
    const all = words[weeks.length].toLowerCase();
    if (weeks.some(week => week.own)) {
        const often = ['', '', ', twice', ', three times', ', four times'][free];
        return roomName() + ' is yours' + often + '.';
    }
    if (weeks.length === 2 && free !== 1) {
        return free ? 'Both weeks are free.' : 'Neither of the two weeks is free.';
    }
    return free === 0 ? 'None of the ' + all + ' weeks is free.'
        : (free === weeks.length ? 'All' : words[free] + ' of') + ' ' + all + ' weeks '
            + (free === 1 ? 'is' : 'are') + ' free.';
}

function weeksText() {
    if (weeks.some(week => week.own)) {
        return list(weeks.filter(week => week.own).map(week => shortDay(week.date))) + ', ' + span(start, start + length)
            + '. You can cancel each day on its own.';
    }
    return [roomName() + ', ' + format(date, { weekday: 'long' }) + 's, ' + span(start, start + length) + '.',
        ...weeks.filter(week => week.problem).map(week => shortDay(week.date) + ': ' + sentence(week.problem))].join(' ');
}

function drawWeeks() {
    const free = weeks.filter(week => !week.problem).length;
    const buttons = weeks.some(week => week.own)
        ? [action('Your bookings', showBookings, 'outline'), action('Back to campus', leaveWeeks)]
        : [h('button.plain', { key: 'back', disabled: busy, onclick: leaveWeeks }, 'Back'),
            free > 0 && action(free === weeks.length ? 'Book ' + (free === 2 ? 'both' : 'all ' + free) + ' weeks'
                : free === 1 ? 'Book the free week' : 'Book the ' + free + ' free weeks', bookWeeks)];
    draw(dock, 'weeks', ...headline(weeksTitle(), weeksText(), ...buttons));
}

function bookWeeks() {
    return run(async isHere => {
        const dates = weeks.filter(week => !week.problem).map(week => week.date);
        try {
            await post('/api/reservations/weekly', { roomId, dates, start: clock(start), end: clock(start + length) });
        } catch (error) {
            // Another student can be faster here too. The blocks then show the weeks as they are now.
            const fresh = await post('/api/reservations/weekly/check',
                { roomId, date, start: clock(start), end: clock(start + length), weeks: weeks.length }).catch(() => null);
            if (isHere() && fresh) {
                weeks = fresh.map(week => ({ ...week, own: false }));
                showWeeks();
            }
            error.message = sentence(error.message) + ' Nothing was booked.';
            throw error;
        }
        await loadMine().catch(() => {});
        if (!isHere()) {
            return;
        }
        weeks = weeks.map(week => ({ ...week, own: !week.problem }));
        repeat = 1;
        await load(true);
        if (isHere() && mode === 'weeks') {
            showWeeks();
            tell(weeksTitle() + ' ' + weeksText());
        }
    });
}

function leaveWeeks() {
    closeWeeks();
    stage.flyTo('front');
    changed();
    focusHeading();
}

/* ---- waiting list, cancelling and check-in ---- */
function joinList() {
    return run(async isHere => {
        const name = place();
        await wait(roomId, date, clock(start), clock(start + length));
        if (isHere()) {
            mode = 'choice';
            tell('You are on the waiting list for ' + name + '. You get a notification when it is free.');
        }
    });
}

function leaveList(entry) {
    return run(async isHere => {
        await stopWaiting(entry);
        if (isHere()) {
            tell('You no longer wait for ' + entry.roomName + ', ' + times(entry) + '.');
        }
    });
}

function askToCancel(booking) {
    show(() => headline('Cancel ' + relativeDay(booking.date) + ', ' + booking.start + '?',
        booking.roomName + ', ' + times(booking) + '. Others can then book it.', back('Keep'),
        action('Cancel booking', () => cancelBooking(booking))));
    render();
    focusHeading();
}

function cancelBooking(booking) {
    return run(async isHere => {
        await cancel(booking);
        await load(true);
        if (isHere() && mode !== 'problem') {
            mode = 'choice';
            start = minutes(booking.start);
            remark = 'Cancelled. ' + booking.roomName + ' is free at this time again.';
            tell(remark);
        }
    });
}

function arrive(booking) {
    return run(async isHere => {
        await checkIn(booking);
        if (isHere()) {
            showBooking(booking);
            remark = 'You are checked in. The room is yours until ' + booking.end + '.';
            tell(remark);
        }
    });
}

/** Goes to the building and chooses a booking of today. */
function showBooking(booking) {
    mode = 'choice';
    date = booking.date;
    roomId = booking.roomId;
    start = minutes(booking.start);
    stage.flyTo('front');
}

function showAll(booking) {
    later.add(booking.id);
    showBooking(booking);
    changed();
    focusHeading();
}

/* ---- arriving ---- */
/** Whether this is the first time in this browser session. The gate is shown only then. */
function isFirstVisit() {
    try {
        const first = !sessionStorage.getItem('campus-entered');
        sessionStorage.setItem('campus-entered', 'yes');
        return first;
    } catch {
        return false;
    }
}

async function enterCampus() {
    const number = visit;
    clear(dock);
    mode = 'arriving';
    await stage.enterCampus();
    if (number === visit && mode === 'arriving') {
        mode = 'choice';
        render();
        focusHeading();
    }
}
drawings.arriving = () => clear(dock);

async function tryAgain() {
    await openDay(start !== null);
    focusHeading();
}

/** The check-in time ended without the student: says so at the window, which others can book now. */
function sayMissed(booking) {
    showBooking(booking);
    remark = 'No check-in until ' + booking.checkInUntil + '. The room is free again.';
    tell(booking.roomName + '. ' + remark);
}

const canChoose = () => ['choice', 'message'].includes(mode) && hasDay() && !busy && !loading;
const isWindow = target => target?.minute !== undefined && Boolean(day?.floors[target.room]);
let expected = null;

export const studentRooms = {
    /** Shows a day. With { date, roomId, start, length } it chooses that room and time. */
    enter(details) {
        const today = campusNow().date;
        visit += 1;
        mode = 'choice';
        problem = '';
        remark = '';
        listeners = new AbortController();
        $('#campus').addEventListener('pointerleave', () => sign('time'), { signal: listeners.signal });
        if (details) {
            ({ date, roomId } = details);
            start = details.start ?? null;
            length = details.length ?? length;
            repeat = 1;
        }
        if (!date || date < today) {
            date = today;
            start = null;
        }
        const open = openCheckIn();
        shade('bottom');
        if (!details && open && !later.has(open.id)) {
            showBooking(open);
            mode = 'tower';
            stage.light(campusNow().minute);
            stage.flyTo('tower');
        } else if (!details && isFirstVisit()) {
            mode = 'gate';
            stage.light(Math.max(OPENING, Math.min(campusNow().minute, CLOSING)));
            stage.standAt('gate');
        } else {
            stage.flyTo('front');
        }
        expected = open ?? null;
        openDay(mode === 'tower' || (Boolean(details) && start !== null));
    },
    leave() {
        visit += 1;
        request += 1;
        loading = false;
        listeners.abort();
        clearTimeout(tagTimer);
        grab = null;
        message = null;
        visited = null;
        closeWeeks();
        if (mode === 'room') {
            stage.standAt('front');
        }
        stage.leaveDesk();
        stage.showCheckIn(0);
        stage.select(null);
        clearDay();
    },
    async refresh() {
        if (busy || loading || grab || ['weeks', 'room', 'arriving'].includes(mode)) {
            return;
        }
        if (date < campusNow().date) {
            changeDay(campusNow().date);
            return;
        }
        if (mode === 'problem') {
            await openDay(start !== null);
            return;
        }
        if (!await load(true) || busy || grab) {
            return;
        }
        const missed = expected && mine.bookings.find(({ id, missed: isMissed }) => id === expected.id && isMissed);
        expected = openCheckIn() ?? (missed ? null : expected);
        if (missed && mode === 'tower') {
            sayMissed(missed);
        }
        render(false);
    },
    usable: target => canChoose() && isWindow(target),
    move(target, event) {
        if (grab && !event.buttons) {
            grab = null;
        }
        if (!canChoose()) {
            sign('time');
            return;
        }
        if (!grab) {
            if (isWindow(target)) {
                tagWindow(target);
            } else {
                sign('time');
            }
            return;
        }
        if (!grab.moved && Math.abs(event.clientX - grab.x) < 6) {
            return;
        }
        grab.moved = true;
        const wanted = Math.round((stage.minuteAt(event.clientX, event.clientY) - grab.offset) / 15) * 15;
        const time = Math.max(OPENING, Math.min(wanted, CLOSING - length));
        if (time !== start) {
            start = time;
            changed();
        }
        tag(floor(), start, start + length, span(start, start + length));
    },
    down(target, event) {
        if (!canChoose() || !isWindow(target)) {
            return;
        }
        // The frame can be taken anywhere. Beside it, the press chooses a window first.
        const isFrame = start !== null && target.room === floor() && chosen().kind !== 'own'
            && target.minute >= start && target.minute < start + length;
        if (!isFrame) {
            pick(target.room, target.minute);
        }
        if (chosen().kind !== 'own') {
            grab = { x: event.clientX, offset: target.minute - start, moved: false, target: isFrame ? target : null };
        }
    },
    up() {
        if (grab?.target && !grab.moved) {
            pick(grab.target.room, grab.target.minute);
        }
        grab = null;
    }
};
