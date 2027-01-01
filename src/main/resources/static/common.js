import { locale, t, translateMessage } from '/language.js';

export { locale, t, translateMessage };

export const $ = selector => document.querySelector(selector);

/** The admin panel has its own addresses and its own sign-in. */
const PANEL = location.pathname.startsWith('/admin') ? '/admin' : '';

export let session = null;

export function element(tag, className = '', text = '') {
    const node = document.createElement(tag);
    if (className) {
        node.className = className;
    }
    node.textContent = text;
    return node;
}

export function button(text, onClick, { className = '', label } = {}) {
    const node = element('button', className, text);
    node.type = 'button';
    if (label) {
        node.setAttribute('aria-label', label);
    }
    node.addEventListener('click', onClick);
    return node;
}

export function notify(target, text, state = '') {
    target.textContent = text;
    target.dataset.state = state;
}

/** Fetches JSON. A failed request throws an error whose message can be shown to the user. */
export async function api(url, options) {
    let response;
    try {
        response = await fetch(url, options);
    } catch (error) {
        if (error.name === 'AbortError') {
            throw error;
        }
        throw new Error(translateMessage('The server cannot be reached. Check your connection and try again.'));
    }
    if (response.status === 401) {
        // The sign-in has ended. Nothing on this page works without it.
        location.replace(PANEL + '/login');
    }
    if (!response.ok) {
        const problem = await response.json().catch(() => ({}));
        const signedOut = response.status === 401 || response.status === 403;
        const error = new Error(translateMessage(problem.detail
            || (signedOut ? 'Sign in again to continue.' : 'The request failed. Try again.')));
        error.status = response.status;
        error.outdated = response.status === 403 && !problem.detail;
        throw error;
    }
    return response.status === 204 ? null : response.json();
}

export function post(url, body) {
    return send('POST', url, body);
}

/** Signing in again in another tab replaces the token of this one. The request is then sent once more with the new one. */
export async function send(method, url, body) {
    const request = () => api(url, {
        method,
        headers: { [session.csrfHeader]: session.csrfToken, 'Content-Type': 'application/json' },
        body: body && JSON.stringify(body)
    });
    try {
        return await request();
    } catch (error) {
        const { username, csrfToken } = session;
        if (!error.outdated || (await loadSession()).csrfToken === csrfToken) {
            throw error;
        }
        if (session.username !== username) {
            location.reload();
            throw error;
        }
        return request();
    }
}

/** Asks who is signed in. Signing in or out needs this again, because it also changes the CSRF token. */
export async function loadSession() {
    session = await api('/api' + PANEL + '/session');
    return session;
}

/** Loads the session and fills the page header with it. Without an account there is only the sign-in page. */
export async function startSession() {
    await loadSession();
    if (!session.username) {
        location.replace(PANEL + '/login');
        return;
    }
    $('#account-name').textContent = session.name;
    $('#sign-out').hidden = false;
    $('#sign-out').addEventListener('click', async () => {
        await fetch(PANEL + '/logout', { method: 'POST', headers: { [session.csrfHeader]: session.csrfToken } });
        location.assign(PANEL + '/login');
    });
}

/** Today on campus and the minute of the day, which can differ from the visitor's own time zone. */
export function campusNow() {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
        timeZone: session?.timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date()).map(part => [part.type, part.value]));
    return { date: [parts.year, parts.month, parts.day].join('-'), minute: Number(parts.hour) * 60 + Number(parts.minute) };
}

export function shiftDate(from, offset) {
    const [year, month, day] = from.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, day + offset)).toISOString().slice(0, 10);
}

/** "Tue 29 Dec" or, with long, "Tuesday 29 December". The year is added when it is asked for. */
export function dayName(date, long = false, year = false) {
    const style = long ? 'long' : 'short';
    return new Intl.DateTimeFormat(locale, { weekday: style, day: 'numeric', month: style, ...(year && { year: 'numeric' }) })
        .format(new Date(date + 'T00:00:00')).replace(',', '');
}

/** The reasons an admin can choose for a cancellation. */
export const CANCELLATION_REASONS = {
    Maintenance: 'Room maintenance or defect',
    Event: 'Room needed for an exam or event',
    RuleViolation: 'Reservation breaks the rules',
    Other: 'Other'
};

/** What became of a booking that was cancelled or is over: a short text and, where there is one, the reason. */
export function outcome(booking) {
    if (booking.missed) {
        return [t('Cancelled'), t('No check-in until {0}', booking.checkInUntil)];
    }
    if (cancellationReason(booking)) {
        return [t('Cancelled by the admin'), cancellationReason(booking)];
    }
    if (booking.status === 'Confirmed') {
        return [t('Over'), booking.checkedInAt ? t('Checked in at {0}', booking.checkedInAt) : ''];
    }
    if (booking.status === 'Completed') {
        return [t('Completed'), booking.checkedInAt ? t('Checked in at {0}', booking.checkedInAt) : ''];
    }

    return [t(booking.status), ''];
}

/** Why an admin cancelled the reservation, or an empty text when no admin did. */
export function cancellationReason({ cancellationReason: reason, cancellationNote: note }) {
    return note || t(CANCELLATION_REASONS[reason] ?? '');
}

export const CHECK_IN = 15;
export const CANCEL_BEFORE = 60;

export function minutes(time) {
    const [hours, rest] = time.split(':').map(Number);
    return hours * 60 + rest;
}

export function clock(total) {
    return [Math.floor(total / 60), total % 60].map(part => String(part).padStart(2, '0')).join(':');
}

/** Asks a yes or no question in a dialog. Escape and the first button mean no. */
export function ask(title, text, yes, no) {
    const dialog = element('dialog');
    const heading = element('h2', '', title);
    heading.id = 'question';
    dialog.setAttribute('aria-labelledby', heading.id);
    const actions = element('div', 'dialog-actions');
    actions.append(button(no, () => dialog.close()), button(yes, () => dialog.close('yes'), { className: 'solid-danger' }));
    dialog.append(heading, element('p', '', text), actions);
    document.body.append(dialog);
    dialog.showModal();
    return new Promise(resolve => dialog.addEventListener('close', () => {
        dialog.remove();
        resolve(dialog.returnValue === 'yes');
    }));
}

/** The address that opens the start page with this room, day and time chosen. */
export function planLink({ roomId, date, start, end }) {
    return '/?' + new URLSearchParams({ room: roomId, date, start, end });
}

/** The room and, where one was booked, the seat. */
export function placeName({ roomName, seat }) {
    return t(roomName) + (seat ? ', ' + t('seat {0}', seat) : '');
}

/** What a notification says: a short headline and the details. */
function notificationText({ kind, roomName, seat, seats, date, start, end, closedReason, ...reason }) {
    const room = placeName({ roomName, seat });
    const time = start + ' – ' + end;
    const when = dayName(date, true) + ', ' + time;
    if (kind === 'TimeFree') {
        return [t(seats ? 'A seat is free: {0}' : '{0} is free', room), when + '. ' + t('The first to book gets it.')];
    }
    if (kind === 'Reminder') {
        const lastCancellation = minutes(start) - CANCEL_BEFORE;
        return [t('Your booking starts at {0}', start), room + ', ' + time + '. '
            + t('Check in between {0} and {1}.', clock(minutes(start) - CHECK_IN), clock(minutes(start) + CHECK_IN))
            + (campusNow().minute < lastCancellation
                ? ' ' + t('If you cannot come, cancel it before {0}.', clock(lastCancellation)) : '')];
    }
    if (kind === 'RoomClosed') {
        return [t('{0} is closed for new bookings', room), (closedReason ? t('Reason: {0}.', closedReason) + ' ' : '')
            + t('Your booking is still valid: {0}.', when)];
    }
    return [t('The admin cancelled your booking'), room + ', ' + when + '. ' + t('Reason: {0}.', cancellationReason(reason))];
}

const dismissed = new Set();
let shownNotifications = '[]';

function renderNotification(notification) {
    const [headline, details] = notificationText(notification);
    const row = element('li');
    row.dataset.kind = notification.kind;
    const text = element('p');
    text.append(element('strong', '', headline), element('span', '', details));
    row.append(text);
    if (notification.kind === 'TimeFree') {
        const show = element('a', 'button', t('Show'));
        show.href = planLink(notification);
        show.setAttribute('aria-label', t('Show {0}', headline + ', ' + details));
        row.append(show);
    }
    row.append(button(t('Got it'), () => dismiss(notification, row), { label: t('Got it: {0}', headline) }));
    return row;
}

/** Shows the unread notifications. Nothing is redrawn without a change, so that screen readers read each one once. */
export async function loadNotifications() {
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
    const control = row.querySelector('button');
    control.disabled = true;
    try {
        await post('/api/notifications/' + id + '/read');
    } catch (error) {
        control.disabled = false;
        row.querySelector('span').textContent = t('This could not be saved.') + ' ' + error.message;
        shownNotifications = '';
        return;
    }
    dismissed.add(id);
    await loadNotifications();
    ($('#notifications button') ?? $('#history-link')).focus({ preventScroll: true });
}
