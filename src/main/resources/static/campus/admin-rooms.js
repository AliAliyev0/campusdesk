/* The rooms of one day for the facilities office: who has booked what, cancelling a booking, closing a room. */
import { campusNow, dayName, post, shiftDate } from '/common.js';
import * as stage from './stage.js';
import { app } from './app.js';
import { clearDay } from './building.js';
import { choices, clearSigns, dock, draw, h, shade, sign, statement, tell, top } from './ui.js';
import { clock, count, format, isComing, minutes, monday, relativeDay, sentence } from './times.js';
import {
    amount, arrival, describeBooking, floorOf, frame, holds, loadAdminDay, loadEffect, nameOf, onDay, showAdminDay
} from './admin-data.js';

const REASONS = [['Maintenance', 'Room maintenance or defect'], ['Event', 'Exam or event in the room'],
    ['RuleViolation', 'Booking breaks the rules'], ['Other', 'Other reason']];
const NOTE_LENGTH = 200;

let date = null;
let week = null;
let day = null;
/** What the bottom of the screen is about: nothing, { roomId } or { bookingId }, and what is being asked about it. */
let chosen = {};
let asked = null;
let problem = '';
let stale = '';
let result = '';
let busy = false;
let hovered = '';
let slow;
let shown = '';
let request = 0;

const roomOf = id => day.rooms.find(room => room.id === id);
const bookingOf = id => day.bookings.find(booking => booking.id === id);
const bookingsOf = roomId => day.bookings.filter(booking => holds(booking) && (!roomId || booking.roomId === roomId));
const when = () => onDay(date, relativeDay(date));

/* ---- the days at the top ---- */
function drawDays() {
    const today = campusNow().date;
    const days = Array.from({ length: 7 }, (_, i) => shiftDate(week, i));
    const months = [...new Set([days[0], days[6]].map(value => format(value, { month: 'long' })))];
    const move = weeks => () => {
        week = shiftDate(week, weeks * 7);
        drawDays();
    };
    const arrow = (text, label, weeks) => h('button.choice.arrow', {
        key: label, 'aria-label': label, onclick: move(weeks)
    }, text);
    draw(top, 'admin-days', h('div.day-bar', {},
        week !== monday(today) && h('button.choice', { key: 'today', onclick: () => choose(today) }, 'Today'),
        h('b', {}, months.length > 1 ? months.map(month => month.slice(0, 3)).join(' – ') : months[0]),
        arrow('‹', 'Week before', -1),
        choices('Day', days.map(value => [value, ['Today', 'Tomorrow'].includes(relativeDay(value)) ? relativeDay(value)
            : format(value, { weekday: 'short', day: 'numeric' }), dayName(value, true)]), date, choose),
        arrow('›', 'Week after', 1)));
}

function choose(next) {
    if (busy) {
        return;
    }
    date = next;
    week = monday(next);
    chosen = {};
    ask(null);
    day = null;
    stale = '';
    stage.select(null);
    drawDays();
    // A quick answer replaces the texts at once; only a slow one is announced.
    clearTimeout(slow);
    slow = setTimeout(() => day || stale || drawDock(), 250);
    load().then(() => day && tell(dock.querySelector('h2').textContent));
}

/* ---- loading ---- */
async function load({ quiet = false } = {}) {
    const mine = ++request;
    try {
        const loaded = await loadAdminDay(date);
        if (mine !== request) {
            return;
        }
        // The minute is part of it, because the texts say who should be here now.
        const state = JSON.stringify([loaded, campusNow().minute]);
        if (quiet && !stale && state === shown) {
            return;
        }
        shown = state;
        day = loaded;
        stale = '';
    } catch (error) {
        if (mine !== request || app.signedOut(error)) {
            return;
        }
        stale = error.message;
        if (!quiet) {
            day = null;
        }
    }
    show({ quiet });
}

/** Brings the building and the bottom of the screen up to date. A quiet update leaves an open question alone. */
function show({ quiet = false, focus = false } = {}) {
    if (day) {
        if (chosen.bookingId && !bookingOf(chosen.bookingId)) {
            chosen = {};
            asked = null;
        }
        const booking = chosen.bookingId && bookingOf(chosen.bookingId);
        showAdminDay(day, { closingRoom: asked === 'close' ? chosen.roomId : null });
        frame(day, booking);
        const floor = chosen.roomId ? floorOf(day, chosen.roomId) : -1;
        if (floor >= 0) {
            stage.select(floor, stage.OPENING, stage.CLOSING);
        }
        const now = campusNow();
        stage.light(booking ? minutes(booking.start) : date === now.date
            ? Math.min(Math.max(now.minute, stage.OPENING), stage.CLOSING) : 600);
    }
    if (!quiet || !asked) {
        drawDock({ focus });
    }
}

/* ---- the bottom of the screen ---- */
function drawDock({ focus = false } = {}) {
    const inside = dock.contains(document.activeElement);
    const [name, ...parts] = !day ? ['failed', ...failed()] : chosen.bookingId ? ['booking', ...bookingPanel()]
        : chosen.roomId ? ['room', ...roomPanel()] : ['day', ...dayPanel()];
    draw(dock, 'admin-' + name, ...parts,
        (problem || (day && stale)) && h('p.problem', { role: 'alert' }, problem || 'Not up to date. ' + stale + ' ',
            !problem && h('button.plain', { key: 'again', onclick: () => load() }, 'Try again')));
    if ((focus || inside) && !dock.contains(document.activeElement)) {
        dock.querySelector('h2')?.focus({ preventScroll: true });
    }
}

const failed = () => !stale ? [h('p', { role: 'status' }, 'Loading…')]
    : statement('The bookings could not be loaded.', stale,
        h('button.solid.main', { key: 'again', onclick: () => load() }, 'Try again'));

/** Chooses a room, a booking or nothing. */
function pick(next) {
    if (busy || !day) {
        return;
    }
    chosen = next;
    ask(null);
    show({ focus: true });
}

function ask(question) {
    asked = question;
    problem = '';
    result = '';
    reason = null;
    note = '';
}

function dayPanel() {
    const bookings = bookingsOf();
    const closed = day.rooms.filter(room => room.title).map(room => room.name);
    const rooms = !closed.length ? 'Every room is open.' : closed.length === day.rooms.length ? 'Every room is closed.'
        : closed.join(' and ') + (closed.length === 1 ? ' is' : ' are') + ' closed.';
    return statement(count(bookings.length, 'booking') + ' ' + when() + '.', rooms + ' Pick a window or a room.',
        choices('Room', day.rooms.map(room => [room.id, room.name]), null, roomId => pick({ roomId })),
        bookings.length > 0 && h('button.outline', {
            onclick: () => pick({ bookingId: bookings[0].id })
        }, 'Go through bookings'));
}

/* ---- a room ---- */
const toDay = () => h('button.plain', { key: 'all', onclick: () => pick({}) }, 'All rooms');

function roomPanel() {
    const room = roomOf(chosen.roomId);
    const bookings = bookingsOf(room.id);
    if (asked === 'close') {
        const { reservations, students } = effect;
        return statement('Close ' + room.name + '?', reservations
            ? amount(reservations, 'upcoming booking') + ' of ' + amount(students, 'student')
                + (reservations === 1 ? '. It stays valid and the student is informed.'
                    : '. They stay valid and the students are informed.')
                + (bookings.some(isComing) ? ' The orange windows are those ' + when() + '.' : '')
            : 'It has no upcoming bookings. Nobody can book it until you open it again.',
        h('button.plain', { key: 'keep', disabled: busy, onclick: () => pick({ roomId: room.id }) }, 'Keep open'),
        h('button.solid.main', { key: 'close', disabled: busy, onclick: () => setOpen(room, false) },
            busy ? 'Closing…' : reservations ? 'Close and inform' : 'Close room'));
    }
    const closed = room.shut ? ' is closed.' : room.closure ? ' is c' + room.title.slice(1) + '.'
        : room.title ? ' was closed this day.' : ' is open.';
    const valid = !bookings.length ? '.' : bookings.length === 1 ? ' stays valid.' : ' stay valid.';
    const text = result || (room.reason ? sentence(room.reason) + ' ' : '') + count(bookings.length, 'booking') + ' '
        + when() + (room.title ? valid : '. Students can book it.');
    // A room that is closed for some days opens again under "Closed days".
    const dated = room.open && room.closure;
    const closedDays = selector => h(selector, {
        key: 'closures', onclick: () => app.go('closures', { roomId: room.id, date })
    }, 'Closed days');
    return statement(room.name + closed, text, toDay(),
        dated && h('button.plain', { key: 'close', disabled: busy, onclick: askToClose }, 'Close until further notice'),
        !dated && closedDays('button.plain'),
        bookings.length > 0 && h('button.outline', {
            key: 'bookings', onclick: () => pick({ bookingId: bookings[0].id })
        }, bookings.length === 1 ? 'Show booking' : 'Show bookings'),
        dated ? closedDays('button.solid.main') : room.open
            ? h('button.solid.main', { key: 'close', disabled: busy, onclick: askToClose }, 'Close room')
            : h('button.solid.main', { key: 'open', disabled: busy, onclick: () => setOpen(room, true) },
                busy ? 'Opening…' : 'Open again'));
}

let effect = null;
/** Finds out which bookings closing affects before it asks. */
async function askToClose() {
    const { roomId } = chosen;
    await work(async current => {
        const found = await loadEffect({ roomId });
        if (current()) {
            ask('close');
            effect = found;
        }
    });
}

async function setOpen(room, open) {
    await work(async current => {
        await post('/api/admin/rooms/' + room.id + (open ? '/reopen' : '/close'));
        const told = open || !effect.reservations ? '' : amount(effect.students, 'student')
            + (effect.students === 1 ? ' is' : ' are') + ' informed. Bookings already made stay valid.';
        const loaded = await reload(room.name + (open ? ' is open again' : ' is closed'));
        if (current()) {
            day = loaded;
            const now = roomOf(room.id);
            ask(null);
            result = !open ? told || 'Nobody can book it until you open it again.'
                : now.title ? 'New bookings are possible on other days. Reason here: ' + sentence(now.reason)
                    : 'Students can book it now.';
            tell(room.name + (open ? ' is open again. ' : ' is closed. ') + result);
        }
    });
}

/** Loads the day again after a change. When that fails, the message still says that the change was made. */
async function reload(done) {
    try {
        return await loadAdminDay(date);
    } catch (error) {
        throw Object.assign(new Error(sentence(done) + ' The screen is not up to date: ' + error.message),
            { status: error.status });
    }
}

/** Runs an action with disabled buttons and shows what came of it, also when it failed. */
async function work(action) {
    const mine = ++request;
    const current = () => mine === request;
    busy = true;
    problem = '';
    drawDock();
    try {
        await action(current);
    } catch (error) {
        if (current() && !app.signedOut(error)) {
            problem = error.message;
        }
    }
    if (current()) {
        busy = false;
        show({ focus: true });
    }
}

/* ---- a booking ---- */
let reason = null;
let note = '';

function bookingPanel() {
    const booking = bookingOf(chosen.bookingId);
    const coming = booking.status === 'Confirmed' && isComing(booking);
    const { text } = arrival(booking);
    const until = (coming ? 'Booked until ' : 'Was booked until ') + booking.end + '. ';
    const cancelled = booking.missed || text.startsWith('Cancelled') ? '' : 'Cancelled: ';
    const state = result || (holds(booking) ? until : cancelled) + sentence(text);
    const about = [h('div.time', { 'aria-hidden': 'true' }, booking.start),
        h('div.statement', {}, h('h2', { tabindex: -1, 'aria-label': describeBooking(booking) },
            booking.roomName + ', ' + nameOf(booking)), h('p', {}, state))];
    const askToCancel = () => {
        ask('cancel');
        drawDock();
        dock.querySelector('.reasons button').focus();
    };
    return [...about, asked === 'cancel' ? cancelForm(booking) : h('div.actions', {}, toDay(), steps(booking),
        coming && h('button.solid.main', { key: 'cancel', disabled: busy, onclick: askToCancel }, 'Cancel booking'))];
}

/** Goes through the bookings of the day in the order of the list, without the building. */
function steps(booking) {
    const all = day.bookings.filter(other => holds(other) || other.id === booking.id);
    const at = all.indexOf(booking);
    const step = (text, label, by) => h('button.outline.step', {
        key: label, 'aria-label': label, disabled: !all[at + by],
        onclick: () => {
            pick({ bookingId: all[at + by].id });
            tell(describeBooking(bookingOf(chosen.bookingId)));
        }
    }, text);
    return all.length > 1 && h('div.steps', { role: 'group', 'aria-label': 'Bookings of this day' },
        step('‹', 'Booking before', -1), h('span', {}, at + 1 + ' of ' + all.length), step('›', 'Next booking', 1));
}

function cancelForm(booking) {
    const other = reason === 'Other';
    const setReason = value => {
        reason = value;
        problem = '';
        drawDock();
        if (value === 'Other') {
            dock.querySelector('textarea').focus();
        } else if (!value) {
            dock.querySelector('.reasons button').focus();
        }
    };
    const ready = () => reason && (!other || note.trim());
    const submit = h('button.solid.main', {
        key: 'confirm', type: 'submit', disabled: busy || !ready()
    }, busy ? 'Cancelling…' : 'Cancel and inform');
    return h('form.cancelling', { onsubmit: event => {
        event.preventDefault();
        if (!busy && ready()) {
            cancelBooking(booking);
        }
    } },
    other ? h('div.cancel-note', {}, h('label.field', {}, 'Reason, ' + nameOf(booking) + ' will read it',
        h('textarea', { key: 'note', rows: 2, maxlength: NOTE_LENGTH, required: true, value: note, disabled: busy,
            oninput: event => {
                note = event.target.value;
                submit.disabled = busy || !ready();
            },
            onkeydown: event => {
                if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    event.target.form.requestSubmit();
                }
            } })),
    h('button.plain', { key: 'reasons', disabled: busy, onclick: () => setReason(null) }, 'Choose another reason'))
        : choices('Reason for cancelling', REASONS, reason, setReason, 'reasons'),
    h('div.decide', {}, submit,
        h('button.plain', {
            key: 'keep', disabled: busy, onclick: () => pick({ bookingId: booking.id })
        }, 'Keep booking')));
}

async function cancelBooking(booking) {
    await work(async current => {
        let failure = null;
        await post('/api/reservations/' + booking.id + '/cancel', { reason, note })
            .catch(error => { failure = error; });
        if (failure && !failure.status) {
            throw failure;
        }
        // Also after a refusal: the student may have cancelled in the meantime.
        const loaded = await reload(failure ? failure.message : 'The booking is cancelled');
        if (!current()) {
            return;
        }
        day = loaded;
        if (failure) {
            asked = bookingOf(booking.id)?.status === 'Confirmed' ? asked : null;
            throw failure;
        }
        const why = arrival(bookingOf(booking.id)).text;
        ask(null);
        result = 'Cancelled. ' + nameOf(booking) + ' is informed: ' + sentence(why);
        tell(result);
    });
}

/* ---- the pointer on the building ---- */
function under(target) {
    if (!day || !target || !day.rooms[target.room]) {
        return null;
    }
    const room = day.rooms[target.room];
    return { room, booking: target.minute === undefined ? null : bookingsOf(room.id)
        .find(({ start, end }) => minutes(start) <= target.minute && minutes(end) > target.minute) };
}

/** Says at the window what a click there opens. */
function point(target) {
    const found = under(target);
    const start = target?.minute === undefined ? null : Math.floor(target.minute / 30) * 30;
    const id = found && start !== null ? found.booking?.id ?? found.room.id + '-' + start : '';
    if (id === hovered) {
        return;
    }
    hovered = id;
    if (!id) {
        sign('hover');
        return;
    }
    const { room, booking } = found;
    const [from, to] = booking ? [minutes(booking.start), minutes(booking.end)] : [start, start + 30];
    const text = booking ? describeBooking(booking) : room.name + ', ' + clock(start)
        + (room.title ? ', closed' : ', not booked');
    sign('hover', h('span', {}, text), () => stage.timeTop(target.room, from, to),
        from >= 17 * 60 ? 'tag to-left' : 'tag');
}

/** The sign goes away when the pointer leaves the campus for the texts in front of it. */
function onOver(event) {
    if (!event.target.closest?.('#campus')) {
        point(null);
    }
}

function onKey(event) {
    const open = asked || chosen.roomId || chosen.bookingId;
    if (event.key === 'Escape' && open && !busy && !event.target.closest?.('header')) {
        pick(asked ? chosen : {});
    }
}

export const adminRooms = {
    /** Details can be { date, bookingId } or { date, roomId }. Without them, the day of the last visit stays. */
    enter(details) {
        const today = campusNow().date;
        date = details?.date ?? date ?? today;
        week = monday(date);
        const { bookingId, roomId } = details ?? {};
        chosen = bookingId ? { bookingId } : roomId ? { roomId } : {};
        ask(null);
        busy = false;
        stale = '';
        hovered = '';
        day = null;
        shade('bottom');
        stage.enterCampus();
        drawDays();
        drawDock();
        document.addEventListener('keydown', onKey);
        document.addEventListener('pointerover', onOver);
        load().then(() => {
            if (document.activeElement === document.body) {
                dock.querySelector('h2')?.focus({ preventScroll: true });
            }
        });
    },
    leave() {
        request += 1;
        clearTimeout(slow);
        document.removeEventListener('keydown', onKey);
        document.removeEventListener('pointerover', onOver);
        clearSigns();
        stage.select(null);
        clearDay();
        shade('');
    },
    refresh() {
        if (!busy) {
            load({ quiet: true });
        }
    },
    move(target) {
        point(target);
    },
    down(target) {
        const found = under(target);
        if (found) {
            pick(found.booking ? { bookingId: found.booking.id } : { roomId: found.room.id });
        } else if (!asked && (chosen.roomId || chosen.bookingId)) {
            pick({});
        }
    },
    usable: target => Boolean(under(target))
};
