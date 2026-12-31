export const $ = selector => document.querySelector(selector);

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
        throw new Error('The server cannot be reached. Check your connection and try again.');
    }
    if (!response.ok) {
        const problem = await response.json().catch(() => ({}));
        const signedOut = response.status === 401 || response.status === 403;
        const error = new Error(problem.detail
            || (signedOut ? 'Sign in again to continue.' : 'The request failed. Try again.'));
        error.status = response.status;
        throw error;
    }
    return response.status === 204 ? null : response.json();
}

export function post(url, body) {
    return send('POST', url, body);
}

export function send(method, url, body) {
    return api(url, {
        method,
        headers: { [session.csrfHeader]: session.csrfToken, 'Content-Type': 'application/json' },
        body: body && JSON.stringify(body)
    });
}

/** Asks who is signed in. Signing in or out needs this again, because it also changes the CSRF token. */
export async function loadSession() {
    session = await api('/api/session');
    return session;
}

/** Loads the session and fills the page header with it. */
export async function startSession() {
    await loadSession();
    const signedIn = Boolean(session.username);
    $('#account-name').textContent = session.username ?? '';
    $('#sign-in').hidden = signedIn;
    $('#sign-out').hidden = !signedIn;
    $('#admin-link').hidden = !session.admin;
    $('#usage-link').hidden = !session.admin;
    $('#history-link').hidden = !session.student;
    $('#sign-out').addEventListener('click', async () => {
        await fetch('/logout', { method: 'POST', headers: { [session.csrfHeader]: session.csrfToken } });
        location.assign('/');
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

/** "Tue 29 Dec" or, with long, "Tuesday 29 December". */
export function dayName(date, long = false) {
    const style = long ? 'long' : 'short';
    return new Intl.DateTimeFormat('en-GB', { weekday: style, day: 'numeric', month: style })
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
        return ['Cancelled', 'No check-in until ' + booking.checkInUntil];
    }
    if (cancellationReason(booking)) {
        return ['Cancelled by the admin', cancellationReason(booking)];
    }
    if (booking.status === 'Confirmed') {
        return ['Over', booking.checkedInAt ? 'Checked in at ' + booking.checkedInAt : ''];
    }
        if (booking.status === 'Completed') {
        return ['Completed', booking.checkedInAt ? 'Checked in at ' + booking.checkedInAt : ''];
    }

    return [booking.status, ''];
}

/** Why an admin cancelled the reservation, or an empty text when no admin did. */
export function cancellationReason({ cancellationReason: reason, cancellationNote: note }) {
    return note || (CANCELLATION_REASONS[reason] ?? '');
}
