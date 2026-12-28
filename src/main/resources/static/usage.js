import { $, api, campusNow, dayName, element, notify, shiftDate, startSession } from '/common.js';

const filters = $('#filters');
const from = $('#from');
const to = $('#to');
const table = $('#usage');
const summary = $('#summary');
const busiest = $('#busiest');
const hours = $('#hours');
const notice = $('#usage-notice');

const FIRST_HOUR = 8;

let request;

function duration(total) {
    const hours = Math.floor(total / 60);
    const rest = total % 60;
    return rest ? (hours ? hours + ' h ' : '') + rest + ' min' : hours + ' h';
}

function percent({ sharePercent, bookedMinutes }) {
    return bookedMinutes && sharePercent < .1 ? '< 0.1 %' : sharePercent.toFixed(1) + ' %';
}

/** One room as a table row. On a phone each figure shows its own label. */
function renderUsage(room) {
    const row = element('tr');
    const cell = (label, text) => {
        const node = element('td', '', text);
        node.dataset.label = label;
        return node;
    };
    const share = element('td', 'share');
    const bar = element('span', 'bar');
    bar.append(element('i'));
    bar.firstChild.style.width = Math.min(room.sharePercent, 100) + '%';
    bar.title = duration(room.bookedMinutes) + ' of ' + duration(room.openingMinutes);
    share.append(element('strong', '', percent(room)), bar);
    const booked = cell('Booked', duration(room.bookedMinutes));
    booked.append(element('small', '', 'of ' + duration(room.openingMinutes)));
    const cancelled = cell('Cancelled', room.cancelled);
    if (room.missed) {
        cancelled.append(element('small', '', room.missed + ' without check-in'));
    }
    const name = element('th', '', room.roomName);
    name.scope = 'row';
    row.append(name, share, booked, cell('Confirmed', room.confirmed), cell('Completed', room.completed), cancelled,
        cell('Checked in', room.checkedIn));
    return row;
}

/** One figure for all rooms above the table. */
function figure(label, value, detail) {
    const group = element('div');
    const text = element('dd', '', value);
    if (detail) {
        text.append(element('small', '', detail));
    }
    group.append(element('dt', '', label), text);
    return group;
}

function renderSummary(total) {
    summary.replaceChildren(
        figure('Share of the opening hours', percent(total),
            duration(total.bookedMinutes) + ' of ' + duration(total.openingMinutes)),
        figure('Confirmed', total.confirmed), figure('Completed', total.completed),
        figure('Checked in', total.checkedIn), figure('Cancelled', total.cancelled),
        figure('No check-in', total.missed, 'part of cancelled'));
}

function hourName(index) {
    return String(FIRST_HOUR + index).padStart(2, '0');
}

/** The roles keep the table readable for screen readers although the phone layout turns it by 90 degrees. */
function hoursCell(tag, role, text) {
    const cell = element(tag, '', text);
    cell.setAttribute('role', role);
    return cell;
}

function hoursRow(cells) {
    const row = element('tr');
    row.setAttribute('role', 'row');
    row.append(...cells);
    return row;
}

/** One weekday with a coloured cell per opening hour. A weekday that is not in the period shows no figures. */
function renderWeekday({ day, openingMinutesPerHour: open, bookedMinutes }) {
    const name = day[0] + day.slice(1).toLowerCase();
    return hoursRow([hoursCell('th', 'rowheader', name.slice(0, 3)), ...bookedMinutes.map((booked, index) => {
        const share = open ? booked * 100 / open : 0;
        const cell = hoursCell('td', 'cell', !open ? '–' : share && share < 1 ? '<1' : Math.round(share));
        if (open) {
            cell.dataset.level = Math.ceil(share / 25);
            cell.title = name + ' ' + hourName(index) + ':00 to ' + hourName(index + 1) + ':00, '
                + duration(booked) + ' of ' + duration(open) + ' booked';
        }
        return cell;
    })]);
}

function renderHours(weekdays) {
    hours.tHead.replaceChildren(hoursRow([hoursCell('td', 'cell', ''),
        ...weekdays[0].bookedMinutes.map((_, index) => hoursCell('th', 'columnheader', hourName(index)))]));
    hours.tBodies[0].replaceChildren(...weekdays.map(renderWeekday));
}

function show(visible) {
    [summary, table, busiest].forEach(part => part.hidden = !visible);
}

/** The days of the current week, Monday to Sunday, or of the current month. */
function currentPeriod(name) {
    const { date } = campusNow();
    const [year, month, day] = date.split('-').map(Number);
    if (name === 'week') {
        const monday = shiftDate(date, -((new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7));
        return [monday, shiftDate(monday, 6)];
    }
    const first = shiftDate(date, 1 - day);
    return [first, shiftDate(first, new Date(Date.UTC(year, month, 0)).getUTCDate() - 1)];
}

async function load() {
    filters.querySelectorAll('[data-period]').forEach(control => control.setAttribute('aria-pressed',
        currentPeriod(control.dataset.period).join() === [from.value, to.value].join()));
    request?.abort();
    request = new AbortController();
    const { signal } = request;
    if (!from.value || !to.value) {
        show(false);
        $('#period').textContent = '';
        notify(notice, 'Choose the first and the last day.');
        return;
    }
    try {
        const usage = await api('/api/admin/usage?' + new URLSearchParams(new FormData(filters)), { signal });
        if (signal.aborted) {
            return;
        }
        const [firstYear, lastYear] = [usage.from, usage.to].map(day => ' ' + day.slice(0, 4));
        $('#period').textContent = dayName(usage.from, true) + (firstYear === lastYear ? '' : firstYear) + ' to '
            + dayName(usage.to, true) + lastYear;
        table.tBodies[0].replaceChildren(...usage.rooms.map(renderUsage));
        renderSummary(usage.total);
        renderHours(usage.weekdays);
        show(true);
        notify(notice, usage.total.confirmed + usage.total.completed + usage.total.cancelled ? ''
            : 'There are no reservations in this period.');
    } catch (error) {
        if (!signal.aborted) {
            show(false);
            $('#period').textContent = '';
            notify(notice, error.message, 'error');
        }
    }
}

function choose(name) {
    [from.value, to.value] = currentPeriod(name);
    return load();
}

filters.addEventListener('submit', event => event.preventDefault());
filters.addEventListener('change', load);
filters.querySelectorAll('[data-period]').forEach(control =>
    control.addEventListener('click', () => choose(control.dataset.period)));

try {
    await startSession();
    await choose('week');
} catch (error) {
    notify(notice, error.message, 'error');
}
