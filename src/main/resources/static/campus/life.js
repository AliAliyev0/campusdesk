import * as T from 'three';
let sd = 77;
const rnd = () => {
        sd = (sd * 16807) % 2147483647;
        return sd / 2147483647;
    },
    rr = (a, b) => a + (b - a) * rnd(),
    cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
    ss = x => {
        x = cl(x);
        return x * x * (3 - 2 * x);
    },
    V = (x, y, z) => new T.Vector3(x, y, z);
const M = (c, r = 0.85, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const add = (p, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz);
    o.castShadow = o.receiveShadow = true;
    p.add(o);
    return o;
};
const cap = (r, l) => new T.CapsuleGeometry(r, l, 6, 14),
    bx = (a, b, c) => new T.BoxGeometry(a, b, c);
const tube = (p, a, b, r, m, n = 8) => {
    const d = b.clone().sub(a),
        o = add(p, new T.CylinderGeometry(r, r, d.length(), n), m);
    o.position.copy(a).addScaledVector(d, 0.5);
    o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    return o;
};
const wood = M(0x8a6238, 0.75),
    iron = M(0x20282b, 0.5, 0.5),
    paper = M(0xf1ece2, 0.9),
    shoe = M(0x25211e, 0.8);
/* ---- people, real proportions, 1.7 m ---- */
export function person({ shirt, pants, hair, skin, bag, long, book, h = 1 }) {
    const g = new T.Group(),
        b = new T.Group();
    g.add(b);
    const mS = M(shirt, 0.95),
        mP = M(pants, 0.95),
        mH = M(hair, 0.7),
        mK = M(skin, 0.7);
    const tor = new T.Group();
    tor.position.y = 0.9;
    b.add(tor);
    const t = add(
        tor,
        new T.LatheGeometry(
            [
                [0, -0.04],
                [0.13, -0.03],
                [0.15, 0.05],
                [0.135, 0.2],
                [0.165, 0.4],
                [0.17, 0.48],
                [0.11, 0.55],
                [0.05, 0.585],
                [0, 0.59]
            ].map(a => new T.Vector2(...a)),
            18
        ),
        mS
    );
    t.scale.z = 0.66;
    add(tor, new T.CylinderGeometry(0.045, 0.05, 0.12, 10), mK, 0, 0.6, 0);
    const hd = new T.Group();
    hd.position.y = 0.76;
    tor.add(hd);
    const s = add(hd, new T.SphereGeometry(0.1, 18, 14), mK);
    s.scale.set(0.86, 1.18, 0.98);
    const ha = add(hd, new T.SphereGeometry(0.108, 18, 12, 0, 6.3, 0, 1.75), mH, 0, 0.018, -0.014, -0.32);
    ha.scale.set(0.93, 1.16, 1.04);
    if (long) {
        const l = add(hd, cap(0.075, 0.15), mH, 0, -0.1, -0.065);
        l.scale.set(1.1, 1, 0.55);
    }
    if (bag) {
        const k = add(tor, cap(0.12, 0.17), M(bag, 0.9), 0, 0.32, -0.17);
        k.scale.set(1.05, 1, 0.62);
    }
    const limb = (p, x, y, r1, r2, l1, l2, m1, m2, ft) => {
        const a = new T.Group();
        a.position.set(x, y, 0);
        p.add(a);
        add(a, cap(r1, l1 - r1), m1, 0, -l1 / 2, 0);
        const c = new T.Group();
        c.position.y = -l1;
        a.add(c);
        add(c, cap(r2, l2 - r2), m2, 0, -l2 / 2, 0);
        if (ft) add(c, cap(0.042, 0.13), shoe, 0, -l2 - 0.005, 0.05, 1.57);
        else add(c, new T.SphereGeometry(0.04, 8, 8), mK, 0, -l2 - 0.02, 0);
        return [a, c];
    };
    const L = [-1, 1].map(q => limb(b, q * 0.082, 0.88, 0.07, 0.052, 0.42, 0.42, mP, mP, 1)),
        A = [-1, 1].map(q => limb(tor, q * 0.19, 0.47, 0.047, 0.038, 0.27, 0.25, mS, mS, 0));
    A.forEach((a, i) => (a[0].rotation.z = (i ? 1 : -1) * 0.09));
    if (book) {
        const k = new T.Group();
        k.position.set(0, 0.2, 0.36);
        k.rotation.x = -0.85;
        tor.add(k);
        add(k, bx(0.15, 0.012, 0.2), paper, -0.074, 0, 0, 0, 0, 0.12);
        add(k, bx(0.15, 0.012, 0.2), paper, 0.074, 0, 0, 0, 0, -0.12);
    }
    g.scale.setScalar(h);
    g.traverse(o => (o.frustumCulled = false));
    g.walk = p => {
        const k = Math.sin(p);
        [0, 1].forEach(i => {
            const q = i ? -1 : 1;
            L[i][0].rotation.x = -q * k * 0.46;
            L[i][1].rotation.x = 0.08 + 0.75 * Math.max(0, Math.cos(p + (i ? Math.PI : 0))) ** 1.5;
            A[i][0].rotation.x = q * k * 0.36;
            A[i][1].rotation.x = -0.28 - 0.12 * q * k;
        });
        b.position.y = -0.02 + 0.022 * Math.abs(Math.cos(p));
        tor.rotation.y = k * 0.06;
        tor.rotation.x = 0.04;
    };
    g.sit = (ar = 0.75, lean = 0.16) => {
        b.position.y = -0.46;
        L.forEach((l, i) => {
            l[0].rotation.set(-1.5, (i ? 1 : -1) * -0.06, 0);
            l[1].rotation.x = 1.42;
        });
        tor.rotation.x = lean;
        A.forEach((a, i) => {
            a[0].rotation.set(-ar, 0, (i ? -1 : 1) * 0.1);
            a[1].rotation.set(-0.95, 0, (i ? -1 : 1) * 0.3);
        });
        hd.rotation.x = 0.28;
        return g;
    };
    g.lawn = () => {
        g.sit(0.35, -0.12);
        b.position.y = -0.8;
        L.forEach((l, i) => {
            l[0].rotation.set(-1.45 - 0.5 * i, (i ? -1 : 1) * 0.12, 0);
            l[1].rotation.x = 0.1 + 1.2 * i;
        });
        return g;
    };
    g.stand = () => {
        g.walk(0.25);
        A[1][1].rotation.x = -1.9;
        A[1][0].rotation.x = -0.35;
        return g;
    };
    g.arms = A;
    g.tor = tor;
    g.head = hd;
    return g;
}
export function bike(c) {
    const g = new T.Group(),
        m = M(c, 0.4, 0.35),
        bl = M(0x15181a, 0.8),
        R = 0.34;
    [-0.52, 0.52].forEach(x => {
        add(g, new T.TorusGeometry(R, 0.02, 8, 36), bl, x, R, 0);
        add(g, new T.CylinderGeometry(0.03, 0.03, 0.09, 10), iron, x, R, 0, 1.57);
        for (let i = 0; i < 8; i++) {
            const a = (i / 8) * 6.283;
            tube(g, V(x, R, 0), V(x + Math.cos(a) * R, R + Math.sin(a) * R, 0), 0.0035, iron, 4);
        }
    });
    const s = V(-0.14, 0.83, 0),
        k = V(-0.06, 0.3, 0),
        h = V(0.36, 0.86, 0),
        r = V(-0.52, R, 0),
        f = V(0.52, R, 0);
    [
        [s, k],
        [k, h],
        [s, h],
        [r, k],
        [r, s],
        [h, f]
    ].forEach(a => tube(g, ...a, 0.018, m));
    tube(g, s, V(-0.16, 0.94, 0), 0.014, iron);
    add(g, bx(0.24, 0.05, 0.13), bl, -0.17, 0.96, 0);
    tube(g, h, V(0.34, 1.02, 0), 0.014, iron);
    tube(g, V(0.34, 1.02, -0.26), V(0.34, 1.02, 0.26), 0.014, iron);
    add(g, new T.CylinderGeometry(0.09, 0.09, 0.015, 18), iron, -0.06, 0.3, 0.03, 1.57);
    return g;
}
export function bench() {
    const g = new T.Group();
    for (let i = 0; i < 4; i++) add(g, bx(1.9, 0.035, 0.1), wood, 0, 0.45, -0.17 + i * 0.115);
    for (let i = 0; i < 3; i++) add(g, bx(1.9, 0.1, 0.03), wood, 0, 0.6 + i * 0.13, -0.25 - i * 0.025, -0.18);
    [-0.8, 0.8].forEach(x => {
        add(g, bx(0.05, 0.45, 0.05), iron, x, 0.22, 0.16);
        add(g, bx(0.05, 0.92, 0.05), iron, x, 0.46, -0.26, -0.12);
        add(g, bx(0.05, 0.04, 0.46), iron, x, 0.42, -0.04);
    });
    return g;
}
function boat() {
    const g = new T.Group(),
        n = 30,
        m = 14,
        P = [],
        I = [];
    for (let i = 0; i <= n; i++)
        for (let j = 0; j <= m; j++) {
            const u = i / n,
                v = (j / m) * 2 - 1,
                w = 0.72 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.09 + u * 0.91)), 0.62) * (u > 0.97 ? 0.4 : 1),
                sh = 0.16 * Math.pow(2 * u - 1, 2);
            P.push(v * w, 0.02 + 0.44 * Math.pow(Math.abs(v), 2.3) + sh * Math.abs(v) + sh * 0.35, (u - 0.5) * 4.3);
            if (i < n && j < m) {
                const k = i * (m + 1) + j;
                I.push(k, k + 1, k + m + 1, k + m + 1, k + 1, k + m + 2);
            }
        }
    const q = new T.BufferGeometry();
    q.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    q.setIndex(I);
    q.computeVertexNormals();
    const mt = M(0x9a4f2c, 0.55);
    mt.side = T.DoubleSide;
    add(g, q, mt);
    [-1.1, 0.05, 1.15].forEach(z => add(g, bx(1.15, 0.04, 0.26), wood, 0, 0.34, z));
    return g;
}
/* ---- everything around the library ---- */
export function life({ S, gy, U, XL, XE, NOISE, steps }) {
    /* One-time scenes come back after a while: an endless day on campus. */
    const again = (t, period, before = 0) => ((t + before) % period) - before;
    const upd = [],
        lamps = [],
        at = [],
        ground = (x, z) => Math.max(steps(x, z), gy(x, z));
    const SK = [0xe2b08e, 0xb98160, 0x8a5a3c, 0xebc3a4],
        HR = [0x2a1c14, 0x15110f, 0x6b4426, 0x3a2a1e];
    let pi = 0;
    const mk = o => {
        const i = pi++;
        const p = person({ skin: SK[i % 4], hair: HR[(i * 3 + 1) % 4], h: [1, 0.95, 1.03, 0.97][i % 4], ...o });
        S.add(p);
        return p;
    };
    /* walkers: x from a to b along line z, metres per second */
    const walker = (o, x0, z0, x1, z1, t0, sp = 1.15, back) => {
        const p = mk(o);
        p.userData.dyn = 1;
        const d = Math.hypot(x1 - x0, z1 - z0),
            ry = Math.atan2(x1 - x0, z1 - z0);
        upd.push(t => {
            const s = ((back ? t : again(t, 52, 14)) - t0) * sp;
            if (back) {
                const L = 2 * d + 3,
                    q = (((s + back) % L) + L) % L,
                    k = q < d ? q / d : q < d + 1.5 ? 1 : q < 2 * d + 1.5 ? 1 - (q - d - 1.5) / d : 0,
                    tn =
                        q < d
                            ? 0
                            : q < d + 1.5
                              ? ss((q - d) / 1.5)
                              : q < 2 * d + 1.5
                                ? 1
                                : 1 + ss((q - 2 * d - 1.5) / 1.5),
                    x = x0 + (x1 - x0) * k,
                    z = z0 + (z1 - z0) * k;
                p.position.set(x, ground(x, z), z);
                p.rotation.y = ry + Math.PI * tn;
                p.walk(s * 4.3 + pi);
                return;
            }
            const k = s / d,
                x = x0 + (x1 - x0) * k,
                z = z0 + (z1 - z0) * k;
            p.position.set(x, ground(x, z) + 0.0, z);
            p.rotation.y = ry;
            p.walk(s * 4.3 + pi);
            p.visible = k > -0.6 && k < 1.7;
        });
    };
    const e = XE;
    {
        walker({ shirt: 0x2f5a6b, pants: 0x2a2f3a, bag: 0xb5702f, long: 1 }, -15.6, 4.75, 11, 4.75, -3);
        walker({ shirt: 0xb8553a, pants: 0x39424c }, 14.6, 4.55, -12, 4.55, 3.4, 1.05);
        walker({ shirt: 0xe3dacb, pants: 0x4a5a6a, long: 1, bag: 0x33503f }, 15.4, 4.95, -12, 4.95, 3.2, 1.05);
        walker({ shirt: 0x5c6b3c, pants: 0x2b2b30, bag: 0x26333d }, -34, -6, -15, -5.6, -2);
        walker({ shirt: 0xd9a441, pants: 0x31404f, long: 1 }, 34, -6.2, 16, -6.2, 4, 1.1);
        walker({ shirt: 0x7a3b4a, pants: 0x2a3140, bag: 0xc9b48f }, -14.8, 4.6, 14, 4.6, 20.2, 1.1);
        [
            [-9.75, 1.45, { shirt: 0x3e6b5e, pants: 0x33383f, book: 1, long: 1 }],
            [-8.95, 1.45, { shirt: 0xc9c1b2, pants: 0x2f3b4e }]
        ].forEach(([x, z, o], i) => {
            const p = mk(o).sit(0.75, 0.2);
            p.position.set(x, steps(x, z - 0.6), z);
            p.rotation.y = i ? -0.35 : 0.12;
            p.head.userData.dyn = 1;
            upd.push(t => (p.head.rotation.y = (i ? -0.5 : 0.1) + 0.12 * Math.sin(t * 0.7 + i * 2)));
        });
    }
    {
        const C = [
                [0x2f5a6b, 0x2a2f3a],
                [0xb8553a, 0x39424c],
                [0xe3dacb, 0x4a5a6a],
                [0x5c6b3c, 0x2b2b30],
                [0xd9a441, 0x31404f],
                [0x7a3b4a, 0x2a3140],
                [0x3e6b5e, 0x33383f]
            ],
            co = i => ({ shirt: C[i % 7][0], pants: C[i % 7][1], long: i % 2, bag: i % 3 ? 0 : 0x6b4a2e });
        const wk = [
            [-9, 12.6, 6, 11],
            [-8.6, 13.5, 6.4, 11.9],
            [11.6, 14, 13.4, 34],
            [13, 42, -13, 43.2],
            [13.9, 42.6, -12.1, 43.8],
            [-2, 8.6, -15, 8.2],
            [-12.6, 34, -10.6, 9],
            [-13.5, 34.4, -11.5, 9.4],
            [9.6, 33, -8, 34.5],
            [4, 7.6, 15, 7.4]
        ];
        wk.forEach((a, i) => walker(co(i), ...a, 0, 0.95, [3, 3.6, 6, 9, 9.3, 2, 14, 14.5, 5, 4][i] || 1));
    }
    /* benches */
    [
        [-20.8, 1.5, 0.25],
        [20.2, 1.5, -0.2],
        [26.4, 0.8, -0.1]
    ].forEach(([x, z, r], i) => {
        const b = bench();
        b.position.set(x, gy(x, z) + 0.02, z);
        b.rotation.y = r;
        S.add(b);
        if (i < 2) {
            const p = mk({ shirt: [0xa9472f, 0x35506b][i], pants: 0x2c3036, book: !i, long: i });
            p.sit();
            p.position.set(x - 0.35 + i * 0.6, gy(x, z) + 0.02, z);
            p.rotation.y = r;
        }
    });
    /* bicycles by the side door */
    [0x2e6a72, 0xb4472c, 0xe0d6c4, 0x394a2f].slice(0, 4).forEach((c, i) => {
        const b = bike(c),
            x = e + 4.1 + i * 0.62,
            z = -0.9;
        b.position.set(x, ground(x, z) + 0.01, z);
        b.rotation.set(0, 1.25, 0.08);
        S.add(b);
    });
    /* lamps */
    const glowT = (() => {
        const c = document.createElement('canvas');
        c.width = c.height = 128;
        const g = c.getContext('2d'),
            q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        q.addColorStop(0, 'rgba(255,255,255,1)');
        q.addColorStop(0.14, 'rgba(255,255,255,.5)');
        q.addColorStop(0.4, 'rgba(255,255,255,.13)');
        q.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = q;
        g.fillRect(0, 0, 128, 128);
        return new T.CanvasTexture(c);
    })();
    const bm = new T.MeshStandardMaterial({
        color: 0xf6eedd,
        emissive: 0xffc27a,
        emissiveIntensity: 0,
        roughness: 0.4
    });
    [
        [-16.1, 1.9],
        [16.1, 1.9],
        [-23.5, -3.9],
        [24, -3.9],
        ...[
            [-13.6, 15],
            [13.6, 15],
            [-13.6, 23],
            [13.6, 23],
            [-13.6, 31],
            [13.6, 31]
        ]
    ].forEach(([x, z]) => {
        const y = ground(x, z),
            g = new T.Group();
        g.position.set(x, y, z);
        S.add(g);
        add(g, new T.CylinderGeometry(0.035, 0.055, 3.1, 10), iron, 0, 1.55, 0);
        add(g, new T.CylinderGeometry(0.11, 0.13, 0.12, 14), iron, 0, 0.06, 0);
        add(g, new T.CylinderGeometry(0.02, 0.24, 0.12, 20), iron, 0, 3.42, 0);
        add(g, new T.CylinderGeometry(0.12, 0.09, 0.24, 16), bm, 0, 3.24, 0).castShadow = false;
        at.push([x, y + 3.1, z + 0.25]);
        const sm = new T.SpriteMaterial({
                map: glowT,
                color: 0xffb870,
                transparent: true,
                depthWrite: false,
                blending: T.AdditiveBlending,
                opacity: 0,
                fog: false
            }),
            sp = new T.Sprite(sm);
        sp.scale.setScalar(2.6);
        sp.position.y = 3.24;
        g.add(sp);
        lamps.push([bm, null, sm]);
    });
    /* rowing boat in the light of the evening sun */
    {
        const b = boat();
        b.userData.dyn = 1;
        const p = mk({ shirt: 0x2b3f52, pants: 0x23272e, h: 0.98 }).sit(1.1, 0.1);
        S.remove(p);
        b.add(p);
        p.position.set(0, -0.07, 0.05);
        const q = mk({ shirt: 0xc98a4b, pants: 0x2e3440, long: 1 }).sit(0.6, 0.02);
        S.remove(q);
        b.add(q);
        q.position.set(0, -0.07, 1.15);
        q.rotation.y = Math.PI;
        S.add(b);
        const oar = [-1, 1].map(s => {
            const g = new T.Group();
            g.position.set(s * 0.68, 0.5, 0.42);
            b.add(g);
            tube(g, V(-s * 0.55, 0.12, 0), V(s * 1.75, -0.42, 0), 0.022, wood);
            add(g, bx(0.42, 0.02, 0.14), wood, s * 1.85, -0.46, 0, 0, 0, -s * 0.23);
            return g;
        });
        upd.push(now => {
            const t = 17 + again(now, 90);
            const a = t * 1.5,
                st = Math.sin(a);
            b.position.set(-1 - (t - 17) * 0.42, -0.1 + 0.02 * Math.sin(t * 1.3), 71);
            b.rotation.set(0.012 * Math.sin(t * 1.1), -Math.PI / 2 + 0.22, 0.02 * Math.sin(t * 0.9));
            oar.forEach((o, i) => {
                o.rotation.y = (i ? -1 : 1) * st * 0.55;
                o.rotation.z = (i ? 1 : -1) * 0.16 * Math.max(0, Math.cos(a));
            });
            p.tor.rotation.x = 0.1 + 0.26 * st;
            p.arms.forEach(A => {
                A[0].rotation.x = -1.15 + 0.25 * st;
                A[1].rotation.x = -0.75 - 0.55 * st;
            });
        });
    }
    /* birds */
    {
        const g = new T.BufferGeometry(),
            p = [0, 0, 0.34, 0.05, 0, 0, -0.05, 0, 0, 0.05, 0, 0, 0, 0, -0.4, -0.05, 0, 0],
            w = [0, 0, 0, 0, 0, 0];
        [-1, 1].forEach(s => {
            p.push(
                0,
                0.01,
                0.11,
                s * 0.44,
                0.02,
                0.13,
                0,
                0.01,
                -0.08,
                s * 0.44,
                0.02,
                0.13,
                s * 0.4,
                0.02,
                -0.04,
                0,
                0.01,
                -0.08,
                s * 0.44,
                0.02,
                0.13,
                s * 1.05,
                0.0,
                -0.14,
                s * 0.4,
                0.02,
                -0.04
            );
            w.push(0, 0.42, 0, 0.42, 0.36, 0, 0.42, 0.95, 0.36);
        });
        g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
        g.setAttribute('wg', new T.Float32BufferAttribute(w, 1));
        g.computeVertexNormals();
        const n = 11,
            ph = new Float32Array(n).map(() => rr(0, 6)),
            m = new T.MeshBasicMaterial({ color: 0x39424b, side: T.DoubleSide });
        g.setAttribute('ph', new T.InstancedBufferAttribute(ph, 1));
        m.onBeforeCompile = s => {
            s.uniforms.uT = U.uT;
            s.vertexShader = s.vertexShader
                .replace('#include <common>', '#include <common>\nattribute float wg,ph;uniform float uT;')
                .replace(
                    '#include <begin_vertex>',
                    '#include <begin_vertex>\nfloat q=uT*(8.+.8*sin(ph))+ph,gl=smoothstep(-.4,.5,sin(uT*.8+ph*1.7));transformed.y+=(wg*sin(q)*.4+max(0.,wg-.4)*sin(q-1.)*.6)*mix(.2,1.,gl)+wg*.14-max(0.,wg-.4)*.16;transformed.x*=1.-.18*abs(sin(q));'
                );
        };
        const I = new T.InstancedMesh(g, m, n),
            O = new T.Object3D(),
            off = Array.from({ length: n }, (_, i) => {
                const k = Math.ceil(i / 2),
                    s = i % 2 ? 1 : -1;
                return [-k * 1.55 + rr(-0.5, 0.5), rr(-0.5, 0.5), s * k * 1.2 + rr(-0.5, 0.5)];
            });
        I.frustumCulled = false;
        S.add(I);
        upd.push(now => {
            const t = again(now, 46);
            const B = t > 16;
            const c = B
                    ? [-15 + (t - 18.2) * 4.6, 12.2 + (t - 18.2) * 0.16, 64]
                    : [-7 + t * 4.2, 20.5 + t * 0.1 + Math.pow(Math.max(0, t - 3.6), 1.6) * 2.6, -26],
                sc = B ? 0.95 : 1.0;
            off.forEach((o, i) => {
                O.position.set(c[0] + o[0], c[1] + o[1] + 0.22 * Math.sin(t * 1.2 + i), c[2] + o[2]);
                O.rotation.set(0, Math.PI / 2, 0.06 * Math.sin(t + i));
                O.scale.setScalar(sc);
                O.updateMatrix();
                I.setMatrixAt(i, O.matrix);
            });
            I.instanceMatrix.needsUpdate = true;
            I.visible = t < 9 || (t > 17 && t < 24);
        });
    }
    /* falling and floating leaves */
    const lfm = new T.MeshBasicMaterial({ side: T.DoubleSide });
    {
        const s = new T.Shape();
        s.moveTo(0, -0.5);
        s.bezierCurveTo(0.42, -0.2, 0.36, 0.3, 0, 0.5);
        s.bezierCurveTo(-0.36, 0.3, -0.42, -0.2, 0, -0.5);
        const g = new T.ShapeGeometry(s, 6),
            n = 170,
            I = new T.InstancedMesh(g, lfm, n),
            O = new T.Object3D(),
            c = new T.Color(),
            D = [];
        for (let i = 0; i < n; i++) {
            const v = i % 3,
                near = v === 0;
            if (near && i % 2) {
                continue;
            }
            const x = near ? rr(1, 17) : v === 1 ? rr(-34, -15) : rr(16, 36),
                z = near ? rr(9, 23) : rr(-2, 9);
            D.push([x, z, rr(6.5, 11), rr(0.5, 0.85), rr(0, 30), rr(0.13, 0.2) * (near ? 0.8 : 1.1), rr(0, 6)]);
            I.setColorAt(D.length - 1, c.setHSL(rr(0.06, 0.14), rr(0.6, 0.85), rr(0.32, 0.48)));
        }
        I.count = D.length;
        I.frustumCulled = false;
        S.add(I);
        upd.push(t => {
            D.forEach(([x, z, h, v, o, s, p], i) => {
                const T0 = h / v + 8,
                    q = (t + o) % T0,
                    y = Math.max(h - q * v, 0),
                    fl = y > 0.001;
                const gyy = Math.max(gy(x, z), 0) + 0.02;
                O.position.set(
                    x + 0.7 * Math.sin(Math.min(q, h / v) * 1.3 + p) + Math.min(q, h / v) * 0.22,
                    Math.max(y, gyy),
                    z + 0.4 * Math.cos(Math.min(q, h / v) + p)
                );
                fl ? O.rotation.set(q * 1.9 + p, q * 1.2, Math.sin(q * 2 + p)) : O.rotation.set(-1.57, 0, p + q * 0.05);
                O.scale.setScalar(s * ss(q) * ss((T0 - q) / 1.5));
                O.updateMatrix();
                I.setMatrixAt(i, O.matrix);
            });
            I.instanceMatrix.needsUpdate = true;
        });
    }
    /* mist: soft banks that face the camera; beams: morning light between the trees */
    const quad = (L, fs, bm, ax) => {
        const g = new T.InstancedBufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.5, 1, 0, 0.5, 1, 0], 3));
        g.setIndex([0, 1, 2, 2, 1, 3]);
        g.setAttribute('o', new T.InstancedBufferAttribute(new Float32Array(L.flatMap(l => l.slice(0, 3))), 3));
        g.setAttribute('s', new T.InstancedBufferAttribute(new Float32Array(L.flatMap(l => l.slice(3, 7))), 4));
        g.instanceCount = L.length;
        const m = new T.ShaderMaterial({
            uniforms: U,
            transparent: true,
            depthWrite: false,
            side: T.DoubleSide,
            blending: bm,
            vertexShader: `attribute vec3 o;attribute vec4 s;varying vec2 u;varying vec4 q;varying float d;uniform vec3 uSun;uniform float uT;void main(){u=vec2(position.x+.5,position.y);q=s;vec3 c=cameraPosition-o;vec3 up=${ax ? 'normalize(vec3(uSun.x,uSun.y+.25,0.))' : 'vec3(0.,1.,0.)'};vec3 r=normalize(cross(up,c));vec3 w=o+r*position.x*s.x+up*position.y*s.y;${ax ? '' : 'w.x+=sin(uT*.05+s.w)*2.;'}d=length(cameraPosition-w);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
            fragmentShader: `varying vec2 u;varying vec4 q;varying float d;uniform vec3 uH,uM,uSunC;uniform float uT,uMist,uBeam;${NOISE}\nvoid main(){${fs}}`
        });
        const o = new T.Mesh(g, m);
        o.frustumCulled = false;
        o.renderOrder = 5;
        o.layers.set(1);
        S.add(o);
    };
    const mi = [];
    for (let i = 0; i < 64; i++) {
        const s = i % 2 ? 1 : -1,
            k = i / 64;
        mi.push(
            i % 4 === 3
                ? [s * rr(20, 95), rr(0.5, 2), rr(-60, -24), rr(34, 60), rr(5, 9), 0.55, rr(0, 50)]
                : i % 4 === 2
                  ? [rr(-50, 50), 0.02, rr(60, 112), rr(30, 52), rr(2.6, 4.6), 0.62, rr(0, 50)]
                  : [1 * rr(-42, 42), 0.02, rr(7, 30), rr(16, 32), rr(1.3, 2.6), 0.5, rr(0, 50)]
        );
    }
    quad(
        mi,
        `float n=fbm(vec2(u.x*q.x*.16+q.w+uT*.035,u.y*1.5+q.w*.3-uT*.02));float a=smoothstep(.3,.75,n)*smoothstep(0.,.3,u.x)*smoothstep(1.,.7,u.x)*smoothstep(0.,.16,u.y)*pow(max(1.-u.y,0.),1.35);a*=q.z*uMist*smoothstep(9.,26.,d);gl_FragColor=vec4(mix(uH,uM,.3)*1.03+uSunC*.07,a);`,
        T.NormalBlending
    );
    const be = [];
    for (let i = 0; i < 15; i++)
        be.push([
            i < 11 ? rr(-40, -14) : rr(18, 30),
            rr(-0.6, 0.2),
            rr(-7, 1.5),
            rr(0.7, 2.4),
            rr(13, 18),
            rr(0.5, 1),
            rr(0, 40)
        ]);
    quad(
        be,
        `float a=max(sin(3.14159*u.x),0.);a*=a*a*smoothstep(0.,.22,u.y)*smoothstep(1.,.45,u.y)*(.45+.75*vn(vec2(u.x*5.+q.w,u.y*2.-uT*.12)));gl_FragColor=vec4(uSunC*a*q.z*uBeam*.21,1.);`,
        T.AdditiveBlending,
        1
    );
    const run = (t, night) => {
        upd.forEach(f => f(t));
        const k = ss((night - 0.12) / 0.35);
        lfm.color
            .setRGB(1, 0.92, 0.8)
            .lerp(U.uSunC.value, 0.4)
            .multiplyScalar(1.05 - 0.78 * night * (1 - U.uIn.value * 0.9));
        lamps.forEach(([b, p, s]) => {
            b.emissiveIntensity = k * 3.2;
            s.opacity = k * 0.75;
        });
    };
    run.at = at;
    return run;
}
