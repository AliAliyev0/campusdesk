import { $, api, loadNotifications, notify, post, startSession, t } from '/common.js';

const notice = $('#notice');
const phoneNotice = $('#phone-notice');
const phoneForm = $('#phone-form');

function render({ studentNumber, fullName, email, phone }) {
    $('#number').textContent = studentNumber ?? '–';
    $('#name').textContent = fullName ?? '–';
    $('#email').textContent = email ?? '–';
    $('#phone').value = phone ?? '';
}

phoneForm.addEventListener('submit', async event => {
    event.preventDefault();
    const save = phoneForm.querySelector('button');
    save.disabled = true;
    notify(phoneNotice, '');
    try {
        const account = await post('/api/account/phone', { phone: $('#phone').value });
        render(account);
        notify(phoneNotice, t(account.phone ? 'Your phone number is saved.' : 'Your phone number is removed.'), 'success');
    } catch (error) {
        notify(phoneNotice, error.message, 'error');
    }
    save.disabled = false;
});

try {
    await startSession();
    render(await api('/api/account'));
    notify(notice, '');
    $('#details').hidden = false;
    await loadNotifications();
} catch (error) {
    notify(notice, error.status === 404 ? t('This is a demo account. It has no details to show.') : error.message,
        error.status === 404 ? '' : 'error');
}
