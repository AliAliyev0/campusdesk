import { element } from '/common.js';

/** The rooms that are drawn in the picture, from left to right. */
const PLACES = ['Computer Lab', 'Study Room A', 'Study Room B'];
const FILES = ['lab', 'study-a', 'study-b'];
const LAYERS = ['lit', 'closed'];

/** Position of a room in the picture, or -1 when the picture does not show it. */
export function placeOf(room) {
    return PLACES.indexOf(room.name);
}

export function byPlace(first, second) {
    const order = room => placeOf(room) < 0 ? PLACES.length : placeOf(room);
    return order(first) - order(second) || first.name.localeCompare(second.name);
}

/**
 * Puts the picture of the building into the container. The base picture shows every room dark and open;
 * each room has one layer with its light on and one with its roof on.
 */
export function createScene(container, onPick) {
    const picture = name => {
        const image = element('img');
        image.src = '/scene/' + name + '.webp';
        image.alt = '';
        image.width = 1920;
        image.height = 939;
        return image;
    };
    const scene = element('div', 'scene');
    scene.setAttribute('aria-hidden', 'true');
    const layers = FILES.map(file => Object.fromEntries(LAYERS.map(layer => [layer, picture(file + '-' + layer)])));
    scene.append(picture('base'), ...layers.flatMap(Object.values));
    if (onPick) {
        scene.append(...FILES.map((file, place) => {
            const area = element('div', 'scene-room');
            area.dataset.place = place;
            area.addEventListener('click', () => onPick(place));
            return area;
        }));
    }
    container.prepend(scene);

    return {
        /** Shows a room as 'lit', 'closed' or 'dark'. */
        show(room, state) {
            const layer = layers[placeOf(room)];
            LAYERS.forEach(name => layer?.[name].classList.toggle('visible', name === state));
        },
        /** On a narrow screen the picture is wider than the page and moves to this room. */
        focus(room) {
            if (placeOf(room) >= 0) {
                container.dataset.focus = placeOf(room);
            }
        }
    };
}
