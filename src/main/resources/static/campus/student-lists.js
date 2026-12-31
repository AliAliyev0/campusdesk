/* What a student has: the bookings to come with the waiting list, the past bookings and the notifications. */
import { api, campusNow, cancellationReason, dayName } from '/common.js';
import { app } from './app.js';
import { clearDay, floorOf, loadDay, showDay } from './building.js';
import { book, cancel, checkIn, held, loadMine, markRead, mine, stopWaiting } from './mine.js';
import * as stage from './stage.js';
import {
    bookingState, CANCEL_BEFORE, CHECK_IN, clock, count, isComing, minutes, notificationText, relativeDay, sentence, times
} from './times.js';
import { clear, draw, h, shade, side, tell, top } from './ui.js';

const HOVER_DELAY = 120;

/** The list on the screen. Every entry of a list has a key, a date, a start, an end and a room. */
let list = null;
/** Counts how often a list was opened or left, so that a late answer for an earlier one is ignored. */
let visit = 0;
let loaded = false;
let problem = '';
let busy = false;
/** What became of the last action: [headline, details, whether it failed]. */
let result = null;
/** The id of the booking that the student is asked about before it is cancelled. */
let asked = null;
let drawn = '';

/* ---- the entry that the building shows ---- */
let shown = null;
let day = null;
let request = 0;
let hovering;

const keyed = (kind, entries) => entries.map(entry => ({ ...entry, key: kind + entry.id }));

function markShown() {
    side.querySelectorAll('.row[data-entry]').forEach(row => {
        row.classList.toggle('on', row.dataset.entry === shown);
    });
}

/** Shows the day of an entry on the building and puts the frame around its time. Without an entry it is today. */
async function showOnBuilding(entry, again = false) {
    const current = ++request;
    const date = entry?.date ?? campusNow().date;
    if (again || day?.date !== date) {
        try {
            const next = await loadDay(date);
            if (current !== request) {
                return;
            }
            day = next;
        } catch (error) {
            if (current === request && !app.signedOut(error) && day?.date !== date) {
                day = null;
                showDay(null);
                stage.select(null);
                draw(top, 'day', h('p.problem', {}, 'The building could not be loaded.'),
                    h('button.plain', { onclick: () => showOnBuilding(entry, true) }, 'Try again'));
            }
            return;
        }
    }
    showDay(day, { own: list.own(entry) });
    const floor = entry ? floorOf(day, entry.roomId) : -1;
    if (floor < 0) {
        stage.select(null);
    } else {
        stage.select(floor, minutes(entry.start), minutes(entry.end), { waiting: entry.free === false });
    }
    stage.light(entry ? minutes(entry.start) : campusNow().minute);
    const name = relativeDay(date);
    draw(top, 'day', h('p', {}, 'The building ' + (/^To/.test(name) ? name.toLowerCase() : 'on ' + name)));
}

function choose(entry) {
    if (shown === entry.key) {
        return;
    }
    shown = entry.key;
    markShown();
    clearTimeout(hovering);
    hovering = setTimeout(() => showOnBuilding(entry), HOVER_DELAY);
}

/** Shows the chosen entry again, or the first one when it is gone. */
function showChosen(again) {
    const entries = list.entries();
    const entry = entries.find(({ key }) => key === shown) ?? entries[0];
    shown = entry?.key ?? null;
    markShown();
    clearTimeout(hovering);
    showOnBuilding(entry, again);
}

/* ---- drawing ---- */
const when = entry => relativeDay(entry.date) + ', ' + times(entry);
const placeAndTime = entry => entry.roomName + ', ' + when(entry);

function openInRooms(entry) {
    const start = minutes(entry.start);
    app.go('rooms', { date: entry.date, roomId: entry.roomId, start, length: minutes(entry.end) - start });
}

/** A row of a list. Pointing at it, or reaching it with the keyboard, shows it on the building. */
function row(entry, content, ...actions) {
    return h('li.row', {
        'data-entry': entry.key, onpointerenter: () => choose(entry), onfocusin: () => choose(entry)
    }, h('div', {}, content), actions.length > 0 && h('div.actions', {}, actions));
}

/** The day and time of an entry as a button. */
function dayButton(entry, text, label, onclick) {
    return h('button.day', { key: 'day' + entry.key, 'aria-label': text + '. ' + label, onclick }, h('b', {}, text));
}

const action = (style, entry, text, onclick) => h('button.' + style, {
    key: text + entry.key, 'aria-label': text + ': ' + placeAndTime(entry), onclick
}, text);

function drawList() {
    const title = h('h1', { tabindex: -1, key: 'title' }, list.title);
    const children = [title, ...(problem
        ? [h('div', { role: 'alert' }, h('p.problem', {}, problem)),
            h('p', {}, h('button.solid', { key: 'again', onclick: tryAgain }, 'Try again'))]
        : loaded ? list.content() : [h('p', {}, 'Loading…')])];
    if (result) {
        children.splice(1, 0, h('div.outcome', {},
            h(result[2] ? 'b.problem' : 'b', {}, result[0]), h('p', {}, result[1])));
    }
    // Nothing is replaced without a change, so that a click or the reading of a screen reader is not disturbed.
    const text = children.map(child => child.outerHTML).join('');
    if (text !== drawn) {
        drawn = text;
        draw(side, list.name + (loaded || problem ? '' : ' loading'), children);
        markShown();
    }
}

const focusTitle = () => side.querySelector('h1')?.focus({ preventScroll: true });

/* ---- loading and acting ---- */
async function load() {
    const current = visit;
    try {
        await list.load();
        if (current !== visit) {
            return;
        }
        loaded = true;
        problem = '';
    } catch (error) {
        if (current !== visit) {
            return;
        }
        app.signedOut(error);
        problem = error.message;
    }
    drawList();
    if (!problem) {
        showChosen(true);
    }
}

async function tryAgain() {
    side.querySelector('[data-key="again"]').disabled = true;
    drawn = '';
    await load();
    focusTitle();
}

/** Runs an action that was asked for with a button and says what became of it. */
async function act(work) {
    if (busy) {
        return;
    }
    const current = visit;
    busy = true;
    side.querySelectorAll('button').forEach(button => { button.disabled = true; });
    let outcome;
    try {
        outcome = await work();
    } catch (error) {
        app.signedOut(error);
        outcome = ['That did not work', sentence(error.message), true];
    }
    if (outcome) {
        tell(sentence(outcome[0]) + ' ' + outcome[1]);
    }
    if (current !== visit) {
        return;
    }
    busy = false;
    asked = null;
    result = outcome;
    drawn = '';
    drawList();
    focusTitle();
    showChosen(true);
}

/** Books a time that has become free. Somebody else may have been faster. */
async function bookFree(entry) {
    try {
        await book(entry.roomId, entry.date, entry.start, entry.end);
    } catch (error) {
        if (error.status !== 409) {
            throw error;
        }
        await loadMine();
        const waiting = mine.waits.some(({ roomId, date, start, end }) => roomId === entry.roomId
            && date === entry.date && start === entry.start && end === entry.end);
        return ['Somebody was faster', placeAndTime(entry) + ' is taken now. Nothing was booked for you.'
            + (waiting ? ' You are still on the waiting list.' : ''), true];
    }
    const start = minutes(entry.start);
    return [entry.roomName + ' is yours', when(entry) + '. Tap “I’m here” between ' + clock(start - CHECK_IN) + ' and '
        + clock(start + CHECK_IN) + '.'];
}

/** Marks a notification as read. The server takes some back by itself, for example when the free time is booked. */
async function finish(note) {
    if (!mine.notes.some(({ id }) => id === note.id)) {
        return;
    }
    try {
        await markRead(note);
    } catch (error) {
        if (error.status !== 404) {
            throw error;
        }
        await loadMine();
    }
}

function createList(definition) {
    return {
        enter() {
            visit += 1;
            list = definition;
            loaded = list.known();
            problem = '';
            busy = false;
            result = asked = shown = day = null;
            drawn = '';
            shade('left');
            stage.flyTo('list');
            drawList();
            focusTitle();
            load();
        },
        leave() {
            visit += 1;
            request += 1;
            clearTimeout(hovering);
            stage.select(null);
            clearDay();
            clear(top);
        },
        refresh() {
            if (busy) {
                return;
            }
            if (problem || !list.isMine) {
                load();
            } else {
                // The page has just loaded what belongs to the student.
                drawList();
                showChosen(true);
            }
        }
    };
}

/* ---- your bookings ---- */
const isReported = booking => booking.missed || cancellationReason(booking);

/** The bookings to come. One that was cancelled for the student stays until its time is over, so that it is noticed. */
const coming = () => keyed('booking', mine.bookings.filter(booking =>
    (booking.status === 'Confirmed' || isReported(booking)) && isComing(booking)));
const waiting = () => keyed('wait', mine.waits);

function whyCancelled(booking) {
    return booking.missed ? 'Cancelled: no check-in until ' + booking.checkInUntil + '.'
        : 'Cancelled by facilities. Reason: ' + sentence(cancellationReason(booking));
}

function ask(id) {
    const before = asked;
    asked = id;
    result = null;
    drawList();
    side.querySelector(id === null ? '[data-key="Cancelbooking' + before + '"]' : '.question')?.focus();
}

function question(booking) {
    const name = relativeDay(booking.date).replace(/^To/, 'to');
    const item = row(booking, [
        h('b.question', { tabindex: -1, key: 'question' }, 'Cancel ' + name + ', ' + booking.start + '?'),
        h('span', {}, booking.roomName + '. Others can then book it.')
    ], action('plain', booking, 'Keep', () => ask(null)), action('solid', booking, 'Cancel booking', () => act(async () => {
        await cancel(booking);
        return ['Your booking is cancelled', placeAndTime(booking) + '. Others can book it now.'];
    })));
    item.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            event.stopPropagation();
            ask(null);
        }
    });
    return item;
}

function bookingRow(booking) {
    const state = bookingState(booking);
    if (asked === booking.id && state === 'early') {
        return question(booking);
    }
    const isToday = booking.date === campusNow().date;
    const lastCancellation = clock(minutes(booking.start) - CANCEL_BEFORE);
    const text = {
        gone: () => whyCancelled(booking),
        here: () => 'Checked in at ' + booking.checkedInAt + '. The room is yours until ' + booking.end + '.',
        open: () => 'Tap before ' + booking.checkInUntil + ', or it becomes free.',
        late: () => 'No check-in until ' + booking.checkInUntil + '. The room becomes free again.',
        soon: () => 'Tap “I’m here” from ' + booking.checkInFrom + '. Too late to cancel: that was possible until '
            + lastCancellation + '.',
        early: () => isToday ? 'Tap “I’m here” from ' + booking.checkInFrom + '. You can cancel until '
            + lastCancellation + '.' : ''
    }[state]();
    const actions = {
        open: () => [action('solid', booking, 'I’m here', () => act(async () => {
            await checkIn(booking);
            return ['You are checked in', booking.roomName + ' is yours until ' + booking.end + '.'];
        }))],
        early: () => [action('plain', booking, 'Cancel', () => ask(booking.id))]
    }[state]?.() ?? [];
    const lost = state === 'gone' || state === 'late';
    return row(booking, [
        dayButton(booking, when(booking), booking.roomName + '. Open in Rooms', () => openInRooms(booking)),
        h('span', {}, booking.roomName + (text && '. '), text && h(lost ? 'em.problem' : 'em', {}, text))
    ], ...actions);
}

function waitingRow(entry) {
    const stop = action('plain', entry, 'Stop waiting', () => act(async () => {
        await stopWaiting(entry);
        return ['You no longer wait', placeAndTime(entry) + '.'];
    }));
    return row(entry, [
        dayButton(entry, when(entry), entry.roomName + '. Open in Rooms', () => openInRooms(entry)),
        h('span', {}, entry.roomName + (entry.free ? '. Free now. The first to book gets it.' : '. Still taken.'))
    ], stop, entry.free && action('solid', entry, 'Book it', () => act(() => bookFree(entry))));
}

export const studentBookings = createList({
    name: 'bookings',
    title: 'Your bookings',
    isMine: true,
    known: () => mine.bookings.length + mine.waits.length > 0,
    load: loadMine,
    entries: () => [...coming(), ...waiting()],
    own: held,
    content() {
        const bookings = coming();
        const waits = waiting();
        return [
            h('p', {}, 'Up to two per day. You can cancel until one hour before the start. '
                + 'Tap “I’m here” from 15 minutes before to 15 minutes after the start.'),
            h('div.list', {},
                bookings.length > 0 && h('ul', {}, bookings.map(bookingRow)),
                !bookings.some(({ status }) => status === 'Confirmed') && h('div.invitation', {},
                    h('p', {}, 'You have no coming bookings. Choose a lit window to book a room.'),
                    h('a.solid', { href: '#rooms', key: 'rooms' }, 'Book a room')),
                waits.length > 0 && [h('h2', {}, 'Waiting list'),
                    h('p', {}, 'You get a notification when a time becomes free.'), h('ul', {}, waits.map(waitingRow))]),
            h('p', {}, h('a.plain', { href: '#past', key: 'past' }, 'Past bookings'))
        ];
    }
});

/* ---- past bookings ---- */
let past = [];

const wasUsed = booking => booking.status !== 'Cancelled';

function whatBecame(booking) {
    if (isReported(booking)) {
        return whyCancelled(booking);
    }
    if (!wasUsed(booking)) {
        return 'You cancelled it.';
    }
    return booking.checkedInAt ? 'Used. Checked in at ' + booking.checkedInAt + '.' : 'Ended without check-in.';
}

function pastRow(booking) {
    const year = booking.date.slice(0, 4);
    const text = dayName(booking.date) + (year === campusNow().date.slice(0, 4) ? '' : ' ' + year) + ', ' + times(booking);
    return row(booking, [
        dayButton(booking, text, booking.roomName + '. Show on the building', () => choose(booking)),
        h('span', {}, booking.roomName + '. ' + whatBecame(booking))
    ]);
}

export const studentPast = createList({
    name: 'past',
    title: 'Past bookings',
    known: () => false,
    async load() {
        past = keyed('past', await api('/api/reservations/past'));
    },
    entries: () => past,
    own: booking => booking && wasUsed(booking) ? [booking] : held(),
    content: () => [
        h('p', {}, past.length ? 'Ended and cancelled bookings, the newest first. Nothing here can be changed.'
            : 'You have no past or cancelled bookings yet.'),
        past.length > 0 && h('div.list', {}, h('ul', {}, past.map(pastRow))),
        h('p', {}, h('a.plain', { href: '#bookings', key: 'coming' }, 'Coming bookings'))
    ].filter(Boolean)
});

/* ---- notifications ---- */
const notes = () => keyed('note', mine.notes);

function noteRow(note) {
    const [headline, details] = notificationText(note);
    const free = note.kind === 'TimeFree';
    const showable = note.kind === 'Reminder' || note.kind === 'RoomClosed';
    const content = [h('b', {}, headline), h('span', {}, details)];
    const read = action(free ? 'plain' : 'solid', note, free ? 'Not now' : 'Got it', () => act(async () => {
        await finish(note);
        return free ? ['You did not book it', 'It stays on your waiting list under Your bookings.'] : null;
    }));
    return row(note, content, showable && action('plain', note, 'Show', () => openInRooms(note)), read,
        free && action('solid', note, 'Book it', () => act(async () => {
            const outcome = await bookFree(note);
            await finish(note);
            return outcome;
        })));
}

export const studentNotifications = createList({
    name: 'notifications',
    title: 'Notifications',
    isMine: true,
    known: () => mine.notes.length > 0,
    load: loadMine,
    entries: notes,
    own: held,
    content: () => mine.notes.length
        ? [h('p', {}, count(mine.notes.length, 'new', 'new')), h('div.list', {}, h('ul', {}, notes().map(noteRow)))]
        : [h('p', {}, 'Nothing new'), h('p', {}, 'You are told here when a time you wait for becomes free, 2 hours before '
            + 'your booking starts, when your room is closed, and when facilities cancel your booking.')]
});
