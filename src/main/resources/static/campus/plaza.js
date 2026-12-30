/* the campus square: fountain, flowers, cafe, lamps, people */
import * as T from 'three';
import { S, gy, NA, water, stone, NOISE, U, onNight, mirror } from './scene.js';
import { tex } from './nature.js';
import { person, bench, bike } from './life.js';
let sd = 5;
const rnd = () => {
        sd = (sd * 16807) % 2147483647;
        return sd / 2147483647;
    },
    rr = (a, b) => a + (b - a) * rnd();
const std = (c, r = 0.8, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const put = (g, m, x, y, z) => {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    S.add(o);
    return o;
};
export function plaza() {
    const y0 = 0.16,
        F = 23;
    const bs = put(
        new T.LatheGeometry(
            [
                [0, 0],
                [3.6, 0],
                [3.7, 0.12],
                [3.7, 0.5],
                [3.3, 0.52],
                [3.25, 0.3],
                [0, 0.3]
            ].map(a => new T.Vector2(...a)),
            72
        ),
        stone,
        0,
        y0,
        F
    );
    bs.material = std(0xcfc8be, 0.75);
    put(
        new T.LatheGeometry(
            [
                [0, 0],
                [0.34, 0],
                [0.24, 0.5],
                [0.3, 0.95],
                [1.15, 1.12],
                [1.2, 1.22],
                [1.05, 1.2],
                [0.2, 1.08],
                [0, 1.08]
            ].map(a => new T.Vector2(...a)),
            48
        ),
        bs.material,
        0,
        y0 + 0.25,
        F
    );
    const wm = new T.MeshStandardMaterial({
        color: 0x86aebb,
        roughness: 0.12,
        metalness: 0.1,
        emissive: 0x2c5560,
        emissiveIntensity: 0.35
    });
    const wd = put(new T.CircleGeometry(3.27, 60), wm, 0, y0 + 0.42, F);
    wd.rotation.x = -Math.PI / 2;
    const jet = new T.MeshStandardMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.42,
        roughness: 0.2,
        emissive: 0xffffff,
        emissiveIntensity: 0.12,
        depthWrite: false
    });
    const arc = (a, r0, r1, yb, h, ye, w) => {
        const p = [];
        for (let i = 0; i <= 14; i++) {
            const k = i / 14,
                r = r0 + (r1 - r0) * k;
            p.push(new T.Vector3(Math.cos(a) * r, yb + (ye - yb) * k + 4 * h * k * (1 - k), Math.sin(a) * r));
        }
        const o = put(new T.TubeGeometry(new T.CatmullRomCurve3(p), 24, w, 6), jet, 0, y0, F);
        o.castShadow = false;
    };
    for (let i = 0; i < 18; i++) arc((i / 18) * 6.283, 0.1, 0.85, 1.4, 0.55, 1.42, 0.02);
    for (let i = 0; i < 26; i++) arc((i / 26) * 6.283, 1.17, 1.85 + 0.1 * (i % 2), 1.42, 0.05, 0.43, 0.018);
    const N0 = U.uNight,
        GY = 0.16,
        upN = { push: onNight };
    const wd1 = std(0x9a6e42, 0.7),
        ir = std(0x20282b, 0.5, 0.5),
        soil = std(0x3a2b1e, 1),
        cv = std(0xefe6d6, 0.95),
        SK = [0xe2b08e, 0xb98160, 0x8a5a3c, 0xebc3a4],
        HR = [0x2a1c14, 0x15110f, 0x6b4426, 0x3a2a1e],
        SH = [0x2f5a6b, 0xb8553a, 0xe3dacb, 0x5c6b3c, 0xd9a441, 0x7a3b4a, 0x3e6b5e, 0x35506b],
        PT = [0x2a2f3a, 0x39424c, 0x4a5a6a, 0x2b2b30, 0x31404f];
    let pi = 0;
    const mk = (o = {}) => {
        const i = pi++;
        const p = person({
            skin: SK[i % 4],
            hair: HR[(i * 3 + 1) % 4],
            h: [1, 0.95, 1.03, 0.97][i % 4],
            shirt: SH[(i * 5 + 1) % 8],
            pants: PT[(i * 2) % 5],
            long: i % 2,
            ...o
        });
        S.add(p);
        return p;
    };
    const seat = (x, y, z, ry, o) => {
        const p = mk(o).sit(0.6 + 0.3 * rnd(), 0.1 + 0.1 * rnd());
        p.position.set(x, y, z);
        p.rotation.y = ry;
        p.head.rotation.y = rr(-0.4, 0.4);
        return p;
    };
    const flT = (a, b) =>
        tex(256, 256, g => {
            for (let i = 0; i < 13; i++) {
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
                g.ellipse(x + 8, l * 0.4, 16, 6, 0.7, 0, 7);
                g.fill();
                for (let k = 0; k < 7; k++) {
                    const q = (k / 7) * 6.283;
                    g.fillStyle = a;
                    g.beginPath();
                    g.ellipse(e + 10 * Math.cos(q), l + 8 * Math.sin(q), 8, 5.5, q, 0, 7);
                    g.fill();
                }
                g.fillStyle = b;
                g.beginPath();
                g.arc(e, l, 4.5, 0, 7);
                g.fill();
            }
        });
    const TW = flT('#fbf6ea', '#eab53a'),
        TV = flT('#9a80cc', '#f1dd9a'),
        TC = flT('#d8644a', '#f3cf7a');
    /* trees stand in seat-high stone rings with a wooden edge */
    const W1 = [],
        V1 = [],
        C1 = [],
        H1 = [];
    [-1, 1].forEach(s =>
        [11, 19, 27, 35].forEach((z, i) => {
            const o = put(
                new T.LatheGeometry(
                    [
                        [1.32, 0],
                        [1.75, 0],
                        [1.75, 0.4],
                        [1.32, 0.4],
                        [1.32, 0.1]
                    ].map(a => new T.Vector2(...a)),
                    56
                ),
                bs.material,
                s * 17,
                GY,
                z
            );
            const w = put(
                new T.LatheGeometry(
                    [
                        [1.28, 0.4],
                        [1.82, 0.4],
                        [1.82, 0.47],
                        [1.28, 0.47],
                        [1.28, 0.4]
                    ].map(a => new T.Vector2(...a)),
                    56
                ),
                wd1,
                s * 17,
                GY,
                z
            );
            w.material.flatShading = false;
            const e = put(new T.CircleGeometry(1.32, 40), soil, s * 17, GY + 0.3, z);
            e.rotation.x = -Math.PI / 2;
            for (let k = 0; k < 70; k++) {
                const a = rr(0, 6.283),
                    r = rr(0.35, 1.2);
                (i % 2 ? V1 : W1).push([s * 17 + Math.cos(a) * r, z + Math.sin(a) * r, rr(0.55, 0.78)]);
            }
            if ((i + (s > 0)) % 2) {
                const a = s > 0 ? -1.9 : 1.9;
                seat(s * 17 - s * 1.55, GY, z + 0.2, s > 0 ? -1.57 : 1.57);
                if (i < 3) seat(s * 17 - s * 1.42, GY, z - 0.62, s > 0 ? -1.9 : 1.9);
            }
        })
    );
    /* four flower beds around the fountain */
    for (let q = 0; q < 4; q++) {
        const a0 = (q * Math.PI) / 2 + 0.3,
            a1 = ((q + 1) * Math.PI) / 2 - 0.3,
            sh = new T.Shape();
        sh.absarc(0, 0, 7.5, a0, a1, false);
        sh.absarc(0, 0, 5.7, a1, a0, true);
        const g = new T.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false, curveSegments: 40 }),
            o = put(g, soil, 0, GY + 0.02, F);
        o.rotation.x = -Math.PI / 2;
        [7.5, 5.7].forEach(R => {
            const c = [];
            for (let i = 0; i <= 40; i++) {
                const a = a0 + ((a1 - a0) * i) / 40;
                c.push(new T.Vector3(Math.cos(a) * R, 0, -Math.sin(a) * R));
            }
            [a0, a1].forEach(() => 0);
            put(new T.TubeGeometry(new T.CatmullRomCurve3(c), 60, 0.11, 8), bs.material, 0, GY + 0.14, F);
        });
        [a0, a1].forEach(a => {
            const c = [5.7, 7.5].map(R => new T.Vector3(Math.cos(a) * R, 0, -Math.sin(a) * R));
            put(new T.TubeGeometry(new T.LineCurve3(...c), 2, 0.11, 8), bs.material, 0, GY + 0.14, F);
            c.forEach(q => put(new T.SphereGeometry(0.125, 16, 12), bs.material, q.x, GY + 0.14, F + q.z));
        });
        for (let i = 0; i < 620; i++) {
            const a = rr(a0 + 0.03, a1 - 0.03),
                k = rnd(),
                R = 5.85 + k * 1.5;
            const p = [Math.cos(a) * R, F - Math.sin(a) * R, rr(0.36, 0.52) + (k > 0.33 && k < 0.7 ? 0.16 : 0)];
            (k < 0.33 ? W1 : k < 0.7 ? V1 : C1).push(p);
        }
    }
    NA.tuft(W1, TW);
    NA.tuft(V1, TV);
    NA.tuft(C1, TC);
    /* lawn beyond the stone */
    {
        const L = [];
        for (let i = 0; i < 16000; i++) {
            const s = rnd() < 0.5 ? -1 : 1;
            L.push([s * (21.2 + Math.pow(rnd(), 1.4) * 18), rr(5, 48), rr(0.12, 0.24)]);
        }
        NA.tuft(L, NA.tG, [0.2, 0.25], [0.36, 0.48], [0.26, 0.36]);
    }
    /* benches look at the water */
    [
        [-9.6, 17.6],
        [9.6, 17.6],
        [-9.6, 28.6],
        [9.6, 28.6]
    ].forEach(([x, z], i) => {
        const b = bench(),
            ry = Math.atan2(-x, F - z);
        b.position.set(x, GY, z);
        b.rotation.y = ry;
        S.add(b);
        const n = i === 2 ? 0 : i === 1 ? 2 : 1;
        for (let k = 0; k < n; k++) {
            const d = n > 1 ? (k ? -0.42 : 0.42) : 0.3;
            seat(x + Math.cos(ry) * d, GY, z - Math.sin(ry) * d, ry, { book: i === 0 });
        }
    });
    [
        [0.9, 3.45],
        [1.35, 3.45],
        [3.9, 3.45]
    ].forEach(([a, R]) => {
        const x = Math.sin(a) * R,
            z = F + Math.cos(a) * R;
        seat(x, GY + 0.1, z, a);
    });
    /* cafe corner with parasols */
    const parasol = (x, z, c) => {
        put(new T.CylinderGeometry(0.03, 0.03, 2.5, 10), ir, x, GY + 1.25, z);
        const g = new T.ConeGeometry(1.5, 0.5, 8, 1, true),
            m = std(c, 0.95);
        m.side = T.DoubleSide;
        m.flatShading = true;
        put(g, m, x, GY + 2.45, z);
        put(new T.CylinderGeometry(0.42, 0.42, 0.035, 28), wd1, x, GY + 0.74, z);
        put(new T.CylinderGeometry(0.3, 0.34, 0.04, 24), ir, x, GY + 0.02, z);
        [0, 2.1, 4.2].forEach((a, i) => {
            a += x;
            const sx = x + Math.sin(a) * 0.82,
                sz = z + Math.cos(a) * 0.82,
                ry = a + Math.PI,
                ch = new T.Group();
            ch.position.set(sx, GY, sz);
            ch.rotation.y = ry;
            S.add(ch);
            const ad = (w, h, d, px, py, pz, mm) => {
                const o = new T.Mesh(new T.BoxGeometry(w, h, d), mm);
                o.position.set(px, py, pz);
                o.castShadow = true;
                ch.add(o);
            };
            ad(0.42, 0.035, 0.42, 0, 0.44, 0, wd1);
            ad(0.42, 0.3, 0.03, 0, 0.72, -0.2, wd1);
            [-0.18, 0.18].forEach(q => [-0.18, 0.18].forEach(w => ad(0.025, 0.44, 0.025, q, 0.22, w, ir)));
            if (i < 2) seat(sx, GY, sz, ry);
        });
        const cu = [-0.15, 0.17].forEach(q =>
            put(new T.CylinderGeometry(0.04, 0.03, 0.08, 12), cv, x + q, GY + 0.8, z + q * 0.6)
        );
    };
    [
        [10.4, 9.7, 0xefe3cf],
        [13.1, 11.9, 0xc8644a],
        [-12.4, 12.4, 0xefe3cf]
    ].forEach(a => parasol(...a));
    /* strings of warm bulbs between the lamps */
    const bm = new T.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffb866, emissiveIntensity: 0 }),
        BP = [];
    const str = (a, b, sag) => {
        const p = [];
        for (let i = 0; i <= 24; i++) {
            const k = i / 24;
            p.push(new T.Vector3().lerpVectors(a, b, k).add(new T.Vector3(0, -4 * sag * k * (1 - k), 0)));
            if (i % 2 && i < 24) BP.push(p[i].clone().add(new T.Vector3(0, -0.09, 0)));
        }
        const o = put(new T.TubeGeometry(new T.CatmullRomCurve3(p), 30, 0.011, 5), ir, 0, 0, 0);
        o.castShadow = false;
    };
    const LP = (s, z) => new T.Vector3(s * 13.6, GY + 3.3, z);
    [-1, 1].forEach(s => {
        str(LP(s, 15), LP(s, 23), 0.55);
        str(LP(s, 23), LP(s, 31), 0.55);
        str(LP(s, 15), new T.Vector3(s * 16.1, 3.9, 1.9), 0.6);
    });
    const bi = new T.InstancedMesh(new T.SphereGeometry(0.062, 12, 10), bm, BP.length),
        bo = new T.Object3D();
    BP.forEach((p, i) => {
        bo.position.copy(p);
        bo.updateMatrix();
        bi.setMatrixAt(i, bo.matrix);
    });
    bi.frustumCulled = false;
    S.add(bi);
    /* banners on the lamps, flags by the steps */
    const cloth = (col, w, h, big) => {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = Math.round((256 * h) / w);
        const g = c.getContext('2d');
        g.fillStyle = col;
        g.fillRect(0, 0, c.width, c.height);
        g.fillStyle = '#F4EADB';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = '600 ' + (big ? 120 : 128) + 'px Instrument Sans';
        g.letterSpacing = '-6px';
        g.fillText('CD', c.width / 2 - 3, c.height * (big ? 0.52 : 0.34));
        if (!big) {
            g.fillRect(64, c.height * 0.62, 128, 7);
            g.fillRect(64, c.height * 0.7, 128, 7);
            g.fillRect(64, c.height * 0.78, 78, 7);
        }
        const t = new T.CanvasTexture(c);
        t.colorSpace = T.SRGBColorSpace;
        t.anisotropy = 8;
        return new T.MeshStandardMaterial({ map: t, side: T.DoubleSide, roughness: 0.9 });
    };
    const mt = cloth('#1F4E57', 0.56, 1.25),
        mr = cloth('#B4513A', 0.56, 1.25);
    [-1, 1].forEach(s =>
        [15, 23, 31].forEach((z, i) => {
            put(new T.PlaneGeometry(0.56, 1.25), i % 2 ? mr : mt, s * 13.6 - s * 0.36, GY + 2.2, z);
            [2.84, 1.56].forEach(y => {
                const o = put(new T.CylinderGeometry(0.012, 0.012, 0.62, 6), ir, s * 13.6 - s * 0.33, GY + y, z);
                o.rotation.z = 1.5708;
            });
        })
    );
    [
        ['#1F4E57', -19.6, 6.9],
        ['#EFE3CF', -21.2, 6.9],
        ['#B4513A', -22.8, 6.9]
    ].forEach(([c, x, z], i) => {
            put(new T.CylinderGeometry(0.035, 0.055, 7.4, 10), std(0xd8d8d4, 0.35, 0.6), x, GY + 3.7, z);
            const g = new T.PlaneGeometry(1.75, 1.1, 24, 8),
                p = g.attributes.position;
            for (let k = 0; k < p.count; k++) {
                const u = (p.getX(k) + 0.875) / 1.75;
                p.setZ(k, 0.17 * u * Math.sin(u * 7.5 + i * 1.3));
                p.setY(k, p.getY(k) - 0.16 * u * u);
                p.setX(k, p.getX(k) * (1 - 0.05 * u));
            }
            g.computeVertexNormals();
            const m = cloth(c, 1.75, 1.1, 1);
            if (i === 1) {
                m.map.image.getContext('2d').fillStyle = '#EFE3CF';
            }
            put(g, i === 1 ? std(0xefe3cf, 0.9) : m, x + 0.9, GY + 6.75, z).material.side = T.DoubleSide;
        });
    /* bicycles in a rack, friends who talk */
    for (let i = 0; i < 6; i++) {
        const b = bike([0x2e6a72, 0xb4472c, 0xe0d6c4, 0x394a2f, 0xd9a441, 0x2a2f3a][i]);
        b.position.set(19.6, GY, 18.6 + i * 0.66);
        b.rotation.set(0.07, 0.12, 0);
        S.add(b);
        const h = put(new T.TorusGeometry(0.36, 0.022, 8, 24, Math.PI), ir, 19.6, GY + 0.35, 18.9 + i * 0.66);
        h.scale.y = 1.2;
    }
    [
        [6.6, 13.4, 0.9],
        [7.5, 14, -2.1],
        [6.5, 14.5, 2.3],
        [-6.4, 31.8, 1.4],
        [-5.4, 32, -1.7]
    ].forEach(([x, z, ry]) => {
        const p = mk({ bag: rnd() < 0.5 ? 0x6b4a2e : 0 }).stand();
        p.position.set(x, GY, z);
        p.rotation.y = ry;
    });
    upN.push(n => {
        bm.emissiveIntensity = 0.25 + n * 5;
        wm.emissiveIntensity = 0.25 + n * 0.75;
        jet.emissiveIntensity = 0.1 + n * 0.35;
    });
    /* wet stone that mirrors the windows */
    const rf = water.material.uniforms,
        m = new T.ShaderMaterial({
            uniforms: {
                tDiffuse: rf.tDiffuse,
                textureMatrix: rf.textureMatrix,
                uH: U.uH,
                uWt: (mirror.amount = { value: 1 })
            },
            transparent: true,
            depthWrite: false,
            vertexShader: `uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 wP;void main(){wP=(modelMatrix*vec4(position,1.)).xyz;vUv=textureMatrix*vec4(wP.x,60.-wP.z,wP.y-.17,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
        });
    const wet = new T.Mesh(new T.PlaneGeometry(42, 42.4), m);
    wet.rotation.x = -Math.PI / 2;
    wet.position.set(0, 0.178, 24.8);
    wet.renderOrder = 1;
    S.add(wet);
    mirror.wet = wet;
    m.fragmentShader = `uniform sampler2D tDiffuse;uniform vec3 uH;uniform float uWt;varying vec4 vUv;varying vec3 wP;${NOISE}
 void main(){vec3 v=cameraPosition-wP;float d=length(v);vec2 sl=wP.xz/1.8,sf=abs(fract(sl)-.5);float jt=smoothstep(.485,.497,max(sf.x,sf.y));vec4 u=vUv;vec2 o=(vec2(vn(wP.xz*9.),vn(wP.xz*9.+7.))-.5)*.004+(vec2(h21(floor(sl)),h21(floor(sl)+4.))-.5)*.006;u.xy+=o*u.w;vec3 r=vec3(0.);float w=0.;for(int i=-2;i<=2;i++){float k=1.-abs(float(i))*.3;r+=texture2DProj(tDiffuse,u+vec4(0.,float(i)*.008*u.w,0.,0.)).rgb*k;w+=k;}r/=w;float wet=smoothstep(.34,.66,fbm(wP.xz*.2+3.));float f=.2+.8*pow(1.-clamp(v.y/d,0.,1.),3.);float a=f*mix(.28,.8,wet)*(1.-.7*jt)*uWt*step(4.6,wP.z)*smoothstep(3.8,4.2,length(wP.xz-vec2(0.,23.)));gl_FragColor=vec4(r,a);}`;
}
