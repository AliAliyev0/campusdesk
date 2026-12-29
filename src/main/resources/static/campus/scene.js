import * as T from 'three';
import { Reflector } from '/vendor/three/Reflector.js';
import { nature } from './nature.js';
import { life } from './life.js';
import { bake, lampMap, lampLit, finisher } from './optimize.js';
await Promise.all([400, 500, 600].map(weight => document.fonts.load(weight + ' 40px Instrument Sans', 'Aş09')));
/** Size of the picture in CSS pixels, and how many drawn pixels one of them gets. */
export const view = { width: innerWidth, height: innerHeight, sharpness: 1 };
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
    mix = (a, b, k) => a + (b - a) * k,
    ss = x => {
        x = cl(x);
        return x * x * (3 - 2 * x);
    },
    io = x => {
        x = cl(x);
        return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    },
    out = x => 1 - Math.pow(1 - cl(x), 3);
let sd = 7;
const rnd = () => {
    sd = (sd * 16807) % 2147483647;
    return sd / 2147483647;
};
const R = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
R.shadowMap.enabled = true;
R.shadowMap.type = T.PCFShadowMap;
R.toneMapping = T.ACESFilmicToneMapping;
R.toneMappingExposure = 1;
export const canvas = R.domElement;
export const S = new T.Scene();
export const cam = new T.PerspectiveCamera(30, 16 / 9, 0.1, 900);
/* ---- grid: 28 half hours from 08:00 to 22:00 x 3 rooms ---- */
export const G = { nx: 28, ny: 3, px: 0.75, py: 2.32, ow: 0.59, oh: 1.74, x0: -7.95, y0: 1.5 };
export const cx = c => G.x0 + (c + 0.5) * G.px,
    cy = r => G.y0 + r * G.py + G.oh / 2;
const XR = G.x0 + G.nx * G.px,
    YT = G.y0 + (G.ny - 1) * G.py + G.oh,
    WL = 5.8,
    XL = G.x0 - WL,
    XE = XR + 0.7,
    PT = YT + 0.95;
/* ---- shared uniforms ---- */
const lit = new T.DataTexture(new Float32Array(G.nx * G.ny * 4), G.nx, G.ny, T.RGBAFormat, T.FloatType);
lit.magFilter = lit.minFilter = T.NearestFilter;
/* the student's own quarters of an hour are lit white */
const own = new T.DataTexture(new Uint8Array(G.nx * 2 * G.ny), G.nx * 2, G.ny, T.RedFormat);
own.unpackAlignment = 1;
own.magFilter = own.minFilter = T.NearestFilter;
const U = {
    uLit: { value: lit },
    uT: { value: 0 },
    uNight: { value: 0 },
    uZ: { value: new T.Color() },
    uM: { value: new T.Color() },
    uH: { value: new T.Color() },
    uSun: { value: new T.Vector3(1, 1, 1) },
    uSunC: { value: new T.Color() },
    uGrid: { value: new T.Vector4(G.x0, G.y0, G.px, G.py) },
    uO: { value: new T.Vector4(G.ow, G.oh, G.nx, G.ny) },
    uIn: { value: 0 },
    uGl: { value: new T.Vector3(-0.2, 0.112, 1) },
    uMist: { value: 0 },
    uBeam: { value: 0 },
    uOwn: { value: own },
    uMe: { value: new T.Vector3(0, 0, 0) }
};
/** Shows the student at the desk of a window: k from 0, nobody, to 1. */
export const sitAt = (room, slot, k) => U.uMe.value.set(G.ny - 1 - room, slot / 2, k);
export const glow = k => {
    U.uIn.value = k;
    S.fog.density = mix(0.0034, 0.0032, k);
    g1.set(U.uSun.value.x, Math.max(U.uSun.value.y, 0.02) * 0.6, -0.75)
        .lerp(U.uGl.value, k)
        .normalize();
    NA.uGd.value.copy(g1);
    NA.uGc.value.copy(U.uSunC.value).multiplyScalar(mix(0.9, 2.2, k) * (1 - night * 0.55 * (1 - k)));
};
const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}`;
/* ---- sky with ridges, clouds and stars ---- */
const SKYF = `uniform vec3 uZ,uM,uH,uSun,uSunC;uniform float uNight,uT,uIn;uniform vec3 uGl;varying vec3 vD;${NOISE}
vec3 sky(vec3 d){float y=max(d.y,0.);vec3 c=mix(uH,uM,smoothstep(0.,.17,y));c=mix(c,uZ,smoothstep(.1,.6,y));
 vec3 g=normalize(mix(vec3(uSun.x,max(uSun.y,.02)*.6,-.75),uGl,uIn));float s=max(dot(normalize(d),g),0.);c+=uSunC*(.5*pow(s,9.)*(1.-.55*uIn)+.35*pow(s,60.));c=mix(c,c*vec3(.86,.9,1.04),uIn);c+=uIn*(vec3(1.,.42,.16)*.55*pow(s,26.)+vec3(1.,.62,.3)*.4*pow(s,300.)+vec3(3.2,2.1,1.1)*smoothstep(.99962,.99974,s));
 float bk=smoothstep(-.25,.25,normalize(d).z);vec2 q=vec2(atan(d.x,-d.z)*2.2+uT*.006,y*13.),q2=vec2(atan(-d.x,d.z)*2.2+21.+uT*.006,y*13.);float cl=0.;if(bk<1.)cl+=(1.-bk)*fbm(q*vec2(1.3,.9)+vec2(3.,uT*.004));if(bk>0.)cl+=bk*fbm(q2*vec2(1.3,.9)+vec2(3.,uT*.004));float band=smoothstep(.03,.12,y)*(1.-smoothstep(.34,.6,y));
 float m=smoothstep(.5,.78,cl)*band;vec3 cc=mix(uH*1.12+uSunC*.18,uM,.25+.3*uNight);c=mix(c,cc,m*mix(.72,.34,uNight));
 vec2 sp=d.xy/(abs(d.z)+.35)*210.;float st=h21(floor(sp));float tw=step(.994,st)*smoothstep(.2,.0,length(fract(sp)-.5));c+=tw*uNight*smoothstep(.12,.4,y)*(1.-m)*vec3(.8,.88,1.)*(.35+.65*h21(floor(sp)+3.));return c;}
void main(){vec3 d=normalize(vD);vec3 c=sky(d);float az=atan(d.x,-d.z),az2=atan(-d.x,d.z)+11.,bk=smoothstep(-.25,.25,d.z);
 for(int i=0;i<4;i++){float f=float(i);float h=.105-.022*f+(.075-.012*f)*(mix(fbm(vec2(az*(2.2+f*1.3)+f*9.7,f*3.1)),fbm(vec2(az2*(2.2+f*1.3)+f*9.7,f*3.1)),bk)-.5)*(1.-.45*uIn)+.0016*(mix(vn(vec2(az*(90.+f*60.),f)),vn(vec2(az2*(90.+f*60.),f)),bk)-.5)*f;
  float k=smoothstep(h+.0012,h-.0012,d.y);vec3 far=mix(uH,uM,.55);vec3 near=mix(vec3(.055,.12,.13),uM*.35,.35)*mix(1.,.42,uNight)*(1.-.35*uIn);vec3 rc=mix(far,near,pow((f+1.)/4.,1.25)*.88);rc=mix(rc,uH,.42*smoothstep(h,-.01,d.y)*(1.-f*.18));c=mix(c,rc,k);}
 gl_FragColor=vec4(c,1.);}`;
const sky = new T.Mesh(
    new T.SphereGeometry(600, 64, 40),
    new T.ShaderMaterial({
        uniforms: U,
        side: T.BackSide,
        depthWrite: false,
        vertexShader: `varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
        fragmentShader: SKYF
    })
);
sky.frustumCulled = false;
S.add(sky);
S.fog = new T.FogExp2(0xffffff, 0.0052);
/* ---- lights ---- */
const sun = new T.DirectionalLight(0xffffff, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(3072, 3072);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 24, bottom: -12, near: 1, far: 160 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.03;
sun.shadow.radius = 5;
S.add(sun, sun.target);
const hemi = new T.HemisphereLight(0xffffff, 0xffffff, 1);
S.add(hemi);
const fill = new T.DirectionalLight(0xffffff, 0.5);
fill.position.set(-6, 10, 30);
S.add(fill);
/* ---- stone ---- */
const stone = new T.MeshStandardMaterial({ color: 0xdad6d2, roughness: 0.82 });
stone.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uLit: U.uLit, uGrid: U.uGrid, uO: U.uO, uNight: U.uNight });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP,wN;').replace(
        '#include <project_vertex>',
        `#include <project_vertex>
 vec4 wp4=vec4(transformed,1.);vec3 wn3=objectNormal;
 #ifdef USE_INSTANCING
 wp4=instanceMatrix*wp4;
 #endif
 wP=(modelMatrix*wp4).xyz;wN=normalize(mat3(modelMatrix)*wn3);`
    );
    s.fragmentShader = s.fragmentShader
        .replace(
            '#include <common>',
            `#include <common>\nvarying vec3 wP,wN;uniform sampler2D uLit;uniform vec4 uGrid,uO;uniform float uNight;${NOISE}`
        )
        .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
 vec2 sq=abs(wN.x)>.5?wP.zy:abs(wN.y)>.5?wP.xz:wP.xy;float gr=fbm(sq*vec2(1.1,3.1))*.6+vn(sq*38.)*.22+vn(sq*vec2(.5,.22)+7.)*.4;diffuseColor.rgb*=.8+.33*gr;float po=vn(sq*vec2(16.,46.)),st1=fbm(sq*vec2(.7,7.)+3.);diffuseColor.rgb*=1.-.13*smoothstep(.7,.92,po)*smoothstep(.35,.7,st1);diffuseColor.rgb*=.93+.13*st1;
 vec2 sb=floor(vec2(sq.x/1.93+.5*mod(floor(sq.y/1.16),2.),sq.y/1.16));diffuseColor.rgb*=.955+.09*h21(sb+3.);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,1.,.93),h21(sb+9.));
 if(abs(wN.y)<.5){float dr=fbm(vec2(sq.x*3.4,sq.y*.28));diffuseColor.rgb*=1.-.17*smoothstep(.5,.78,dr);diffuseColor.rgb*=mix(.84,1.,smoothstep(.85,1.7,wP.y+.5*vn(sq*2.)));}
 if(abs(wN.z)>.5&&wP.z>-.1){float jx=wP.x<uGrid.x-.1?abs(fract((wP.x-uGrid.x)/1.93)-.5)*1.93:1.;float jy=abs(fract((wP.y-uGrid.y+.29)/uGrid.w)-.5)*uGrid.w;float jl=max(smoothstep(.018,.006,abs(jx-.965)),smoothstep(.018,.006,abs(jy-uGrid.w*.5)));diffuseColor.rgb*=1.-.3*jl;}
 float inz=smoothstep(.02,-.7,wP.z)*step(-1.2,wP.z);diffuseColor.rgb*=mix(1.,.72,inz);`
        )
        .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
 if(abs(wN.z)<.5&&wP.z<.01&&wP.z>-1.2){vec2 g=(wP.xy+wN.xy*.14-uGrid.xy)/uGrid.zw;if(g.x>0.&&g.y>0.&&g.x<uO.z&&g.y<uO.w){vec4 L=texture2D(uLit,(floor(g)+.5)/uO.zw);float k=smoothstep(.12,-.68,wP.z);totalEmissiveRadiance+=L.rgb*L.a*k*k*(wN.y>.5?.55:wN.y<-.5?.42:.36);}}`
        );
};
const box = (w, h, d, x, y, z, m = stone) => {
    const o = new T.Mesh(new T.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    S.add(o);
    return o;
};
const DEP = 1,
    wAll = XE - XL,
    mx = (XE + XL) / 2;
box(wAll, PT, 6, mx, PT / 2, -DEP - 3.02); // body
box(WL - 0.06, PT - 0.9, DEP + 0.02, XL + WL / 2 - 0.03, 0.9 + (PT - 0.9) / 2, -DEP / 2); // wing
box(XE - XR, PT - 0.9, DEP + 0.02, (XE + XR) / 2, 0.9 + (PT - 0.9) / 2, -DEP / 2);
for (let r = 0; r <= G.ny; r++) {
    const lo = r ? G.y0 + (r - 1) * G.py + G.oh : 0.9,
        hi = r < G.ny ? G.y0 + r * G.py : PT;
    box(XR - G.x0 + 0.1, hi - lo, DEP, (G.x0 + XR) / 2, (hi + lo) / 2, -DEP / 2);
}
for (let c = 0; c <= G.nx; c++) {
    const big = c % 2 === 0,
        w = big ? 0.21 : 0.075;
    box(w, YT - G.y0, big ? DEP : DEP * 0.72, G.x0 + c * G.px, (YT + G.y0) / 2, big ? -DEP / 2 : -DEP / 2 - DEP * 0.14);
}
box(wAll + 0.9, 0.17, DEP + 6.65, mx, PT + 0.085, -DEP / 2 - 2.98); // roof
for (let i = 0; i < 5; i++)
    box(wAll + 2 + i * 1.3, 0.18, 8 + i * 1.1, mx, 0.81 - i * 0.18, -DEP - 2.6 + i * 0.55 + 0.4); // steps
/* ---- windows with depth ---- */
const winU = { ...U, uCam: { value: new T.Vector3() } };
/** Marks a quarter of an hour of a room, counted from 08:00, as the student's own: k from 0 to 1. */
export function setOwn(room, quarter, k) {
    own.image.data[(G.ny - 1 - room) * G.nx * 2 + quarter] = Math.round(k * 255);
    own.needsUpdate = true;
}
const win = new T.Mesh(
    new T.PlaneGeometry(XR - G.x0, YT - G.y0 + 0.02),
    new T.ShaderMaterial({
        uniforms: winU,
        vertexShader: `varying vec3 wP;void main(){vec4 p=modelMatrix*vec4(position,1.);wP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
        fragmentShader: `uniform sampler2D uLit,uOwn;uniform vec4 uGrid,uO;uniform vec3 uCam,uMe;uniform float uNight,uT;varying vec3 wP;${NOISE}
float rb(vec2 p,vec2 c,vec2 b,float r){vec2 q=abs(p-c)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}float cv(float d){float w=max(fwidth(d),.002);return smoothstep(w,-w,d);}
void main(){vec2 g=(wP.xy-uGrid.xy)/uGrid.zw;vec2 id=clamp(floor(g),vec2(0),uO.zw-1.);vec4 L=texture2D(uLit,(id+.5)/uO.zw);L.rgb=mix(L.rgb,vec3(1.75,1.62,1.42),texture2D(uOwn,vec2(clamp(g.x/uO.z,.0,.9999),(id.y+.5)/uO.w)).r);
 float y=wP.y-uGrid.y-id.y*uGrid.w,h=uO.y;vec3 v=normalize(wP-uCam);float tz=2.6/max(-v.z,.02),ty=v.y>0.?(h-y)/v.y:-y/v.y;float t=min(tz,ty);vec3 p=vec3(wP.x,y,0.)+v*t;float d=-p.z/2.6;
 float i;if(tz<ty){i=.62+.5*smoothstep(0.,h,p.y);}else if(v.y>0.){float st=smoothstep(.16,.1,abs(fract(p.x/1.5)-.5));i=.95+1.1*st*(1.-d*.4);}else i=.5+.22*d;
 i*=1.-.28*smoothstep(.5,.0,min(fract(g.x),1.-fract(g.x))*2.);
 float pw=uGrid.z*2.,sc=h/1.74;bool lab=id.y>1.5;float pid=floor(id.x/2.);
 if(tz<ty&&!lab){vec2 b=vec2((p.x-uGrid.x)/pw,p.y/h);float sid=floor(b.x*1.35);vec2 c=vec2(fract(b.x*1.35),(b.y-.34)/.56);if(h21(vec2(sid,id.y+4.))>.38&&c.y>0.&&c.y<1.&&c.x>.08&&c.x<.92){float ro=floor(c.y*4.),bk=floor(c.x*15.);float hh=.5+.42*h21(vec2(bk+sid*17.,ro));i*=fract(c.y*4.)>hh?.8:.72+.42*h21(vec2(bk,ro+sid*5.));if(fract(c.y*4.)<.06)i*=.75;}}
 float zp=1.15*sc,tp=zp/max(-v.z,.02);vec3 f=vec3(wP.x,y,0.)+v*tp;vec3 em=vec3(0.);if(tp<t&&f.y>0.&&f.y<h){vec2 q=vec2((f.x-uGrid.x-(floor((f.x-uGrid.x)/pw)+.5)*pw),f.y)/sc;float fid=floor((f.x-uGrid.x)/pw);
  float dk=cv(rb(q,vec2(0.,.62),vec2(.6,.022),.01));dk=max(dk,cv(rb(q,vec2(-.55,.31),vec2(.018,.31),.005)));dk=max(dk,cv(rb(q,vec2(.55,.31),vec2(.018,.31),.005)));
  float me=(abs(id.y-uMe.x)<.5&&abs(fid-floor(uMe.y))<.5)?uMe.z:0.;float ch=max(cv(rb(q,vec2(.12,.56),vec2(.15,.2),.05)),cv(rb(q,vec2(.12,.2),vec2(.014,.2),.004)));
  if(lab){dk=max(dk,cv(rb(q,vec2(-.27,.83),vec2(.19,.125),.012)));dk=max(dk,cv(rb(q,vec2(.29,.83),vec2(.19,.125),.012)));dk=max(dk,cv(rb(q,vec2(-.27,.68),vec2(.02,.05),.004)));dk=max(dk,cv(rb(q,vec2(.29,.68),vec2(.02,.05),.004)));}
  else{dk=max(dk,cv(rb(q,vec2(-.4,.78),vec2(.009,.15),.004)));float lx=abs(q.x+.36),ly=q.y-.9;float sh=cv(max(lx-.05-.55*max(0.,.1-ly),abs(ly-.05)-.05));em+=vec3(1.7,1.15,.6)*sh;em+=vec3(1.,.62,.28)*.5*smoothstep(.42,0.,length(vec2(q.x+.36,(q.y-.76)*1.2)))*step(.62,q.y);float bo=max(cv(rb(q,vec2(.36,.665),vec2(.12,.02),.004)),cv(rb(q,vec2(.34,.7),vec2(.1,.016),.004)));dk=max(dk,bo*.75);dk=max(dk,ch*(1.-me)*.8);}
  float br=.012*sin(uT*1.4),px=fract(uMe.y)>.25?.54:-.12;float pe=max(cv(length((q-vec2(px,1.17+br))/vec2(.088,.112))-1.),cv(rb(q,vec2(px,.82+br),vec2(.175,.24),.12)));pe=max(pe,cv(rb(q,vec2(px,1.04+br),vec2(.045,.08),.03)));dk=max(dk,pe*me);i*=1.-dk*mix(.68,.9,me);em*=1.-.8*pe*me;em*=1.-dk*.0;}
 em*=L.a*mix(.35,.8,uNight);gl_FragColor=vec4(L.rgb*L.a*i+em+vec3(.012,.022,.028),1.);}`
    })
);
win.position.set((G.x0 + XR) / 2, (YT + G.y0) / 2, -0.8);
S.add(win);
/* ---- glass that mirrors the sky ---- */
const glass = new T.Mesh(
    new T.PlaneGeometry(XR - G.x0, YT - G.y0),
    new T.ShaderMaterial({
        uniforms: U,
        transparent: true,
        depthWrite: false,
        vertexShader: `varying vec3 wP;void main(){vec4 p=modelMatrix*vec4(position,1.);wP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
        fragmentShader: `uniform vec3 uH,uM,uZ;uniform vec4 uGrid;uniform float uNight,uT;varying vec3 wP;${NOISE}
 void main(){vec2 id=floor((wP.xy-uGrid.xy)/uGrid.zw);vec3 v=normalize(wP-cameraPosition),r=vec3(v.xy,-v.z);r.xy+=(vec2(h21(id),h21(id+7.))-.5)*vec2(.05,.035);r=normalize(r);float e=r.y+.16;vec2 q=vec2(r.x/r.z*5.+uT*.01,e*16.);float cu=smoothstep(.45,.75,fbm(q));vec3 c=mix(uH,uM,smoothstep(0.,.2,e));c=mix(c,mix(uH,vec3(1.),.35),cu*.75);float tr=.045+.05*fbm(vec2(r.x/r.z*22.,3.));c=mix(vec3(.05,.09,.07),c,smoothstep(tr-.006,tr+.006,e));
 float fr=pow(max(1.-abs(v.z),0.),3.);gl_FragColor=vec4(c,mix(.075,.05,uNight)+.6*max(fr,0.));}`
    })
);
glass.position.set((G.x0 + XR) / 2, (YT + G.y0) / 2, -0.3);
glass.renderOrder = 2;
S.add(glass);
/* ---- blinds ---- */
const NS = 8,
    sm = new T.MeshStandardMaterial({ color: 0x1d4048, roughness: 0.55, metalness: 0.25 });
const sl = new T.InstancedMesh(new T.BoxGeometry(G.ow + 0.04, (G.oh / NS) * 1.02, 0.035), sm, G.nx * G.ny * NS);
sl.castShadow = sl.receiveShadow = true;
sl.frustumCulled = false;
S.add(sl);
const m4 = new T.Matrix4(),
    qt = new T.Quaternion(),
    ex = new T.Vector3(1, 0, 0),
    v1 = new T.Vector3();
const shut = [],
    wide = new T.Vector3(1, 1, 1);
/**
 * One window: colour and strength of its light, and how far the blind is down (0 to 1). A blind can cover only the part
 * from the first to the second fraction of the window, for bookings that start at a quarter.
 */
export function setCell(room, slot, col, strength, closed, from = 0, to = 1) {
    const r = G.ny - 1 - room,
        i = r * G.nx + slot,
        d = lit.image.data;
    d[i * 4] = col.r;
    d[i * 4 + 1] = col.g;
    d[i * 4 + 2] = col.b;
    d[i * 4 + 3] = strength;
    lit.needsUpdate = true;
    const state = closed * 100 + from * 10 + to;
    if (shut[i] === state) return;
    shut[i] = state;
    const x = cx(slot) + ((from + to) / 2 - 0.5) * G.ow,
        yt = G.y0 + r * G.py + G.oh,
        sh = G.oh / NS;
    wide.x = to - from;
    for (let k = 0; k < NS; k++) {
        const y = mix(yt - 0.03 - k * 0.024, yt - (k + 0.5) * sh, closed),
            an = mix(-1.5, -0.34, ss(closed * 1.5 - 0.5));
        qt.setFromAxisAngle(ex, an);
        sl.setMatrixAt(i * NS + k, m4.compose(v1.set(x, y, -0.46), qt, wide));
    }
    sl.instanceMatrix.needsUpdate = true;
}
/* ---- frame that glides over the chosen windows ---- */
const fm = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, emissive: 0xffffff, emissiveIntensity: 0.25 });
export const frame = new T.Group();
const fb = [0, 1, 2, 3].map(() => {
    const o = new T.Mesh(new T.BoxGeometry(1, 1, 1), fm);
    o.castShadow = true;
    frame.add(o);
    return o;
});
frame.userData.dyn = 1;
S.add(frame);
export function setFrame(x, y, w, h, z, col) {
    const t = 0.1,
        D = 0.62 + z;
    frame.visible = z > 0.004;
    [
        [0, h / 2, w + t, t],
        [0, -h / 2, w + t, t],
        [-w / 2, 0, t, h + t],
        [w / 2, 0, t, h + t]
    ].forEach((a, i) => {
        fb[i].position.set(x + a[0], y + a[1], z - D / 2);
        fb[i].scale.set(a[2], a[3], D);
    });
    fm.color.copy(col);
    fm.emissive.copy(col);
}
/* ---- lettering on the building ---- */
export const ink = new T.Color(0x14262e),
    pale = new T.Color(0xfff3e0),
    letters = [];
export function text(str, size, x, y, z = 0.02, wt = 500, al = 'left') {
    const F = 150,
        c = document.createElement('canvas'),
        g = c.getContext('2d');
    const f = `${wt} ${F}px Instrument Sans`;
    g.font = f;
    g.letterSpacing = '-3px';
    const w = Math.ceil(g.measureText(str).width) + 20;
    c.width = w;
    c.height = F * 1.4;
    g.font = f;
    g.letterSpacing = '-3px';
    g.fillStyle = '#fff';
    g.textBaseline = 'alphabetic';
    g.fillText(str, 8, F * 1.02);
    const t = new T.CanvasTexture(c);
    t.anisotropy = 16;
    t.colorSpace = T.SRGBColorSpace;
    const k = size / F;
    const m = new T.Mesh(
        new T.PlaneGeometry(w * k, F * 1.4 * k),
        new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })
    );
    m.position.set(x + (al === 'left' ? (w * k) / 2 - 8 * k : al === 'right' ? (-w * k) / 2 : 0), y, z);
    S.add(m);
    letters.push(m);
    return m;
}
const remove = mesh => {
    mesh.removeFromParent();
    letters.splice(letters.indexOf(mesh), 1);
    mesh.geometry.dispose();
    mesh.material.map.dispose();
    mesh.material.dispose();
};
let names = [];
/** Writes the names of the rooms, from top to bottom, with a short note below. */
export function nameRooms(rooms) {
    names.forEach(remove);
    names = rooms.flatMap(([name, note], i) => {
        const y = cy(G.ny - 1 - i);
        const title = text(name, 0.62, XL + 0.62, y + 0.2);
        const room = WL - 1.1,
            width = title.geometry.parameters.width;
        if (width > room) {
            title.scale.setScalar(room / width);
            title.position.x = XL + 0.62 + room / 2;
        }
        return note ? [title, text(note, 0.36, XL + 0.64, y - 0.4, 0.02, 400)] : [title];
    });
}
export const hours = Array.from({ length: 14 }, (_, h) =>
    text(String(h + 8).padStart(2, '0') + ':00', 0.36, G.x0 + h * 2 * G.px - 0.02, YT + 0.36, 0.02, 600)
);
/* ---- ground, water ---- */
const hash = (x, y) => {
        const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
        return s - Math.floor(s);
    },
    nz = (x, y) => {
        const i = Math.floor(x),
            j = Math.floor(y),
            f = ss(x - i),
            g = ss(y - j);
        return mix(mix(hash(i, j), hash(i + 1, j), f), mix(hash(i, j + 1), hash(i + 1, j + 1), f), g);
    };
const gy0 = (x, z) => {
    const shore =
        3.6 +
        3.2 * (nz(x * 0.06 + 5, 2) - 0.5) +
        Math.max(0, Math.abs(x) - 24) * -0.16 +
        Math.max(0, Math.abs(x) - 48) * 0.75;
    const d = shore - z;
    let h = -0.9 + 1.3 * ss((d + 1.2) / 3);
    h +=
        Math.max(0, -z - 26) * 0.055 * (0.4 + nz(x * 0.025, z * 0.025)) +
        ss((Math.abs(x) - 20) / 40) * 2.4 * ss(d / 22) * (0.5 + nz(x * 0.05 + 9, z * 0.05));
    {
        const px = x - 35,
            pz = z - 61,
            r = Math.hypot(px, pz * 1.15) + 3 * nz(x * 0.2, z * 0.2);
        h = Math.max(h, -0.9 + 1.7 * ss((14.5 - r) / 6) + 0.9 * ss((9 - r) / 9));
    }
    h +=
        ss((-z - 50) / 120) * 13 * (0.45 + nz(x * 0.014 + 2, z * 0.014)) +
        ss((Math.abs(x) - 62) / 90) * 11 * (0.4 + nz(x * 0.02, z * 0.02 + 5));
    const f = z - 118 - 16 * nz(x * 0.03 + 3, 1);
    if (f > -4) h = Math.max(h, -0.9 + 1.5 * ss((f + 3) / 5) + ss(f / 62) * 15 * (0.45 + nz(x * 0.022, z * 0.022)));
    return h + 0.1 * nz(x * 0.4, z * 0.4) * ss(d / 3) - (Math.abs(x) < 18.5 && z > -14 ? 1.1 : 0);
};
const gy = (x, z) => {
    let h = gy0(x, z);
    if (Math.abs(x) < 18.5 && z > -14 && z < 3.6) return h;
    const ze = 53 + 4 * nz(x * 0.07, 4);
    return z > 1.5 && z < ze ? Math.max(h, -0.9 + 1.06 * ss((z - 1.5) / 2) * ss((ze - z) / 4)) : h;
};
const gg = new T.PlaneGeometry(420, 430, 320, 330);
gg.rotateX(-Math.PI / 2);
gg.translate(0, 0, -35);
{
    const p = gg.attributes.position,
        col = [];
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
            z = p.getZ(i),
            y = gy(x, z);
        p.setY(i, y);
        const n = nz(x * 0.18, z * 0.18) * 0.6 + nz(x * 0.9, z * 0.9) * 0.4,
            c = new T.Color(0x3f5a3c).lerp(new T.Color(0x75803f), n * 0.7);
        if (z > 100 || z < -42 || Math.abs(x) > 54) c.multiplyScalar(0.5);
        if (y < 0.12) c.lerp(new T.Color(0x8c8472), 0.7);
        col.push(c.r, c.g, c.b);
    }
    gg.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    gg.computeVertexNormals();
}
const gmat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
gmat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 wP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nwP=position;');
    s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 wP;${NOISE.replace('i<4', 'i<3')}`)
        .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
 if(!(abs(wP.x)<21.1&&wP.z>3.2&&wP.z<46.1&&wP.y>.02)){float a=fbm(wP.xz*1.7),b=vn(wP.xz*vec2(9.,14.)),e=vn(wP.xz*vec2(31.,42.));diffuseColor.rgb*=.55+.5*a+.28*b+.26*e;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.25,1.05,.75),smoothstep(.5,.8,fbm(wP.xz*.35+4.))*.6);
 float lf=step(.93,h21(floor(wP.xz*7.)))*smoothstep(.45,.7,vn(wP.xz*.4+2.));diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.42,.2,.05),vec3(.5,.34,.08),h21(floor(wP.xz*7.)+4.)),lf*.8*step(wP.z,40.));}
 if(wP.z>3.2&&wP.y>.02&&wP.z<78.){float pm=smoothstep(.06,-.06,abs(wP.x)-21.)*step(wP.z,46.);float n1=pm<1.?fbm(wP.xz*.5):.5,n2=vn(wP.xz*vec2(24.,30.)),mw=smoothstep(.46,.54,abs(fract(wP.x/5.2)-.5)*2.);vec3 lw=mix(vec3(.13,.205,.055),vec3(.23,.30,.10),n1)*(.7+.34*n2+.24*vn(wP.xz*7.))*(.92+.14*mw);
  float pa=smoothstep(.06,-.06,abs(wP.x)-21.)*step(wP.z,46.);
  vec2 sl=vec2(wP.x/1.8,wP.z/1.8);vec2 si=floor(sl),sf=abs(fract(sl)-.5);float jt=smoothstep(.485,.497,max(sf.x,sf.y));float ff=fbm(wP.xz*2.6);vec3 pv=vec3(.52,.47,.41)*(.8+.26*h21(si))*(.82+.3*ff)*(1.-.45*jt);float bd=max(smoothstep(.12,.1,abs(abs(wP.x)-5.4)),smoothstep(.12,.1,abs(length(wP.xz-vec2(0.,23.))-6.2)));float rf=length(wP.xz-vec2(0.,23.));pv*=mix(1.,1.2,step(abs(wP.x),5.4)*step(8.6,rf));bd=max(bd,smoothstep(.2,.17,abs(mod(wP.z+1.,9.)-4.5))*step(5.4,abs(wP.x))*step(8.8,rf));bd=max(bd,max(smoothstep(.12,.1,abs(rf-8.7)),smoothstep(.1,.08,abs(rf-4.4))));if(rf<8.6){float an=atan(wP.x,wP.z-23.);float ri=floor(rf/1.05),sg=an*floor(6.283*(ri+.5)*1.05/1.3)/6.283;float j2=max(smoothstep(.47,.49,abs(fract(rf/1.05)-.5)),smoothstep(.485,.497,abs(fract(sg)-.5)));pv=vec3(.56,.5,.43)*(.82+.25*h21(vec2(ri,floor(sg))))*(.84+.28*ff)*(1.-.42*j2);}pv=mix(pv,vec3(.17,.165,.16),bd*.75);
  lw*=.72;diffuseColor.rgb=mix(lw,pv,pa);}
 if(wP.z<-3.){float pt=smoothstep(1.2,.95,abs(wP.z+6.-.9*sin(wP.x*.15))+.3*(vn(wP.xz*2.)-.5))*step(abs(wP.x),62.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.39,.29)*(.68+.4*vn(wP.xz*26.)+.25*vn(wP.xz*5.)),pt);}diffuseColor.rgb*=mix(.45,1.,smoothstep(-.15,.35,wP.y));`
        );
};
const gr = new T.Mesh(gg, gmat);
gr.receiveShadow = true;
S.add(gr);
const wU = { uTime: { value: 0 }, uDeep: { value: new T.Color() } };
const water = new Reflector(new T.PlaneGeometry(700, 500), {
    textureWidth: 4,
    textureHeight: 4,
    clipBias: 0.002,
    multisample: 0,
    shader: {
        name: 'w',
        uniforms: {
            color: { value: null },
            tDiffuse: { value: null },
            textureMatrix: { value: null },
            uTime: wU.uTime,
            uDeep: wU.uDeep,
            uH: U.uH
        },
        vertexShader: `uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 wP;void main(){vUv=textureMatrix*vec4(position,1.);wP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `uniform sampler2D tDiffuse;uniform float uTime;uniform vec3 uDeep,uH;varying vec4 vUv;varying vec3 wP;${NOISE}
 void main(){vec3 v=cameraPosition-wP;float d=length(v);vec2 q=wP.xz*vec2(.55,1.5);float a=vn(q+vec2(uTime*.35,uTime*.22))+.5*vn(q*2.6-vec2(uTime*.5,0.))+.25*vn(q*6.+uTime*.6),b=vn(q+vec2(19.3,-uTime*.3))+.5*vn(q*2.4+vec2(7.,uTime*.4));
 float amp=.055*smoothstep(0.,14.,d)*(1.-.75*smoothstep(40.,160.,d));vec2 o=vec2((a-.87)*.45,(b-.75)*1.)*amp;vec4 u=vUv;u.xy+=o*u.w*.55;vec3 r=texture2DProj(tDiffuse,u).rgb;r=.5*r+.25*texture2DProj(tDiffuse,u+vec4(0.,.006*u.w,0.,0.)).rgb+.25*texture2DProj(tDiffuse,u-vec4(0.,.006*u.w,0.,0.)).rgb;
 float f=.16+.84*pow(1.-clamp(v.y/d,0.,1.),3.4);vec3 c=mix(uDeep,r,clamp(f,0.,.9));c=mix(c,uH,smoothstep(120.,320.,d)*.7);gl_FragColor=vec4(c,1.);}`
    }
});
water.material.uniforms.uTime = wU.uTime;
water.material.uniforms.uDeep = wU.uDeep;
water.material.uniforms.uH = U.uH;
water.rotation.x = -Math.PI / 2;
water.position.set(0, 0, 60);
S.add(water);
/* ---- trees, forest, grass, reeds ---- */
const steps = (x, z) => {
    for (let i = 0; i < 5; i++)
        if (Math.abs(x - mx) < (wAll + 2 + i * 1.3) / 2 && z < 0.8 + 1.1 * i && z > -7.2) return 0.9 - 0.18 * i;
    return -9;
};
const LF = life({ S, gy, U, XL, XE, NOISE, steps });
const NA = nature({ S, R, gy, U, NOISE }),
    g1 = new T.Vector3(),
    g2 = new T.Vector3();
/* ---- clock tower shows the chosen time ---- */
let hh, hm;
{
    const tx = -10.2,
        tz = -11,
        th = 12.6;
    box(2.7, th, 2.7, tx, th / 2, tz);
    box(3.1, 0.2, 3.1, tx, th + 0.1, tz);
    [-1, 1].forEach(a => [-1, 1].forEach(b => box(0.42, 2.3, 0.42, tx + a * 1.1, th + 1.35, tz + b * 1.1)));
    box(3.1, 0.24, 3.1, tx, th + 2.6, tz);
    const f = new T.Mesh(
        new T.CircleGeometry(0.98, 64),
        new T.MeshStandardMaterial({ color: 0xf7efe2, roughness: 0.6, emissive: 0xffe2b4, emissiveIntensity: 0.0 })
    );
    f.position.set(tx, th - 1.5, tz + 1.37);
    S.add(f);
    S.userData.face = f;
    const dk = new T.MeshStandardMaterial({ color: 0x14262e, roughness: 0.5 });
    for (let i = 0; i < 12; i++) {
        const b = new T.Mesh(new T.BoxGeometry(0.05, i % 3 ? 0.12 : 0.22, 0.02), dk),
            a = (i / 12) * 6.283;
        b.position.set(tx + Math.sin(a) * 0.8, th - 1.5 + Math.cos(a) * 0.8, tz + 1.385);
        b.rotation.z = -a;
        S.add(b);
    }
    const hand = (l, w) => {
        const g = new T.BoxGeometry(w, l, 0.03);
        g.translate(0, l * 0.42, 0);
        const m = new T.Mesh(g, dk);
        m.position.set(tx, th - 1.5, tz + 1.41);
        m.userData.dyn = 1;
        S.add(m);
        return m;
    };
    hh = hand(0.5, 0.09);
    hm = hand(0.74, 0.055);
}
/* ---- light of the day ---- */
const K = [
    [7, '#23507F', '#86A9C2', '#F8C6A4', '#FFD0AE', 1.6, 0.07],
    [8.1, '#23507F', '#86A9C2', '#F8C6A4', '#FFD0AE', 1.6, 0.07],
    [10, '#2A72A8', '#86BAD2', '#EFE6D6', '#FFE9CC', 2.6, 0],
    [14, '#1F6CA8', '#7DB6D4', '#DCEBEA', '#FFF3DE', 2.9, 0],
    [16.7, '#2A5C8E', '#8FAFBE', '#F8CE9C', '#FFC27E', 2.6, 0],
    [18.2, '#1D3F6D', '#7488A4', '#F8A676', '#FFAA74', 1.1, 0.24],
    [19.2, '#14294C', '#48607F', '#EC9468', '#FFB794', 0.3, 0.7],
    [20.6, '#0B1A33', '#1E3A5C', '#64748A', '#C27A5A', 0.12, 1],
    [22, '#081427', '#152C49', '#34506C', '#50617A', 0.05, 1]
].map(k => [k[0], ...k.slice(1, 5).map(c => new T.Color(c)), k[5], k[6]]);
Object.assign(sun.shadow.camera, { left: -58, right: 58, top: 50, bottom: -46, far: 200 });
export { gy, NA, water, stone, NOISE, U, box, sun };
const cA = new T.Color(),
    cB = new T.Color(),
    kf = (ks, h) => {
        if (h <= ks[0][0]) return ks[0][1];
        for (let i = 0; i < ks.length - 1; i++)
            if (h < ks[i + 1][0]) return mix(ks[i][1], ks[i + 1][1], ss((h - ks[i][0]) / (ks[i + 1][0] - ks[i][0])));
        return ks[ks.length - 1][1];
    };
export let night = 0;
let ckH = null;
export const clockTo = h => {
    ckH = h;
};
export function setHour(h) {
    let i = 0;
    while (i < K.length - 2 && h > K[i + 1][0]) i++;
    const a = K[i],
        b = K[i + 1],
        k = ss((h - a[0]) / (b[0] - a[0]));
    [
        ['uZ', 1],
        ['uM', 2],
        ['uH', 3],
        ['uSunC', 4]
    ].forEach(([u, j]) => U[u].value.copy(a[j]).lerp(b[j], k));
    night = mix(a[6], b[6], k);
    U.uNight.value = night;
    U.uMist.value = kf(
        [
            [8.1, 0.85],
            [10.2, 0.1],
            [16.5, 0.08],
            [19, 0.6],
            [20.3, 0.5]
        ],
        h
    );
    U.uBeam.value = kf(
        [
            [8.2, 1],
            [10.2, 0],
            [24, 0]
        ],
        h
    );
    const e = ((h - 6.4) / 13) * Math.PI,
        sx = -Math.cos(e),
        sy = Math.max(0.1, Math.sin(e) * 0.92);
    U.uSun.value.set(sx, sy, 0.62).normalize();
    sun.position
        .copy(U.uSun.value)
        .multiplyScalar(70)
        .add(v1.set(0, 4, 0));
    sun.target.position.set(0, 4, 0);
    sun.color.copy(U.uSunC.value);
    sun.intensity = mix(a[5], b[5], k) * 1.25;
    hemi.color
        .copy(U.uM.value)
        .lerp(U.uZ.value, 0.35)
        .lerp(cA.set(0x7c96be), night * 0.8);
    hemi.groundColor
        .set(0x5d5a4c)
        .lerp(cA.copy(U.uH.value), 0.25 * (1 - night))
        .lerp(cA.set(0x27303a), night * 0.8);
    hemi.intensity = mix(1.55, 1.0, night);
    fill.color.copy(U.uH.value).lerp(cA.set(0x9db2cc), 0.4 + 0.5 * night);
    fill.intensity = mix(0.5, 0.42, night);
    S.fog.color.copy(U.uH.value).lerp(U.uM.value, 0.45);
    wU.uDeep.value.set(0x0e3440).lerp(cB.set(0x07141f), night);
    // A short step: halfway between dark and light, the letters could not be read on the wall.
    letters.forEach(m => m.material.color.copy(ink).lerp(pale, ss((night - 0.27) / 0.04)));
    if (hh) {
        const a = ((ckH ?? h) / 12) * 6.2832;
        hh.rotation.z = -a;
        hm.rotation.z = -a * 12;
        S.userData.face.material.emissiveIntensity = night * 0.9;
    }
}
/* ---- picture: one shared mirror, one main picture, small finishing copies ---- */
sky.renderOrder = 20;
U.uLmp = { value: lampMap(LF.at) };
U.uLmC = { value: new T.Color() };
const upN = [],
    skip = [gr, water];
let moved = () => {},
    doRefl = water.onBeforeRender;
water.onBeforeRender = () => {};
cam.layers.enable(1);
sun.shadow.autoUpdate = R.shadowMap.autoUpdate = false;
export const onNight = f => upN.push(f),
    mirror = { wet: null };
export function finish() {
    moved = bake(S, skip);
    lampLit(S, U);
}
const pic = finisher(R, S, cam),
    gp = new T.Vector3();
/** Fits the picture to the window. Narrow windows see the same width of the campus, and more sky and ground. */
export function resize(width, height, sharpness) {
    Object.assign(view, { width, height, sharpness });
    R.setPixelRatio(sharpness);
    R.setSize(width, height);
    const w = Math.round(width * sharpness),
        h = Math.round(height * sharpness);
    pic.resize(w, h);
    water.getRenderTarget().setSize(Math.round(w * 0.55), Math.round(h * 0.55));
    cam.aspect = width / height;
    cam.fov = (Math.atan(Math.tan(Math.PI / 12) * Math.max(1, 16 / 9 / cam.aspect)) * 360) / Math.PI;
    cam.updateProjectionMatrix();
}
/** Draws one picture. Without full, shadows and the mirror keep the state of the picture before. */
export function render(t, full = true) {
    U.uT.value = wU.uTime.value = t;
    winU.uCam.value.copy(cam.position);
    LF(t, night);
    upN.forEach(f => f(night));
    U.uLmC.value.set(0xffb066).multiplyScalar(26 * ss((night - 0.12) / 0.35));
    moved();
    S.updateMatrixWorld();
    if (full) {
        sun.shadow.needsUpdate = R.shadowMap.needsUpdate = true;
        if (mirror.wet) mirror.wet.visible = false;
        water.position.y = 0.17;
        water.updateMatrixWorld();
        NA.hi.forEach(o => (o.visible = false));
        NA.lo.forEach(o => (o.visible = true));
        doRefl.call(water, R, S, cam);
        NA.hi.forEach(o => (o.visible = true));
        NA.lo.forEach(o => (o.visible = false));
        water.position.y = 0;
        water.updateMatrixWorld();
        if (mirror.wet) mirror.wet.visible = true;
    }
    gp.copy(g1).multiplyScalar(500).add(cam.position).applyMatrix4(cam.matrixWorldInverse);
    const bh = gp.z > -1;
    gp.applyMatrix4(cam.projectionMatrix);
    const ox = Math.max(Math.abs(gp.x), Math.abs(gp.y));
    pic(gp.x * 0.5 + 0.5, gp.y * 0.5 + 0.5, bh ? 0 : 0.72 * (1 - ss((ox - 1) / 0.7)) * mix(0.5, 1, U.uIn.value));
}
export { T, XL, XR, XE, YT, PT };
