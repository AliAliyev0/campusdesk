import { button, element } from '/common.js';

/** The rooms that are drawn in the picture, from left to right, with what the picture shows in them. */
const PLACES = [
    { name: 'Computer Lab', file: 'lab', details: '12 computers and a board' },
    { name: 'Study Room A', file: 'study-a', details: 'Table for 6 and a whiteboard' },
    { name: 'Study Room B', file: 'study-b', details: '4 single desks' }
];
const LAYERS = ['lit', 'closed'];

/** Position of a room in the picture, or -1 when the picture does not show it. */
export function placeOf(room) {
    return PLACES.findIndex(place => place.name === room.name);
}

export function detailsOf(room) {
    return PLACES[placeOf(room)]?.details ?? '';
}

export function byPlace(first, second) {
    const order = room => placeOf(room) < 0 ? PLACES.length : placeOf(room);
    return order(first) - order(second) || first.name.localeCompare(second.name);
}

/** One picture of the building: every room dark and open, plus a light layer and a roof layer per room. */
function createPicture(prefix, className) {
    const image = (name, layer = '') => {
        const node = element('img', layer);
        node.src = '/scene/' + prefix + name + '.webp';
        node.alt = '';
        node.width = 2560;
        node.height = 1252;
        return node;
    };
    const picture = element('div', 'picture ' + className);
    const layers = PLACES.map(({ file }, place) => Object.fromEntries(LAYERS.map(layer => {
        const node = image(file + '-' + layer, layer);
        node.style.setProperty('--place', place);
        return [layer, node];
    })));
    picture.append(image('base'), ...layers.flatMap(Object.values));
    return { picture, layers };
}

/**
 * Puts the building into the stage. With onPick, a room can be chosen in the picture, the view can move
 * closer to a room, and the light outside can follow the time of day.
 */
export function createScene(stage, onPick) {
    const pictures = [createPicture('', 'evening')];
    if (onPick) {
        pictures.push(createPicture('day-', 'day'));
    }
    const scene = element('div', 'scene');
    scene.append(...pictures.map(({ picture }) => picture));
    const view = element('div', 'view');
    view.setAttribute('aria-hidden', 'true');
    view.append(scene);
    stage.prepend(view);

    const zoomOut = () => {
        stage.classList.remove('zoomed');
        overview.hidden = true;
    };
    const overview = button('All rooms', () => {
        zoomOut();
        stage.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
    }, { className: 'overview' });
    overview.hidden = true;

    if (onPick) {
        view.addEventListener('click', zoomOut);
        scene.append(...PLACES.map((_, place) => {
            const area = element('div', 'scene-room');
            area.dataset.place = place;
            area.addEventListener('click', event => {
                event.stopPropagation();
                onPick(place);
            });
            return area;
        }));
        stage.append(overview);
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape') {
                zoomOut();
            }
        });
    }

    return {
        /** Shows a room as 'lit', 'closed' or 'dark'. */
        show(room, state) {
            pictures.forEach(({ layers }) => LAYERS.forEach(name =>
                layers[placeOf(room)]?.[name].classList.toggle('visible', name === state)));
        },
        /** Marks the chosen room. On a narrow screen the picture is wider than the page and moves to it. */
        focus(room) {
            if (placeOf(room) >= 0) {
                stage.dataset.focus = placeOf(room);
            } else {
                zoomOut();
            }
        },
        /** Moves closer to the chosen room, or back when the view is already there. */
        zoom(room) {
            if (placeOf(room) < 0 || (stage.classList.contains('zoomed')
                && Number(stage.dataset.focus) === placeOf(room))) {
                zoomOut();
            } else {
                stage.classList.add('zoomed');
                overview.hidden = false;
            }
        },
        /** Sets how much daylight there is, from 0 (evening) to 1 (day). */
        daylight(amount) {
            document.documentElement.style.setProperty('--day', amount);
        }
    };
}
