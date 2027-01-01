import { $, api, ask, button, campusNow, CANCEL_BEFORE, dayName, element, loadNotifications, minutes, notify, outcome, placeName, planLink, post, send, startSession, t } from '/common.js';

const notice = $('#notice');

let shown = '';
let busy = false;

function nameOf({ date, start, end, ...place }) {
    return placeName(place) + ', ' + dayName(date) + ', ' + start + ' – ' + end;
}

function card(entry, note) {
    const item = element('li');
    const when = element('div', 'when');
    when.append(element('strong', '', entry.date === campusNow().date ? t('Today') : dayName(entry.date)),
        element('span', '', entry.start + ' – ' + entry.end));
    const what = element('div', 'what');
    what.append(element('strong', '', placeName(entry)), element('small', '', note));
    const actions = element('div', 'actions');
    item.append(when, what, actions);
    return [item, actions];
}

/** What the student can do with a booking now. */
function stateOf(booking) {
    const now = campusNow();
    if (booking.checkedInAt) {
        return 'here';
    }
    if (booking.date === now.date) {
        if (now.minute >= minutes(booking.checkInUntil)) {
            return 'late';
        }
        if (now.minute >= minutes(booking.checkInFrom)) {
            return 'check-in';
        }
        if (now.minute > minutes(booking.start) - CANCEL_BEFORE) {
            return 'soon';
        }
    }
    return 'planned';
}

function renderBooking(booking) {
    const state = stateOf(booking);
    const name = nameOf(booking);
    const [item, actions] = card(booking, {
        here: t('You checked in at {0}', booking.checkedInAt),
        late: t('The time to check in is over'),
        'check-in': t('Check in now, until {0}', booking.checkInUntil),
        soon: t('Check in from {0}. It is too late to cancel.', booking.checkInFrom),
        planned: t('Check in between {0} and {1}', booking.checkInFrom, booking.checkInUntil)
    }[state]);
    item.dataset.state = state;
    if (state === 'check-in') {
        actions.append(button(t('I’m here'), () => change(
            () => post('/api/reservations/' + booking.id + '/check-in'),
            t('You are checked in. {0} is yours until {1}.', placeName(booking), booking.end)),
        { className: 'primary', label: t('I’m here: check in to {0}', name) }));
    } else if (state === 'planned') {
        actions.append(button(t('Cancel booking'), async () => {
            if (await ask(t('Cancel this booking?'), t('{0}. Others can book this time then.', name), t('Yes, cancel it'), t('Keep booking'))) {
                change(() => post('/api/reservations/' + booking.id + '/cancel'), t('{0} is cancelled.', name));
            }
        }, { className: 'danger', label: t('Cancel booking of {0}', name) }));
    }
    return item;
}

function renderWait(entry) {
    const [item, actions] = card(entry, t(entry.free ? 'Free now' : 'Still taken'));
    const name = nameOf(entry);
    if (entry.free) {
        item.dataset.state = 'check-in';
        const show = element('a', 'button primary', t('Book it'));
        show.href = planLink(entry);
        show.setAttribute('aria-label', t('Book {0}', name));
        actions.append(show);
    }
    actions.append(button(t('Leave list'), () => change(() => send('DELETE', '/api/waiting/' + entry.id),
        t('You no longer wait for {0}.', name)), { className: 'danger', label: t('Leave the waiting list for {0}', name) }));
    return item;
}

function renderPast(booking) {
    const row = element('li');
    const [text, detail] = outcome(booking);
    const result = element('span', 'result');
    result.append(element('span', 'badge', text), element('small', '', detail));
    row.append(element('strong', '', placeName(booking)), element('span', '', dayName(booking.date, false, true) + ', '
        + booking.start + ' – ' + booking.end), result);
    return row;
}

async function load() {
    const [mine, waits, past] = await Promise.all(
        ['/api/reservations/mine', '/api/waiting', '/api/reservations/past'].map(url => api(url)));
    const now = campusNow();
    const upcoming = mine.filter(booking => booking.status === 'Confirmed' && (booking.date > now.date
        || (booking.date === now.date && minutes(booking.end) > now.minute)));
    const key = JSON.stringify([upcoming, upcoming.map(stateOf), waits, past]);
    if (key === shown) {
        return;
    }
    shown = key;
    $('#upcoming').replaceChildren(...upcoming.map(renderBooking));
    $('#no-upcoming').hidden = upcoming.length > 0;
    $('#waiting').hidden = !waits.length;
    $('#waiting ol').replaceChildren(...waits.map(renderWait));
    $('#past').replaceChildren(...past.map(renderPast));
    notify($('#past-notice'), past.length ? '' : t('You have no past or cancelled bookings yet.'));
}

async function change(request, success) {
    if (busy) {
        return;
    }
    busy = true;
    let result = [success, 'success'];
    try {
        await request();
    } catch (error) {
        result = [error.message, 'error'];
    }
    await load().catch(() => {});
    busy = false;
    notify(notice, ...result);
    notice.focus({ preventScroll: true });
    notice.scrollIntoView({ block: 'nearest' });
    loadNotifications();
}

try {
    await startSession();
    await Promise.all([load(), loadNotifications()]);
    setInterval(() => {
        loadNotifications();
        if (!busy && !document.hidden && !$('dialog')) {
            load().catch(() => {});
        }
    }, 30000);
} catch (error) {
    notify($('#past-notice'), '');
    notify(notice, t('Your bookings could not be loaded.') + ' ' + error.message, 'error');
}
