import { t } from '/language.js';

/**
 * The two sign-in pages and the password page. They send their form without loading the page again,
 * so that a mistake does not empty the fields. A password stays in its field only.
 */
const form = document.querySelector('form');
const problem = document.querySelector('#problem');
const submit = form.querySelector('[type="submit"]');
const changing = form.id === 'change';
const fields = [...form.querySelectorAll('.password')].map(box => [box.querySelector('input'), box.querySelector('.reveal')]);

function show([input, reveal], visible) {
    input.type = visible ? 'text' : 'password';
    reveal.setAttribute('aria-pressed', visible);
    reveal.title = t(visible ? 'Hide the password' : 'Show the password');
}

function send(path) {
    return fetch(path, { method: 'POST', body: new URLSearchParams(new FormData(form)) });
}

/** Takes the token for the next attempt from a page of the server, and returns the problem that the page names. */
async function readPage(response) {
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    const token = page.querySelector('[name="_csrf"]');
    if (token) {
        document.querySelectorAll('[name="_csrf"]').forEach(field => { field.value = token.value; });
    }
    return page.querySelector('#problem')?.textContent;
}

/** Returns what went wrong, or nothing after the sign-in. */
async function signIn() {
    const page = new URL(form.action).pathname;
    const response = await send(page);
    if (response.ok && new URL(response.url).pathname !== page) {
        return '';
    }
    return await readPage(response) || 'Something went wrong on our side.';
}

async function changePassword() {
    const response = await send('/api/account/password');
    if (response.ok) {
        return '';
    }
    if (response.status === 401 || response.status === 403) {
        const page = await fetch('/password');
        if (new URL(page.url).pathname === '/login') {
            location.assign('/login');
        }
        await readPage(page);
        return 'This page was open for too long. Please try again.';
    }
    const answer = await response.json().catch(() => ({}));
    return answer.detail || 'Something went wrong on our side.';
}

for (const field of fields) {
    field[1].hidden = false;
    show(field, false);
    field[1].addEventListener('click', () => show(field, field[0].type === 'password'));
}

form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) {
        return;
    }
    submit.disabled = true;
    problem.textContent = '';
    let reason;
    try {
        reason = changing ? await changePassword() : await signIn();
    } catch {
        reason = 'The server cannot be reached. Check your connection and try again.';
    }
    if (!reason) {
        fields.forEach(field => show(field, false));
        // With a temporary password, the server opens the password page instead.
        location.assign(form.dataset.next ?? '/');
        return;
    }
    problem.textContent = t(reason);
    submit.disabled = false;
});
