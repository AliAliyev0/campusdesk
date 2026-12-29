/* Small helpers for the page in front of the campus. */
const find = id => document.getElementById(id);

/**
 * Creates an element from a selector such as "button.solid". Properties that start with "on" are listeners, "key" keeps
 * the keyboard focus when an area is drawn again, and all others are attributes.
 */
export function h(selector, properties = {}, ...children) {
    const [tag, ...classes] = selector.split('.');
    const node = document.createElement(tag || 'div');
    node.className = classes.join(' ');
    if (tag === 'button') {
        node.type = 'button';
    }
    Object.entries(properties).forEach(([name, value]) => {
        if (value === undefined || value === null || value === false) {
            return;
        }
        if (name.startsWith('on')) {
            node.addEventListener(name.slice(2), value);
        } else if (name === 'key') {
            node.dataset.key = value;
        } else if (name === 'value' || name === 'checked' || name === 'disabled') {
            node[name] = value;
        } else {
            node.setAttribute(name, value === true ? '' : value);
        }
    });
    node.append(...children.flat().filter(child => child !== null && child !== undefined && child !== false));
    return node;
}

/** Fills an area. The first drawing of a new view comes in softly; the focus stays where it was. */
export function draw(area, view, ...children) {
    const key = area.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    const scrolled = area.querySelector('.list')?.scrollTop ?? 0;
    const fresh = area.dataset.view !== view;
    area.dataset.view = view;
    area.replaceChildren(...children.flat().filter(Boolean));
    area.classList.toggle('fresh', fresh);
    if (!fresh) {
        const list = area.querySelector('.list');
        if (list) {
            list.scrollTop = scrolled;
        }
    }
    if (key) {
        area.querySelector('[data-key="' + CSS.escape(key) + '"]')?.focus({ preventScroll: true });
    }
    area.hidden = !area.childNodes.length;
}

export const dock = find('dock');
export const side = find('side');
export const top = find('top');

/** Empties an area. */
export function clear(...areas) {
    areas.forEach(area => draw(area, ''));
}

/** Darkens the campus behind a list on the left or behind the texts at the bottom. */
export function shade(where) {
    document.body.dataset.shade = where;
}

/** Says a result to screen readers. */
export function tell(text) {
    find('live').textContent = '';
    setTimeout(() => (find('live').textContent = text), 60);
}

/** A choice of a few values. */
export function choices(label, values, current, choose, className = '') {
    return h('div.choices' + (className && '.' + className), { role: 'group', 'aria-label': label },
        values.map(([value, text, long]) => h('button.choice', {
            key: label + value, 'aria-pressed': String(value === current), 'aria-label': long, onclick: () => choose(value)
        }, text)));
}

/** The headline and details at the bottom of the screen, with buttons on the right. */
export function statement(title, text, ...actions) {
    return [h('div.statement', {}, h('h2', { tabindex: -1 }, title), text && h('p', {}, text)),
        h('div.actions', {}, actions)];
}

/* ---- signs that stand at a place of the campus ---- */
const signs = new Map();
/** A sign with a text at a place that is asked for with every picture. Without a text it is taken away. */
export function sign(id, text, place, className = '') {
    let entry = signs.get(id);
    if (!text) {
        entry?.node.remove();
        signs.delete(id);
        return;
    }
    if (!entry) {
        entry = { node: h('div.sign') };
        signs.set(id, entry);
        find('signs').append(entry.node);
    }
    if (entry.text !== text) {
        entry.text = text;
        entry.node.replaceChildren(...[text].flat());
    }
    entry.node.className = 'sign ' + className;
    entry.place = place;
}
export function clearSigns(prefix = '') {
    [...signs.keys()].filter(id => id.startsWith(prefix)).forEach(id => sign(id));
}
export function placeSigns() {
    signs.forEach(({ node, place }) => {
        const [x, y] = place();
        node.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    });
}
