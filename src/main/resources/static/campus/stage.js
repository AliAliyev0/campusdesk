/*
 * The campus as a screen: the pages say what every window, sign and column should show, and the stage moves there.
 * Times are minutes after midnight, rooms are floors from top (0) to bottom (2).
 */
import {
    T, S, G, U, XL, XR, cam, canvas, cl, clockTo, cx, cy, finish, glow, hours, io, mirror, mix, nameRooms, night, out,
    render, resize, setCell, setFrame, setHour, setOwn, sitAt, ss, view
} from './scene.js';
import { plaza } from './plaza.js';

export const OPENING = 8 * 60;
export const CLOSING = 22 * 60;
export const FLOORS = G.ny;
const SLOTS = G.nx;

/** Where the camera stands and what it looks at. */
export const POSES = {
    gate: [12.5, 8.6, 53, -0.6, 2.7, 6],
    front: [0, 5.3, 38.2, 0, 4.85, 0],
    list: [-13.5, 7, 60, -14.4, 3.3, 0],
    signIn: [-12.2, 5.6, 55, -13, 4.5, 0],
    square: [0, 12.2, 39.6, 0, 3, 4],
    usage: [0, 13.6, 42.5, 0, 3.05, 4],
    tower: [-9.1, 11.5, 4.2, -9.3, 10.65, -9.6]
};
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

const slotOf = minute => (minute - OPENING) / 30;
const FREE_DAY = new T.Color(1.3, 0.78, 0.36);
const FREE_NIGHT = new T.Color(1.5, 0.8, 0.31);
const USED = new T.Color(2.3, 0.42, 0.1);

/** Moves a value towards its goal and stops exactly there. */
function near(value, goal, speed) {
    const next = still ? goal : goal + (value - goal) * Math.exp(-speed);
    return Math.abs(next - goal) < 0.002 ? goal : next;
}

/* ---- things that appear on the building and the square ---- */
const material = (color, glowing = color, strength = 0.1, roughness = 0.75) =>
    new T.MeshStandardMaterial({ color, roughness, emissive: glowing, emissiveIntensity: strength });
const cube = new T.BoxGeometry(1, 1, 1);
cube.translate(0, 0.5, 0);
function block(mat) {
    const mesh = new T.Mesh(cube, mat);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.dyn = 1;
    S.add(mesh);
    return mesh;
}

/** A cloth that hangs over a floor and says that it is closed. */
function createCloth(room) {
    const width = XR - G.x0 - 0.1,
        height = 1.24,
        sheet = document.createElement('canvas');
    sheet.width = 2048;
    sheet.height = Math.round((2048 * height) / width);
    const texture = new T.CanvasTexture(sheet);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 16;
    const shape = new T.PlaneGeometry(width, height, 60, 6);
    shape.translate(0, -height / 2, 0);
    const p = shape.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.035 * Math.sin(p.getX(i) * 1.7) * (-p.getY(i) / height));
    shape.computeVertexNormals();
    const mesh = new T.Mesh(
        shape,
        new T.MeshStandardMaterial({
            map: texture, roughness: 0.9, side: T.DoubleSide, emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: 0
        })
    );
    mesh.position.set((G.x0 + XR) / 2, G.y0 + (G.ny - 1 - room) * G.py + G.oh - 0.16, 0.12);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.dyn = 1;
    S.add(mesh);
    let written = '';
    const write = (title, reason) => {
        if (written === title + '\n' + reason) return;
        written = title + '\n' + reason;
        const g = sheet.getContext('2d'),
            middle = sheet.height / 2 + 3;
        g.fillStyle = '#B4513A';
        g.fillRect(0, 0, sheet.width, sheet.height);
        g.fillStyle = '#FFF3E4';
        g.textBaseline = 'middle';
        g.textAlign = 'left';
        g.font = '600 74px Instrument Sans';
        g.letterSpacing = '-2px';
        g.fillText(title, 60, middle);
        const room = sheet.width - 180 - g.measureText(title).width;
        g.textAlign = 'right';
        g.font = '400 60px Instrument Sans';
        g.letterSpacing = '-1px';
        let text = reason;
        while (text && g.measureText(text).width > room) text = text.slice(0, -2).trimEnd() + '…';
        g.fillText(text, sheet.width - 60, middle);
        texture.needsUpdate = true;
    };
    write('Closed', '');
    return { mesh, write, goal: 0, value: 0 };
}
const cloths = Array.from({ length: FLOORS }, (_, room) => createCloth(room));

/** The lantern at a window for which the student waits. */
const lantern = new T.Group();
{
    const lamp = material(0xf0602c, 0xf0521f, 0.9, 0.6),
        dark = new T.MeshStandardMaterial({ color: 0x26323a, roughness: 0.6 });
    [
        [new T.CylinderGeometry(0.17, 0.2, 0.42, 8), lamp, 0],
        [new T.ConeGeometry(0.25, 0.16, 8), dark, 0.29],
        [new T.CylinderGeometry(0.21, 0.21, 0.05, 8), dark, -0.23],
        [new T.BoxGeometry(0.03, 0.4, 0.03), dark, 0.55]
    ].forEach(([shape, mat, y]) => {
        const part = new T.Mesh(shape, mat);
        part.position.y = y;
        part.castShadow = true;
        lantern.add(part);
    });
    lantern.userData.dyn = 1;
    S.add(lantern);
}
const lanternState = { goal: 0, value: 0 };

/** The part of the check-in time that is left, on the dial of the tower. */
const dial = new T.Mesh(new T.CircleGeometry(0.95, 48, 0, Math.PI), material(0xf0602c, 0xf0521f, 0.25, 0.7));
dial.position.set(-10.2, 11.1, -9.622);
dial.userData.dyn = 1;
S.add(dial);
let dialLeft = 0,
    dialDrawn = -1;

/** One block on the square for each week of a weekly booking. */
const WEEK_FREE = new T.Color(0xffd08a),
    WEEK_GLOW = new T.Color(0xffb65c),
    WEEK_TAKEN = new T.Color(0x3a4d59),
    WHITE = new T.Color(0xffffff);
const weeks = Array.from({ length: 4 }, () => ({
    mesh: block(material(0xffd08a, 0xffb65c, 0.5, 0.7)), goal: 0, value: 0, own: 0, ownGoal: 0, taken: false, x: 0
}));
const WEEK_HEIGHT = 2.5;

/** The columns of the usage page: how much of the time is booked. */
const COLUMN_HEIGHT = 2.8,
    COLUMN_Z = 9.7,
    booked = material(0xd9603a),
    strong = material(0xf0521f),
    unused = material(0x3a4d59);
const columns = Array.from({ length: 14 }, (_, i) => ({
    lower: block(booked), upper: block(unused), rise: 0, x: (i - 6.5) * 1.24, width: 0.78, share: 0,
    goal: { rise: 0, x: (i - 6.5) * 1.24, width: 0.78, share: 0, strong: false }
}));

/* ---- windows ---- */
const window0 = () => ({ light: 0, closed: 1, used: 0, from: 0, to: 1 });
const windows = Array.from({ length: FLOORS * SLOTS }, () => ({ now: window0(), goal: window0(), wait: 0 }));
const ownNow = new Float32Array(FLOORS * SLOTS * 2),
    ownGoal = new Float32Array(FLOORS * SLOTS * 2);
const tint = new T.Color(),
    free = new T.Color();

/**
 * Says what the windows show. The function gets the floor and the number of the window and returns
 * { light, closed, used, from, to }, where missing values keep their default.
 */
export function showWindows(describe, { stagger = 0.02 } = {}) {
    windows.forEach((item, i) => {
        const goal = { ...window0(), closed: 0, ...describe(Math.floor(i / SLOTS), i % SLOTS) };
        if (Object.keys(goal).some(key => goal[key] !== item.goal[key])) {
            item.goal = goal;
            item.wait = still ? 0 : (i % SLOTS) * stagger + Math.floor(i / SLOTS) * 0.05;
        }
    });
    wake();
}

/** Lights the student's own quarters white: a list of [room, from, to] in minutes. */
export function showOwn(list) {
    ownGoal.fill(0);
    list.forEach(([room, from, to]) => {
        for (let q = Math.floor((from - OPENING) / 15); q < Math.ceil((to - OPENING) / 15); q++)
            if (q >= 0 && q < SLOTS * 2) ownGoal[room * SLOTS * 2 + q] = 1;
    });
    wake();
}

/* ---- the frame around the chosen time ---- */
const frame = { x: 0, y: 0, w: 1, z: 0, goal: null, color: new T.Color(1, 1, 1), warn: 0, warnGoal: 0 };
/** Puts the frame around a time of a room, or takes it away. */
export function select(room, from, to, { waiting = false } = {}) {
    if (room === null || room === undefined) {
        frame.goal = null;
    } else {
        const a = G.x0 + slotOf(from) * G.px,
            b = G.x0 + slotOf(to) * G.px;
        frame.goal = [(a + b) / 2, cy(G.ny - 1 - room), Math.max(b - a - 0.13, 0.2)];
        frame.warnGoal = waiting ? 1 : 0;
        if (frame.z < 0.01) {
            [frame.x, frame.y, frame.w] = frame.goal;
            frame.warn = frame.warnGoal;
        }
        lantern.position.x = frame.goal[0];
        lantern.position.y = frame.goal[1] - 0.1;
    }
    lanternState.goal = waiting && frame.goal ? 1 : 0;
    wake();
}

/** Hangs a cloth over a closed floor, or takes it down when there is no title. */
export function showClosed(room, title, reason = '') {
    if (title) cloths[room].write(title, reason);
    cloths[room].goal = title ? 1 : 0;
    wake();
}

/** The part of the check-in time that is left, from 0 to 1. */
export function showCheckIn(left) {
    dialLeft = cl(left);
    wake();
}

/** Blocks for the weeks of a weekly booking: a list of { taken, own }, or an empty list. */
export function showWeeks(list) {
    weeks.forEach((week, i) => {
        const entry = list[i];
        week.goal = entry ? 1 : 0;
        if (entry) {
            week.taken = entry.taken;
            week.ownGoal = entry.own ? 1 : 0;
            week.x = (i - (list.length - 1) / 2) * 3.7;
        }
    });
    wake();
}
export const weekTop = i => point(weeks[i].x, 0.1 + WEEK_HEIGHT, COLUMN_Z);
export const weekMiddle = i => point(weeks[i].x, 0.1 + WEEK_HEIGHT / 2, COLUMN_Z + 0.36);

/**
 * Columns with { share, strong }: 14 hours, 7 days, or none. The times above the windows are hidden meanwhile, or as long
 * as the windows do not stand for times.
 */
export function showColumns(list, { times = !list.length } = {}) {
    const days = list.length === 7;
    columns.forEach((column, i) => {
        const entry = list[i];
        column.goal = {
            rise: entry ? 1 : 0,
            x: days && entry ? ((cx(i * 4) + cx(i * 4 + 3)) / 2) * 0.787 : (i - 6.5) * 1.24,
            width: days ? 1.35 : entry?.wide ? 0.92 : 0.78,
            share: entry ? cl(entry.share) : 0,
            strong: Boolean(entry?.strong)
        };
    });
    hourSign.goal = times ? 1 : 0;
    wake();
}
const hourSign = { goal: 1, value: 1 };
export const columnTop = i => point(columns[i].x, 0.1 + COLUMN_HEIGHT * columns[i].rise, COLUMN_Z);
export const columnFoot = i => point(columns[i].x, 0.1, COLUMN_Z + 0.42);

export { nameRooms };

/* ---- light and clock ---- */
let hour = 10,
    hourGoal = 10,
    campusMinute = () => 600;
/** The light outside follows the chosen time. */
export function light(minute, atOnce = false) {
    hourGoal = minute / 60;
    if (atOnce) hour = hourGoal;
    wake();
}
/** The clock on the tower shows the time that the function returns. */
export function clock(minute) {
    campusMinute = minute;
    wake();
}

/* ---- camera ---- */
const pose = [...POSES.front];
let trip = null;
const P = new T.Vector3(),
    L = new T.Vector3();
let calm = 0;
/** Moves the camera along a path. The function gets the progress from 0 to 1 and the seconds since the start. */
function travel(seconds, path) {
    trip?.done(false);
    return new Promise(done => {
        trip = { path, seconds: still ? 0 : seconds, since: 0, done };
        wake();
    });
}
let standing = 'front';
/** Whether the camera looks down, so that trees and not the sky are behind the header. */
export const looksDown = () => standing === 'square' || standing === 'usage';
/** Moves the camera to a place. Resolves with false when another trip has replaced this one. */
export function flyTo(name, seconds = 1.6) {
    if (standing === name) return Promise.resolve(true);
    standing = name;
    // Another view can be opened in the middle of a visit to a room.
    visit.warmth = visit.glow = 0;
    const start = [...pose],
        end = POSES[name];
    return travel(seconds, u => pose.forEach((_, i) => (pose[i] = mix(start[i], end[i], io(u)))));
}
/** Stands at a place at once. */
export function standAt(name) {
    trip?.done(false);
    trip = null;
    standing = name;
    visit.warmth = visit.glow = 0;
    pose.splice(0, 6, ...POSES[name]);
    wake();
}
const curve = points => new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'centripetal');
/** The way from the gate over the square to the building. */
export function enterCampus() {
    if (standing !== 'gate') return flyTo('front');
    standing = 'front';
    const front = POSES.front,
        way = curve([POSES.gate.slice(0, 3), [9.5, 7.2, 48.5], [3.6, 5.9, 43.6], front.slice(0, 3)]),
        look = curve([POSES.gate.slice(3), [-0.6, 3.5, 4], [-0.2, 4.5, 1], front.slice(3)]);
    return travel(3.1, u => {
        way.getPoint(io(u), P).toArray(pose, 0);
        look.getPoint(io(u), L).toArray(pose, 3);
    });
}

/* the student's own window: into the room, and back to the square */
const visit = { warmth: 0, glow: 0, sits: 0, x: 0, y: 0 };
export const warmth = () => visit.warmth;
function inside(g) {
    const back = out(g / 0.9),
        f = io((g - 0.55) / 1.5),
        aside = visit.x / 9.7;
    P.set(visit.x, visit.y - 0.02 * (1 - f), mix(mix(-2.2, -2.75, back), 2.4, f) + Math.min(Math.max(0, g - 1.6) * 0.1, 1.2));
    L.set(P.x + mix(1.2, -3.4, ss(g / 2.2)) * aside, P.y + mix(-0.1, -0.9, f) - (visit.y - cy(1)) * f, P.z + 30);
    P.toArray(pose, 0);
    L.toArray(pose, 3);
}
/** Flies through the window of a booking and looks out from the inside. */
export async function visitRoom(room, from, to) {
    const slot = Math.min(SLOTS - 1, Math.round(slotOf((from + to) / 2)));
    visit.x = cx(slot);
    visit.y = cy(G.ny - 1 - room);
    standing = 'room';
    const start = [...pose];
    const arrived = await travel(1.75, u => {
        const k = Math.pow(u, 2.1),
            m = ss(u / 0.62);
        pose[0] = mix(start[0], visit.x, ss(k * 1.15));
        pose[1] = mix(start[1], visit.y, ss(k * 1.2));
        pose[2] = mix(start[2], 0.2, k);
        pose[3] = mix(start[3], visit.x, m);
        pose[4] = mix(start[4], visit.y, m);
        pose[5] = mix(start[5], -2, m);
        visit.warmth = ss((5.2 - pose[2]) / 3);
    });
    if (!arrived) return false;
    visit.glow = 1;
    windows.slice(room * SLOTS, (room + 1) * SLOTS).forEach((item, i) => {
        item.now = { ...item.now, closed: 1, from: 0, to: 1 };
        item.wait = 0.1 + Math.abs(i - slot) * 0.05;
    });
    sitAt(room, slot, 0);
    travel(20, (u, seconds) => {
        const since = still ? 3 : seconds;
        inside(since);
        visit.warmth = 1 - ss(since / 0.55);
    });
    return true;
}
/** From the room back to the place in front of the building. */
export function leaveRoom(room, from) {
    visit.warmth = 0;
    sitAt(room, Math.min(SLOTS - 1, Math.floor(slotOf(from))), 1);
    standing = 'front';
    const [x, y, z, lx, , lz] = pose,
        start = (Math.atan2(lx - x, lz - z) * 180) / Math.PI,
        end = start > 0 ? 180 : -180,
        front = POSES.front;
    return travel(3.3, u => {
        const k = ss(io(u * 0.94 + 0.03)),
            o = u >= 1 ? 1 : k,
            a = (mix(start, end, u >= 1 ? 1 : ss((u - 0.04) / 0.94)) * Math.PI) / 180;
        pose[0] = mix(x, front[0], Math.pow(o, 1.1));
        pose[1] = mix(y, front[1], o);
        pose[2] = mix(z, front[2], Math.pow(o, 0.8));
        pose[3] = pose[0] + Math.sin(a) * front[2];
        pose[4] = pose[1] + mix(-1.2, front[4] - front[1], o);
        pose[5] = pose[2] + Math.cos(a) * front[2];
        visit.glow = 1 - ss((u - 0.42) / 0.33);
    });
}
/** The student gets up when the window is no longer shown. */
export const leaveDesk = () => sitAt(0, 0, 0);

/* ---- where things are on the screen, and what is under the pointer ---- */
const v = new T.Vector3();
export function point(x, y, z) {
    v.set(x, y, z).project(cam);
    return [((v.x + 1) / 2) * view.width, ((1 - v.y) / 2) * view.height];
}
/** The top of a time on the building, for a sign above it. */
export const timeTop = (room, from, to) =>
    point(G.x0 + slotOf((from + to) / 2) * G.px, cy(G.ny - 1 - room) + G.oh / 2 + 0.1, 0.65);
export const slotTop = (room, slot) => point(G.x0 + slot * G.px, cy(G.ny - 1 - room) + G.oh / 2 + 0.12, 0.1);
const ray = new T.Raycaster(),
    pointer = new T.Vector2(),
    wall = new T.Plane(new T.Vector3(0, 0, 1), 0),
    hitPoint = new T.Vector3();
function onPlane(clientX, clientY, z) {
    pointer.set((clientX / view.width) * 2 - 1, 1 - (clientY / view.height) * 2);
    ray.setFromCamera(pointer, cam);
    wall.constant = -z;
    return ray.ray.intersectPlane(wall, hitPoint);
}
/** What is at a point of the screen: { column }, { room, minute }, { room } for its name, or null. */
export function hit(clientX, clientY) {
    if (columns[0].goal.rise) {
        const p = onPlane(clientX, clientY, COLUMN_Z + 0.39);
        const column = p && p.y > 0 && p.y < COLUMN_HEIGHT + 0.5
            ? columns.findIndex(c => c.goal.rise && Math.abs(c.x - p.x) < c.width / 2 + 0.15) : -1;
        if (column >= 0) return { column };
    }
    const p = onPlane(clientX, clientY, 0);
    if (!p) return null;
    const row = Math.floor((p.y - G.y0 + 0.2) / G.py);
    if (row < 0 || row >= G.ny || p.y - G.y0 - row * G.py > G.oh + 0.2) return null;
    const room = G.ny - 1 - row;
    if (p.x >= G.x0 && p.x < XR) return { room, minute: OPENING + ((p.x - G.x0) / G.px) * 30 };
    return p.x > XL && p.x < G.x0 ? { room } : null;
}
/** The minute under the pointer, also when it is beside the building: for dragging. */
export function minuteAt(clientX, clientY) {
    const p = onPlane(clientX, clientY, 0);
    return p && OPENING + ((p.x - G.x0) / G.px) * 30;
}

/* ---- drawing ---- */
const listeners = [];
/** Calls a function after every picture, for signs that stand at a place of the campus. */
export const onPicture = listener => listeners.push(listener);
let last = 0,
    time = 2,
    awake = true,
    turn = 0;
function wake() {
    awake = true;
}

function update(dt) {
    let moving = false;
    const go = (value, goal, speed) => {
        const next = near(value, goal, speed * dt);
        moving ||= next !== goal;
        return next;
    };
    hour = go(hour, hourGoal, 2.6);
    setHour(hour);
    clockTo(campusMinute() / 60);
    glow(visit.glow);
    U.uMist.value *= 0.2;
    mirror.amount.value = mix(0.38, 1, ss(night * 3));
    free.copy(FREE_DAY).lerp(FREE_NIGHT, ss(night * 1.6));

    windows.forEach((item, i) => {
        const { now, goal } = item;
        if (item.wait > 0) {
            item.wait -= dt;
            moving = true;
        } else {
            now.light = go(now.light, goal.light, 7);
            now.closed = go(now.closed, goal.closed, 6);
            now.used = go(now.used, goal.used, 7);
            if (goal.closed > 0 || now.closed === 0) {
                now.from = goal.from;
                now.to = goal.to;
            }
        }
        setCell(Math.floor(i / SLOTS), i % SLOTS, tint.copy(free).lerp(USED, now.used), Math.pow(now.light, 1.4),
            now.closed, now.from, now.to);
    });
    ownNow.forEach((value, i) => {
        if (value !== ownGoal[i]) {
            ownNow[i] = go(value, ownGoal[i], 8);
            setOwn(Math.floor(i / SLOTS / 2), i % (SLOTS * 2), ownNow[i]);
        }
    });

    frame.z = go(frame.z, frame.goal ? 0.4 : 0, 10);
    if (frame.goal) {
        frame.x = go(frame.x, frame.goal[0], 13);
        frame.y = go(frame.y, frame.goal[1], 13);
        frame.w = go(frame.w, frame.goal[2], 13);
        frame.warn = go(frame.warn, frame.warnGoal, 8);
    }
    frame.color.setRGB(1, mix(1, 0.42, frame.warn), mix(1, 0.16, frame.warn)).multiplyScalar(mix(1, 0.8, night));
    setFrame(frame.x, frame.y, frame.w, G.oh + 0.12, frame.z, frame.color);

    cloths.forEach(cloth => {
        cloth.value = go(cloth.value, cloth.goal, 5);
        cloth.mesh.visible = cloth.value > 0.005;
        cloth.mesh.scale.y = Math.max(0.01, cloth.value);
        cloth.mesh.material.emissiveIntensity = 0.55 * ss(night * 1.3);
    });

    lanternState.value = go(lanternState.value, lanternState.goal, 6);
    lantern.visible = lanternState.value > 0.01;
    lantern.scale.setScalar(Math.max(0.01, lanternState.value * 1.25));
    lantern.position.z = 0.62;
    lantern.rotation.z = still ? 0 : Math.sin(time * 2.1) * 0.06;

    dial.visible = dialLeft > 0.003;
    if (dial.visible && Math.abs(dialLeft - dialDrawn) > 0.002) {
        dialDrawn = dialLeft;
        dial.geometry.dispose();
        dial.geometry = new T.CircleGeometry(0.95, 48, 0, Math.PI * dialLeft);
    }

    weeks.forEach(week => {
        week.value = go(week.value, week.goal, 4);
        week.own = go(week.own, week.ownGoal, 6);
        week.mesh.visible = week.value > 0.004;
        week.mesh.position.set(week.x, 0.1, COLUMN_Z);
        week.mesh.scale.set(2.3, Math.max(0.01, WEEK_HEIGHT * week.value), 0.7);
        const { color, emissive } = week.mesh.material;
        color.copy(week.taken ? WEEK_TAKEN : WEEK_FREE).lerp(WHITE, week.taken ? 0 : week.own);
        emissive.copy(week.taken ? WEEK_TAKEN : WEEK_GLOW).lerp(WHITE, week.taken ? 0 : week.own);
        week.mesh.material.emissiveIntensity = mix(0.5, 0.75, week.own);
    });

    columns.forEach(column => {
        const { goal, lower, upper } = column;
        column.rise = go(column.rise, goal.rise, 4);
        if (column.rise < 0.01) column.x = goal.x;
        column.x = go(column.x, goal.x, 5);
        column.width = go(column.width, goal.width, 6);
        column.share = go(column.share, goal.share, 5);
        const full = COLUMN_HEIGHT * column.rise;
        lower.visible = column.rise > 0.004 && column.share > 0.004;
        upper.visible = column.rise > 0.004 && column.share < 0.996;
        lower.material = goal.strong ? strong : booked;
        lower.position.set(column.x, 0.1, COLUMN_Z);
        lower.scale.set(column.width, Math.max(0.001, full * column.share), 0.78);
        upper.position.set(column.x, 0.1 + full * column.share, COLUMN_Z);
        upper.scale.set(column.width, Math.max(0.001, full * (1 - column.share)), 0.78);
    });
    const evening = ss(night * 1.5);
    booked.emissiveIntensity = 0.28 * evening;
    strong.emissiveIntensity = 0.62 * evening;
    unused.emissiveIntensity = 0.1 * evening;
    hourSign.value = go(hourSign.value, hourSign.goal, 6);
    hours.forEach(sign => (sign.material.opacity = hourSign.value));

    if (trip) {
        const { path, seconds, done } = trip;
        trip.since += dt;
        const u = seconds ? cl(trip.since / seconds) : 1;
        path(u, trip.since);
        moving = true;
        if (u >= 1) {
            trip = null;
            done(true);
        }
    }
    calm = near(calm, trip || standing === 'room' || still ? 0 : 1, dt * 1.2);
    const sway = Math.sin(time * 0.35) * 0.1 * calm;
    cam.position.set(pose[0] + sway, pose[1], pose[2]);
    cam.lookAt(pose[3], pose[4], pose[5]);
    cam.updateMatrixWorld();
    return moving;
}

/* a slower computer gets a softer picture instead of a jumping one */
const samples = [];
let slow = () => {};
/** Calls a function once when even the softest picture is too slow. */
export const onSlow = listener => (slow = listener);
function measure(dt) {
    if (document.hidden || dt > 0.5) return;
    samples.push(dt);
    if (samples.length < 45) return;
    const typical = samples.splice(0).sort((a, b) => a - b)[22];
    if (typical > 0.043 && view.sharpness > 0.6) {
        fit(Math.max(0.6, view.sharpness * 0.85));
    } else if (typical > 0.1) {
        slow();
        slow = () => {};
    }
}
function fit(sharpness) {
    resize(innerWidth, innerHeight, sharpness);
    wake();
}
const best = () => Math.min(devicePixelRatio, Math.sqrt(2.3e6 / (innerWidth * innerHeight)));

function loop(now) {
    requestAnimationFrame(loop);
    const dt = (now - last) / 1000;
    // Without anything that moves on purpose, 30 pictures per second are enough for the people on the square.
    if (!awake && (still || dt < 0.028)) return;
    last = now;
    measure(dt);
    const step = Math.min(dt, 0.1);
    if (!still) time += step;
    awake = update(step);
    turn += 1;
    render(time, awake || still || turn % 2 === 0);
    listeners.forEach(listener => listener(night));
}

/** Puts the campus behind the page and starts it. */
export function start(place) {
    canvas.setAttribute('aria-hidden', 'true');
    place.append(canvas);
    plaza();
    finish();
    fit(best());
    let resized;
    addEventListener('resize', () => {
        clearTimeout(resized);
        resized = setTimeout(() => fit(best()), 80);
    });
    // Everything that can appear later is drawn once now, so that it appears without a delay.
    update(0);
    const hidden = [...cloths.map(c => c.mesh), lantern, dial, ...weeks.map(w => w.mesh),
        ...columns.flatMap(c => [c.lower, c.upper])];
    hidden.forEach(mesh => (mesh.visible = true));
    columns[0].lower.material = strong;
    render(time);
    update(0);
    last = performance.now();
    requestAnimationFrame(loop);
}
