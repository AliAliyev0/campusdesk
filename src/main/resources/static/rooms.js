/** The rooms of the demo in the order of the building, with what is in them. */
const DETAILS = {
    'Computer Lab': '12 computers and a board',
    'Study Room A': 'Table for 6 and a whiteboard',
    'Study Room B': '4 single desks'
};
const ORDER = Object.keys(DETAILS);

/** Rooms whose seats face a board. */
const WITH_BOARD = ['Computer Lab'];

export function hasBoard(room) {
    return WITH_BOARD.includes(room.name);
}

export function detailsOf(room) {
    return DETAILS[room.name] ?? '';
}

/** Sorts the known rooms first and all others by name. */
export function byPlace(first, second) {
    const place = room => ORDER.includes(room.name) ? ORDER.indexOf(room.name) : ORDER.length;
    return place(first) - place(second) || first.name.localeCompare(second.name);
}
