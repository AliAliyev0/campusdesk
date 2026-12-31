import { $, api, dayName, element, notify, outcome, startSession } from '/common.js';

function renderBooking(booking) {
    const row = element('li', 'booking-row');
    const [text, detail] = outcome(booking);
    const result = element('div', 'row-actions told');
    result.append(element('span', '', text), element('small', '', detail));
    row.append(element('span', '', dayName(booking.date) + ' ' + booking.date.slice(0, 4)),
        element('span', '', booking.start + ' – ' + booking.end), element('strong', '', booking.roomName), result);
    return row;
}

try {
    await startSession();
    const bookings = await api('/api/reservations/past');
    $('#past').replaceChildren(...bookings.map(renderBooking));
    notify($('#past-notice'), bookings.length ? '' : 'You have no past or cancelled bookings yet.');
} catch (error) {
    notify($('#past-notice'), error.message, 'error');
}
