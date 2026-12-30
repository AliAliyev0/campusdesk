/* The bookings, waiting list and notifications of the student who is signed in. */
import { api, post, send, session } from '/common.js';

export const mine = { bookings: [], waits: [], notes: [] };
const read = new Set();
const listeners = [];
let shown = '';

/** Calls a function when the bookings, the waiting list or the notifications have changed. */
export const onChange = listener => listeners.push(listener);

function changed(first = false) {
    const key = JSON.stringify(mine);
    if (key !== shown || first) {
        shown = key;
        listeners.forEach(listener => listener());
    }
}

/** The bookings that hold a room. */
export const held = () => mine.bookings.filter(booking => booking.status === 'Confirmed');

/** Loads everything. Throws when the server cannot be reached; the data then stays as it was. */
export async function loadMine() {
    if (!session?.student) {
        Object.assign(mine, { bookings: [], waits: [], notes: [] });
        changed();
        return;
    }
    const [bookings, waits, notes] = await Promise.all([
        api('/api/reservations/mine'), api('/api/waiting'), api('/api/notifications')]);
    Object.assign(mine, { bookings, waits, notes: notes.filter(({ id }) => !read.has(id)) });
    changed();
}

/** Signs in without leaving the campus. Returns false when the username or password is wrong. */
export async function signInAs(username, password) {
    // The form of the sign-in page carries the token that the server asks for.
    const page = new DOMParser().parseFromString(await (await fetch('/login')).text(), 'text/html');
    const body = new URLSearchParams({ _csrf: page.querySelector('[name=_csrf]').value, username, password });
    const answer = await fetch('/login', { method: 'POST', body });
    if (!answer.ok) {
        throw new Error('CampusDesk cannot be reached right now. Please try again.');
    }
    return new URL(answer.url).pathname !== '/login';
}

export async function book(roomId, date, start, end) {
    const booking = await post('/api/reservations', { roomId, date, start, end });
    await loadMine().catch(() => {});
    return booking;
}

export async function cancel(booking) {
    try {
        await post('/api/reservations/' + booking.id + '/cancel');
    } finally {
        await loadMine().catch(() => {});
    }
}

export async function checkIn(booking) {
    try {
        await post('/api/reservations/' + booking.id + '/check-in');
    } finally {
        await loadMine().catch(() => {});
    }
}

export async function wait(roomId, date, start, end) {
    try {
        await post('/api/waiting', { roomId, date, start, end });
    } finally {
        await loadMine().catch(() => {});
    }
}

export async function stopWaiting(entry) {
    try {
        await send('DELETE', '/api/waiting/' + entry.id);
    } finally {
        await loadMine().catch(() => {});
    }
}

export async function markRead(note) {
    await post('/api/notifications/' + note.id + '/read');
    read.add(note.id);
    mine.notes = mine.notes.filter(({ id }) => id !== note.id);
    changed();
}
