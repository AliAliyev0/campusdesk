/* Signing in without leaving the campus. */
import { campusNow } from '/common.js';
import { app } from './app.js';
import { clearDay, loadDay, showDay } from './building.js';
import { signInAs } from './mine.js';
import * as stage from './stage.js';
import { draw, h, shade, side, tell } from './ui.js';

let visit = 0;

/** Shows today on the building. It is only the background here, so a failure needs no message. */
async function showToday() {
    const current = visit;
    const day = await loadDay(campusNow().date).catch(() => null);
    if (day && current === visit) {
        showDay(day);
    }
}

function drawForm(told) {
    const username = h('input', {
        id: 'username', name: 'username', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false'
    });
    const password = h('input', {
        id: 'password', name: 'password', type: 'password', autocomplete: 'current-password', 'aria-describedby': 'sign-in-problem'
    });
    const reveal = h('button.plain', { 'aria-label': 'Show password', onclick: () => {
        const hidden = password.type === 'text';
        password.type = hidden ? 'password' : 'text';
        reveal.textContent = hidden ? 'Show' : 'Hide';
        reveal.setAttribute('aria-label', reveal.textContent + ' password');
    } }, 'Show');
    const problem = h('p.problem', { id: 'sign-in-problem', hidden: true });
    const submit = h('button.solid.main', {}, 'Sign in');
    submit.type = 'submit';

    const say = (text, field) => {
        problem.textContent = text;
        problem.hidden = !text;
        [username, password].forEach(input => input.setAttribute('aria-invalid', String(Boolean(text) && input === field)));
        if (text) {
            tell(text);
            field?.focus();
        }
    };

    async function send(event) {
        event.preventDefault();
        if (submit.disabled) {
            return;
        }
        if (!username.value.trim() || !password.value) {
            const missing = username.value.trim() ? password : username;
            say(missing === password ? 'Enter your password.' : 'Enter your username.', missing);
            return;
        }
        const current = visit;
        say('');
        submit.disabled = true;
        submit.textContent = 'Signing in…';
        let failure = null;
        try {
            if (await signInAs(username.value.trim(), password.value)) {
                await app.signedIn();
                return;
            }
            password.value = '';
            failure = ['The username or password is wrong.', password];
        } catch (error) {
            // The browser reports a missing connection as a TypeError with a technical text.
            failure = [error instanceof TypeError
                ? 'The server cannot be reached. Check your connection and try again.' : error.message];
        }
        if (current === visit) {
            submit.disabled = false;
            submit.textContent = 'Sign in';
            say(...failure);
        }
    }

    draw(side, 'sign-in',
        h('h1', {}, 'Sign in'),
        h('p', {}, told ?? 'See a light? Take a seat.'),
        h('form.sign-in', { onsubmit: send, novalidate: true },
            h('label.field', {}, 'Username', username),
            h('div.password', {}, h('label.field', {}, 'Password', password), reveal),
            problem,
            h('div.ways', {}, submit, h('a.plain', { href: '#rooms' }, 'Look around without signing in'))));
    username.focus({ preventScroll: true });
    if (told) {
        tell(told);
    }
}

/** The details may contain a sentence that says why the visitor is here: { told }. */
export const signIn = {
    enter(details) {
        visit += 1;
        shade('left');
        stage.flyTo('signIn');
        stage.select(null);
        stage.light(campusNow().minute);
        drawForm(details?.told);
        showToday();
    },
    leave() {
        visit += 1;
        clearDay();
    },
    refresh: showToday
};
