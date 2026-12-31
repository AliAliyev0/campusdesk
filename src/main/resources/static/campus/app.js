/* Starts the campus, knows who is signed in and switches between the views. The address after # names the view. */
import { $, campusNow, loadSession, session } from '/common.js';
import * as stage from './stage.js';
import { clear, clearSigns, h, placeSigns, tell } from './ui.js';
import { loadMine, mine, onChange } from './mine.js';
import { capital, notificationText } from './times.js';
import { studentRooms } from './student-rooms.js';
import { studentBookings, studentNotifications, studentPast } from './student-lists.js';
import { adminBookings, adminClosures, adminRooms } from './admin.js';
import { adminUsage } from './usage.js';
import { signIn } from './sign-in.js';

const REFRESH = 10000;
const place = $('#campus');

/** What a view may use of the page. */
export const app = {
    /** Goes to a view, such as go('rooms', { date, roomId, start, length }). The details reach its enter function. */
    go(name, details = null) {
        given = details;
        if (location.hash.slice(1) === name) {
            show();
        } else {
            location.hash = name;
        }
    },
    /** Asks the visitor to sign in and then shows a view. The form can say why: told is a sentence. */
    signIn(name = 'rooms', details = null, told = null) {
        wanted = [name, details];
        app.go('sign-in', told && { told });
    },
    /** After signing in: loads the session and shows the view that was asked for. */
    async signedIn() {
        await loadSession();
        await loadMine();
        drawNavigation();
        const [name, details] = wanted ?? ['rooms', null];
        wanted = null;
        app.go(views()[name] ? name : 'rooms', details);
    },
    /** A request failed because the session is over: signs in again and comes back. Returns whether it was that. */
    signedOut(error) {
        if (error.status !== 401 && error.status !== 403) {
            return false;
        }
        loadSession().then(() => {
            // Several requests can fail at once; only the first one knows the view to come back to.
            if (!session.username && location.hash !== '#sign-in') {
                drawNavigation();
                app.signIn(current, null, 'Your session has ended. Sign in again to continue.');
            }
        }).catch(() => {});
        return true;
    }
};

let given = null;
let wanted = null;
let current = '';
let view = null;

const VISITOR = { rooms: studentRooms, 'sign-in': signIn };
const STUDENT = { rooms: studentRooms, bookings: studentBookings, past: studentPast, notifications: studentNotifications };
const ADMIN = { rooms: adminRooms, bookings: adminBookings, closures: adminClosures, usage: adminUsage };
const views = () => session?.admin ? ADMIN : session?.student ? STUDENT : VISITOR;

/** The views that cover a part of the campus with a list. The rest of the campus leads back to the rooms. */
const LISTS = ['bookings', 'past', 'notifications', 'closures'];
const TITLES = { rooms: 'Rooms', bookings: 'Bookings', past: 'Past bookings', notifications: 'Notifications',
    closures: 'Closed days', usage: 'Usage', 'sign-in': 'Sign in' };

function drawNavigation() {
    const unread = mine.notes.length;
    const link = (name, text, ...more) => h('a', { href: '#' + name, 'aria-current':
        (current === name || (name === 'bookings' && ['past', 'closures'].includes(current))) && 'page' }, text, ...more);
    const links = session?.admin ? [link('rooms', 'Rooms'), link('bookings', 'Bookings'), link('usage', 'Usage')]
        : session?.student ? [link('rooms', 'Rooms'), link('bookings', 'Your bookings'),
            link('notifications', 'Notifications', unread > 0 && h('b.badge', { 'aria-label': unread + ' unread' }, String(unread)))]
            : [link('rooms', 'Rooms')];
    $('#pages').replaceChildren(...links, session?.username ? account() : link('sign-in', 'Sign in'));
}

function account() {
    const open = h('details.account', {}, h('summary', {}, capital(session.username)), h('div.menu', {},
        h('button', { onclick: signOut }, 'Sign out')));
    open.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            open.open = false;
            open.firstChild.focus();
        }
    });
    return open;
}

async function signOut() {
    await fetch('/logout', { method: 'POST', headers: { [session.csrfHeader]: session.csrfToken } }).catch(() => {});
    await loadSession().catch(() => {});
    await loadMine().catch(() => {});
    if (session?.username) {
        toast(null, 'You are still signed in', 'The server cannot be reached. Try again.');
        return;
    }
    wanted = null;
    drawNavigation();
    app.go('sign-in', { told: 'You are signed out.' });
}

/** Leaves the view before and enters the one in the address. */
function show() {
    const name = location.hash.slice(1) || 'rooms';
    const next = views()[name];
    if (!next) {
        if (!session?.username && (STUDENT[name] || ADMIN[name])) {
            app.signIn(name);
        } else {
            location.replace('#rooms');
        }
        return;
    }
    view?.leave?.();
    clear($('#top'), $('#side'), $('#dock'));
    clearSigns();
    place.style.cursor = '';
    view = next;
    current = name;
    document.title = (name === 'bookings' && session?.student ? 'Your bookings' : TITLES[name]) + ' – CampusDesk';
    $('#back').hidden = name !== 'usage' && !LISTS.includes(name);
    drawNavigation();
    if (name === 'notifications' || name === 'sign-in') {
        $('#toast').replaceChildren();
    }
    const details = given;
    given = null;
    view.enter(details);
}

/* ---- new notifications are announced wherever the student is ---- */
let known = null;
let toastTimer;
/** A message that goes away by itself. With an address it is a link. */
function toast(href, title, details) {
    $('#toast').replaceChildren(h('a.toast', { href }, h('b', {}, title), h('span', {}, details)));
    tell(title + '. ' + details);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('#toast').replaceChildren(), 9000);
}
function announce() {
    const fresh = known && mine.notes.find(({ id }) => !known.has(id));
    known = new Set(mine.notes.map(({ id }) => id));
    if (fresh && current !== 'notifications') {
        toast('#notifications', ...notificationText(fresh));
    }
}
onChange(() => {
    drawNavigation();
    announce();
});

async function refresh() {
    if (document.hidden) {
        return;
    }
    try {
        await loadMine();
    } catch (error) {
        app.signedOut(error);
    }
    view?.refresh?.();
}

/* ---- the pointer on the campus ---- */
const besideList = event => LISTS.includes(current) && event.clientX > innerWidth / 2 && !view.unsaved?.();
function onCampus(name) {
    return event => {
        const target = stage.hit(event.clientX, event.clientY);
        if (name === 'move') {
            place.style.cursor = view?.usable?.(target) || besideList(event) ? 'pointer' : '';
        }
        view?.[name]?.(target, event);
    };
}
place.addEventListener('pointermove', onCampus('move'));
place.addEventListener('pointerdown', event => {
    if (event.button === 0) {
        place.setPointerCapture(event.pointerId);
        if (besideList(event)) {
            app.go('rooms');
        } else {
            onCampus('down')(event);
        }
    }
});
place.addEventListener('pointerup', onCampus('up'));
document.addEventListener('pointerdown', event => {
    document.querySelectorAll('details.account[open]').forEach(menu => {
        menu.open = menu.contains(event.target);
    });
});

document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && LISTS.includes(current) && !view.unsaved?.()
        && !event.target.closest?.('header, input, select')) {
        app.go('rooms');
    }
});

let tone = '';
stage.onPicture(night => {
    placeSigns();
    const down = stage.looksDown();
    const next = night > 0.17 || down ? 'light' : 'dark';
    $('#shade-top').classList.toggle('on', down);
    if (next !== tone) {
        tone = next;
        document.body.dataset.tone = tone;
    }
    $('#warmth').style.opacity = stage.warmth();
});

await loadSession().catch(() => {});
await loadMine().catch(() => {});
stage.clock(() => campusNow().minute);
stage.start(place);
document.body.classList.add('ready');
addEventListener('hashchange', show);
// A link to the view that is already open starts it again, for example from inside a room back to the building.
document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href^="#"]');
    if (link && link.hash.slice(1) === current && link.hash === location.hash) {
        event.preventDefault();
        app.go(current);
    }
});
show();
setInterval(refresh, REFRESH);
document.addEventListener('visibilitychange', refresh);
