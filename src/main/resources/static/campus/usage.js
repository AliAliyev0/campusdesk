/*
 * How much the rooms are used. The columns on the square are the hours of the day, then the weekdays at one hour; the
 * windows of a floor show the share of a room. Every figure comes from the server or is counted from the bookings
 * behind it in the same way as UsageStatisticsService does.
 */
import { api, campusNow, dayName, shiftDate } from '/common.js';
import { app } from './app.js';
import { loadDay } from './building.js';
import { G, XL, XR, cy } from './scene.js';
import * as stage from './stage.js';
import { capital, clock, count, duration, isComing, minutes, monday, span, times } from './times.js';
import { choices, clear, clearSigns, dock, draw, h, shade, side, sign, tell, top } from './ui.js';

const EVENING = 19 * 60 + 20;
const HOURS = Array.from({ length: (stage.CLOSING - stage.OPENING) / 60 }, (_, index) => stage.OPENING + index * 60);
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const PERIODS = [['week', 'This week'], ['month', 'This month'], ['days', 'Choose days']];
const IN_PERIOD = { week: 'this week', month: 'this month', days: 'in these days' };
/** More bookings than this need the whole height of the screen. */
const SHORT_LIST = 3;
/** A date is typed digit by digit, so the figures wait until it is finished. */
const TYPING = 600;

/** What is chosen. It stays when the view is left, so that coming back from a booking shows the same figures. */
const chosen = { period: 'week', from: '', to: '', floor: null, hour: null, day: null, numbers: false };
let floors = [];
/** The figures on the screen: { period, usage, booked }, or null. */
let figures = null;
let problem = null;
let active = false;
let loading = false;
let request = 0;
let typing;
let pointed = null;
let columnButtons = [];
let roomButtons = [];

/* ---- figures ---- */

function currentPeriod(name) {
    const { date } = campusNow();
    if (name === 'week') {
        return [monday(date), shiftDate(monday(date), 6)];
    }
    const [year, month, day] = date.split('-').map(Number);
    const first = shiftDate(date, 1 - day);
    return [first, shiftDate(first, new Date(Date.UTC(year, month, 0)).getUTCDate() - 1)];
}

const sum = (list, value) => list.reduce((total, item) => total + value(item), 0);
const lasting = booking => minutes(booking.end) - minutes(booking.start);
const weekday = date => (new Date(date + 'T00:00:00Z').getUTCDay() + 6) % 7;
/** The minutes of a booking in the hour that starts at a time. */
const within = (booking, start) =>
    Math.max(0, Math.min(minutes(booking.end), start + 60) - Math.max(minutes(booking.start), start));

/** The booked minutes of each weekday in each hour. */
function countMinutes(bookings) {
    const table = WEEKDAYS.map(() => HOURS.map(() => 0));
    bookings.forEach(booking => HOURS.forEach((start, hour) => {
        table[weekday(booking.date)][hour] += within(booking, start);
    }));
    return table;
}

/** Whether the bookings add up to the figures of the server. They do not when one was made between the two answers. */
function addUp(usage, booked) {
    const rooms = usage.rooms.every(({ roomName }) => sum(usage.rooms.filter(room => room.roomName === roomName),
        room => room.bookedMinutes) === sum(booked.filter(booking => booking.roomName === roomName), lasting));
    const table = countMinutes(booked);
    return rooms && usage.weekdays.every((day, index) => day.bookedMinutes.join() === table[index].join());
}

/** Counts a booking as completed as soon as its time is over, like the list of bookings does. */
function splitByEnd(figure, booked) {
    const completed = booked.filter(booking => booking.status === 'Completed' || !isComing(booking)).length;
    return { ...figure, completed, confirmed: booked.length - completed };
}

const loadUsage = period => api('/api/admin/usage?' + period);

async function loadFigures(from, to) {
    const period = new URLSearchParams({ from, to });
    for (let attempt = 0; attempt < 3; attempt += 1) {
        const [usage, reservations] = await Promise.all([loadUsage(period), api('/api/admin/reservations?' + period)]);
        const booked = reservations.filter(({ status }) => status === 'Confirmed' || status === 'Completed');
        if (addUp(usage, booked)) {
            const rooms = usage.rooms.map(figure =>
                splitByEnd(figure, booked.filter(({ roomName }) => roomName === figure.roomName)));
            return { usage: { ...usage, rooms, total: splitByEnd(usage.total, booked) }, booked };
        }
    }
    throw new Error('Bookings are being made at this moment, so the figures do not add up yet. Try again.');
}

const room = () => chosen.floor === null ? null : floors[chosen.floor];
const usageOf = floor => figures.usage.rooms.find(({ roomName }) => roomName === floor.name);
const bookingsOf = floor => figures.booked.filter(({ roomId }) => roomId === floor.id);

/** The booked and the open minutes of each hour of each weekday, for the chosen room or for all rooms. */
function table(floor = room()) {
    const { usage } = figures;
    const booked = floor ? countMinutes(bookingsOf(floor)) : usage.weekdays.map(day => day.bookedMinutes);
    return usage.weekdays.map((day, index) => booked[index].map(value => ({
        booked: value, open: floor ? day.openingMinutesPerHour / usage.rooms.length : day.openingMinutesPerHour
    })));
}

const add = cells => ({ booked: sum(cells, cell => cell.booked), open: sum(cells, cell => cell.open) });
const byHour = () => HOURS.map((_, hour) => add(table().map(day => day[hour])));
const byDay = () => table().map(day => day[chosen.hour]);
const shareOf = ({ booked, open }) => open ? booked / open : 0;

/** The numbers of the fullest entries; none when nothing is booked. */
function fullest(cells) {
    const most = Math.max(...cells.map(shareOf));
    return cells.flatMap((cell, index) => most && shareOf(cell) === most ? [index] : []);
}

/* ---- texts ---- */

const hoursText = total => total % 15 ? duration(total) : String(total / 60);
const ofHours = ({ booked, open }) => hoursText(booked) + ' of ' + hoursText(open) + (open === 60 ? ' hour' : ' hours');

/** A share as a whole number. A little is never "0%" and nearly everything never "100%". */
function percent(cell) {
    const share = shareOf(cell) * 100;
    return (share && share < 1 ? '<1' : share < 100 && share > 99 ? '>99' : Math.round(share)) + '%';
}

/** The share of a room as the server has rounded it, with one decimal. */
function exactPercent({ sharePercent, bookedMinutes }) {
    return !bookedMinutes ? '0%' : sharePercent < 0.1 ? '<0.1%' : sharePercent.toFixed(1).replace('.0', '') + '%';
}

const hourSpan = hour => span(HOURS[hour], HOURS[hour] + 60);
const listed = texts => texts.length < 2 ? texts.join('') : texts.slice(0, -1).join(', ') + ' and ' + texts.at(-1);

function periodText() {
    const { from, to } = figures.usage;
    const [firstYear, lastYear] = [from, to].map(day => ' ' + day.slice(0, 4));
    return from === to ? dayName(from) + firstYear
        : dayName(from) + (firstYear === lastYear ? '' : firstYear) + ' to ' + dayName(to) + lastYear;
}

function busiestText() {
    const hours = fullest(byHour());
    return !hours.length ? '' : hours.length > 3 ? ' ' + count(hours.length, 'hour') + ' are equally busy.'
        : ' Busiest at ' + listed(hours.map(hour => clock(HOURS[hour]))) + '.';
}

function fullestDayText() {
    const days = fullest(byDay());
    return !days.length ? '' : days.length > 3 ? ' ' + count(days.length, 'day') + ' are equally full.'
        : ' ' + listed(days.map(day => WEEKDAYS[day])) + (days.length === 1 ? ' is the fullest.' : ' are the fullest.');
}

/** The headline and the sentence below it. They also explain the column under the pointer. */
function statementTexts() {
    const { usage, period } = figures;
    if (chosen.day !== null) {
        const cell = byDay()[chosen.day];
        return [WEEKDAYS[chosen.day] + ', ' + clock(HOURS[chosen.hour]), cell.booked
            ? percent(cell) + ' booked: ' + ofHours(cell) + '. Click a booking for its room.'
            : 'Nothing is booked at this time.'];
    }
    if (chosen.hour !== null) {
        const cells = byDay();
        if (pointed !== null && cells[pointed]?.open) {
            return [WEEKDAYS[pointed] + ', ' + hourSpan(chosen.hour), percent(cells[pointed]) + ' booked: '
                + ofHours(cells[pointed]) + ' ' + IN_PERIOD[period] + '. Click for the bookings.'];
        }
        const total = add(cells);
        return [hourSpan(chosen.hour) + ', day by day', !total.booked ? 'Nothing is booked at this time.'
            : percent(total) + ' booked: ' + ofHours(total) + '.' + fullestDayText()
                + ' Click a day for its bookings.'];
    }
    if (pointed !== null) {
        const cell = byHour()[pointed];
        return [hourSpan(pointed), percent(cell) + ' booked: ' + ofHours(cell) + ' ' + IN_PERIOD[period]
            + '. Click to see it day by day.'];
    }
    const figure = room() ? usageOf(room()) : usage.total;
    const cell = { booked: figure.bookedMinutes, open: figure.openingMinutes };
    const name = room()?.name;
    if (!cell.booked) {
        return [name ? name + ' has no bookings.' : 'Nothing is booked ' + IN_PERIOD[period] + '.',
            ofHours(cell) + ' are booked.' + (figure.cancelled ? ' ' + count(figure.cancelled, 'booking')
                + (figure.cancelled === 1 ? ' was' : ' were') + ' cancelled.' : '')];
    }
    return [name ? name + ' is ' + exactPercent(figure) + ' booked.'
        : exactPercent(figure) + ' of the opening time is booked.',
    ofHours(cell) + (name ? '.' : ' in all rooms.') + busiestText()
        + (name ? ' Click an hour to see its days.' : ' Click an hour or a room for details.')];
}

/* ---- the building and the square ---- */

/** Lights a part of some windows from the left. */
function lit(amount, light = 1) {
    if (amount <= 0) {
        return { closed: 1 };
    }
    return amount >= 1 ? { light, used: 1 } : { light, used: 1, closed: 1, from: amount, to: 1 };
}

function showBuilding() {
    const days = chosen.hour !== null && !chosen.numbers;
    const shares = floors.map((floor, index) => {
        if (!figures || (!chosen.numbers && chosen.floor !== null && chosen.floor !== index)) {
            return null;
        }
        const { bookedMinutes, openingMinutes } = usageOf(floor);
        return days ? table(floor).map(day => shareOf(day[chosen.hour])) : bookedMinutes / openingMinutes;
    });
    stage.showWindows((floor, slot) => {
        const share = shares[floor] ?? null;
        if (share === null) {
            return { closed: 1 };
        }
        if (!days) {
            return lit(share * G.nx - slot);
        }
        const day = Math.floor(slot / 4);
        return lit(share[day] * 4 - slot % 4, chosen.day === null || chosen.day === day ? 1 : 0.3);
    });
    clearSigns('weekday');
    if (figures && days) {
        WEEKDAYS.forEach((name, day) => sign('weekday' + day, name.slice(0, 3), () => stage.slotTop(0, day * 4 + 2),
            'usage-weekday' + (chosen.day === null || chosen.day === day ? '' : ' faint')));
    }
}

const cells = () => chosen.hour === null ? byHour() : byDay();

function showColumns() {
    if (!figures || onTheLeft()) {
        stage.showColumns([], { times: false });
        return;
    }
    const strong = chosen.day === null ? fullest(cells()) : [chosen.day];
    stage.showColumns(cells().map((cell, index) =>
        ({ share: shareOf(cell), strong: strong.includes(index), wide: index === pointed })));
}

/** Explains the column under the pointer or with the focus. */
function point(index) {
    if (pointed === index) {
        return;
    }
    pointed = index;
    showColumns();
    if (chosen.day === null) {
        const [title, text] = statementTexts();
        dock.querySelector('h2').textContent = title;
        dock.querySelector('.usage-text').textContent = text;
    }
}

/** A real button over a column, so that it also works with the keyboard. */
function columnButton(cell, index, strong) {
    const days = chosen.hour !== null;
    const name = days ? WEEKDAYS[index] : clock(HOURS[index]);
    const faint = chosen.day !== null && chosen.day !== index;
    const hours = cell.open ? hoursText(cell.booked) + ' of ' + hoursText(cell.open) + ' h' : 'not chosen';
    return h('button.usage-column' + (faint ? '.faint' : '') + (strong ? '.strong' : ''), {
        key: 'column' + index, disabled: !cell.open, 'aria-pressed': days && String(chosen.day === index),
        'aria-label': (days ? name + ', ' + hourSpan(chosen.hour) : hourSpan(index)) + ': '
            + (cell.open ? percent(cell) + ' booked, ' + ofHours(cell) : 'not in this period'),
        onpointerenter: () => point(index), onpointerleave: () => point(null),
        onfocus: event => event.target.matches(':focus-visible') && point(index), onblur: () => point(null),
        onclick: () => go(days ? { day: index } : { hour: index })
    }, h('span.above', {}, cell.open ? percent(cell) : '–', days && h('small', {}, hours)),
    h('span.below', {}, name));
}

function roomButton(floor, index) {
    const figure = usageOf(floor);
    const cell = { booked: figure.bookedMinutes, open: figure.openingMinutes };
    const shown = chosen.hour === null && (chosen.floor === null || chosen.floor === index);
    return h('button.usage-room', {
        key: 'room' + index, 'aria-pressed': String(chosen.floor === index),
        'aria-label': floor.name + ': ' + exactPercent(figure) + ' booked, ' + ofHours(cell),
        onclick: () => go(chosen.floor === index ? { floor: null } : { floor: index })
    }, shown && h('span', {}, h('b', {}, exactPercent(figure) + ' booked'), ofHours(cell)));
}

/** Keeps the buttons on their places of the campus. */
function placeButtons() {
    if (!active || !columnButtons.length) {
        return;
    }
    const width = stage.columnTop(1)[0] - stage.columnTop(0)[0];
    columnButtons.forEach((node, index) => {
        const [x, y] = stage.columnTop(index);
        const [footX, footY] = stage.columnFoot(index);
        node.style.width = width + 'px';
        node.style.height = Math.max(0, footY - y) + 'px';
        node.style.transform = `translate(${x - width / 2}px, ${y}px)`;
        node.lastChild.style.left = footX - x + 'px';
    });
    roomButtons.forEach((node, index) => {
        const middle = cy(G.ny - 1 - index);
        const [left, upper] = stage.point(XL + 0.3, middle + G.oh / 2 + 0.1, 0.1);
        const [right, lower] = stage.point(XR, middle - G.oh / 2 - 0.1, 0.1);
        node.style.width = right - left + 'px';
        node.style.height = lower - upper + 'px';
        node.style.transform = `translate(${left}px, ${upper}px)`;
        if (node.firstChild) {
            const { bookedMinutes, openingMinutes } = usageOf(floors[index]);
            const end = Math.ceil(bookedMinutes / openingMinutes * G.nx);
            const from = stage.point(G.x0 + end * G.px + 0.3, middle, 0.1)[0] - left;
            const last = right - left - node.firstChild.offsetWidth;
            node.firstChild.classList.toggle('plate', from > last);
            node.firstChild.style.left = Math.min(from, last) + 'px';
        }
    });
}
stage.onPicture(placeButtons);

/* ---- the page ---- */

/** Shows other figures. The headline gets the focus, because it says what is seen now. */
function go(change) {
    Object.assign(chosen, change);
    pointed = null;
    show();
    focusTitle();
}

function focusTitle() {
    (side.querySelector('h1[tabindex]') ?? dock.querySelector('h2'))?.focus({ preventScroll: true });
}

/** The button for this is gone while the figures load, so the headline takes the focus. */
async function tryAgain() {
    await load();
    if (active) {
        focusTitle();
    }
}

/** One level back. */
function back() {
    const level = chosen.numbers ? { numbers: false } : chosen.day !== null ? { day: null }
        : chosen.hour !== null ? { hour: null } : chosen.floor !== null ? { floor: null } : null;
    if (level) {
        go(level);
    }
}

function onKey(event) {
    if (event.key === 'Escape' && figures && !event.target.closest?.('.account, input')) {
        back();
    }
}

/** Says which figures are seen. Every part before the last one is a way back. */
function path() {
    const steps = [['All rooms', { floor: null, hour: null, day: null }]];
    if (room()) {
        steps.push([room().name, { hour: null, day: null }]);
    }
    if (chosen.hour !== null) {
        steps.push([hourSpan(chosen.hour), { day: null }]);
    }
    if (chosen.day !== null) {
        steps.push([WEEKDAYS[chosen.day], {}]);
    }
    return h('p.usage-path', {}, h('span', {}, periodText()), steps.map(([text, change], index) =>
        index === steps.length - 1 ? h('span', {}, text)
            : h('button', { key: 'step' + index, onclick: () => go(change) }, text)));
}

/** The bookings behind a column, in the order of their time. */
function bookings() {
    return figures.booked.filter(booking => weekday(booking.date) === chosen.day && within(booking, HOURS[chosen.hour])
        && (!room() || booking.roomId === room().id));
}

function bookingList(list) {
    return h('ul.list.usage-bookings', { 'aria-label': 'Bookings' }, list.map(booking => h('li', {}, h('button', {
        key: 'booking' + booking.id,
        onclick: () => app.go('rooms',
            { date: booking.date, roomId: booking.roomId, start: minutes(booking.start), bookingId: booking.id })
    }, h('b', {}, booking.roomName), h('span', {}, capital(booking.student)), h('span', {}, dayName(booking.date)),
    h('span', {}, times(booking))))));
}

/** Whether the texts need the left half of the screen: all numbers, or many bookings. */
const onTheLeft = () => chosen.numbers || (chosen.day !== null && bookings().length > SHORT_LIST);

const NUMBERS = [
    ['Share', 'Booked, in % of the open hours', exactPercent],
    ['Booked', 'Hours that are not cancelled', figure => hoursText(figure.bookedMinutes)],
    ['Open', 'Hours, also on closed days', figure => hoursText(figure.openingMinutes)],
    ['Confirmed', 'Bookings that are still to come', figure => figure.confirmed],
    ['Completed', 'Bookings whose time is over', figure => figure.completed],
    ['Checked in', 'Students who tapped “I’m here”', figure => figure.checkedIn],
    ['Cancelled', 'By students, facilities or no-show', figure => figure.cancelled],
    ['No check-in', 'Nobody came, part of cancelled', figure => figure.missed]
];

function numbersTable() {
    const { total, rooms } = figures.usage;
    const hasNoFloor = ({ roomName }) => floors.every(floor => floor.name !== roomName);
    const order = [...floors.map(usageOf), ...rooms.filter(hasNoFloor)];
    const columns = [{ ...total, roomName: 'All rooms' }, ...order];
    return h('div.list', { tabindex: 0, role: 'group', 'aria-label': 'All numbers' }, h('table.usage-numbers', {},
        h('thead', {}, h('tr', {}, h('td'), columns.map(({ roomName }) => h('th', { scope: 'col' }, roomName)))),
        h('tbody', {}, NUMBERS.map(([name, meaning, value]) => h('tr', {},
            h('th', { scope: 'row' }, h('b', {}, name), h('span', {}, meaning)),
            columns.map(figure => h('td', {}, String(value(figure)))))))));
}

/** Says that the last quiet refresh has failed. */
const staleText = () => problem && h('p.problem', {}, 'These figures may be old. ' + problem.message);

const backButton = text => h('div', {}, h('button.solid.main', { key: 'back', onclick: back }, text));

function drawLeft() {
    if (chosen.numbers) {
        const title = { week: 'This week in numbers', month: 'This month in numbers', days: 'All numbers' };
        draw(side, 'usage-numbers', h('h1', { tabindex: -1 }, title[figures.period]),
            h('p.usage-path', {}, h('span', {}, periodText())), staleText(), numbersTable(),
            backButton('Back to the building'));
        return;
    }
    const [title, text] = statementTexts();
    const list = bookings();
    draw(side, 'usage-list', path(), h('h1.usage-long', { tabindex: -1 }, title),
        h('p', {}, count(list.length, 'booking') + '. ' + text), staleText(), bookingList(list),
        backButton('Back to all days'));
}

function drawCampus() {
    const strong = chosen.day === null ? fullest(cells()) : [chosen.day];
    columnButtons = cells().map((cell, index) => columnButton(cell, index, strong.includes(index)));
    roomButtons = floors.map(roomButton);
    draw(side, 'usage-campus', h('div.usage-campus', {},
        h('p.usage-legend', {}, h('span', {}, 'Booked'), h('span', {}, 'Free')),
        h('div', { role: 'group', 'aria-label': 'Rooms' }, roomButtons),
        h('div', { role: 'group', 'aria-label': chosen.hour === null ? 'Hours' : 'Weekdays' }, columnButtons)));
    const [title, text] = statementTexts();
    const list = chosen.day === null ? [] : bookings();
    const [label, action] = chosen.day !== null ? ['Back to all days', back]
        : chosen.hour !== null ? ['Back to all hours', back] : chosen.floor !== null ? ['Back to all rooms', back]
            : ['All numbers', () => go({ numbers: true })];
    draw(dock, 'usage-' + [chosen.floor, chosen.hour, chosen.day].join(),
        path(), h('div.statement.usage-statement', {}, h('h2', { tabindex: -1 }, title), h('p.usage-text', {}, text),
            staleText()),
        list.length > 0 && bookingList(list),
        h('div.actions', {}, h('button.solid.main', { key: 'action', onclick: action }, label)));
    placeButtons();
}

/** Before the first figures, and when there are none. */
function drawEmpty() {
    draw(side, '');
    draw(dock, 'usage-empty', h('div.statement.usage-statement', {},
        h('h2', { tabindex: -1 }, problem ? 'There are no figures to show.' : 'Loading the figures…'),
        problem && h('p.problem', {}, problem.message)),
    problem?.again && h('div.actions', {}, h('button.solid.main', { key: 'again', onclick: tryAgain }, 'Try again')));
}

function show() {
    columnButtons = [];
    roomButtons = [];
    if (figures && chosen.day !== null && !byDay()[chosen.day].open) {
        chosen.day = null;
    }
    const left = Boolean(figures) && onTheLeft();
    showBuilding();
    showColumns();
    shade(left ? 'left' : 'bottom usage');
    stage.flyTo(left ? 'list' : 'usage');
    if (!figures) {
        drawEmpty();
    } else if (left) {
        clear(dock);
        drawLeft();
    } else {
        drawCampus();
    }
}

function drawPeriod() {
    const field = (name, label) => h('label', {}, label, h('input', {
        type: 'date', key: name, value: chosen[name], required: true, onchange: event => {
            chosen[name] = event.target.value;
            clearTimeout(typing);
            typing = setTimeout(load, TYPING);
        }
    }));
    draw(top, 'usage-period', h('div.usage-period', {}, choices('Period', PERIODS, chosen.period, choosePeriod),
        chosen.period === 'days' && h('div.usage-days', {}, field('from', 'From'), field('to', 'To'))));
}

function choosePeriod(name) {
    clearTimeout(typing);
    chosen.period = name;
    if (name !== 'days') {
        [chosen.from, chosen.to] = currentPeriod(name);
    }
    drawPeriod();
    if (name === 'days') {
        top.querySelector('input').focus();
    }
    load();
}

/** Loads the chosen period. The figures before stay until the new ones are there. */
async function load() {
    request += 1;
    const current = request;
    const { period, from, to } = chosen;
    loading = true;
    if (!figures) {
        problem = null;
        show();
    }
    try {
        if (!from || !to) {
            throw Object.assign(new Error('Choose the first and the last day.'), { status: 400 });
        }
        if (!floors.length) {
            ({ floors } = await loadDay(campusNow().date));
        }
        const loaded = await loadFigures(from, to);
        if (current !== request) {
            return;
        }
        figures = { period, ...loaded };
        problem = null;
        pointed = null;
        show();
        tell(periodText() + ': ' + exactPercent(figures.usage.total) + ' booked.');
    } catch (error) {
        if (current === request && !app.signedOut(error)) {
            figures = null;
            problem = { message: error.message, again: error.status !== 400 };
            show();
            tell(error.message);
        }
    } finally {
        if (current === request) {
            loading = false;
        }
    }
}

/** Asks for the figures again and draws only when something has changed. */
async function refresh() {
    if (loading || !figures) {
        return;
    }
    const { period, from, to } = chosen;
    if (period !== 'days' && currentPeriod(period).join() !== [from, to].join()) {
        choosePeriod(period);
        return;
    }
    const current = request;
    const shown = figures.usage;
    const before = problem?.message;
    let loaded = null;
    try {
        const days = [shown.from, shown.to];
        const usage = await loadUsage(new URLSearchParams({ from: days[0], to: days[1] }));
        loaded = JSON.stringify(usage) === JSON.stringify(shown) ? null : await loadFigures(...days);
        problem = current === request ? null : problem;
    } catch (error) {
        if (current !== request || app.signedOut(error)) {
            return;
        }
        problem = { message: error.message, again: true };
    }
    if (current === request && (loaded || problem?.message !== before)) {
        figures = { ...figures, ...loaded };
        show();
    }
}

export const adminUsage = {
    enter() {
        active = true;
        pointed = null;
        problem = null;
        document.addEventListener('keydown', onKey);
        stage.light(EVENING);
        if (chosen.period !== 'days') {
            [chosen.from, chosen.to] = currentPeriod(chosen.period);
        }
        drawPeriod();
        show();
        load();
    },
    leave() {
        active = false;
        request += 1;
        loading = false;
        clearTimeout(typing);
        document.removeEventListener('keydown', onKey);
        columnButtons = [];
        roomButtons = [];
        stage.showColumns([]);
        clearSigns('weekday');
        shade('');
    },
    refresh
};
