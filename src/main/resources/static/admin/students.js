import { $, api, ask, button, element, notify, post, startSession, t } from '/common.js';

const addForm = $('#add');
const importForm = $('#import');
const addNotice = $('#add-notice');
const listNotice = $('#list-notice');
const search = $('#search');
const table = $('#students');
const issued = $('#issued');

let issuedText = '';
let latest = 0;
let typing;

/** The passwords exist only on this page until the office confirms with "Done". */
function showIssued(accounts) {
    issuedText = accounts.map(({ studentNumber, fullName, email, temporaryPassword }) =>
        [studentNumber, fullName ?? '', email ?? '', temporaryPassword].join('\t')).join('\n');
    issued.querySelector('tbody').replaceChildren(...accounts.map(account => {
        const row = element('tr');
        const password = element('td');
        password.append(element('code', '', account.temporaryPassword));
        row.append(element('td', '', account.studentNumber), element('td', '', account.fullName ?? '–'),
            element('td', '', account.email ?? '–'), password);
        return row;
    }));
    $('#copy').textContent = t('Copy the list');
    issued.hidden = false;
    $('#issued-title').focus();
}

function stateOf(student) {
    if (!student.active) {
        return ['off', 'Deactivated'];
    }
    return student.passwordChangeRequired ? ['waiting', 'Temporary password'] : ['on', 'Active'];
}

function renderStudent(student) {
    const row = element('tr');
    const number = student.studentNumber ?? student.username;
    const [state, text] = stateOf(student);
    row.dataset.state = state;
    const contact = element('td', '', student.email ?? '–');
    if (student.phone) {
        const link = element('a', 'phone', student.phone);
        link.href = 'tel:' + student.phone;
        contact.append(link);
    }
    const status = element('td');
    status.append(element('span', 'badge', t(text)));
    const actions = element('td', 'row-action');
    if (student.active) {
        actions.append(button(t('New password'), () => resetPassword(student, number), { label: t('New password for {0}', number) }),
            button(t('Deactivate'), () => deactivate(student, number), { className: 'danger', label: t('Deactivate {0}', number) }));
    } else {
        actions.append(button(t('Activate'), () => change(student, 'activate', t('{0} can sign in again.', number)),
            { label: t('Activate {0}', number) }));
    }
    row.append(element('td', '', number), element('td', '', student.fullName ?? '–'), contact, status, actions);
    return row;
}

async function loadStudents() {
    const request = ++latest;
    const { total, students } = await api('/api/admin/students?' + new URLSearchParams({ search: search.value }));
    if (request !== latest) {
        return;
    }
    table.hidden = !students.length;
    table.querySelector('tbody').replaceChildren(...students.map(renderStudent));
    if (!students.length) {
        notify(listNotice, t(search.value.trim() ? 'No student matches the search.' : 'There are no student accounts yet.'));
    } else {
        notify(listNotice, total > students.length
            ? t('The first {0} of {1} students. Search to find the others.', students.length, total) : '');
    }
}

function reload() {
    return loadStudents().catch(error => notify(listNotice, error.message, 'error'));
}

async function resetPassword(student, number) {
    if (!await ask(t('Give {0} a new temporary password?', number),
        t('The current password stops working. The student chooses a new one at the next sign-in.'), t('New password'), t('Cancel'))) {
        return;
    }
    try {
        showIssued([await post('/api/admin/students/' + student.id + '/password')]);
        await reload();
    } catch (error) {
        notify(listNotice, error.message, 'error');
    }
}

async function deactivate(student, number) {
    if (await ask(t('Deactivate {0}?', number),
        t('The student is signed out and cannot sign in any more. Existing bookings are kept; you can cancel them under Reservations.'),
        t('Deactivate'), t('Cancel'))) {
        await change(student, 'deactivate', t('{0} can no longer sign in.', number));
    }
}

async function change(student, action, message) {
    try {
        await post('/api/admin/students/' + student.id + '/' + action);
        await loadStudents();
        notify(listNotice, message, 'success');
    } catch (error) {
        notify(listNotice, error.message, 'error');
    }
}

/** Sends a form. The fields are emptied only when the accounts exist. */
async function create(form, path, body) {
    const submit = form.querySelector('.primary');
    submit.disabled = true;
    notify(addNotice, '');
    try {
        const accounts = [await post(path, body)].flat();
        form.reset();
        notify(addNotice, accounts.length === 1 ? t('The account of {0} is ready.', accounts[0].studentNumber)
            : t('{0} accounts are ready.', accounts.length), 'success');
        showIssued(accounts);
        await reload();
    } catch (error) {
        notify(addNotice, error.message, 'error');
    }
    submit.disabled = false;
}

addForm.addEventListener('submit', event => {
    event.preventDefault();
    create(addForm, '/api/admin/students', Object.fromEntries(new FormData(addForm)));
});

importForm.addEventListener('submit', event => {
    event.preventDefault();
    create(importForm, '/api/admin/students/import', { list: $('#list').value });
});

$('#copy').addEventListener('click', async () => {
    try {
        await navigator.clipboard.writeText(issuedText);
        $('#copy').textContent = t('Copied');
    } catch {
        $('#copy').textContent = t('Copying failed');
    }
});

$('#done').addEventListener('click', () => {
    issued.hidden = true;
    issuedText = '';
    issued.querySelector('tbody').replaceChildren();
    search.focus();
});

search.addEventListener('input', () => {
    clearTimeout(typing);
    typing = setTimeout(reload, 250);
});
$('#search-form').addEventListener('submit', event => event.preventDefault());

try {
    await startSession();
    await loadStudents();
} catch (error) {
    notify(listNotice, error.message, 'error');
}
