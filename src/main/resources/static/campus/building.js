/* What the building shows for one day: which floors, which windows are free, taken, over or the student's own. */
import { api } from '/common.js';
import { byPlace } from '/scene.js';
import * as stage from './stage.js';
import { clock, firstBookable, minutes } from './times.js';

const NOTES = { 'Computer Lab': '12 PCs', 'Study Room A': '6 seats', 'Study Room B': '4 desks' };
const { CLOSING, FLOORS, OPENING } = stage;

let named = '';
/** Rooms that have no floor, because the building has three. They are on the page rooms.html. */
export let otherRooms = 0;

/** Loads all rooms and what is booked on a day. */
export async function loadDay(date) {
    const rooms = (await api('/api/rooms')).sort(byPlace);
    otherRooms = Math.max(0, rooms.length - FLOORS);
    const shown = rooms.slice(0, FLOORS);
    const days = await Promise.all(shown.map(room => api('/api/rooms/' + room.id + '/availability?date=' + date)));
    const names = JSON.stringify(shown.map(room => room.name));
    if (names !== named) {
        named = names;
        stage.nameRooms(shown.map(room => [room.name, NOTES[room.name]]));
    }
    return {
        date,
        floors: days.map(({ room, slots, closedReason }) => ({
            ...room, closedReason, closed: !room.open || Boolean(closedReason),
            taken: slots.filter(slot => slot.booked).map(slot => ({ from: minutes(slot.start), to: minutes(slot.end) }))
        }))
    };
}

/** Which floor a room is on, or -1. */
export const floorOf = (day, roomId) => day?.floors.findIndex(floor => floor.id === roomId) ?? -1;

/**
 * Describes a room at a time: "free", "short" (the next booking comes too early), "taken", "own", "over" or "closed",
 * and until when.
 */
export function describe(day, floor, start, length, own = []) {
    const { taken, closed, id } = day.floors[floor];
    const mine = own.find(booking => booking.roomId === id && minutes(booking.start) <= start && minutes(booking.end) > start);
    if (mine) {
        return { kind: 'own', until: mine.end, booking: mine };
    }
    if (closed) {
        return { kind: 'closed' };
    }
    if (start < firstBookable(day.date)) {
        return { kind: 'over' };
    }
    const next = taken.find(slot => slot.to > start);
    if (next && next.from <= start) {
        let until = next.to;
        taken.forEach(slot => { until = slot.from === until ? slot.to : until; });
        return { kind: 'taken', until: clock(until) };
    }
    const until = next?.from ?? CLOSING;
    return { kind: until < start + length ? 'short' : 'free', until: clock(until) };
}

/** The next time after a start at which a room is free for the whole length, or null. */
export function nextFree(day, floor, start, length, own) {
    for (let time = Math.floor(start / 15) * 15 + 15; time <= CLOSING - length; time += 15) {
        if (describe(day, floor, time, length, own).kind === 'free') {
            return time;
        }
    }
    return null;
}

/** Shows a day on the building. Closed floors get a cloth with the reason. */
export function showDay(day, { own = [], dim = null } = {}) {
    if (!day) {
        stage.showWindows(() => ({ closed: 1 }));
        stage.showOwn([]);
        return;
    }
    const begin = firstBookable(day.date);
    const floors = day.floors.map(floor => {
        const mine = own.filter(booking => booking.roomId === floor.id && booking.date === day.date)
            .map(booking => ({ from: minutes(booking.start), to: minutes(booking.end) }));
        const covers = (list, time) => list.some(slot => slot.from < time + 15 && slot.to > time);
        return { ...floor, mine, own: time => covers(mine, time), booked: time => covers(floor.taken, time) };
    });
    stage.showWindows((room, slot) => {
        const floor = floors[room];
        if (!floor) {
            return { closed: 1 };
        }
        const time = OPENING + slot * 30;
        const own = [floor.own(time), floor.own(time + 15)];
        const bright = dim === null || dim === room ? 1 : 0.25;
        if (floor.closed) {
            return own[0] || own[1] ? { light: 0.8 } : { closed: 1 };
        }
        const covered = [0, 1].map(half => floor.booked(time + half * 15) && !own[half]);
        const over = time + 30 <= begin && !(own[0] || own[1]);
        if (over) {
            return { light: 0.05 };
        }
        if (covered[0] && covered[1]) {
            return { closed: 1 };
        }
        return covered[0] || covered[1]
            ? { light: bright, closed: 1, from: covered[0] ? 0 : 0.5, to: covered[0] ? 0.5 : 1 } : { light: bright };
    });
    stage.showOwn(floors.flatMap((floor, room) => floor.mine.map(({ from, to }) => [room, from, to])));
    for (let room = 0; room < FLOORS; room += 1) {
        const floor = floors[room];
        stage.showClosed(room, floor?.closed && (floor.open ? 'Closed this day' : 'Closed'), floor?.closedReason ?? '');
    }
}

/** Takes everything off the building that belongs to a day. */
export function clearDay() {
    stage.showOwn([]);
    for (let room = 0; room < FLOORS; room += 1) {
        stage.showClosed(room, '');
    }
}
