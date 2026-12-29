import * as T from 'three';
let sd = 11;
const rnd = () => {
        sd = (sd * 16807) % 2147483647;
        return sd / 2147483647;
    },
    rr = (a, b) => a + (b - a) * rnd(),
    cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
    ss = x => {
        x = cl(x);
        return x * x * (3 - 2 * x);
    };
const V = (x, y, z) => new T.Vector3(x, y, z),
    UP = V(0, 1, 0);
/* ---- textures drawn by hand ---- */
export function tex(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    draw(g, w, h);
    const im = g.getImageData(0, 0, w, h),
        d = im.data;
    let r = 0,
        G = 0,
        b = 0,
        n = 0;
    for (let i = 0; i < d.length; i += 4)
        if (d[i + 3] > 200) {
            r += d[i];
            G += d[i + 1];
            b += d[i + 2];
            n++;
        }
    r /= n;
    G /= n;
    b /= n;
    for (let i = 0; i < d.length; i += 4) {
        const a = d[i + 3] / 255;
        if (a < 1) {
            d[i] = d[i] * a + r * (1 - a);
            d[i + 1] = d[i + 1] * a + G * (1 - a);
            d[i + 2] = d[i + 2] * a + b * (1 - a);
        }
        if (d[i + 3] === 0) d[i + 3] = 1;
    }
    const t = new T.DataTexture(new Uint8Array(d.buffer), w, h, T.RGBAFormat);
    t.flipY = false;
    t.colorSpace = T.SRGBColorSpace;
    t.generateMipmaps = true;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.magFilter = T.LinearFilter;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
}
const leaf = (g, x, y, a, l, w, v) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    const G = g.createLinearGradient(-w, 0, w, 0);
    G.addColorStop(0, `rgb(${v * 0.8},${v * 0.84},${v * 0.7})`);
    G.addColorStop(0.49, `rgb(${v * 0.92},${v * 0.95},${v * 0.8})`);
    G.addColorStop(0.51, `rgb(${v},${v},${v * 0.86})`);
    G.addColorStop(1, `rgb(${v * 0.9},${v * 0.94},${v * 0.78})`);
    g.fillStyle = G;
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(w, l * 0.2, w * 0.95, l * 0.65, 0, l);
    g.bezierCurveTo(-w * 0.95, l * 0.65, -w, l * 0.2, 0, 0);
    g.fill();
    g.strokeStyle = `rgba(255,255,235,.35)`;
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, l * 0.92);
    g.stroke();
    g.restore();
};
/* textures have their root at v=0 */
const sprig = () =>
    tex(512, 512, (g, w, h) => {
        g.strokeStyle = '#7a6a52';
        g.lineWidth = 6;
        const st = (x0, y0, a, l, n) => {
            let x = x0,
                y = y0;
            for (let i = 0; i < n; i++) {
                const nx = x + (Math.sin(a) * l) / n,
                    ny = y + (Math.cos(a) * l) / n;
                g.lineWidth = 5 * (1 - i / n) + 1.5;
                g.beginPath();
                g.moveTo(x, y);
                g.lineTo(nx, ny);
                g.stroke();
                x = nx;
                y = ny;
                a += rr(-0.12, 0.12);
                const k = 0.72 + 0.28 * (1 - i / n);
                leaf(g, x, y, -a + rr(0.7, 1.25), rr(74, 104) * k, rr(20, 27) * k, rr(165, 255));
                leaf(g, x, y, -a - rr(0.7, 1.25), rr(74, 104) * k, rr(20, 27) * k, rr(165, 255));
            }
            leaf(g, x, y, -a, 92, 24, 240);
        };
        st(256, 4, -0.62, 300, 6);
        st(256, 4, 0.62, 300, 6);
        st(256, 4, 0, 400, 9);
    });
const needle = () =>
    tex(512, 512, (g, w, h) => {
        const br = (x0, y0, a, l) => {
            for (let i = 0; i < l; i += 3) {
                const x = x0 + Math.sin(a) * i,
                    y = y0 + Math.cos(a) * i,
                    q = 1 - Math.pow(i / l, 3) * 0.5;
                for (const s of [-1, 1]) {
                    const v = rr(130, 255);
                    g.strokeStyle = `rgb(${v * 0.86},${v * 0.96},${v * 0.9})`;
                    g.lineWidth = rr(2.6, 4);
                    const b = a + s * rr(0.55, 1.0);
                    g.beginPath();
                    g.moveTo(x, y);
                    g.lineTo(x + Math.sin(b) * 30 * q, y + Math.cos(b) * 30 * q);
                    g.stroke();
                }
            }
            g.strokeStyle = '#6d5c46';
            g.lineWidth = 4;
            g.beginPath();
            g.moveTo(x0, y0);
            g.lineTo(x0 + Math.sin(a) * l, y0 + Math.cos(a) * l);
            g.stroke();
        };
        br(256, 4, 0, 470);
        for (let i = 0; i < 6; i++) {
            const y = 40 + i * 62,
                l = 235 - i * 30;
            br(256, y, 0.82, l);
            br(256, y + 22, -0.82, l);
        }
    });
const blades = (n, wid, lean) =>
    tex(256, 256, g => {
        for (let i = 0; i < n; i++) {
            const x = rr(40, 216),
                l = rr(110, 250),
                b = rr(-lean, lean),
                v = rr(130, 255),
                w = rr(wid * 0.6, wid);
            const G = g.createLinearGradient(0, 0, 0, l);
            G.addColorStop(0, `rgb(${v * 0.5},${v * 0.55},${v * 0.4})`);
            G.addColorStop(1, `rgb(${v},${v},${v * 0.8})`);
            g.fillStyle = G;
            g.beginPath();
            g.moveTo(x - w, 0);
            g.quadraticCurveTo(x + b * 0.2 - w * 0.7, l * 0.6, x + b, l);
            g.quadraticCurveTo(x + b * 0.2 + w * 0.7, l * 0.6, x + w, 0);
            g.fill();
        }
    });
/* ---- tree builder ---- */
class B {
    constructor() {
        this.w = [[], [], []];
        this.l = [[], [], [], []];
    }
    seg(a, b, ra, rb, n = 6) {
        const d = b.clone().sub(a).normalize(),
            x = (Math.abs(d.y) < 0.95 ? UP.clone() : V(1, 0, 0)).cross(d).normalize(),
            y = d.clone().cross(x),
            [P, N, I] = this.w,
            o = P.length / 3;
        for (let i = 0; i <= n; i++) {
            const t = (i / n) * 6.2832,
                c = x.clone().multiplyScalar(Math.cos(t)).addScaledVector(y, Math.sin(t));
            P.push(a.x + c.x * ra, a.y + c.y * ra, a.z + c.z * ra, b.x + c.x * rb, b.y + c.y * rb, b.z + c.z * rb);
            N.push(c.x, c.y, c.z, c.x, c.y, c.z);
            if (i < n) {
                const k = o + i * 2;
                I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
            }
        }
    }
    card(p, d, s, w = s) {
        const r = V(rr(-1, 1), rr(-1, 1), rr(-1, 1))
                .cross(d)
                .normalize()
                .multiplyScalar(w / 2),
            e = d.clone().multiplyScalar(s);
        const P = this.l[0];
        [
            [-1, 0],
            [1, 0],
            [-1, 1],
            [1, 1]
        ].forEach(([u, v]) => {
            P.push(p.x + r.x * u + e.x * v, p.y + r.y * u + e.y * v, p.z + r.z * u + e.z * v);
            this.l[1].push((u + 1) / 2, v);
        });
        this.l[3].push(rr(0.72, 1.12));
    }
    flat(p, d, s, w) {
        const r = V(d.z, rr(-0.25, 0.25), -d.x)
                .normalize()
                .multiplyScalar(w / 2),
            e = d.clone().multiplyScalar(s),
            P = this.l[0];
        [
            [-1, 0],
            [1, 0],
            [-1, 1],
            [1, 1]
        ].forEach(([u, v]) => {
            P.push(p.x + r.x * u + e.x * v, p.y + r.y * u + e.y * v, p.z + r.z * u + e.z * v);
            this.l[1].push((u + 1) / 2, v);
        });
        this.l[3].push(rr(0.72, 1.12));
    }
    end(cy, rx, ry, cone) {
        const g = new T.BufferGeometry(),
            [P, N, I] = this.w;
        g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
        g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
        g.setIndex(I);
        const f = new T.BufferGeometry(),
            p = this.l[0],
            n = [],
            o = [],
            ix = [];
        for (let i = 0; i < p.length / 3; i++) {
            const x = p[i * 3] / rx,
                y = (p[i * 3 + 1] - cy) / ry,
                z = p[i * 3 + 2] / rx;
            const d = Math.hypot(x, y, z);
            const v = V(x, cone ? 0.35 + y * 0.25 : y * 0.9 + 0.18, z).normalize();
            n.push(v.x, v.y, v.z);
            const inr = cone ? Math.hypot(x, z) / Math.max(0.12, 1 - (y + 1) / 2) : d;
            o.push((0.26 + 0.74 * ss((inr - 0.25) / 0.75)) * (0.68 + 0.32 * ss((y + 1) / 1.6)) * this.l[3][i >> 2]);
            if (i % 4 === 0) ix.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
        }
        f.setAttribute('position', new T.Float32BufferAttribute(p, 3));
        f.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
        f.setAttribute('uv', new T.Float32BufferAttribute(this.l[1], 2));
        f.setAttribute('ao', new T.Float32BufferAttribute(o, 1));
        f.setIndex(ix);
        return { wood: g, leaf: f };
    }
}
const bend = (d, k) =>
        d
            .clone()
            .add(V(rr(-k, k), rr(-k, k), rr(-k, k)))
            .normalize(),
    off = (d, ang) => {
        const a = V(rr(-1, 1), rr(-1, 1), rr(-1, 1)).cross(d).normalize();
        return d.clone().applyAxisAngle(a, ang);
    };
function broad() {
    const b = new B();
    const br = (p, d, len, rad, lv) => {
        const n = lv < 2 ? 5 : 3;
        let q = p.clone();
        for (let i = 0; i < n; i++) {
            d = bend(d, lv ? 0.22 : 0.07);
            d.y += lv === 1 ? 0.05 : lv > 1 ? 0.03 : 0;
            d.normalize();
            const e = q.clone().addScaledVector(d, len / n),
                r0 = rad * (1 - (i / n) * 0.65),
                r1 = rad * (1 - ((i + 1) / n) * 0.65);
            if (rad > 0.012) b.seg(q, e, r0, r1, lv ? 5 : 9);
            q = e;
            const t = (i + 1) / n;
            if (lv === 0 && t > 0.35)
                for (let k = 0; k < 2 + (t > 0.9 ? 2 : 0); k++)
                    br(
                        q,
                        off(d, rr(0.65, 1.15))
                            .add(V(0, 0.12, 0))
                            .normalize(),
                        rr(2.1, 2.9) * (1.15 - t * 0.35),
                        r1 * 0.55,
                        1
                    );
            if (lv === 1 && i > 0) for (let k = 0; k < 3; k++) br(q, off(d, rr(0.5, 1.05)), rr(0.9, 1.45), r1 * 0.5, 2);
            if (lv === 2) {
                for (let k = 0; k < 2; k++) br(q, off(d, rr(0.4, 1.1)), rr(0.4, 0.75), 0.01, 3);
            }
            if (lv === 3) {
                b.card(q, off(d, rr(0.1, 0.9)), rr(0.55, 0.82));
            }
        }
        if (lv > 1) b.card(q, d, rr(0.6, 0.85));
    };
    br(V(0, -0.2, 0), V(0, 1, 0), 4.1, 0.21, 0);
    return b.end(4.9, 2.9, 2.7);
}
function poplar() {
    const b = new B(),
        H = 10.5;
    let q = V(0, -0.2, 0),
        d = V(0, 1, 0);
    for (let i = 0; i < 14; i++) {
        d = bend(d, 0.03);
        const e = q.clone().addScaledVector(d, (H * 0.93) / 14);
        b.seg(q, e, 0.17 * (1 - i / 15), 0.17 * (1 - (i + 1) / 15), 8);
        const t = i / 14;
        if (i > 0) {
            const m = 9;
            for (let k = 0; k < m; k++) {
                const a = rr(0, 6.28),
                    o = rr(0.28, 0.5),
                    dd = V(Math.cos(a) * Math.sin(o), Math.cos(o), Math.sin(a) * Math.sin(o)),
                    L = rr(1.5, 2.5) * (1 - 0.74 * t) * (i < 2 ? 0.75 : 1);
                let p = q.clone().lerp(e, rnd()),
                    x = dd;
                for (let j = 0; j < 5; j++) {
                    x = bend(x, 0.12);
                    x.y += 0.07;
                    x.normalize();
                    const f = p.clone().addScaledVector(x, L / 5);
                    if (j < 3) b.seg(p, f, 0.028 * (1 - j / 5), 0.028 * (1 - (j + 1) / 5), 4);
                    p = f;
                    for (let u = 0; u < 3; u++) b.card(p, off(x, rr(0.3, 1.2)), rr(0.38, 0.6));
                }
            }
        }
        q = e;
    }
    for (let k = 0; k < 34; k++) {
        const u = rnd();
        b.card(
            q.clone().add(V(rr(-0.2, 0.2) * (1 - u), u * 1.1 - 0.5, rr(-0.2, 0.2) * (1 - u))),
            off(UP, rr(0, 0.75 - 0.55 * u)),
            rr(0.34, 0.5) * (1 - 0.4 * u)
        );
    }
    return b.end(5.9, 1.25, 5);
}
function spruce() {
    const b = new B(),
        H = 11;
    b.seg(V(0, -0.2, 0), V(0, H * 0.96, 0), 0.19, 0.02, 8);
    const W = 36;
    for (let i = 0; i < W; i++) {
        const t = i / W,
            y = 0.9 + t * (H - 1),
            L = 2.55 * Math.pow(1 - t, 0.82) * rr(0.86, 1.1) + 0.12,
            m = t > 0.8 ? 5 : 8;
        for (let k = 0; k < m; k++) {
            const a = (k / m) * 6.2832 + i * 2.4 + rr(-0.25, 0.25),
                l = L * rr(0.8, 1.12);
            let p = V(0, y + rr(-0.1, 0.1), 0);
            const n = Math.max(1, Math.round(l / 0.5));
            for (let j = 0; j < n; j++) {
                const u = j / n,
                    dr = -0.42 + 0.62 * u + t * 0.35,
                    d = V(Math.cos(a), dr, Math.sin(a)).normalize(),
                    f = p.clone().addScaledVector(d, l / n);
                if (l > 0.8) b.seg(p, f, 0.022 * (1 - u * 0.7), 0.022 * (1 - u * 0.7) * 0.8, 3);
                b.flat(p, d, (l / n) * 1.75, Math.min(0.95, 0.42 + l * 0.25));
                if (j % 2 === 0)
                    b.flat(
                        p.clone().add(V(0, -0.05, 0)),
                        V(Math.cos(a + rr(-0.7, 0.7)), dr - 0.35, Math.sin(a + rr(-0.7, 0.7))).normalize(),
                        0.62,
                        0.5
                    );
                p = f;
            }
        }
    }
    b.card(V(0, H * 0.9, 0), UP.clone(), 1, 0.35);
    return b.end(5.2, 2.6, 5.8, true);
}
/* ---- materials ---- */
export function nature({ S, R, gy, U, NOISE }) {
    const N = { uGd: { value: V(0, 0, -1) }, uGc: { value: new T.Color() }, uT: U.uT };
    const pzz = x => -6 + 0.9 * Math.sin(x * 0.15);
    const tS = sprig(),
        tN = needle(),
        tG = blades(26, 5, 46),
        tR = blades(13, 4, 30);
    const lm = (map, tf) => {
        const m = new T.MeshStandardMaterial({
            map,
            alphaTest: 0.33,
            alphaToCoverage: true,
            side: T.DoubleSide,
            roughness: 0.78
        });
        m.onBeforeCompile = s => {
            Object.assign(s.uniforms, N);
            s.vertexShader = s.vertexShader
                .replace(
                    '#include <common>',
                    '#include <common>\nattribute float ao;uniform float uT;varying float vAo;varying vec3 vW;'
                )
                .replace(
                    '#include <begin_vertex>',
                    `#include <begin_vertex>\nvAo=ao;vec4 wq=vec4(position,1.);
 #ifdef USE_INSTANCING
 ${tf ? 'float pk=dot(instanceMatrix[3].xz,vec2(.13,.09));float gu=.55+.45*sin(uT*.55+pk*1.7);vec3 wd=transpose(mat3(instanceMatrix))*vec3(1.,0.,.35);wd/=dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz);transformed+=wd*position.y*position.y*(.03+.09*gu*sin(uT*1.9+pk*9.));' : 'float pk=dot(instanceMatrix[3].xz,vec2(.13,.09));float gu=.55+.45*sin(uT*.55+pk*1.7);vec3 wd=transpose(mat3(instanceMatrix))*vec3(1.,0.,.35);wd/=dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz);transformed+=wd*pow(max(position.y,0.)/9.,1.6)*(.14+.26*gu*sin(uT*1.25+pk*3.));transformed+=.03*vec3(sin(uT*5.3+position.y*4.+position.x*6.),sin(uT*4.4+position.z*6.+position.x*3.),cos(uT*4.9+position.z*5.));'}wq=vec4(transformed,1.);
 wq=instanceMatrix*wq;
 #endif
 vW=(modelMatrix*wq).xyz;`
                );
            s.fragmentShader = s.fragmentShader
                .replace(
                    '#include <common>',
                    '#include <common>\nvarying float vAo;varying vec3 vW;uniform vec3 uGd,uGc;'
                )
                .replace(
                    '#include <map_fragment>',
                    `vec4 tx=texture2D(map,vMapUv);vec2 dv=fwidth(vMapUv)*512.;float lv=max(0.,log2(max(dv.x,dv.y)));tx.a=clamp(tx.a*(1.+lv*.22),0.,1.);diffuseColor*=tx;diffuseColor.rgb*=vAo;`
                )
                .replace(
                    '#include <normal_fragment_begin>',
                    '#include <normal_fragment_begin>\nnormal=normalize(vNormal);nonPerturbedNormal=normal;'
                )
                .replace(
                    '#include <emissivemap_fragment>',
                    `float tb=pow(max(dot(normalize(vW-cameraPosition),uGd),0.),5.);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.25,1.1,.6)*uGc*(tb*1.1+.08)*vAo;`
                );
        };
        m.userData.key = 'leaf' + (tf ? 1 : 0);
        return m;
    };
    const mL = lm(tS),
        mN = lm(tN),
        bk0 = c => {
            const m = new T.MeshStandardMaterial({ color: c, roughness: 1 });
            m.onBeforeCompile = s => {
                s.uniforms.uT = U.uT;
                s.vertexShader = s.vertexShader
                    .replace('#include <common>', '#include <common>\nuniform float uT;varying vec3 oP;')
                    .replace(
                        '#include <begin_vertex>',
                        `#include <begin_vertex>\noP=position;\n#ifdef USE_INSTANCING\nfloat pk=dot(instanceMatrix[3].xz,vec2(.13,.09));float gu=.55+.45*sin(uT*.55+pk*1.7);vec3 wd=transpose(mat3(instanceMatrix))*vec3(1.,0.,.35);wd/=dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz);transformed+=wd*pow(max(position.y,0.)/9.,1.6)*(.14+.26*gu*sin(uT*1.25+pk*3.));\n#endif\n`
                    );
                s.fragmentShader = s.fragmentShader
                    .replace('#include <common>', `#include <common>\nvarying vec3 oP;${NOISE}`)
                    .replace(
                        '#include <color_fragment>',
                        `#include <color_fragment>
  float an=atan(oP.z,oP.x),rg=abs(vn(vec2(an*5.5+vn(oP.xy*3.)*1.6,oP.y*1.4))-.5)*2.,fi=vn(vec2(an*19.,oP.y*7.));diffuseColor.rgb*=.5+1.05*smoothstep(.05,.6,rg)*(.7+.5*fi);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.14,.045),smoothstep(1.9,.2,oP.y+1.4*vn(vec2(an*2.,oP.y)))*.55);`
                    );
            };
            return m;
        },
        bark = bk0(0x7a6755),
        barkP = bk0(0x9a8e7c);
    const kinds = [
        ...Array.from({ length: 4 }, () => ['b', broad(), mL, bark]),
        ...Array.from({ length: 3 }, () => ['p', poplar(), mL, barkP]),
        ...Array.from({ length: 2 }, () => ['s', spruce(), mN, bark])
    ];
    const col = k => {
        const c = new T.Color();
        k === 'b'
            ? c.setHSL(rr(0.215, 0.29), rr(0.36, 0.5), rr(0.25, 0.34))
            : k === 'p'
              ? c.setHSL(rr(0.21, 0.25), rr(0.36, 0.46), rr(0.27, 0.34))
              : c.setHSL(rr(0.36, 0.42), rr(0.2, 0.3), rr(0.2, 0.26));
        return c;
    };
    const hi = [],
        lo = [],
        thin = g => {
            const o = new T.BufferGeometry(),
                A = g.attributes,
                n = A.position.count / 4,
                p = [],
                nn = [],
                u = [],
                ao = [],
                ix = [];
            for (let i = 0; i < n; i += 3) {
                const b = p.length / 3,
                    mx = [0, 1, 2].map(
                        k =>
                            (A.position.array[i * 12 + k] +
                                A.position.array[i * 12 + 3 + k] +
                                A.position.array[i * 12 + 6 + k] +
                                A.position.array[i * 12 + 9 + k]) /
                            4
                    );
                for (let v = 0; v < 4; v++) {
                    const j = i * 4 + v;
                    for (let k = 0; k < 3; k++) {
                        p.push(mx[k] + (A.position.array[j * 3 + k] - mx[k]) * 1.65);
                        nn.push(A.normal.array[j * 3 + k]);
                    }
                    u.push(A.uv.array[j * 2], A.uv.array[j * 2 + 1]);
                    ao.push(A.ao.array[j]);
                }
                ix.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
            }
            o.setAttribute('position', new T.Float32BufferAttribute(p, 3));
            o.setAttribute('normal', new T.Float32BufferAttribute(nn, 3));
            o.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
            o.setAttribute('ao', new T.Float32BufferAttribute(ao, 1));
            o.setIndex(ix);
            return o;
        };
    const O = new T.Object3D(),
        lists = kinds.map(() => []);
    const put = (k, x, z, h, dim = 1) => {
        const c = kinds.map((q, i) => (q[0] === k ? i : -1)).filter(i => i >= 0),
            i = c[Math.floor(rnd() * c.length)];
        lists[i].push([x, z, h / (k === 'b' ? 7.6 : k === 'p' ? 11 : 11), dim]);
    };
    {
        [
            [-16.9, 0.1, 8.6],
            [-19.4, -1.9, 10.6],
            [-22.3, 0.2, 9.4],
            [-25.6, -2.6, 11.4],
            [-29.4, 0.1, 9.8],
            [-33.6, -3, 11.8],
            [-38, -0.8, 10.4],
            [-43, -3, 11]
        ].forEach(a => put('p', ...a));
        [
            [17.4, -1.4, 6.6],
            [21.6, 0.3, 7.8],
            [27, -2.8, 9.2],
            [32.5, -0.2, 7.6],
            [38, -4, 9.6]
        ].forEach(a => put('b', ...a));
        [
            [-20, -13, 10],
            [-27, -16, 11.5],
            [24, -12, 9.5],
            [31, -15, 11],
            [-36, -14, 9],
            [40, -16, 10]
        ].forEach((a, i) => put(i % 3 === 1 ? 's' : 'b', ...a));
        [
            [29.5, 57, 8.6],
            [33.5, 60.5, 10.4],
            [37.5, 56, 8.2],
            [41, 62, 11],
            [35.5, 66, 12.5]
        ].forEach((a, i) => put(i === 1 || i === 4 ? 's' : 'b', ...a, 0.8));
    }
    [
        [-17, 11, 6.3],
        [-17, 19, 6.6],
        [-17, 27, 6.4],
        [-17, 35, 6.7],
        [17, 11, 6.5],
        [17, 19, 6.3],
        [17, 27, 6.7],
        [17, 35, 6.4],
        [-26, 15, 8.6],
        [-29, 26, 9.4],
        [-25.5, 36, 8.2],
        [26, 16, 9],
        [29, 27, 8.4],
        [25.5, 37, 9.2]
    ].forEach(a => put('b', ...a));
    lists.forEach((L, i) => {
        if (!L.length) return;
        const [k, g, m, bk] = kinds[i],
            a = new T.InstancedMesh(g.leaf, m, L.length),
            w = new T.InstancedMesh(g.wood, bk, L.length);
        L.forEach(([x, z, s, dim], j) => {
            O.position.set(x, gy(x, z) - 0.05, z);
            O.rotation.set(0, rr(0, 6.28), 0);
            O.scale.set(s * rr(0.94, 1.08), s, s * rr(0.94, 1.08));
            O.updateMatrix();
            a.setMatrixAt(j, O.matrix);
            w.setMatrixAt(j, O.matrix);
            a.setColorAt(j, col(k).multiplyScalar(dim));
        });
        const g2 = thin(g.leaf),
            a2 = new T.InstancedMesh(g2, m, L.length);
        a2.instanceMatrix = a.instanceMatrix;
        a2.instanceColor = a.instanceColor;
        a2.visible = false;
        hi.push(a);
        lo.push(a2);
        [a, a2, w].forEach(q => {
            q.castShadow = q.receiveShadow = true;
            q.frustumCulled = false;
            S.add(q);
        });
    });
    /* ---- far forest: photographs of these trees ---- */
    const bs = new T.Scene(),
        oc = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
    const bake = i => {
        const [k, g, m] = kinds[i],
            w = k === 'p' ? 2.4 : k === 's' ? 6 : 7.8,
            h = k === 'b' ? 8.4 : 12;
        const rt = new T.WebGLRenderTarget(1024, Math.round((1024 * h) / w), {
            samples: 4,
            generateMipmaps: true,
            minFilter: T.LinearMipmapLinearFilter,
            type: T.HalfFloatType,
            anisotropy: 4
        });
        const lf = new T.ShaderMaterial({
                uniforms: { map: { value: m.map } },
                side: T.DoubleSide,
                vertexShader: `attribute float ao;varying float a;varying vec2 u;varying vec3 n;void main(){a=ao;u=uv;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
                fragmentShader: `uniform sampler2D map;varying float a;varying vec2 u;varying vec3 n;void main(){vec4 t=texture2D(map,u);if(t.a<.35)discard;gl_FragColor=vec4(t.rgb*a*(.62+.5*max(0.,n.y)),1.);}`
            }),
            wd = new T.MeshBasicMaterial({ color: 0x3a342c });
        const A = new T.Mesh(g.leaf, lf),
            W = new T.Mesh(g.wood, wd);
        bs.clear();
        bs.add(A, W);
        Object.assign(oc, { left: -w / 2, right: w / 2, top: h, bottom: 0 });
        oc.position.set(0, 0, 30);
        oc.updateProjectionMatrix();
        const cc = new T.Color();
        R.getClearColor(cc);
        const ca = R.getClearAlpha();
        R.setClearColor(0x39402c, 0);
        R.setRenderTarget(rt);
        R.clear();
        const tm = R.toneMapping;
        R.toneMapping = T.NoToneMapping;
        R.render(bs, oc);
        R.setRenderTarget(null);
        R.toneMapping = tm;
        R.setClearColor(cc, ca);
        return { t: rt.texture, w, h, k };
    };
    const im = [0, 1, 2, 3, 7, 8].map(bake),
        far = im.map(() => []);
    const nz = (x, y) => {
        const f = (a, b) => {
                const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
                return s - Math.floor(s);
            },
            i = Math.floor(x),
            j = Math.floor(y),
            p = ss(x - i),
            q = ss(y - j);
        return (f(i, j) * (1 - p) + f(i + 1, j) * p) * (1 - q) + (f(i, j + 1) * (1 - p) + f(i + 1, j + 1) * p) * q;
    };
    const grow = (x0, x1, z0, z1, st, th, hm, skip) => {
        for (let z = z0; z < z1; z += st)
            for (let x = x0; x < x1; x += st) {
                const px = x + rr(-0.5, 0.5) * st,
                    pz = z + rr(-0.5, 0.5) * st;
                if (skip && skip(px, pz)) continue;
                const y = gy(px, pz);
                if (y < 0.25) continue;
                const n = nz(px * 0.045 + 3, pz * 0.045 + 9);
                if (n < th) continue;
                const sp = nz(px * 0.03 + 40, pz * 0.03) > 0.5 ? rnd() < 0.75 : rnd() < 0.22;
                const i = sp ? 4 + (rnd() < 0.5 ? 1 : 0) : Math.floor(rnd() * 4);
                far[i].push([px, y - 0.15, pz, hm * rr(0.72, 1.2) * (sp ? 1.12 : 0.86)]);
            }
    };
    grow(-200, 200, -215, -44, 3.5, 0.3, 11);
    grow(-90, 90, -44, -20, 4.2, 0.5, 9, (x, z) => Math.abs(x) < 17);
    [
        [-205, -52],
        [52, 205]
    ].forEach(([a, b]) => grow(a, b, -44, 125, 4.2, 0.34, 10));
    grow(-205, 205, 122, 176, 3.1, 0.2, 10.5);
    const fm = [];
    im.forEach((q, i) => {
        const g = new T.PlaneGeometry(q.w / q.h, 1);
        g.translate(0, 0.5, 0);
        const m = new T.MeshStandardMaterial({ map: q.t, alphaTest: 0.3, alphaToCoverage: true, roughness: 0.9 });
        m.onBeforeCompile = s => {
            Object.assign(s.uniforms, N);
            s.vertexShader = s.vertexShader
                .replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float uT;')
                .replace(
                    '#include <project_vertex>',
                    `vec3 o=instanceMatrix[3].xyz;float sc=length(instanceMatrix[1].xyz);vec3 tc=cameraPosition-o;vec3 rg=normalize(vec3(tc.z,0.,-tc.x))*sign(instanceMatrix[0].x);vec3 wq=o+rg*position.x*sc+vec3(0.,position.y*sc,0.);wq+=rg*position.y*position.y*sc*.016*(sin(uT*1.1+o.x*.14+o.z*.1)+.4*sin(uT*2.3+o.x));vW=wq;vec4 mvPosition=viewMatrix*vec4(wq,1.);gl_Position=projectionMatrix*mvPosition;`
                );
            s.fragmentShader = s.fragmentShader
                .replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform vec3 uGd,uGc;')
                .replace(
                    '#include <map_fragment>',
                    'vec4 tx=texture2D(map,vMapUv);vec2 dv=fwidth(vMapUv)*1024.;float lv=max(0.,log2(max(dv.x,dv.y))-.7);tx=texture2D(map,vMapUv,-.7);tx.a=clamp(tx.a*(1.+lv*.14),0.,1.);vec3 tc=tx.rgb/max(tx.a,.35);float lu=dot(tc,vec3(.33));diffuseColor*=vec4(tc*(.35+2.1*lu),tx.a);'
                )
                .replace(
                    '#include <normal_fragment_begin>',
                    'vec4 t1=texture2D(map,vMapUv+vec2(.012,0.)),t2=texture2D(map,vMapUv+vec2(0.,.012));vec3 normal=normalize(vec3((vMapUv.x-.5)*1.8+(tx.g-t1.g)*2.6,(vMapUv.y-.4)*1.5+(tx.g-t2.g)*2.6,.75));vec3 nonPerturbedNormal=normal;float faceDirection=1.;'
                )
                .replace(
                    '#include <emissivemap_fragment>',
                    'float tb=pow(max(dot(normalize(vW-cameraPosition),uGd),0.),6.);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.25,1.05,.6)*uGc*(tb*.55+.05)*(.4+.6*vMapUv.y);'
                );
        };
        [
            p => p[2] < -42,
            p => p[2] > 118,
            p => p[2] >= -42 && p[2] <= 118 && p[0] < 0,
            p => p[2] >= -42 && p[2] <= 118 && p[0] >= 0
        ].forEach(f => {
            const L = far[i].filter(f).sort((a, b) => Math.hypot(a[0], a[2] - 25) - Math.hypot(b[0], b[2] - 25));
            if (!L.length) return;
            const a = new T.InstancedMesh(g, m, L.length);
            L.forEach(([x, y, z, h], j) => {
                O.position.set(x, y, z);
                O.rotation.set(0, 0, 0);
                O.scale.set(rnd() < 0.5 ? -h : h, h, h);
                O.updateMatrix();
                a.setMatrixAt(j, O.matrix);
                a.setColorAt(j, col(q.k).multiplyScalar(1.05));
            });
            a.computeBoundingSphere();
            a.boundingSphere.radius += 6;
            S.add(a);
            fm.push(L.length);
        });
    });
    /* ---- grass and reeds ---- */
    const cross = new T.BufferGeometry();
    {
        const p = [],
            u = [],
            n = [],
            o = [],
            ix = [];
        [0, 1.05, 2.1].forEach((a, k) => {
            const c = Math.cos(a) / 2,
                s = Math.sin(a) / 2;
            [
                [-1, 0],
                [1, 0],
                [-1, 1],
                [1, 1]
            ].forEach(([x, y]) => {
                p.push(x * c, y, x * s);
                u.push((x + 1) / 2, y);
                n.push(0, 1, 0);
                o.push(0.55 + 0.45 * y);
            });
            const b = k * 4;
            ix.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
        });
        cross.setAttribute('position', new T.Float32BufferAttribute(p, 3));
        cross.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
        cross.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
        cross.setAttribute('ao', new T.Float32BufferAttribute(o, 1));
        cross.setIndex(ix);
    }
    const tuft = (L0, map, hs, ss_, li) => {
            const mt = lm(map, 1);
            [L0.filter(a => a[0] < 0), L0.filter(a => a[0] >= 0)].forEach(L => L.length && tuft1(L, mt, hs, ss_, li));
        },
        tuft1 = (L, mt, hs, ss_, li) => {
            L.sort((a, b) => b[1] - a[1]);
            const a = new T.InstancedMesh(cross, mt, L.length),
                c = new T.Color();
            L.forEach(([x, z, h], j) => {
                O.position.set(x, gy(x, z) - 0.06, z);
                O.rotation.set(rr(-0.12, 0.12), rr(0, 3.14), rr(-0.12, 0.12));
                O.scale.set(h * rr(0.9, 1.5), h, h * rr(0.9, 1.5));
                O.updateMatrix();
                a.setMatrixAt(j, O.matrix);
                a.setColorAt(
                    j,
                    !hs ? c.setScalar(rr(0.8, 1.05)) : c.setHSL(...[hs, ss_, li].map(q => (q ? rr(...q) : 1)))
                );
            });
            a.receiveShadow = true;
            a.layers.set(1);
            a.computeBoundingSphere();
            S.add(a);
        };
    const fl = [[], [], []],
        g1 = [],
        g2 = [],
        x0 = 18.2;
    for (let i = 0; i < 26000; i++) {
        const s = rnd() < 0.5 ? -1 : 1,
            x = s * (x0 + Math.pow(rnd(), 1.3) * 44),
            z = rr(-17, 9),
            y = gy(x, z);
        if (Math.abs(z - pzz(x)) < 1.2) continue;
        if (y > 0.1) {
            const f = nz(x * 0.3 + 8, z * 0.45);
            if (f > 0.66 && rnd() < 0.42) fl[Math.floor(nz(x * 0.09, z * 0.12 + 3) * 2.99)].push([x, z, rr(0.34, 0.6)]);
            else g1.push([x, z, rr(0.24, 0.5) * (y < 0.35 ? 1.2 : 1)]);
        }
    }
    const shore = (x, a, b, st) => {
        for (let z = a; st > 0 ? z < b : z > b; z += st) if (gy(x, z) < 0.02) return z;
        return null;
    };
    for (let i = 0; i < 1900; i++) {
        const s = rnd() < 0.5 ? -1 : 1,
            x = s * (x0 + 1.2 + rnd() * 52);
        const q = nz(x * 0.35, 4) * 0.6 + nz(x * 1.7, 9) * 0.4;
        if (q < 0.3 + 0.35 * rnd()) continue;
        const z = shore(x, -6, 60, 0.15);
        if (z !== null) g2.push([x + rr(-0.3, 0.3), z + rr(-0.7, 0.45), rr(0.5, 1.3) * (0.55 + 0.7 * q)]);
    }
    {
        for (let i = 0; i < 2600; i++) {
            const x = rr(24, 46),
                z = rr(48, 72),
                y = gy(x, z);
            if (y > 0.05) g1.push([x, z, rr(0.3, 0.6)]);
            else if (y > -0.35 && rnd() < 0.6) g2.push([x, z, rr(0.7, 1.4)]);
        }
        for (let i = 0; i < 2600; i++) {
            const x = rr(-110, 110);
            const q = nz(x * 0.12, 7) * 0.55 + nz(x * 0.8, 3) * 0.45;
            if (q < 0.28 + 0.4 * rnd()) continue;
            const z = shore(x, 150, 90, -0.4);
            if (z !== null) g2.push([x, z + rr(-0.6, 2), rr(0.7, 1.9) * (0.35 + 0.9 * q)]);
        }
    }
    tuft(g1, tG, [0.2, 0.27], [0.34, 0.48], [0.24, 0.36]);
    tuft(g2, tR, [0.16, 0.22], [0.24, 0.36], [0.16, 0.27]);
    const tF = (a, b) =>
        tex(256, 256, g => {
            for (let i = 0; i < 11; i++) {
                const x = rr(36, 220),
                    l = rr(120, 226),
                    e = x + rr(-26, 26);
                g.strokeStyle = '#5d7a35';
                g.lineWidth = 3.4;
                g.beginPath();
                g.moveTo(x, 0);
                g.quadraticCurveTo(x, l * 0.6, e, l);
                g.stroke();
                g.fillStyle = '#668840';
                g.beginPath();
                g.ellipse(x + 8, l * 0.4, 14, 5, 0.7, 0, 7);
                g.fill();
                const n = 7,
                    r = rr(10, 15);
                g.fillStyle = a;
                for (let k = 0; k < n; k++) {
                    const q = (k / n) * 6.283;
                    g.beginPath();
                    g.ellipse(e + Math.cos(q) * r * 0.8, l + Math.sin(q) * r * 0.62, r * 0.62, r * 0.4, q, 0, 7);
                    g.fill();
                }
                g.fillStyle = b;
                g.beginPath();
                g.arc(e, l, r * 0.36, 0, 7);
                g.fill();
            }
        });
    [
        ['#fbf6ea', '#eab53a'],
        ['#f2c23e', '#a86a18'],
        ['#a98bd0', '#f1dd9a']
    ].forEach((q, i) => {
        if (fl[i].length) tuft(fl[i], tF(...q));
    });
    /* rocks along the shore */
    {
        const rk = [0, 1, 2].map(() => {
            const g = new T.IcosahedronGeometry(1, 3),
                p = g.attributes.position,
                a = rr(0, 50);
            for (let i = 0; i < p.count; i++) {
                const v = V(p.getX(i), p.getY(i), p.getZ(i)),
                    k =
                        0.72 +
                        0.42 * nz(v.x * 1.5 + a, v.y * 1.5 + v.z * 1.2 + a) +
                        0.12 * nz(v.x * 5 + a, v.z * 5 + v.y * 4);
                p.setXYZ(i, v.x * k * 1.25, v.y * k * 0.66, v.z * k);
            }
            g.computeVertexNormals();
            return g;
        });
        const mr = new T.MeshStandardMaterial({ roughness: 0.95 });
        mr.onBeforeCompile = s => {
            s.vertexShader = s.vertexShader
                .replace('#include <common>', '#include <common>\nvarying vec3 wP;varying float uy;')
                .replace(
                    '#include <begin_vertex>',
                    '#include <begin_vertex>\nwP=(instanceMatrix*vec4(position,1.)).xyz;uy=normal.y;'
                );
            s.fragmentShader = s.fragmentShader
                .replace('#include <common>', `#include <common>\nvarying vec3 wP;varying float uy;${NOISE}`)
                .replace(
                    '#include <color_fragment>',
                    `#include <color_fragment>\ndiffuseColor.rgb*=.62+.6*fbm(wP.xz*4.+wP.y*5.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.16,.05),smoothstep(.45,.9,uy+.5*vn(wP.xz*3.)-.2)*.5);diffuseColor.rgb*=mix(.42,1.,smoothstep(.02,.2,wP.y));`
                );
        };
        const P = [[], [], []];
        for (let i = 0; i < 420; i++) {
            const s = rnd() < 0.5 ? -1 : 1,
                x = s * (x0 + rnd() * 50),
                z = shore(x, -6, 60, 0.15);
            if (z === null || nz(x * 0.5 + 9, 2) < 0.4) continue;
            P[i % 3].push([x, z + rr(-0.5, 0.7), rr(0.1, 0.3) * (rnd() < 0.12 ? 2.3 : 1)]);
        }
        for (let i = 0; i < 120; i++) {
            const a = rr(0, 6.28),
                r = rr(12, 15);
            const x = 35 + Math.cos(a) * r,
                z = 61 + Math.sin(a) * r * 0.87;
            if (gy(x, z) > -0.5) P[i % 3].push([x, z, rr(0.15, 0.5)]);
        }
        P.forEach((L, i) => {
            if (!L.length) return;
            const a = new T.InstancedMesh(rk[i], mr, L.length),
                c = new T.Color();
            L.forEach(([x, z, h], j) => {
                O.position.set(x, Math.max(gy(x, z), -0.12) + h * 0.12, z);
                O.rotation.set(rr(-0.2, 0.2), rr(0, 6.3), rr(-0.2, 0.2));
                O.scale.setScalar(h);
                O.updateMatrix();
                a.setMatrixAt(j, O.matrix);
                a.setColorAt(j, c.setHSL(rr(0.07, 0.12), rr(0.04, 0.12), rr(0.34, 0.55)));
            });
            a.castShadow = a.receiveShadow = true;
            a.frustumCulled = false;
            S.add(a);
        });
    }
    return { ...N, tuft, tG, hi, lo };
}
