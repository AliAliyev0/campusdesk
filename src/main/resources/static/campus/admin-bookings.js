/* The list of all bookings for the facilities office, with filters. The building shows the day of a booking. */
import { campusNow, dayName, shiftDate } from '/common.js';
import * as stage from './stage.js';
import { app } from './app.js';
import { clearDay } from './building.js';
import { choices, clearSigns, draw, h, shade, side, sign, tell, top } from './ui.js';
import { minutes, monday, relativeDay, times } from './times.js';
import {
    amount, arrival, frame, holds, loadAdminDay, loadBookings, loadRooms, nameOf, showAdminDay, statusOf
} from './admin-data.js';

/** So many rows are drawn at once. More of them follow with a button. */
const PAGE = 200;
const DAYS = [['today', 'Today'], ['week', 'This week'], ['choose', 'Choose days']];

const filter = { roomId: '', days: 'today', from: '', to: '', status: '' };
let rooms = [];
let bookings = null;
let limit = PAGE;
let problem = '';
let shown = '';
let request = 0;

/** The days on the building: they are loaded when a booking of the day is pointed at. */
let days = new Map();
let pointed = null;
let showing = 0;

function period() {
    const today = campusNow().date;
    if (filter.days === 'today') {
        return { from: today, to: today };
    }
    return filter.days === 'week' ? { from: monday(today), to: shiftDate(monday(today), 6) }
        : { from: filter.from, to: filter.to };
}

/* ---- loading ---- */
async function load({ quiet = false } = {}) {
    const mine = ++request;
    // The server keeps bookings that are over as confirmed, so these two are told apart here.
    const status = filter.status === 'Cancelled' ? filter.status : '';
    try {
        const [allRooms, found] = await Promise.all([
            loadRooms(), loadBookings({ roomId: filter.roomId, ...period(), status })]);
        if (mine !== request) {
            return;
        }
        rooms = allRooms;
        bookings = found.filter(booking => !filter.status || statusOf(booking) === filter.status);
        problem = '';
    } catch (error) {
        if (mine !== request || app.signedOut(error)) {
            return;
        }
        problem = error.message;
    }
    const state = JSON.stringify([rooms, bookings, problem, campusNow().minute]);
    if (quiet && state === shown) {
        return;
    }
    shown = state;
    days = new Map();
    // A date field that is being filled in would lose what was typed.
    if (!quiet || !side.contains(document.activeElement) || document.activeElement.tagName !== 'INPUT') {
        drawSide();
    }
    showBuilding();
    if (!quiet && !problem) {
        tell(summary());
    }
}

function change(values) {
    Object.assign(filter, values);
    limit = PAGE;
    pointed = null;
    problem = '';
    bookings = null;
    drawSide();
    load();
}

/* ---- the list ---- */
function summary() {
    const { from, to } = period();
    const range = from && to ? (from === to ? dayName(from) : dayName(from) + ' to ' + dayName(to))
        : from ? 'from ' + dayName(from) + ' on' : to ? 'until ' + dayName(to) : 'all days';
    return (bookings.length ? amount(bookings.length, 'booking') : 'No bookings') + ', ' + range;
}

function drawSide() {
    draw(side, 'admin-bookings', h('div.list-head', {}, h('h1', { key: 'title', tabindex: -1 }, 'Bookings'),
        bookings && h('span', {}, summary())), filters(),
        problem && h('p.problem', { role: 'alert' }, problem + ' ',
            h('button.plain', { key: 'again', onclick: () => load() }, 'Try again')),
        bookings ? list() : !problem && h('p', {}, 'Loading…'),
        h('p.list-foot', {}, h('a.plain', { href: '#closures', key: 'closures' }, 'Closed days')));
}

function filters() {
    const day = name => h('label.field', {}, name, h('input', {
        key: name, type: 'date', 'aria-label': name === 'from' ? 'First day' : 'Last day', value: filter[name],
        onchange: event => changeDay(name, event.target.value)
    }));
    return h('div.filters', {},
        choices('Room', [['', 'All rooms'], ...rooms.map(({ id, name }) => [id, name])], filter.roomId,
            roomId => change({ roomId })),
        h('div.period-filter', {}, choices('Days', DAYS, filter.days, value => {
            const { from, to } = period();
            change(value === 'choose' && !filter.from && !filter.to ? { days: value, from, to } : { days: value });
        }),
        filter.days === 'choose' && h('span', {}, day('from'), day('to'))),
        choices('Status', [['', 'Any status'], ['Confirmed', 'Confirmed'], ['Completed', 'Completed'],
            ['Cancelled', 'Cancelled']], filter.status, status => change({ status })));
}

/** Changes the first or last day. The other one moves along, so that the period never ends before it starts. */
function changeDay(name, value) {
    const days = { from: filter.from, to: filter.to, [name]: value };
    if (days.from && days.to && days.from > days.to) {
        days.from = days.to = value;
    }
    change(days);
}

function list() {
    if (!bookings.length) {
        return [h('p', {}, 'No bookings match these filters.')];
    }
    const several = period().from !== period().to || !period().from;
    const groups = Map.groupBy(bookings.slice(0, limit), booking => booking.date);
    return [h('p.booking-row.titles', { 'aria-hidden': 'true' },
        ['Time', 'Room', 'Student', 'Status', 'Arrived, or why not'].map(title => h('span', {}, title))),
    h('div.list', {}, [...groups].flatMap(([date, entries]) => [several && h('h2', {}, dayTitle(date)),
        h('ul', { 'aria-label': dayTitle(date) }, entries.map(booking => h('li', {}, row(booking))))]),
    bookings.length > limit && h('button.outline', { key: 'more', onclick: () => {
        const next = bookings[limit].id;
        limit += PAGE;
        drawSide();
        side.querySelector('[data-key="booking' + next + '"]').focus();
    } }, 'Show more, ' + (bookings.length - limit) + ' are left'))];
}

/** "Today, Tuesday 29 December" or "Friday 1 January". */
function dayTitle(date) {
    const relative = relativeDay(date);
    return (relative === dayName(date) ? '' : relative + ', ') + dayName(date, true);
}

function row(booking) {
    const { text, warn, came, early } = arrival(booking);
    const show = () => pointAt(booking);
    return h('button.booking-row', {
        key: 'booking' + booking.id, onmouseenter: show, onfocus: show,
        onclick: () => app.go('rooms', { date: booking.date, bookingId: booking.id })
    }, h('b', {}, times(booking)), h('span', {}, booking.roomName), h('span', {}, nameOf(booking)),
    h('span', {}, statusOf(booking)),
    h('span' + (warn ? '.warn' : came ? '.came' : ''), {}, early ? 'Not yet' : came ? booking.checkedInAt : text));
}

/* ---- the building ---- */
let waiting;
/** Shows a booking on the building, as soon as the pointer rests on it. */
function pointAt(booking) {
    if (pointed?.id !== booking.id) {
        pointed = booking;
        clearTimeout(waiting);
        waiting = setTimeout(showBuilding, 90);
    }
}

async function showBuilding() {
    const mine = ++showing;
    const today = campusNow().date;
    const { from, to } = period();
    const listed = from <= today && (!to || to >= today) ? today : bookings?.[0]?.date ?? (from || today);
    const date = pointed?.date ?? listed;
    if (!days.has(date)) {
        days.set(date, loadAdminDay(date));
    }
    let day;
    try {
        day = await days.get(date);
    } catch (error) {
        days.delete(date);
        if (mine === showing && !app.signedOut(error)) {
            draw(top, 'admin-shown', h('p', {}, 'The building cannot show this day. ' + error.message));
        }
        return;
    }
    if (mine !== showing) {
        return;
    }
    showAdminDay(day);
    const booking = pointed && day.bookings.find(({ id }) => id === pointed.id);
    const floor = frame(day, booking);
    draw(top, 'admin-shown', h('p', {}, 'The building shows ', h('b', {}, dayTitle(date))));
    if (floor < 0) {
        sign('pointed');
        return;
    }
    const [start, end] = [minutes(booking.start), minutes(booking.end)];
    sign('pointed', h('span', {}, times(booking) + ', ' + nameOf(booking) + (holds(booking) ? '' : ', cancelled')),
        () => stage.timeTop(floor, start, end), start < 13 * 60 ? 'tag' : 'tag to-left');
}

export const adminBookings = {
    enter() {
        bookings = null;
        problem = '';
        limit = PAGE;
        pointed = null;
        shown = '';
        shade('left');
        stage.flyTo('list');
        stage.light(600);
        drawSide();
        side.querySelector('h1').focus({ preventScroll: true });
        load();
    },
    leave() {
        request += 1;
        showing += 1;
        clearTimeout(waiting);
        clearSigns();
        stage.select(null);
        clearDay();
        shade('');
    },
    refresh() {
        load({ quiet: true });
    }
};
