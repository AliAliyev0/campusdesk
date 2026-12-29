/* Closed days: the facilities office closes one or all rooms for some days, for example for holidays or repairs. */
import { api, campusNow, dayName, post, send } from '/common.js';
import * as stage from './stage.js';
import { app } from './app.js';
import { clearDay } from './building.js';
import { draw, h, shade, side, tell, top } from './ui.js';
import { relativeDay } from './times.js';
import { amount, closureTitle, loadAdminDay, loadEffect, loadRooms, showAdminDay } from './admin-data.js';

const REASON_LENGTH = 100;

let rooms = [];
let closures = null;
let removing = null;
let busy = false;
/** The closure on the building: the one that is being written or one of the list. */
let pointed = null;
let shown = '';
/** Counts the visits of this view, so that late answers are ignored. */
let visit = 0;
let request = 0;
let asking = 0;
let showing = 0;
let form;
let effectLine;
let message;
let list;
/** The days that the shown number of bookings belongs to. */
let counted = '';

const nameOf = closure => closure.roomName ?? 'All rooms';
const dayOf = date => relativeDay(date).replace('To', 'to');
const period = ({ firstDay, lastDay }) => dayOf(firstDay) + (firstDay === lastDay ? '' : ' to ' + dayOf(lastDay));

/* ---- the form ---- */
function draft() {
    const { roomId, firstDay, lastDay, reason } = Object.fromEntries(new FormData(form));
    return { roomId: Number(roomId) || null, firstDay, lastDay, reason: reason.trim() };
}

function createForm({ roomId = '', date = '' }) {
    const today = campusNow().date;
    const first = date > today ? date : date && today;
    const field = (name, input) => h('label.field', {}, name, input);
    const lastDay = h('input', { name: 'lastDay', type: 'date', required: true, min: first || today, value: first });
    const firstDay = h('input', { name: 'firstDay', type: 'date', required: true, min: today, value: first });
    firstDay.addEventListener('change', () => {
        lastDay.min = firstDay.value || today;
        if (!lastDay.value || lastDay.value < firstDay.value) {
            lastDay.value = firstDay.value;
        }
    });
    const room = h('select', { name: 'roomId' });
    room.dataset.wanted = roomId;
    form = h('form.closing', {
        'aria-label': 'Close rooms for some days', onsubmit: event => {
            event.preventDefault();
            close();
        },
        onchange: () => {
            say('');
            countEffect();
            showDraft();
        },
        oninput: event => event.target.name === 'reason' && showDraft()
    }, field('Room', room),
    field('Reason', h('input', { name: 'reason', required: true, maxlength: REASON_LENGTH, autocomplete: 'off' })),
    field('First day', firstDay), field('Last day', lastDay),
    h('div.closing-result', {}, h('button.solid', { type: 'submit' }, 'Close these days'),
        h('div', {}, effectLine, message)));
}

function fillRooms() {
    const select = form.elements.roomId;
    const value = select.options.length ? select.value : select.dataset.wanted;
    select.replaceChildren(new Option('All rooms', ''), ...rooms.map(({ id, name }) => new Option(name, id)));
    select.value = value;
}

/** Shows how many bookings are in the chosen days. Returns whether the office has already seen this number. */
async function countEffect() {
    const mine = ++asking;
    const { roomId, firstDay, lastDay } = draft();
    if (!firstDay || !lastDay || firstDay > lastDay) {
        counted = '';
        effectLine.textContent = '';
        return false;
    }
    const { reservations, students } = await loadEffect({ roomId, from: firstDay, to: lastDay }).catch(error => {
        if (mine === asking && !app.signedOut(error)) {
            counted = '';
            effectLine.textContent = 'The bookings in these days could not be counted. ' + error.message;
        }
        return {};
    });
    if (mine !== asking || reservations === undefined) {
        return false;
    }
    const key = [roomId, firstDay, lastDay, reservations, students].join();
    const known = key === counted;
    counted = key;
    effectLine.textContent = reservations ? amount(reservations, 'booking') + ' of ' + amount(students, 'student')
        + (reservations === 1 ? ' is in these days. It stays valid' : ' are in these days. They stay valid')
        + (students === 1 ? ' and the student is informed.' : ' and the students are informed.')
        : 'No bookings are in these days.';
    return known || !reservations;
}

function say(text, isProblem = false) {
    message.textContent = text;
    message.className = isProblem ? 'problem' : 'done';
    message.hidden = !text;
    if (text) {
        tell(text);
    }
}

async function close() {
    if (busy) {
        return;
    }
    const closure = draft();
    const button = form.querySelector('button');
    if (!closure.reason) {
        say('Give a reason for closing.', true);
        form.elements.reason.focus();
        return;
    }
    const here = visit;
    busy = button.disabled = true;
    say('');
    try {
        const seen = await countEffect();
        if (here !== visit) {
            return;
        }
        if (!seen) {
            say(counted ? 'Nothing is closed yet. Check the number of bookings and press the button again.'
                : 'Nothing was closed. Try again.', true);
            return;
        }
        const told = Number(counted.split(',')[4]);
        const saved = await post('/api/admin/closures', closure);
        if (here !== visit) {
            return;
        }
        form.reset();
        form.elements.firstDay.value = form.elements.lastDay.value = '';
        form.elements.lastDay.min = campusNow().date;
        asking += 1;
        counted = effectLine.textContent = '';
        pointed = saved;
        say(nameOf(saved) + (saved.roomId ? ' is' : ' are') + ' closed: ' + period(saved) + '.'
            + (told ? ' ' + amount(told, 'student') + (told === 1 ? ' is' : ' are')
                + ' informed. Bookings already made stay valid.' : ''));
        await load();
    } catch (error) {
        if (here === visit && !app.signedOut(error)) {
            say(error.message, true);
        }
    } finally {
        if (here === visit) {
            busy = button.disabled = false;
        }
    }
}

/* ---- the list ---- */
function drawList() {
    const shut = rooms.filter(room => !room.open);
    draw(list, 'closures', h('ul.list', { 'aria-label': 'Closed days' },
        shut.map(room => h('li.row', {},
            h('div', {}, h('b', {}, room.name + ', until you open it again'), h('span', {}, 'Closed for new bookings')),
            h('button.plain', { key: 'room' + room.id, 'aria-label': 'Show ' + room.name,
                onclick: () => app.go('rooms', { roomId: room.id }) }, 'Show room'))),
        closures.map(entry),
        !shut.length && !closures.length && h('li', {}, 'No days are closed.')));
}

function entry(closure) {
    const name = nameOf(closure) + ', ' + period(closure);
    const show = () => pointAt(closure);
    const ask = question => {
        removing = question;
        drawList();
        list.querySelector('[data-key="' + (question ? 'keep' : 'remove' + closure.id) + '"]')?.focus();
    };
    return h('li.row' + (removing === closure.id ? '.on' : ''), { onmouseenter: show, onfocusin: show },
        h('div', {}, h('b', {}, name), h('span', {}, removing === closure.id
            ? 'Students can then book again.' : closure.reason)),
        removing === closure.id ? h('div.actions', {},
            h('button.plain', { key: 'keep', disabled: busy, onclick: () => ask(null) }, 'Keep closed'),
            h('button.solid', { key: 'confirm', disabled: busy, onclick: () => remove(closure) }, 'Remove'))
            : h('button.plain', {
                key: 'remove' + closure.id, 'aria-label': 'Remove ' + name, onclick: () => ask(closure.id)
            }, 'Remove'));
}

async function remove(closure) {
    if (busy) {
        return;
    }
    const here = visit;
    busy = true;
    drawList();
    let text = nameOf(closure) + ', ' + period(closure) + ': no longer closed.';
    let failed = false;
    try {
        await send('DELETE', '/api/admin/closures/' + closure.id);
    } catch (error) {
        if (here !== visit || app.signedOut(error)) {
            return;
        }
        // Somebody else has removed it already.
        failed = error.status !== 404;
        text = failed ? error.message : text;
    }
    if (here !== visit) {
        return;
    }
    busy = false;
    if (failed) {
        drawList();
    } else {
        removing = pointed = null;
        await load();
    }
    if (here === visit) {
        say(text, failed);
        message.focus({ preventScroll: true });
    }
}

async function load({ quiet = false } = {}) {
    const mine = ++request;
    let state;
    try {
        const [allRooms, current] = await Promise.all([loadRooms(), api('/api/admin/closures')]);
        if (mine !== request) {
            return;
        }
        state = JSON.stringify([allRooms, current, campusNow().date]);
        if (quiet && state === shown) {
            return;
        }
        rooms = allRooms;
        closures = current;
    } catch (error) {
        if (mine === request && !app.signedOut(error)) {
            draw(list, 'failed', h('p.problem', { role: 'alert' },
                'The closed days could not be loaded. ' + error.message + ' ',
                h('button.plain', { key: 'again', onclick: () => load() }, 'Try again')));
            shown = '';
        }
        return;
    }
    shown = state;
    if (!closures.some(({ id }) => id === removing)) {
        removing = null;
    }
    if (pointed?.id && !closures.some(({ id }) => id === pointed.id)) {
        pointed = null;
    }
    fillRooms();
    drawList();
    showBuilding();
}

/* ---- the building ---- */
let waiting;
function pointAt(closure) {
    if (pointed !== closure) {
        pointed = closure;
        clearTimeout(waiting);
        waiting = setTimeout(showBuilding, 90);
    }
}

/** Shows the days in the form, before anything is saved. */
function showDraft() {
    const { firstDay, lastDay, reason, roomId } = draft();
    pointAt(firstDay && lastDay ? { firstDay, lastDay, reason, roomId, planned: true } : null);
}

/** Shows the first day of a closure that is not over. Without one, the next closed day or today. */
async function showBuilding() {
    const mine = ++showing;
    const today = campusNow().date;
    const closure = pointed ?? closures?.[0];
    const date = closure && closure.firstDay > today ? closure.firstDay : today;
    let day;
    try {
        day = await loadAdminDay(date);
    } catch (error) {
        if (mine === showing && !app.signedOut(error)) {
            draw(top, 'admin-shown', h('p', {}, 'The building cannot show this day. ' + error.message));
        }
        return;
    }
    if (mine !== showing) {
        return;
    }
    const covered = room => closure?.planned && (!closure.roomId || closure.roomId === room.id) && !room.title;
    showAdminDay({ ...day, rooms: day.rooms.map(room => covered(room)
        ? { ...room, title: closureTitle(closure), reason: closure.reason } : room) });
    draw(top, 'admin-shown', h('p', {}, closure?.planned ? 'Not saved yet. The building shows ' : 'The building shows ',
        h('b', {}, dayOf(date))));
}

export const adminClosures = {
    /** Details can be { roomId, date } to start with a room and a day. */
    enter(details) {
        visit += 1;
        closures = null;
        rooms = [];
        removing = pointed = null;
        busy = false;
        shown = counted = '';
        shade('left');
        stage.flyTo('list');
        stage.light(600);
        effectLine = h('p.effect', { role: 'status' });
        message = h('p.done', { tabindex: -1, hidden: true });
        createForm(details ?? {});
        list = h('div.closures', {}, h('p', {}, 'Loading…'));
        draw(side, 'admin-closures', h('div', {}, h('h1', { tabindex: -1 }, 'Closed days'),
            h('p.closing-about', {}, 'Students see the reason. Bookings already made stay valid.')),
        form, list,
        h('p.list-foot', {}, h('a.plain', { href: '#bookings' }, 'Back to bookings')));
        side.querySelector('h1').focus({ preventScroll: true });
        load().then(() => {
            if (details?.date) {
                countEffect();
                showDraft();
            }
        });
    },
    leave() {
        visit += 1;
        request += 1;
        asking += 1;
        showing += 1;
        clearTimeout(waiting);
        clearDay();
        shade('');
    },
    /** A click beside the form does not throw away a reason that is being written. */
    unsaved: () => busy || Boolean(form.elements.reason.value.trim()),
    refresh() {
        if (!busy) {
            load({ quiet: true });
        }
    }
};
