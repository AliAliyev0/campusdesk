import { campusNow, element, t } from '/common.js';

/** The closure that applies to a room today, if any. */
export function closedToday(room, closures) {
    const today = campusNow().date;
    return closures.find(({ roomId, firstDay, lastDay }) => (roomId === null || roomId === room.id)
        && firstDay <= today && today <= lastDay);
}

export function isOpen(room, closures) {
    return room.open && !closedToday(room, closures);
}

/** The name or else the number of a student. The example bookings of the demo belong to nobody. */
export function studentName({ student, studentNumber, studentName: name }) {
    return student === 'availability-demo' ? t('Example booking') : name ?? studentNumber ?? student;
}

/** The name, the student number and the phone number. */
export function studentCell(booking) {
    const { studentNumber, phone } = booking;
    const cell = element('td', '', studentName(booking));
    if (booking.studentName && studentNumber) {
        cell.append(element('small', 'muted', studentNumber));
    }
    if (phone) {
        const link = element('a', 'phone', phone);
        link.href = 'tel:' + phone;
        cell.append(link);
    }
    return cell;
}
