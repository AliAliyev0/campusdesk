import { $, api, campusNow, ask, button, dayName, element, notify, post, send, startSession, t } from '/common.js';
import { byPlace, detailsOf } from '/rooms.js';
import { closedToday, isOpen } from '/admin/shared.js';

const roomsNotice = $('#rooms-notice');
const closureForm = $('#closure');
const closuresNotice = $('#closures-notice');

let closures = [];

function renderRoom(room) {
    const item = element('li');
    const closure = room.open && closedToday(room, closures);
    item.dataset.state = isOpen(room, closures) ? 'open' : 'closed';
    const text = element('div');
    text.append(element('strong', '', t(room.name)), element('small', '', t(detailsOf(room))),
        element('span', 'badge', closure ? t('Closed until {0}', dayName(closure.lastDay))
            : t(room.open ? 'Open for booking' : 'Closed')));
    const change = button(t(room.open ? 'Close room' : 'Reopen room'), () => changeRoom(room, change),
        { label: t(room.open ? 'Close {0}' : 'Reopen {0}', t(room.name)) });
    change.id = 'room-' + room.id;
    item.append(text, change);
    return item;
}

async function loadRooms() {
    const [rooms, current] = await Promise.all([api('/api/admin/rooms'), api('/api/admin/closures')]);
    closures = current;
    rooms.sort(byPlace);
    $('#rooms').replaceChildren(...rooms.map(renderRoom));
    const closing = closureForm.elements.roomId;
    const chosen = closing.value;
    closing.replaceChildren(new Option(t('All rooms'), ''), ...rooms.map(room => new Option(t(room.name), room.id)));
    closing.value = chosen;
    $('#closures').replaceChildren(...closures.map(renderClosure));
}

/** "3 upcoming reservations of 2 students", or an empty text when there are none. */
async function affected(query) {
    const { reservations, students } = await api('/api/admin/affected?' + new URLSearchParams(query));
    return reservations && t('{0} of {1}',
        t(reservations === 1 ? '{0} upcoming reservation' : '{0} upcoming reservations', reservations),
        t(students === 1 ? '{0} student' : '{0} students', students));
}

/** Shows which reservations closing affects and asks whether to go on. */
function confirmClosing(name, days, reservations) {
    return ask(t('Close {0}?', name + (days ? ', ' + days : '')),
        t('This affects {0}. The reservations are kept, and the students are told that it is closed.', reservations),
        t('Close and inform'), t('Keep open'));
}

async function changeRoom(room, control) {
    control.disabled = true;
    try {
        const reservations = room.open && await affected({ roomId: room.id });
        if (reservations && !await confirmClosing(t(room.name), '', reservations)) {
            control.disabled = false;
            control.focus({ preventScroll: true });
            return;
        }
        const changed = await post('/api/admin/rooms/' + room.id + (room.open ? '/close' : '/reopen'));
        await loadRooms();
        $('#' + control.id)?.focus({ preventScroll: true });
        notify(roomsNotice, t(changed.open ? '{0} is open for booking again.'
            : '{0} is closed. Existing reservations are kept.', t(changed.name)), 'success');
    } catch (error) {
        notify(roomsNotice, error.message, 'error');
        control.disabled = false;
    }
}

function period({ firstDay, lastDay }) {
    return dayName(firstDay) + (firstDay === lastDay ? '' : ' – ' + dayName(lastDay));
}

function renderClosure(closure) {
    const item = element('li');
    const name = t(closure.roomName ?? 'All rooms');
    item.append(element('strong', '', name), element('span', '', period(closure)),
        element('span', 'muted', closure.reason), button(t('Remove'), () => removeClosure(closure, name), {
            className: 'danger', label: t('Remove closure of {0}', name + ', ' + period(closure))
        }));
    return item;
}

async function addClosure() {
    const { roomId, ...days } = Object.fromEntries(new FormData(closureForm));
    const submit = closureForm.querySelector('button');
    submit.disabled = true;
    try {
        const reservations = days.firstDay <= days.lastDay && await affected({ from: days.firstDay, to: days.lastDay, ...(roomId && { roomId }) });
        const name = closureForm.elements.roomId.selectedOptions[0].text;
        if (reservations && !await confirmClosing(name, period(days), reservations)) {
            submit.disabled = false;
            submit.focus();
            return;
        }
        const closure = await post('/api/admin/closures', { roomId: roomId || null, ...days });
        closureForm.reset();
        await loadRooms();
        notify(closuresNotice, t('{0} closed, {1}. Existing reservations are kept.',
            t(closure.roomName ?? 'All rooms'), period(closure)), 'success');
    } catch (error) {
        notify(closuresNotice, error.message, 'error');
    }
    submit.disabled = false;
}

async function removeClosure(closure, name) {
    try {
        await send('DELETE', '/api/admin/closures/' + closure.id);
        await loadRooms();
        notify(closuresNotice, t('{0} can be booked again, {1}.', name, period(closure)), 'success');
        closuresNotice.focus({ preventScroll: true });
    } catch (error) {
        notify(closuresNotice, error.message, 'error');
    }
}

closureForm.addEventListener('submit', event => {
    event.preventDefault();
    addClosure();
});
closureForm.elements.firstDay.addEventListener('change', ({ target }) => {
    const { lastDay } = closureForm.elements;
    lastDay.min = target.value;
    lastDay.value = lastDay.value < target.value ? target.value : lastDay.value;
});

try {
    await startSession();
    for (const field of [closureForm.elements.firstDay, closureForm.elements.lastDay]) {
        field.min = campusNow().date;
    }
    await loadRooms();
} catch (error) {
    notify(roomsNotice, error.message, 'error');
}
