/* turns hundreds of small parts into a few big ones, so that a normal laptop can keep up */
import * as T from 'three';
const plain = m =>
    m.isMeshStandardMaterial &&
    !m.map &&
    !m.transparent &&
    !m.userData.keep &&
    m.onBeforeCompile === T.Material.prototype.onBeforeCompile &&
    m.emissive.r + m.emissive.g + m.emissive.b === 0 &&
    !m.emissiveIntensity0;
function merge(list, uv, color) {
    let nv = 0,
        ni = 0;
    list.forEach(o => {
        nv += o.geometry.attributes.position.count;
        ni += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count;
    });
    const P = new Float32Array(nv * 3),
        N = new Float32Array(nv * 3),
        C = color && new Float32Array(nv * 3),
        X = uv && new Float32Array(nv * 2),
        I = new Uint32Array(ni);
    let a = 0,
        b = 0;
    const v = new T.Vector3(),
        nm = new T.Matrix3();
    list.forEach(o => {
        const g = o.geometry,
            p = g.attributes.position,
            n = g.attributes.normal,
            t = g.attributes.uv,
            c = o.material.color;
        nm.getNormalMatrix(o.matrixWorld);
        for (let i = 0; i < p.count; i++) {
            v.fromBufferAttribute(p, i)
                .applyMatrix4(o.matrixWorld)
                .toArray(P, (a + i) * 3);
            v.fromBufferAttribute(n, i)
                .applyMatrix3(nm)
                .normalize()
                .toArray(N, (a + i) * 3);
            if (C) c.toArray(C, (a + i) * 3);
            if (X && t) {
                X[(a + i) * 2] = t.getX(i);
                X[(a + i) * 2 + 1] = t.getY(i);
            }
        }
        const k = g.index ? g.index.count : p.count;
        for (let i = 0; i < k; i++) I[b + i] = a + (g.index ? g.index.getX(i) : i);
        a += p.count;
        b += k;
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(P, 3));
    g.setAttribute('normal', new T.BufferAttribute(N, 3));
    if (C) g.setAttribute('color', new T.BufferAttribute(C, 3));
    if (X) g.setAttribute('uv', new T.BufferAttribute(X, 2));
    g.setIndex(new T.BufferAttribute(I, 1));
    return g;
}
export function bake(S, skip) {
    S.updateMatrixWorld(true);
    const G = new Map(),
        D = [];
    S.traverse(o => {
        if (!o.isMesh || o.isInstancedMesh || o.isBatchedMesh || skip.includes(o) || !o.material.isMeshStandardMaterial)
            return;
        let r = o;
        while (r && !r.userData.dyn) r = r.parent;
        const m = o.material,
            pl = plain(m);
        if (r) {
            if (pl) D.push([o, r]);
            return;
        }
        const k = pl
            ? ['p', m.metalness > 0.05, m.side, m.flatShading, Math.round(m.roughness * 3), o.castShadow].join()
            : m.uuid + o.castShadow;
        if (!G.has(k)) G.set(k, [pl, []]);
        G.get(k)[1].push(o);
    });
    G.forEach(([pl, L]) => {
        if (L.length < 2 && !pl) return;
        const m = L[0].material,
            g = merge(L, !!m.map, pl);
        const mt = pl
            ? new T.MeshStandardMaterial({
                  vertexColors: true,
                  roughness: m.roughness,
                  metalness: m.metalness,
                  side: m.side,
                  flatShading: m.flatShading
              })
            : m;
        const o = new T.Mesh(g, mt);
        o.castShadow = L[0].castShadow;
        o.receiveShadow = true;
        o.renderOrder = L[0].renderOrder;
        o.frustumCulled = false;
        L.forEach(q => q.parent.remove(q));
        S.add(o);
    });
    if (!D.length) return () => {};
    /* everything that moves: one mesh, one matrix per part */
    const gs = new Map();
    let nv = 0,
        ni = 0;
    D.forEach(([o]) => {
        const g = o.geometry,
            k = g.parameters ? g.type + JSON.stringify(g.parameters) : g.uuid;
        o.userData.gk = k;
        if (!gs.has(k)) {
            gs.set(k, g);
            nv += g.attributes.position.count;
            ni += g.index.count;
        }
    });
    const bm = new T.BatchedMesh(D.length, nv, ni, new T.MeshStandardMaterial({ roughness: 0.85 }));
    bm.perObjectFrustumCulled = false;
    bm.sortObjects = false;
    bm.frustumCulled = false;
    bm.castShadow = bm.receiveShadow = true;
    const ids = new Map();
    gs.forEach((g, k) => {
        const q = new T.BufferGeometry();
        ['position', 'normal'].forEach(a => q.setAttribute(a, g.attributes[a]));
        q.setIndex(g.index);
        ids.set(k, bm.addGeometry(q));
    });
    const it = D.map(([o, r]) => {
        const i = bm.addInstance(ids.get(o.userData.gk));
        bm.setColorAt(i, o.material.color);
        o.layers.set(31);
        return [o, r, i, true];
    });
    S.add(bm);
    const roots = [...new Set(D.map(d => d[1]))];
    return () => {
        roots.forEach(r => r.visible && r.updateWorldMatrix(true, true));
        it.forEach(q => {
            const v = q[1].visible;
            if (v !== q[3]) {
                bm.setVisibleAt(q[2], v);
                q[3] = v;
            }
            if (v) bm.setMatrixAt(q[2], q[0].matrixWorld);
        });
    };
}
/* lamp light is drawn once into a small map of the campus instead of being worked out per lamp and pixel */
export function lampMap(L) {
    const w = 160,
        h = 128,
        d = new Uint16Array(w * h * 4),
        f = T.DataUtils.toHalfFloat,
        q = (x, y, z, l) => {
            const s = Math.max(0.75, Math.hypot(l[0] - x, l[1] - y, l[2] - z));
            return Math.pow(s, -1.7) * Math.max(0, 1 - (s / 15) ** 4) ** 2;
        };
    for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
            const x = -40 + ((i + 0.5) / w) * 80,
                z = -16 + ((j + 0.5) / h) * 64;
            let a = 0,
                b = 0,
                dx = 0,
                dz = 0,
                ws = 1e-6;
            L.forEach(l => {
                const e = q(x, 0.2, z, l);
                a += e;
                b += q(x, 3, z, l);
                const k = e * e;
                dx += (l[0] - x) * k;
                dz += (l[2] - z) * k;
                ws += k;
            });
            [a, b, dx / ws, dz / ws].forEach((v, k) => (d[(j * w + i) * 4 + k] = f(v)));
        }
    const t = new T.DataTexture(d, w, h, T.RGBAFormat, T.HalfFloatType);
    t.magFilter = t.minFilter = T.LinearFilter;
    t.needsUpdate = true;
    return t;
}
export function lampLit(S, U) {
    const seen = new Set();
    S.traverse(o => {
        const m = o.material;
        if (!m || !m.isMeshStandardMaterial || seen.has(m)) return;
        seen.add(m);
        const f = m.onBeforeCompile,
            key = m.userData.key || (f === T.Material.prototype.onBeforeCompile ? 'std' : f.toString());
        m.onBeforeCompile = (s, r) => {
            f.call(m, s, r);
            s.uniforms.uLmp = U.uLmp;
            s.uniforms.uLmC = U.uLmC;
            s.fragmentShader = s.fragmentShader
                .replace('#include <common>', '#include <common>\nuniform sampler2D uLmp;uniform vec3 uLmC;')
                .replace(
                    '#include <lights_fragment_end>',
                    `#include <lights_fragment_end>
 if(uLmC.r>.001){vec3 lp=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;vec2 lu=(lp.xz-vec2(-40.,-16.))/vec2(80.,64.);if(all(greaterThan(lu,vec2(0.)))&&all(lessThan(lu,vec2(1.)))){vec4 lq=texture2D(uLmp,lu);float le=mix(lq.r,lq.g,clamp((lp.y-.2)/2.8,0.,1.))*exp(-max(lp.y-3.4,0.)*.4);vec3 ld=normalize((viewMatrix*vec4(lq.b,3.2-lp.y,lq.a,0.)).xyz);reflectedLight.directDiffuse+=clamp(dot(normal,ld),0.,1.)*le*uLmC*BRDF_Lambert(material.diffuseColor);}}`
                );
        };
        m.customProgramCacheKey = () => key;
        m.needsUpdate = true;
    });
}
/* picture finishing: glow, sun rays, tone, all on small copies of the picture */
export function finisher(R, S, cam) {
    const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
        o = { type: T.HalfFloatType, depthBuffer: false },
        t = (n = 1) => Array.from({ length: n }, () => new T.WebGLRenderTarget(4, 4, o));
    const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }),
        q0 = t()[0],
        gd = t()[0],
        B = Array.from({ length: 5 }, () => t(2));
    const M = (f, u) =>
            new T.ShaderMaterial({
                uniforms: u,
                vertexShader: vs,
                fragmentShader: f,
                depthTest: false,
                depthWrite: false
            }),
        tx = () => ({ value: null }),
        v2 = () => ({ value: new T.Vector2() });
    const small = M(
        `uniform sampler2D t;uniform vec2 p;varying vec2 u;vec3 g(vec2 q){vec3 c=texture2D(t,q).rgb;float s=c.r+c.g+c.b;return s>=0.&&s<1e5?min(c,vec3(60.)):vec3(0.);}void main(){gl_FragColor=vec4((g(u+p)+g(u-p)+g(u+vec2(p.x,-p.y))+g(u+vec2(-p.x,p.y)))*.25,1.);}`,
        { t: tx(), p: v2() }
    );
    const blur = M(
        `uniform sampler2D t;uniform vec2 p;uniform float th;varying vec2 u;vec3 g(vec2 q){vec3 c=texture2D(t,q).rgb;return th>0.?c*smoothstep(th,th+.02,dot(c,vec3(.2126,.7152,.0722))):c;}void main(){vec3 c=g(u)*.1964;c+=(g(u+p*1.41)+g(u-p*1.41))*.2969;c+=(g(u+p*3.29)+g(u-p*3.29))*.0945;c+=(g(u+p*5.18)+g(u-p*5.18))*.0104;gl_FragColor=vec4(c,1.);}`,
        { t: tx(), p: v2(), th: { value: 0 } }
    );
    const god = M(
        `uniform sampler2D t;uniform vec2 uP;varying vec2 u;float h(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}void main(){vec2 d=(uP-u)*.72/26.;vec2 p=u+d*h(gl_FragCoord.xy);vec3 a=vec3(0.);float w=1.,s=0.;for(int i=0;i<26;i++){vec3 q=min(texture2D(t,p).rgb,vec3(2.4));a+=q*smoothstep(.62,1.3,max(q.r,q.g))*w;s+=w;w*=.941;p+=d;}gl_FragColor=vec4(a/s*vec3(1.,.8,.55)*smoothstep(.95,.1,length((uP-u)*vec2(1.5,1.))),1.);}`,
        { t: tx(), uP: v2() }
    );
    const fin = M(
        `uniform sampler2D t,q0,g,b0,b1,b2,b3,b4;uniform float uS;varying vec2 u;void main(){vec3 c=texture2D(t,u).rgb;float s=c.r+c.g+c.b;if(!(s>=0.&&s<1e5))c=texture2D(q0,u).rgb;c=min(c,vec3(60.));c+=.16*(.44*texture2D(b0,u).rgb+.52*texture2D(b1,u).rgb+.6*texture2D(b2,u).rgb+.68*texture2D(b3,u).rgb+.76*texture2D(b4,u).rgb);if(uS>.001)c+=uS*texture2D(g,u).rgb;gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
        { t: tx(), q0: tx(), g: tx(), b0: tx(), b1: tx(), b2: tx(), b3: tx(), b4: tx(), uS: { value: 0 } }
    );
    const pq = new T.Mesh(new T.PlaneGeometry(2, 2), fin),
        ps = new T.Scene(),
        oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    pq.frustumCulled = false;
    ps.add(pq);
    const go = (m, to) => {
        pq.material = m;
        R.setRenderTarget(to);
        R.render(ps, oc);
    };
    const picture = (gx, gy, gs) => {
        R.setRenderTarget(rt);
        R.render(S, cam);
        small.uniforms.t.value = rt.texture;
        small.uniforms.p.value.set(1 / rt.width, 1 / rt.height);
        go(small, q0);
        let src = q0;
        B.forEach(([a, b], i) => {
            blur.uniforms.t.value = src.texture;
            blur.uniforms.th.value = i ? 0 : 0.95;
            blur.uniforms.p.value.set(1 / a.width, 0);
            go(blur, a);
            blur.uniforms.th.value = 0;
            blur.uniforms.t.value = a.texture;
            blur.uniforms.p.value.set(0, 1 / a.height);
            go(blur, b);
            src = b;
        });
        if (gs > 0.001) {
            god.uniforms.t.value = q0.texture;
            god.uniforms.uP.value.set(gx, gy);
            go(god, gd);
        }
        const f = fin.uniforms;
        f.t.value = rt.texture;
        f.q0.value = q0.texture;
        f.g.value = gd.texture;
        B.forEach((b, i) => (f['b' + i].value = b[1].texture));
        f.uS.value = gs;
        go(fin, null);
    };
    picture.resize = (width, height) => {
        const part = k => [Math.max(2, Math.round(width / k)), Math.max(2, Math.round(height / k))];
        rt.setSize(width, height);
        q0.setSize(...part(4));
        gd.setSize(...part(4));
        B.forEach((pair, i) => pair.forEach(target => target.setSize(...part(4 << i))));
    };
    return picture;
}
