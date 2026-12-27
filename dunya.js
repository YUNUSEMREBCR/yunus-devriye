'use strict';
/* Dünya: ışık, gök, yol, bina, ağaç, araç, insan. Harita verisi harita.js içinde. */
THREE.ColorManagement.enabled = true;
const $ = id => document.getElementById(id);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const karistir = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const aci = a => Math.atan2(Math.sin(a), Math.cos(a));
let tohum = 11; const sr = (a = 1, b) => { tohum = tohum * 16807 % 2147483647; const r = tohum / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
const MOBIL = /iPhone|iPad|Android|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && innerWidth < 1100);

const cv = $('c');
const ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
let oran = Math.min(devicePixelRatio || 1, 2);
ren.outputEncoding = THREE.sRGBEncoding; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = .84;
ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
const sahne = new THREE.Scene(); sahne.fog = new THREE.Fog(0xb8cbdc, 90, 420);
const kam = new THREE.PerspectiveCamera(60, 1, .25, 2600);
const hemi = new THREE.HemisphereLight(0xcfe2ff, 0x6b6358, .55), gunes = new THREE.DirectionalLight(0xfff0d8, 2.6);
gunes.castShadow = true; gunes.shadow.mapSize.set(2048, 2048);
Object.assign(gunes.shadow.camera, { left: -58, right: 58, top: 58, bottom: -58, near: 1, far: 260 }); gunes.shadow.bias = -.0005; gunes.shadow.normalBias = .06;
sahne.add(hemi, gunes, gunes.target);

/* ---------- Gök ---------- */
const GOKMAT = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
  uniforms: { ust: { value: new THREE.Color() }, alt: { value: new THREE.Color() }, gun: { value: V(0, 1, 0) }, gr: { value: new THREE.Color() }, gece: { value: 0 }, t: { value: 0 } },
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform vec3 ust,alt,gun,gr;uniform float gece,t;varying vec3 d;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.1+7.;a*=.5;}return s;}
  void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(alt,ust,pow(smoothstep(0.,.75,y),.62));
  float s=max(dot(v,normalize(gun)),0.);c+=gr*(pow(s,900.)*6.+pow(s,18.)*.22+pow(s,4.)*.08)*(1.-gece);
  if(v.y>.02){vec2 p=v.xz/(v.y+.12)*1.5+t*.004;float b=smoothstep(.48,.82,fb(p));vec3 bl=mix(alt*1.05,gr*1.02+.04,.55)*mix(1.,.16,gece);c=mix(c,bl,b*.72*smoothstep(.02,.22,v.y));
  if(gece>.2){vec2 q=floor(v.xz/(v.y+.3)*170.);float st=step(.9975,h(q));c+=st*gece*(1.-b)*.8;}}
  gl_FragColor=linearToOutputTexel(vec4(c,1.));}`
});
const gok = new THREE.Mesh(new THREE.SphereGeometry(2000, 32, 16), GOKMAT); gok.renderOrder = -10; gok.frustumCulled = false; sahne.add(gok);
const pmrem = new THREE.PMREMGenerator(ren); let cevre;
function cevreYenile() { // araç boyası ve camlardaki yansıma
  const s = new THREE.Scene(), g = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 12), GOKMAT), y = new THREE.Mesh(new THREE.CircleGeometry(60, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x55524d).multiplyScalar(GOKMAT.uniforms.gece.value > .5 ? .12 : 1) }));
  y.rotation.x = -Math.PI / 2; y.position.y = -3; s.add(g, y); const e = pmrem.fromScene(s, .02, .1, 200); cevre?.dispose(); cevre = e; sahne.environment = e.texture; g.geometry.dispose(); y.geometry.dispose(); y.material.dispose();
}

/* ---------- Dokular, malzemeler ---------- */
const yukleyici = new THREE.LoadingManager(), tl = new THREE.TextureLoader(yukleyici);
function doku(ad, renk = true, tek = 1) { const t = tl.load(`doku/${ad}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(tek, tek); t.anisotropy = 8; if (renk) t.encoding = THREE.sRGBEncoding; return t; }
const SM = (o = {}) => new THREE.MeshStandardMaterial({ roughness: .85, metalness: 0, envMapIntensity: .55, ...o });
const kat = (o, s) => { o.depthWrite = false; const m = SM(o); m.userData.s = s; return m; };
const M = {
  cephe: SM({ map: doku('cephe'), normalMap: doku('cephe_n', false), emissiveMap: doku('cephe_i', false), emissive: 0xffc27a, emissiveIntensity: 0, vertexColors: true, roughness: .8 }),
  dukkan: SM({ map: doku('dukkan'), emissiveMap: doku('dukkan_i', false), emissive: 0xffe0a8, emissiveIntensity: 0, vertexColors: true, roughness: .45 }),
  kiremit: SM({ map: doku('kiremit'), vertexColors: true }), beton: SM({ map: doku('zemin'), vertexColors: true }),
  boya: SM({ vertexColors: true, roughness: .55 }), parlak: SM({ vertexColors: true, roughness: .36, metalness: .3, envMapIntensity: .6 }), isik: new THREE.MeshBasicMaterial({ vertexColors: true }), boyali: SM({ vertexColors: true, roughness: .24, metalness: .5, envMapIntensity: .8 }),
  zemin: kat({ map: doku('zemin') }), cim: kat({ map: doku('cim') }), kaldirim: kat({ map: doku('kaldirim'), normalMap: doku('kaldirim_n', false), roughness: .8 }), bordur: kat({ color: 0xaaa69e }),
  asfalt: kat({ map: doku('asfalt'), normalMap: doku('asfalt_n', false), normalScale: new THREE.Vector2(.3, .3), roughness: .84, envMapIntensity: .3 }), cizgi: kat({ color: 0xe6e3da, roughness: .6 }), lamba: new THREE.MeshBasicMaterial({ color: 0x999999 })
};
M.asfalt.color.setScalar(1.75);
const YUZ = tl.load('doku/yuz.jpg'); YUZ.encoding = THREE.sRGBEncoding; YUZ.anisotropy = 4;
const YUZM = SM({ map: YUZ, roughness: .62 });

/* ---------- Geometri toplayıcı ---------- */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color(), _p = V(), _s = V();
const KUTU = new THREE.BoxGeometry(1, 1, 1), TOP = new THREE.SphereGeometry(1, 18, 12);
class Kume {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
  matris(geo, renk, m) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m), a = g.attributes; _c.set(renk);
    for (let i = 0; i < a.position.count; i++) { this.p.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); this.n.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); this.u.push(a.uv ? a.uv.getX(i) : 0, a.uv ? a.uv.getY(i) : 0); this.c.push(_c.r, _c.g, _c.b); }
    return this;
  }
  ekle(geo, renk, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { return this.matris(geo, renk, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz))); }
  kutu(renk, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) { return this.ekle(KUTU, renk, x, y, z, rx, ry, rz, w, h, d); }
  cubuk(renk, a, b, r, r2 = r, seg = 10) { const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length(); _q.setFromUnitVectors(V(0, 1, 0), d.normalize()); return this.matris(new THREE.CylinderGeometry(r2, r, L, seg), renk, new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), _q, V(1, 1, 1))); }
  top(renk, x, y, z, r, sx = 1, sy = 1, sz = 1) { return this.ekle(TOP, renk, x, y, z, 0, 0, 0, r * sx, r * sy, r * sz); }
  // dört köşe: sol alt, sağ alt, sağ üst, sol üst (dışarıdan bakınca)
  dort(a, b, c, d, u0, v0, u1, v1, r0, r1 = r0) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
    for (const [q, u, v, r] of [[a, u0, v0, r0], [b, u1, v0, r0], [c, u1, v1, r1], [a, u0, v0, r0], [c, u1, v1, r1], [d, u0, v1, r1]]) { this.p.push(q[0], q[1], q[2]); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(r.r, r.g, r.b); }
  }
  geo() { const g = new THREE.BufferGeometry(); for (const [k, d, n] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, n)); return g; }
  yap(mat = M.boya, golge = true, alir = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = golge; m.receiveShadow = alir; return m; }
}
const RK = h => new THREE.Color(h);
function tuval(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.encoding = THREE.sRGBEncoding; return t; }

/* ---------- Yol ağı ---------- */
const DUGUM = HARITA.n.map(([x, z]) => ({ x, z, k: [] }));
const KENAR = HARITA.e.map(([a, b, s, w, ad, ...p], i) => {
  const n = []; for (let j = 0; j < p.length; j += 2) n.push([p[j], p[j + 1]]);
  const L = [0]; for (let j = 1; j < n.length; j++) L.push(L[j - 1] + Math.hypot(n[j][0] - n[j - 1][0], n[j][1] - n[j - 1][1]));
  const k = { i, a, b, s, w, ad: ad < 0 ? '' : HARITA.ad[ad], n, L, boy: L[L.length - 1] }; DUGUM[a].k.push(k); if (b !== a) DUGUM[b].k.push(k); return k;
});
const [SX0, SZ0, SX1, SZ1] = HARITA.sinir;
// kenar üstünde nokta ve yön
function kenarNokta(k, t, c = {}) { t = clamp(t, 0, k.boy); let i = 1; while (i < k.L.length - 1 && k.L[i] < t) i++; const a = k.n[i - 1], b = k.n[i], L = k.L[i] - k.L[i - 1] || 1, f = (t - k.L[i - 1]) / L; c.x = a[0] + (b[0] - a[0]) * f; c.z = a[1] + (b[1] - a[1]) * f; c.dx = (b[0] - a[0]) / L; c.dz = (b[1] - a[1]) / L; return c; }
class Izgara { constructor(b) { this.b = b; this.m = new Map(); } an(x, z) { return (x / this.b | 0) * 4096 + (z / this.b | 0); }
  koy(x0, z0, x1, z1, v) { for (let i = Math.floor((x0 + 6000) / this.b); i <= (x1 + 6000) / this.b; i++) for (let j = Math.floor((z0 + 6000) / this.b); j <= (z1 + 6000) / this.b; j++) { const k = i * 4096 + j; let a = this.m.get(k); if (!a) this.m.set(k, a = []); a.push(v); } }
  al(x, z) { return this.m.get(Math.floor((x + 6000) / this.b) * 4096 + Math.floor((z + 6000) / this.b)) || BOS; } }
const BOS = [], YOLI = new Izgara(60);
for (const k of KENAR) for (let i = 1; i < k.n.length; i++) { const [a, b] = [k.n[i - 1], k.n[i]]; YOLI.koy(Math.min(a[0], b[0]) - 45, Math.min(a[1], b[1]) - 45, Math.max(a[0], b[0]) + 45, Math.max(a[1], b[1]) + 45, [k, i]); }
function enYakinYol(x, z, sart) { let en = null, ed = 1e9; for (const [k, i] of YOLI.al(x, z)) { if (sart && !sart(k)) continue; const a = k.n[i - 1], b = k.n[i], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1, f = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / L2, 0, 1), px = a[0] + dx * f, pz = a[1] + dz * f, d = Math.hypot(x - px, z - pz); if (d < ed) { ed = d; en = { k, t: k.L[i - 1] + f * Math.sqrt(L2), x: px, z: pz, d, dx: dx / Math.sqrt(L2), dz: dz / Math.sqrt(L2) }; } } if (!en && !sart) { for (const k of KENAR) for (let i = 1; i < k.n.length; i++) { const q = Math.hypot(k.n[i][0] - x, k.n[i][1] - z); if (q < ed) { ed = q; const a = k.n[i - 1], b = k.n[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; en = { k, t: k.L[i], x: b[0], z: b[1], d: q, dx: (b[0] - a[0]) / L, dz: (b[1] - a[1]) / L }; } } } return en; }
// uzaktaki hedefler için: en yakın düğüm
const enYakinDugum = (x, z) => { let e = 0, d = 1e9; DUGUM.forEach((n, i) => { const q = Math.hypot(n.x - x, n.z - z); if (q < d && n.k.length > 1) { d = q; e = i; } }); return e; };
// en kısa yol (navigasyon çizgisi)
function rota(x0, z0, x1, z1) { // iki uçta da sokağın üstündeki en yakın noktadan başlar ve biter
  const A = enYakinYol(x0, z0), B = enYakinYol(x1, z1), kes = (k, t0, t1) => { const p = k.n.filter((_, i) => k.L[i] > Math.min(t0, t1) + .5 && k.L[i] < Math.max(t0, t1) - .5); return t0 < t1 ? p : p.reverse(); };
  if (A.k === B.k) return [[x0, z0], [A.x, A.z], ...kes(A.k, A.t, B.t), [B.x, B.z], [x1, z1]];
  const g = new Float64Array(DUGUM.length).fill(1e18), on = new Array(DUGUM.length), kapali = new Uint8Array(DUGUM.length), q = [], kat_ = k => k.s ? .8 : 1, hed = n => Math.hypot(DUGUM[n].x - x1, DUGUM[n].z - z1) * .8, son = new Map([[B.k.a, B.t * kat_(B.k)], [B.k.b, (B.k.boy - B.t) * kat_(B.k)]]);
  for (const [n, d] of [[A.k.a, A.t], [A.k.b, A.k.boy - A.t]]) if (d * kat_(A.k) < g[n]) { g[n] = d * kat_(A.k); on[n] = null; q.push([g[n] + hed(n), n]); }
  let en = 1e18, eb = -1; while (q.length) { let mi = 0; for (let i = 1; i < q.length; i++) if (q[i][0] < q[mi][0]) mi = i; const [f, n] = q[mi]; q[mi] = q[q.length - 1]; q.pop(); if (f >= en) break; if (kapali[n]) continue; kapali[n] = 1; if (son.has(n) && g[n] + son.get(n) < en) { en = g[n] + son.get(n); eb = n; }
    for (const k of DUGUM[n].k) { const m = k.a === n ? k.b : k.a, d = g[n] + k.boy * kat_(k); if (d < g[m]) { g[m] = d; on[m] = [n, k]; q.push([d + hed(m), m]); } } }
  if (eb < 0) return [[x0, z0], [x1, z1]];
  const orta = []; let n = eb; for (;;) { orta.push([DUGUM[n].x, DUGUM[n].z]); if (!on[n]) break; const [m, k] = on[n], p = k.b === n ? [...k.n].reverse() : k.n; orta.push(...p.slice(1, -1)); n = m; } orta.reverse();
  return [[x0, z0], [A.x, A.z], ...kes(A.k, A.t, n === A.k.a ? 0 : A.k.boy), ...orta, ...kes(B.k, eb === B.k.a ? 0 : B.k.boy, B.t), [B.x, B.z], [x1, z1]];
}

/* ---------- Zemin ve yollar ---------- */
const YER = HARITA.yer; YER.karakol = [-566, 74];
const HB = 240, hucreler = new Map();
function hucre(x, z) { const i = Math.floor(x / HB), j = Math.floor(z / HB), k = i + ',' + j; let h = hucreler.get(k); if (!h) { h = { x: (i + .5) * HB, z: (j + .5) * HB, g: new THREE.Group(), kat: {}, agac: [], lamba: [], araba: [], bin: [] }; h.g.visible = false; sahne.add(h.g); hucreler.set(k, h); } return h; }
const beyaz = RK(0xffffff);
class Yer { constructor() { this.p = []; this.i = []; } nokta(x, z) { this.p.push(x, z); return this.p.length / 2 - 1; } uc(a, b, c) { this.i.push(a, b, c); }
  yap(mat, olc, sira) { const n = this.p.length / 2, P = new Float32Array(n * 3), U = new Float32Array(n * 2), N = new Float32Array(n * 3); for (let k = 0; k < n; k++) { P[k * 3] = this.p[k * 2]; P[k * 3 + 2] = this.p[k * 2 + 1]; U[k * 2] = this.p[k * 2] / olc; U[k * 2 + 1] = -this.p[k * 2 + 1] / olc; N[k * 3 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(this.i); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = sira; return m; } }
const katman = (h, ad) => h.kat[ad] ||= new Yer();
function serit(y, n, w) { // çizgi boyunca şerit
  const L = n.length, id = []; for (let i = 0; i < L; i++) { const a = n[Math.max(0, i - 1)], b = n[Math.min(L - 1, i + 1)]; let dx = b[0] - a[0], dz = b[1] - a[1]; const q = Math.hypot(dx, dz) || 1; dx /= q; dz /= q; id.push([y.nokta(n[i][0] - dz * w / 2, n[i][1] + dx * w / 2), y.nokta(n[i][0] + dz * w / 2, n[i][1] - dx * w / 2)]); if (i) { const [a0, b0] = id[i - 1], [a1, b1] = id[i]; y.uc(a0, a1, b0); y.uc(b0, a1, b1); } }
}
function daire(y, x, z, r, s = 14) { const o = y.nokta(x, z), f = y.p.length / 2; for (let i = 0; i < s; i++) y.nokta(x + Math.cos(i / s * 6.2832) * r, z + Math.sin(i / s * 6.2832) * r); for (let i = 0; i < s; i++) y.uc(o, f + (i + 1) % s, f + i); }
function dikd(y, x, z, dx, dz, boy, en) { const a = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => y.nokta(x + dx * boy / 2 * s - dz * en / 2 * t, z + dz * boy / 2 * s + dx * en / 2 * t)); y.uc(a[0], a[2], a[1]); y.uc(a[0], a[3], a[2]); }

const engelI = new Izgara(24), KD = 2.7; // çarpışma: yönlü kutular
const engelKoy = e => { const r = Math.hypot(e.w, e.d) / 2; engelI.koy(e.x - r - 2, e.z - r - 2, e.x + r + 2, e.z + r + 2, e); };
// nokta başka bir yolun asfaltına düşüyor mu
const baskaYol = (x, z, k, pay) => YOLI.al(x, z).some(([q, i]) => { if (q === k) return false; const a = q.n[i - 1], b = q.n[i], dx = b[0] - a[0], dz = b[1] - a[1], f = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - a[0] - dx * f, z - a[1] - dz * f) < q.w / 2 + pay; });
function yollariKur() {
  const z = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), M.zemin); z.rotation.x = -Math.PI / 2; z.renderOrder = -9; z.receiveShadow = true; M.zemin.map.repeat.set(900, 900); sahne.add(z);
  // alanlar: park, orman, mezarlık, okul, demiryolu, kapalı alan
  HARITA.alan.forEach(([t, ...p]) => {
    if (t === 4) return; const s = new THREE.Shape(); for (let i = 0; i < p.length; i += 2) i ? s.lineTo(p[i], -p[i + 1]) : s.moveTo(p[i], -p[i + 1]); const g = new THREE.ShapeGeometry(s), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, g.attributes.position.getX(i) / 5, g.attributes.position.getY(i) / 5); const m = new THREE.Mesh(g, M.cim); m.rotation.x = -Math.PI / 2; m.renderOrder = -8; m.receiveShadow = true; if (t !== 3) sahne.add(m);
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
    const ic = (x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
    const say = Math.min(520, (x1 - x0) * (z1 - z0) / (t === 1 ? 60 : t === 5 ? 900 : t === 3 ? 420 : 210)); for (let i = 0; i < say; i++) { const x = sr(x0, x1), q = sr(z0, z1); if (!ic(x, q) || Math.hypot(x - YER.hastane[0], q - YER.hastane[1]) < 48 || Math.hypot(x - YER.onkoloji[0], q - YER.onkoloji[1]) < 32) continue; const y = enYakinYol(x, q); if (!y || y.d > y.k.w / 2 + 3.5) agacKoy(x, q, sr(.8, 1.35), t === 1 || t === 2 ? 1 : 0); }
    if (t === 5) for (let i = 0; i < p.length; i += 2) { // yüksek duvar
      const a = [p[i], p[i + 1]], b = [p[(i + 2) % p.length], p[(i + 3) % p.length]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 12); for (let k = 0; k < n; k++) { const f = (k + .5) / n, x = lerp(a[0], b[0], f), q = lerp(a[1], b[1], f), an = Math.atan2(b[1] - a[1], b[0] - a[0]); hucre(x, q).duvar ||= new Kume(); hucre(x, q).duvar.kutu(0xb9b2a4, x, 1.3, q, L / n + .1, 2.6, .3, -an).kutu(0x8f8a80, x, 2.65, q, L / n + .1, .12, .42, -an); engelKoy({ x, z: q, w: L / n, d: .6, a: an }); }
    }
  });
  for (const k of KENAR) {
    const m = kenarNokta(k, k.boy / 2), h = hucre(m.x, m.z); serit(katman(h, 'kaldirim'), k.n, k.w + 5.4); serit(katman(h, 'bordur'), k.n, k.w + .7); serit(katman(h, 'asfalt'), k.n, k.w);
    const c = {}, da = DUGUM[k.a].k.length > 2 ? 10 : 3, db = DUGUM[k.b].k.length > 2 ? 10 : 3;
    if (k.s === 1 || k.w > 9.5 && k.s === 0) for (let t = da; t < k.boy - db; t += 6) { kenarNokta(k, t, c); dikd(katman(h, 'cizgi'), c.x, c.z, c.dx, c.dz, 2.6, .14); }
    if (k.s === 2) { // refüj ve şerit çizgileri
      const rf = h.refuj ||= new Kume(); let ck = 0;
      for (let t = da + 3; t < k.boy - db - 3; t += 3) { kenarNokta(k, t, c); const a = -Math.atan2(c.dz, c.dx); if (baskaYol(c.x, c.z, k, 1.5)) { ck++; continue; } rf.kutu(0xb9b5ab, c.x, .1, c.z, 3.1, .22, 1.7, a).kutu(0x5d7d3c, c.x, .16, c.z, 3.1, .2, 1.3, a); if (ck % 6 === 2) agacKoy(c.x, c.z, .62, 2); if (ck % 10 === 6) h.lamba.push([c.x, c.z, a, 1]); if (ck++ % 2 === 0) for (const s of [-1, 1]) dikd(katman(h, 'cizgi'), c.x - c.dz * s * (k.w / 4 + .4), c.z + c.dx * s * (k.w / 4 + .4), c.dx, c.dz, 2.4, .13); }
    }
    if (k.s) { // yaya geçidi
      for (const [t, d] of [[da - .5, DUGUM[k.a]], [k.boy - db + .5, DUGUM[k.b]]]) if (d.k.length > 2 && k.boy > 34) { kenarNokta(k, t, c); for (let q = -k.w / 2 + .8; q < k.w / 2 - .4; q += 1.1) dikd(katman(h, 'cizgi'), c.x - c.dz * q, c.z + c.dx * q, c.dx, c.dz, 3, .5); }
    }
    // kaldırım ağaçları, lambalar, park etmiş araçlar
    let sn = 0; const ad = k.s ? 13 : 27;
    for (let t = da + 3; t < k.boy - db - 3; t += ad) { for (const s of [-1, 1]) { kenarNokta(k, t + sr(-2, 2), c); const o = k.w / 2 + 1.3, x = c.x - c.dz * s * o, q = c.z + c.dx * s * o; if (baskaYol(x, q, k, .6)) continue; if (k.s && k.s < 2 && sn % 2 === 0 || !k.s && s > 0) h.lamba.push([x, q, Math.atan2(-c.dx * s, -c.dz * s) * -1, 0, c.dz * s, -c.dx * s]); else if (sr() < (k.s ? .75 : .35)) agacKoy(x, q, sr(.6, .95), 0); } sn++; }
    const parkY = k.w > 9 ? [-1, 1] : [k.i % 2 ? 1 : -1]; if (k.boy > 24) for (const s of parkY) for (let t = da + sr(2, 9); t < k.boy - db - 2; t += sr(6, k.s ? 34 : 19)) { if (k.s === 2 || sr() < .3) continue; kenarNokta(k, t, c); const o = k.w / 2 - 1.05, x = c.x - c.dz * s * o, q = c.z + c.dx * s * o, a = Math.atan2(c.dx, c.dz) + (s > 0 ? 0 : Math.PI) + sr(-.03, .03); if (baskaYol(x, q, k, 3.2)) continue; hucre(x, q).araba.push([x, q, a, sr() * 4 | 0, sr() * 12 | 0]); engelKoy({ x, z: q, w: 1.75, d: 4.2, a: -a, araba: 1 }); }
  }
  DUGUM.forEach(d => { if (!d.k.length) return; const w = Math.max(...d.k.map(k => k.w)), h = hucre(d.x, d.z); daire(katman(h, 'kaldirim'), d.x, d.z, w / 2 + 2.7); daire(katman(h, 'bordur'), d.x, d.z, w / 2 + .35); daire(katman(h, 'asfalt'), d.x, d.z, w / 2); });
}

/* ---------- Ağaç, lamba ---------- */
const YAPRAK = tuval(256, 256, g => { let t = 5; const r = () => (t = t * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 300; i++) { const a = r() * 6.28, d = Math.pow(r(), .7) * 118 * (.72 + .28 * Math.sin(a * 5 + 1)), x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, l = .55 + r() * .6 - (y - 90) / 500; g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.fillStyle = `rgb(${62 * l | 0},${98 * l | 0},${40 * l | 0})`; g.beginPath(); g.ellipse(0, 0, 13, 5.5, 0, 0, 7); g.fill(); g.restore(); } });
const YAPRAKM = SM({ map: YAPRAK, alphaTest: .45, side: THREE.DoubleSide, vertexColors: true, roughness: .95, envMapIntensity: .25 });
YAPRAKM.onBeforeCompile = h => { h.fragmentShader = h.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); };
function agacGeo(tur) { // tepe: dışa bakan normallerle yaprak kartları
  const g = new Kume(), G = new Kume(), dal = 0x54453a; const m = tur === 1 ? 18 : 34;
  if (tur === 1) { G.cubuk(dal, [0, 0, 0], [0, 7.6, 0], .2, .05, 6); } else { G.cubuk(dal, [0, 0, 0], [0, 2.7, 0], .19, .13, 7); for (const [a, b, c] of [[.9, 4.4, .3], [-.8, 4.2, -.5], [.1, 4.7, -.8]]) G.cubuk(dal, [0, 2.5, 0], [a, b, c], .1, .04, 5); }
  for (let i = 0; i < m; i++) { const y = 1 - (i + .5) / m * 2, r = Math.sqrt(1 - y * y), a = i * 2.4, nx = Math.cos(a) * r, nz = Math.sin(a) * r; let px, py, pz, b;
    if (tur === 1) { const f = i / m, R = (1 - f) * 1.9 + .15; px = Math.cos(a) * R * .6; pz = Math.sin(a) * R * .6; py = 1.7 + f * 6.2; b = R * 1.55 + .4; } else { const q = 1.05 + (i * 7 % 10) * .07; px = nx * q * 1.12; py = 4.5 + y * q; pz = nz * q * 1.12; b = 1.55 + (i * 3 % 5) * .1; }
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tur === 1 ? -.9 : i * 1.7, a, i)), k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => V(u * b / 2, v * b / 2, 0).applyQuaternion(q)), l = tur === 1 ? .55 + .4 * i / m : .72 + .32 * (y + 1) / 2;
    for (const j of [0, 1, 2, 0, 2, 3]) { const w = k[j]; g.p.push(px + w.x, py + w.y, pz + w.z); const n = V(px + w.x, (py + w.y - (tur === 1 ? 4 : 4.1)) * .8 + .4, pz + w.z).normalize(); g.n.push(n.x, n.y, n.z); g.u.push([0, 1, 1, 0][j], [0, 0, 1, 1][j]); g.c.push(l * (tur === 1 ? .55 : 1), l * (tur === 1 ? .8 : 1), l * (tur === 1 ? .7 : .9)); } }
  return [G.geo(), g.geo()];
}
const AGAC = [agacGeo(0), agacGeo(1)];
function agacKoy(x, z, b, tur) { hucre(x, z).agac.push([x, z, b, tur === 1 ? 1 : 0]); }
const LAMBA = (() => { const k = new Kume(), l = new Kume(); k.cubuk(0x4a4f55, [0, 0, 0], [0, 7.2, 0], .1, .06, 8).cubuk(0x4a4f55, [0, 7.2, 0], [1.7, 7.7, 0], .05, .04, 6).kutu(0x3b3f44, 1.95, 7.72, 0, .75, .1, .26).cubuk(0x3b3f44, [0, 0, 0], [0, .5, 0], .17, .14, 8); l.kutu(0xffffff, 1.95, 7.65, 0, .62, .05, .2); return [k.geo(), l.geo()]; })();

/* ---------- Araçlar ---------- */
// gövde: boylamasına kesitlerden örülür, köşeler yuvarlak
const ARAC = {
  sedan: { L: 4.45, W: 1.74, tekerR: .32, dingil: [-1.32, 1.36], ust: [[-2.22, .72], [-2.12, .93], [-1.55, .99], [-1.0, 1.39], [-.35, 1.44], [.3, 1.4], [1.0, .97], [1.9, .85], [2.2, .66]], bel: .93, cam: [-1.45, .96] },
  hatch: { L: 4.0, W: 1.72, tekerR: .32, dingil: [-1.22, 1.24], ust: [[-2.0, .7], [-1.95, 1.0], [-1.55, 1.42], [-.7, 1.5], [.2, 1.46], [.95, 1.02], [1.75, .88], [2.0, .66]], bel: .97, cam: [-1.88, .92] },
  suv: { L: 4.5, W: 1.84, tekerR: .37, dingil: [-1.36, 1.38], ust: [[-2.25, .85], [-2.2, 1.12], [-1.85, 1.62], [-.8, 1.72], [.25, 1.66], [1.0, 1.17], [2.0, 1.06], [2.25, .8]], bel: 1.12, cam: [-2.08, .97] },
  minibus: { L: 5.4, W: 1.96, tekerR: .35, dingil: [-1.7, 1.75], ust: [[-2.7, 1.0], [-2.68, 1.9], [-2.4, 2.28], [0, 2.34], [1.35, 2.24], [2.15, 1.32], [2.6, 1.08], [2.7, .8]], bel: 1.22, cam: [-2.6, 2.05] }
};
const teker_ = (r, w, n) => { const g = new THREE.CylinderGeometry(r, r, w, n); g.rotateZ(Math.PI / 2); return g; }, FARD = new THREE.SphereGeometry(1, 7, 5);
function aracGeo(tip, dus) {
  const A = ARAC[tip], k = new Kume(), cm = new Kume(), is = new Kume(), us = z => { const u = A.ust; let i = 1; while (i < u.length - 1 && u[i][0] < z) i++; const [a, b] = [u[i - 1], u[i]], f = clamp((z - a[0]) / (b[0] - a[0]), 0, 1), s = f * f * (3 - 2 * f); return lerp(a[1], b[1], lerp(f, s, .5)); };
  const NZ = dus ? 16 : 30, NV = dus ? 6 : 13, P = [], z0 = -A.L / 2, bb = RK(0xffffff), koyu = RK(0x0d1116);
  for (let i = 0; i <= NZ; i++) { const f = i / NZ, z = z0 + f * A.L, e = Math.min(f, 1 - f), en = A.W / 2 * (1 - .16 * Math.pow(1 - Math.min(1, e / .13), 2)), h = us(z), al = .24 + .12 * Math.pow(1 - Math.min(1, e / .1), 2), bel = Math.min(A.bel, h), R = [];
    for (let j = 0; j <= NV; j++) { const v = j / NV; let x, y; if (v < .5) { const q = v / .5; y = lerp(al, bel, q); x = en * (.93 + .07 * Math.sin(q * Math.PI * .8)); } else { const q = (v - .5) / .5; const ic = h - bel > .12 ? .74 : .93; y = bel + (h - bel) * Math.sin(Math.min(1, q * 1.25) * Math.PI / 2); x = en * lerp(1, ic, Math.min(1, q * 1.25)) * (q > .8 ? 1 - (q - .8) / .2 : 1); y -= q > .8 ? 0 : 0; } R.push([x, y, z]); } P.push(R); }
  const govde = (hedef, sec) => { for (const s of [1, -1]) for (let i = 0; i < NZ; i++) for (let j = 0; j < NV; j++) { const a = P[i][j], b = P[i + 1][j], c = P[i + 1][j + 1], d = P[i][j + 1], q = p => [p[0] * s, p[1], p[2]]; hedef.dort(...(s > 0 ? [q(b), q(a), q(d), q(c)] : [q(a), q(b), q(c), q(d)]), 0, 0, 1, 1, sec); } };
  govde(k, bb); for (const [i, y] of [[0, -1], [NZ, 1]]) for (let j = 0; j < NV; j++) { const a = P[i][j], b = P[i][j + 1], q = (p, s) => [p[0] * s, p[1], p[2]]; y > 0 ? k.dort(q(a, -1), q(a, 1), q(b, 1), q(b, -1), 0, 0, 1, 1, bb) : k.dort(q(a, 1), q(a, -1), q(b, -1), q(b, 1), 0, 0, 1, 1, bb); }
  // yumuşak normaller
  { const g = new THREE.BufferGeometry(), map = new Map(), n = k.p.length / 3, id = []; for (let i = 0; i < n; i++) { const a = [k.p[i * 3], k.p[i * 3 + 1], k.p[i * 3 + 2]].map(v => v.toFixed(3)).join(); if (!map.has(a)) map.set(a, [0, 0, 0]); const m = map.get(a); m[0] += k.n[i * 3]; m[1] += k.n[i * 3 + 1]; m[2] += k.n[i * 3 + 2]; id.push(m); } id.forEach((m, i) => { const L = Math.hypot(...m) || 1; k.n[i * 3] = m[0] / L; k.n[i * 3 + 1] = m[1] / L; k.n[i * 3 + 2] = m[2] / L; }); g.dispose(); }
  // camlar: yan, ön, arka
  const [c0, c1] = A.cam, tav = Math.max(...A.ust.map(u => u[1])), yan = z => A.W / 2 * lerp(1, .74, Math.min(1, clamp((us(z) - .1 - A.bel) / (us(z) - A.bel || 1), 0, 1)));
  const di = tip === 'minibus' ? [[c0 + .15, -1.2], [-1.12, .1], [.18, 1.2], [1.28, c1 - .15]] : [[c0 + .2, lerp(c0, c1, .33)], [lerp(c0, c1, .36), lerp(c0, c1, .66)], [lerp(c0, c1, .69), c1 - .1]];
  for (const s of [-1, 1]) for (const [a, b] of di) { const ha = Math.min(us(a), tav) - .1, hb = Math.min(us(b), tav) - .1, al = A.bel + .05; if (Math.max(ha, hb) - al < .1) continue; const Ha = Math.max(ha, al + .03), Hb = Math.max(hb, al + .03), xa = A.W / 2 * .985 + .012, xu = z => { const h = us(z), q = clamp((Math.max(z === a ? Ha : Hb, al) - A.bel) / (h - A.bel || 1), 0, 1); return A.W / 2 * lerp(1, .74, Math.asin(q) / Math.PI * 2) + .02; };
    const p = [[xa * s, al, b], [xa * s, al, a], [xu(a) * s, Ha, a], [xu(b) * s, Hb, b]]; s > 0 ? cm.dort(p[0], p[1], p[2], p[3], 0, 0, 1, 1, koyu) : cm.dort(p[1], p[0], p[3], p[2], 0, 0, 1, 1, koyu); }
  const oncam = (za, zb, yon) => { const ya = us(za) + .015, yb = us(zb) - .03, w0 = A.W / 2 * .86, w1 = A.W / 2 * .68; const p = [[-w0, ya, za + yon * .03], [w0, ya, za + yon * .03], [w1, yb + .03, zb + yon * .03], [-w1, yb + .03, zb + yon * .03]]; yon > 0 ? cm.dort(p[0], p[1], p[2], p[3], 0, 0, 1, 1, koyu) : cm.dort(p[1], p[0], p[3], p[2], 0, 0, 1, 1, koyu); };
  const u = A.ust, on = u.findIndex(q => q[0] > c1 - .1), ar = u.findIndex(q => q[1] >= A.bel + .02); oncam(u[on][0] - .06, u[on - 1][0] + .06, 1); if (tip !== 'minibus') oncam(u[Math.max(0, ar)][0] + .05, u[Math.max(0, ar) + 1][0] - .03, -1);
  // teker, tampon, far, plaka
  const LAS = teker_(1, .22, dus ? 10 : 22), JANT = teker_(.66, .235, dus ? 8 : 18), KR = dus ? FARD : TOP; for (const z of A.dingil) for (const s of [-1, 1]) { k.ekle(new THREE.CircleGeometry(A.tekerR + .075, dus ? 10 : 22), 0x07080a, s * (A.W / 2 + .004), A.tekerR + .02, z, 0, s * Math.PI / 2, 0); k.ekle(LAS, 0x15161a, s * (A.W / 2 - .09), A.tekerR, z, 0, 0, 0, 1, A.tekerR, A.tekerR).ekle(JANT, 0x9ba1a8, s * (A.W / 2 - .085), A.tekerR, z, 0, 0, 0, 1, A.tekerR, A.tekerR); if (!dus) for (let q = 0; q < 5; q++) k.kutu(0x2a2c30, s * (A.W / 2 + .035), A.tekerR + Math.cos(q * 1.257) * A.tekerR * .4, z + Math.sin(q * 1.257) * A.tekerR * .4, .008, .09, .05, 0, q * 1.257); }
  const f = A.L / 2; k.kutu(0x14161a, 0, .42, f - .04, A.W * .7, .17, .1).kutu(0x1b1d21, 0, .3, 0, A.W * .9, .1, A.L * .86).kutu(0x14161a, 0, .4, -f + .04, A.W * .7, .15, .1).kutu(0xf0f0ee, 0, .5, f + .015, .5, .11, .02).kutu(0xf0f0ee, 0, .62, -f - .005, .5, .11, .02).kutu(0x0a0b0d, 0, .62, f - .02, A.W * .42, .1, .06);
  for (const s of [-1, 1]) { k.kutu(0xffffff, s * (A.W / 2 + .07), A.bel + .08, A.cam[1] - .28, .17, .12, .09); is.ekle(KR, 0xfff6e2, s * A.W * .345, .66, f - .1, 0, 0, 0, .19, .075, .1); is.ekle(KR, 0xc01818, s * A.W * .37, .76, -f + .08, 0, 0, 0, .15, .085, .08); k.kutu(0x101216, s * (A.W / 2 + .003), A.bel - .16, -.1, .01, .02, .2); }
  return { govde: k.geo(), cam: cm.geo(), isik: is.geo(), A };
}
const AG = Object.fromEntries(['minibus'].map(t => [t, aracGeo(t)])), CAMM = SM({ color: 0x1a232c, roughness: .06, metalness: .55, envMapIntensity: 1.5, vertexColors: false });
const RENKLER = [0xf2f2f0, 0xe9e9e6, 0xb8bcc0, 0x7d8288, 0x2b2e33, 0x16181c, 0x9a1f22, 0x24456f, 0xd8d3c6, 0x5a6d7e, 0x6a2430, 0xf4f4f4];
function araba(tip, renk) {
  if (tip !== 'minibus') return hafifAraba(tip, renk);
  const g = new THREE.Group(), a = AG[tip], G_ = a.govde.clone(), c = G_.attributes.color, R = RK(renk); for (let i = 0; i < c.count; i++) if (c.getX(i) > .97 && c.getY(i) > .97) c.setXYZ(i, R.r, R.g, R.b); const b = new THREE.Mesh(G_, M.boyali); b.castShadow = true; b.receiveShadow = true;
  g.add(b, new THREE.Mesh(a.cam, CAMM), new THREE.Mesh(a.isik, M.isik)); g.A = a.A; sahne.add(g); return g;
}
const tepeLamba = g => { const m = [-1, 1].map(s => { const q = new THREE.Mesh(KUTU, new THREE.MeshBasicMaterial({ color: 0x2050d0 })); q.scale.set(.5, .13, .22); q.position.set(s * .3, Math.max(...g.A.ust.map(u => u[1])) + .08, -.2); g.add(q); return q; }); g.tepe = m; return g; };

/* ---------- Binalar (yaklaştıkça örülür) ---------- */
const BINA = HARITA.b.map(([x, z, w, d, a, h, tip, k]) => ({ x, z, w, d, a, h, tip, k }));
const BOYA = [0xf4efe4, 0xe9d9bb, 0xe3c9ae, 0xd9dbd9, 0xf0d9a8, 0xc9d3d6, 0xe8c4ae, 0xd4c5a6, 0xf7f4ee, 0xbfcab4, 0xe6b7a0, 0xd8d0c4].map(RK);
const temizle = (x, z, r) => { for (let i = BINA.length - 1; i >= 0; i--) if (Math.hypot(BINA[i].x - x, BINA[i].z - z) < r + Math.max(BINA[i].w, BINA[i].d) * .45) BINA.splice(i, 1); };
function binaOr(b, K) {
  const ca = Math.cos(b.a), sa = Math.sin(b.a), pt = (u, y, v) => [b.x + u * ca - v * sa, y, b.z + u * sa + v * ca], w = b.w / 2, d = b.d / 2, no = (b.x * 7 + b.z * 13 | 0) >>> 0, r = b.k, z0 = b.tip === 2 ? 3.9 : 3.3, KH = 3.05, boya = BOYA[r === 4 ? 8 : (no + r) % BOYA.length], gol = boya.clone().multiplyScalar(.62), H = z0 + (b.h - 1) * KH;
  const yuz = [[[-w, -d], [w, -d], b.w, 0], [[w, -d], [w, d], b.d, 1], [[w, d], [-w, d], b.w, 2], [[-w, d], [-w, -d], b.d, 3]], v1 = 1 - r / 8 - .003, v0 = 1 - (r + 1) / 8 + .003;
  for (const [A, B, L, i] of yuz) { // dışarıdan bakınca sağdan sola
    const n = Math.max(1, Math.round(L / 3.1)), of = i === 0 && r === 1 ? 0 : (no + i * 3) % 8;
    for (let k = 1; k < b.h; k++) { const y0 = z0 + (k - 1) * KH; K.cephe.dort(pt(B[0], y0, B[1]), pt(A[0], y0, A[1]), pt(A[0], y0 + KH, A[1]), pt(B[0], y0 + KH, B[1]), of / 8, v0, (of + n) / 8, v1, k === 1 ? boya.clone().multiplyScalar(.86) : boya); }
    const dk = b.tip === 2 && (i === 0 || (no % 3 === 0 && i === 1)) , sat = dk ? 0 : i === 0 && b.tip ? 6 : 7, m = Math.max(1, Math.round(L / 7.6));
    for (let q = 0; q < m; q++) { const f0 = q / m, f1 = (q + 1) / m, P = f => [lerp(B[0], A[0], f), lerp(B[1], A[1], f)], a = P(f0), c = P(f1), s = dk ? (no + q * 7 + i) % 24 : sat * 4 + (no + q) % 4, u = s % 4 / 4, v = 1 - ((s / 4 | 0) + 1) / 8; K.dukkan.dort(pt(a[0], 0, a[1]), pt(c[0], 0, c[1]), pt(c[0], z0, c[1]), pt(a[0], z0, a[1]), u + .002, v + .002, u + .248, v + .123, dk ? beyaz.clone().multiplyScalar(.8) : gol, dk ? beyaz : boya); }
  }
  const kutu = (renk, u, y, v, W, HH, D) => K.boya.kutu(renk, ...pt(u, y, v), W, HH, D, -b.a);
  if (b.tip) { kutu(0xcfcac0, 0, z0 + .02, 0, b.w + .5, .16, b.d + .4); if (b.tip === 2 && no % 2) kutu([0x8f1d22, 0x23496f, 0x2f5a3a, 0xb7b2a6][no % 4], 0, z0 - .72, -d - .7, b.w * .92, .06, 1.4); }
  if (r === 1 && b.tip) { const n = Math.max(1, Math.round(b.w / 3.1)), bw = b.w / n; for (let q = 0; q < n; q++) if (q % 4 < 2) for (let k = 1; k < b.h; k++) { const u = w - (q + .5) * bw, y = z0 + (k - 1) * KH; kutu(0xd8d4ca, u, y + .06, -d - .6, bw - .04, .14, 1.25); kutu((no >> 3) % 2 ? 0xe2ddd2 : 0x565b61, u, y + .58, -d - 1.19, bw - .04, (no >> 3) % 2 ? .9 : .08, .07); if (!((no >> 3) % 2)) { kutu(0x565b61, u, y + 1.05, -d - 1.19, bw - .04, .06, .06); kutu(0x565b61, u, y + .32, -d - 1.19, bw - .04, .04, .04); kutu(0x565b61, u, y + .82, -d - 1.19, bw - .04, .04, .04); } } }
  else if (b.tip && r !== 3 && no % 3) { const bw = Math.min(b.w * .45, 5); for (let k = 1; k < b.h; k++) { const y = z0 + (k - 1) * KH; kutu(0xd8d4ca, (no % 2 ? 1 : -1) * b.w * .22, y + .06, -d - .5, bw, .14, 1.05); kutu(boya, (no % 2 ? 1 : -1) * b.w * .22, y + .55, -d - .98, bw, .85, .09); } }
  if (b.h <= 5 && no % 5 < 3) { // kiremit çatı
    const e = .55, h = Math.min(b.w, b.d) * .26, c = [[-w - e, -d - e], [w + e, -d - e], [w + e, d + e], [-w - e, d + e]], uz = Math.max(0, (b.w - b.d) / 2), ud = Math.max(0, (b.d - b.w) / 2), t1 = [-uz, -ud], t2 = [uz, ud], R = beyaz, Y = H + .05;
    const Q = (a, bb, cc, dd) => { const L = Math.hypot(bb[0] - a[0], bb[1] - a[1]) / 3.6, S = Math.hypot(h, Math.min(b.w, b.d) / 2) / 3.6; K.kiremit.dort(pt(a[0], Y, a[1]), pt(bb[0], Y, bb[1]), pt(cc[0], Y + h, cc[1]), pt(dd[0], Y + h, dd[1]), 0, 0, L, S, R); };
    if (uz) { Q(c[1], c[0], t1, t2); Q(c[3], c[2], t2, t1); Q(c[2], c[1], t2, [t2[0] - .01, t2[1]]); Q(c[0], c[3], t1, [t1[0] + .01, t1[1]]); } else { Q(c[1], c[0], t1, [t1[0] + .01, t1[1]]); Q(c[3], c[2], t2, [t2[0] - .01, t2[1]]); Q(c[2], c[1], t1, t2); Q(c[0], c[3], t2, t1); }
    kutu(0xcfcac0, 0, H, 0, b.w + 1, .14, b.d + 1); kutu(0x9a5b44, w * .4, H + h * .9, 0, .7, 1.3, .7);
  } else {
    K.beton.dort(pt(w, H + .02, -d), pt(-w, H + .02, -d), pt(-w, H + .02, d), pt(w, H + .02, d), 0, 0, b.w / 6, b.d / 6, beyaz);
    for (const [u, v, W, D] of [[0, -d, b.w, .22], [0, d, b.w, .22], [-w, 0, .22, b.d], [w, 0, .22, b.d]]) kutu(0xd3cec3, u, H + .38, v, W, .8, D);
    kutu(0xb9b3a7, w * .3, H + 1.3, d * .3, 3, 2.6, 2.8); // merdiven kulesi
    for (let q = 0; q < 1 + no % 3; q++) { const u = -w * .55 + q * 2.4, v = -d * .2; const P = pt(u, H + 1.1, v), R = pt(u, H + 1.75, v + .75); K.boya.ekle(KUTU, 0x1b2a44, P[0], P[1], P[2], .7, -b.a, 0, 1.7, .06, 1.5).ekle(new THREE.CylinderGeometry(.27, .27, 1.7, 8), 0xd9dde0, R[0], R[1], R[2], 0, -b.a, Math.PI / 2); } // güneş enerjisi
    if (no % 4 === 0) { const P = pt(-w * .7, H + 1.1, d * .6); K.boya.ekle(new THREE.SphereGeometry(.45, 10, 5, 0, 6.3, 0, 1.1), 0xd5d8da, P[0], P[1], P[2], 1.2, 0, .5); }
  }
}
const PB = 110, parcalar = new Map(), kurulan = [];
function parcaIndeksle() { for (const b of BINA) { const k = Math.floor(b.x / PB) + ',' + Math.floor(b.z / PB); if (!parcalar.has(k)) parcalar.set(k, { x: (Math.floor(b.x / PB) + .5) * PB, z: (Math.floor(b.z / PB) + .5) * PB, b: [], m: null }); parcalar.get(k).b.push(b); engelKoy({ x: b.x, z: b.z, w: b.w, d: b.d, a: b.a, bina: 1 }); } }
function avluKur() { // binaların arasına ağaç ve çimlik
  const y = new Yer(); for (const b of BINA) { if (sr() > .55) continue; const a = sr(6.283), r = Math.max(b.w, b.d) / 2 + sr(4, 8), x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r; if (baskaYol(x, z, null, 5) || engelI.al(x, z).some(e => Math.hypot(e.x - x, e.z - z) < Math.hypot(e.w, e.d) / 2 + 1.5)) continue; daire(y, x, z, sr(2.6, 4.6), 9); agacKoy(x, z, sr(.6, 1.15), sr() < .3 ? 1 : 0); }
  const m = y.yap(M.cim, 5, -8); sahne.add(m); }
function parcaKur(p) { const K = { cephe: new Kume(), dukkan: new Kume(), boya: new Kume(), kiremit: new Kume(), beton: new Kume() }; for (const b of p.b) binaOr(b, K); p.m = new THREE.Group(); for (const k in K) if (K[k].p.length) p.m.add(K[k].yap(M[k])); sahne.add(p.m); }
function hucreKur(h) {
  h.kuruldu = true; const D = new THREE.Object3D(), sira = { kaldirim: [-7, 2.4], bordur: [-6, 1], asfalt: [-5, 6], cizgi: [-4, 1] };
  for (const k in h.kat) h.g.add(h.kat[k].yap(M[k], sira[k][1], sira[k][0])); if (h.refuj) h.g.add(h.refuj.yap()); if (h.duvar) h.g.add(h.duvar.yap());
  for (const t of [0, 1]) { const L = h.agac.filter(a => a[3] === t); if (!L.length) continue; for (const [g, m] of [[AGAC[t][0], M.boya], [AGAC[t][1], YAPRAKM]]) { const I = new THREE.InstancedMesh(g, m, L.length); L.forEach(([x, z, b], i) => { D.position.set(x, 0, z); D.rotation.set(0, x * 3.1 + z, 0); D.scale.set(b, b * (1 + (x * 13 + z * 7) % 1 * .2), b); D.updateMatrix(); I.setMatrixAt(i, D.matrix); }); I.castShadow = true; I.receiveShadow = m !== YAPRAKM; I.frustumCulled = false; h.g.add(I); } }
  if (h.lamba.length) for (const [g, m] of [[LAMBA[0], M.boya], [LAMBA[1], M.lamba]]) { const I = new THREE.InstancedMesh(g, m, h.lamba.length); h.lamba.forEach(([x, z, a, ort, dx, dz], i) => { D.position.set(x, 0, z); D.rotation.set(0, ort ? a + Math.PI / 2 : Math.atan2(-dz, dx), 0); D.scale.setScalar(1); D.updateMatrix(); I.setMatrixAt(i, D.matrix); }); I.frustumCulled = false; I.castShadow = m === M.boya; h.g.add(I); }
  const say = [0, 1, 2].map(i => (Math.abs(h.x / HB * 3 + h.z / HB * 5 | 0) + i * 3) % PARKT.length); say.forEach((t, n) => { const L = h.araba.filter((a, i) => i % 3 === n); if (!L.length) return; for (const [g, m] of hafifParca(...PARKT[t], 2)) { const I = new THREE.InstancedMesh(g, m, L.length); L.forEach(([x, z, a], i) => { D.position.set(x, 0, z); D.rotation.set(0, a, 0); D.scale.setScalar(1); D.updateMatrix(); I.setMatrixAt(i, D.matrix); }); I.castShadow = I.receiveShadow = true; I.frustumCulled = false; h.g.add(I); (h.oto ||= []).push(I); } });
}
const STOPM = SM({ vertexColors: true, roughness: .2, metalness: .2 });
const FR = new THREE.Frustum(), _fm = new THREE.Matrix4(), _sf = new THREE.Sphere(); const gorunur = (h, r) => { _sf.center.set(h.x, 8, h.z); _sf.radius = r + 8; return Math.hypot(h.x - kam.position.x, h.z - kam.position.z) < r + 40 || FR.intersectsSphere(_sf); };
let GORUS = MOBIL ? 330 : 430;
function dunyaGuncelle(x, z, hepsi) { // yakındakini ör, uzaktakini gizle
  kam.updateMatrixWorld(); FR.setFromProjectionMatrix(_fm.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse)); let is = 0; for (const h of hucreler.values()) { const d = Math.hypot(h.x - x, h.z - z), g = d < GORUS + HB * .7; if (g && !h.kuruldu && (hepsi || is < 1)) { hucreKur(h); is++; } h.g.visible = g && !!h.kuruldu && gorunur(h, HB * .75); for (const m of h.oto || BOS) m.visible = d < 260; }
  let en = null, ed = 1e9; for (const p of parcalar.values()) { const d = Math.hypot(p.x - x, p.z - z), g = d < GORUS + PB * .7; if (p.m) { p.m.visible = g && gorunur(p, PB * .85); if (d > GORUS + 500) { p.m.children.forEach(c => c.geometry.dispose()); sahne.remove(p.m); p.m = null; } } else if (g) { if (hepsi) parcaKur(p); else if (d < ed) { ed = d; en = p; } } }
  if (en) parcaKur(en);
}

/* ---------- Simge yapılar ---------- */
function yazi(metin, w, h, bg, fg, x, y, z, a, yan = .06) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, yan), [0, 1, 2, 3, 4, 5].map(i => i === 4 ? SM({ map: tuval(Math.round(256 * Math.min(4, w / h)), 256, g => { g.fillStyle = bg; g.fillRect(0, 0, 2000, 256); g.fillStyle = fg; g.font = '800 170px "Barlow Condensed",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(metin, g.canvas.width / 2, 138, g.canvas.width * .93); }), roughness: .5 }) : SM({ color: bg }))); m.position.set(x, y, z); m.rotation.y = a; m.castShadow = true; sahne.add(m); return m; }
function cami(x, z, b, kule) {
  const y = enYakinYol(x, z), a = y ? Math.atan2(y.dx, y.dz) : 0, g = new THREE.Group(), k = new Kume(), T = 0xd9d0bd, K = 0x5f7480, w = 9 * b;
  k.kutu(T, 0, 3.2 * b, 0, w * 2, 6.4 * b, w * 2).kutu(0xbfb59f, 0, 6.5 * b, 0, w * 2.06, .4, w * 2.06).ekle(new THREE.CylinderGeometry(w * .74, w * .78, 2.4 * b, 24), T, 0, 7.6 * b, 0).ekle(new THREE.SphereGeometry(w * .74, 32, 14, 0, 6.2832, 0, Math.PI / 2), K, 0, 8.7 * b, 0).cubuk(0xc9a23c, [0, 8.7 * b + w * .72, 0], [0, 8.7 * b + w * .74 + 1.8, 0], .09, .03);
  for (const s of [-1, 1]) for (const t of [-1, 1]) k.ekle(new THREE.SphereGeometry(w * .27, 18, 9, 0, 6.2832, 0, Math.PI / 2), K, s * w * .7, 6.6 * b, t * w * .7);
  for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) { k.kutu(0x2f3a42, s * (w + .02), 3.4 * b, i * w * .36, .1, 2.6 * b, 1.1 * b).kutu(0x2f3a42, i * w * .36, 3.4 * b, s * (w + .02), 1.1 * b, 2.6 * b, .1).ekle(new THREE.CylinderGeometry(.55 * b, .55 * b, .1, 12), 0x2f3a42, i * w * .36, 4.7 * b, s * (w + .02), Math.PI / 2); }
  for (let i = -2; i <= 2; i++) k.cubuk(0xcfc6b2, [i * w * .42, 0, w + 3 * b], [i * w * .42, 3.4 * b, w + 3 * b], .22, .2).ekle(new THREE.SphereGeometry(w * .2, 14, 7, 0, 6.2832, 0, Math.PI / 2), K, i * w * .42, 3.7 * b, w + 1.7 * b); k.kutu(T, 0, 3.6 * b, w + 1.7 * b, w * 2, .35, 3.2 * b);
  for (const s of kule > 1 ? [-1, 1] : [1]) { const X = s * (w + 1.2), Z = w - .5, H = 21 * b + 6; k.cubuk(T, [X, 0, Z], [X, H, Z], 1.05 * b, .8 * b, 16).ekle(new THREE.CylinderGeometry(1.55 * b, 1, 1.1, 16), 0xcfc6b2, X, H * .72, Z).ekle(new THREE.CylinderGeometry(1.55 * b, 1.55 * b, .8, 16, 1, true), 0xe6dfcf, X, H * .72 + .9, Z).ekle(new THREE.ConeGeometry(.98 * b, 5 * b, 16), K, X, H + 2.5 * b, Z).cubuk(0xc9a23c, [X, H + 5 * b, Z], [X, H + 5 * b + 1.2, Z], .06, .02); }
  g.add(k.yap(M.boya)); g.position.set(x, 0, z); g.rotation.y = a; sahne.add(g); simge.push(g); engelKoy({ x, z, w: w * 2, d: w * 2, a: -a });
}
const simge = [], donenler = [];
const bayrak = tuval(192, 128, g => { g.fillStyle = '#e30a17'; g.fillRect(0, 0, 192, 128); g.fillStyle = '#fff'; g.beginPath(); g.arc(68, 64, 32, 0, 7); g.fill(); g.fillStyle = '#e30a17'; g.beginPath(); g.arc(76, 64, 25.6, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = Math.PI + i * Math.PI / 5, r = i % 2 ? 6.1 : 16; g.lineTo(108 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.fill(); });
function direk(x, z, h, b) { const k = new Kume(); k.cubuk(0xd5d8da, [x, 0, z], [x, h, z], .16, .08).top(0xc9a23c, x, h, z, .18); const m = new THREE.Mesh(new THREE.PlaneGeometry(b * 1.5, b, 14, 6), SM({ map: bayrak, side: THREE.DoubleSide })); m.position.set(x + b * .77, h - b * .55, z); m.castShadow = true; m.bay = true; sahne.add(k.yap(), m); donenler.push(m); simge.push(m); }
function simgeleriKur() {
  // camiler
  for (const [x, z] of HARITA.cami) temizle(x, z, 12); temizle(...YER.izzetpasa, 24);
  HARITA.cami.forEach(([x, z]) => { const B = Math.hypot(x - YER.izzetpasa[0], z - YER.izzetpasa[1]) < 8; const y = enYakinYol(x, z), bos = y ? y.d - y.k.w / 2 - 2.6 : 20; const b = clamp(bos / 10.5, .42, B ? 1.35 : .85); if (bos > 3) cami(x, z, b, B ? 2 : 1); });
  const bina = (ad, x, z, w, d, h, renk, tab, tr = 0x1c3f77) => { temizle(x, z, Math.max(w, d) * .6); const y = enYakinYol(x, z), a = Math.atan2(y.x - x, y.z - z), g = new THREE.Group(), k = new Kume(); k.kutu(renk, 0, h / 2, 0, w, h, d).kutu(0xd8d4ca, 0, h + .2, 0, w + .8, .5, d + .8).kutu(0x9a958a, 0, .25, d / 2 + 1.5, w * .4, .5, 3).kutu(0x232a31, 0, 1.9, d / 2 + .05, 4, 3.1, .12); const n = Math.floor(w / 3.4), f = Math.floor(h / 3.3); for (let i = 0; i < n; i++) for (let j = 0; j < f; j++) for (const s of [1, -1]) if (!(j === 0 && Math.abs(i - (n - 1) / 2) < 1.2 && s > 0)) k.kutu(0xf0efe9, (i - (n - 1) / 2) * 3.4, 2 + j * 3.3, s * (d / 2 + .02), 2.2, 1.8, .1).kutu(0x2c3c4a, (i - (n - 1) / 2) * 3.4, 2 + j * 3.3, s * (d / 2 + .06), 1.9, 1.5, .1); k.kutu(renk, 0, 3.9, d / 2 + 1.4, w * .34, .3, 3); for (const s of [-1, 1]) k.cubuk(0xe8e4da, [s * w * .15, 0, d / 2 + 2.6], [s * w * .15, 3.8, d / 2 + 2.6], .2, .2); g.add(k.yap()); g.position.set(x, 0, z); g.rotation.y = a; sahne.add(g); simge.push(g); engelKoy({ x, z, w, d, a: -a });
    const q = V(0, h - 1.1, d / 2 + .16).applyAxisAngle(V(0, 1, 0), a); if (tab) simge.push(yazi(tab, Math.min(w * .7, tab.length * .95), 1.5, '#' + tr.toString(16).padStart(6, '0'), '#ffffff', x + q.x, q.y, z + q.z, a)); const e = V(w * .5 + 3, 0, d / 2 + 4).applyAxisAngle(V(0, 1, 0), a); direk(x + e.x, z + e.z, 10, 2); return [y.x, y.z]; };
  YER.karakol_kapi = bina('karakol', ...YER.karakol, 30, 15, 10.2, 0xe9e7e0, 'YUNUS TİMLERİ', 0x9d1420);
  bina('valilik', ...YER.valilik, 34, 17, 16.8, 0xe2d8c2, 'VALİLİK'); bina('gar', YER.gar[0], YER.gar[1] - 6, 52, 13, 7.4, 0xe8d7ae, 'ELAZIĞ GARI', 0x7a2a22); bina('hastane', ...YER.hastane, 70, 24, 24, 0xeceeee, 'HASTANE', 0xb01620); bina('hastane2', ...YER.onkoloji, 44, 22, 20, 0xe4ecef, 'ÖZEL HASTANE', 0x0f6b78); bina('lise', ...YER.lise, 46, 15, 10.4, 0xe9c9a0, 'LİSE', 0x7a2a22); bina('itfaiye', ...YER.itfaiye, 30, 15, 8, 0xc9342c, 'İTFAİYE', 0x8b0f14);
  // meydan: bayrak ve anıt
  let [mx, mz] = YER.meydan; ara: for (let r = 8; r < 90; r += 4) for (let a = 0; a < 6.28; a += .4) { const x = mx + Math.cos(a) * r, z = mz + Math.sin(a) * r, y = enYakinYol(x, z); if (y && y.d > y.k.w / 2 + 11) { mx = x; mz = z; break ara; } } temizle(mx, mz, 14); mx -= 14; direk(mx + 14, mz - 4, 26, 6.5); { const k = new Kume(); k.ekle(new THREE.CylinderGeometry(6, 6.6, .5, 32), 0xb8b2a6, mx + 14, .25, mz + 8).ekle(new THREE.CylinderGeometry(4, 4.4, .5, 32), 0xcdc7ba, mx + 14, .7, mz + 8).kutu(0xe4dfd2, mx + 14, 4, mz + 8, 1.6, 6.4, 1.6).kutu(0xc9a23c, mx + 14, 7.4, mz + 8, 1.8, .3, 1.8); sahne.add(k.yap()); engelKoy({ x: mx + 14, z: mz + 8, w: 8, d: 8, a: 0 }); }
  // demiryolu
  { const r = new Kume(), R = HARITA.ray; for (let i = 1; i < R.length; i++) { const [a, b] = [R[i - 1], R[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), an = -Math.atan2(b[1] - a[1], b[0] - a[0]), n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; for (const o of [0, 5]) { const x = (a[0] + b[0]) / 2 + n[0] * o, z = (a[1] + b[1]) / 2 + n[1] * o; r.kutu(0x7b746a, x, .04, z, L, .1, 3.2, an); for (const s of [-.72, .72]) r.kutu(0x9a9ea3, x + n[0] * s, .16, z + n[1] * s, L, .13, .08, an); for (let t = 0; t < L; t += 1.6) r.kutu(0x55504a, a[0] + (b[0] - a[0]) * t / L + n[0] * o, .1, a[1] + (b[1] - a[1]) * t / L + n[1] * o, .28, .1, 2.5, an); } } sahne.add(r.yap(M.boya, false)); const v = new Kume(), [gx, gz] = YER.gar; for (let i = 0; i < 4; i++) v.kutu(i ? 0x8d2f2a : 0x2b4f86, gx - 45 + i * 17, 2.3, gz + 13, 15.6, 2.7, 2.9).kutu(0x2a2c30, gx - 45 + i * 17, .7, gz + 13, 14, .7, 2.2).kutu(0xcfd3d6, gx - 45 + i * 17, 2.7, gz + 13, 14.4, .8, 2.95); const vm = v.yap(M.parlak); vm.rotation.y = 0; sahne.add(vm); engelKoy({ x: gx - 20, z: gz + 13, w: 68, d: 3, a: 0 }); }
  // lunapark dönme dolabı
  { const [x, z] = YER.lunapark; temizle(x, z, 22); const g = new THREE.Group(), k = new Kume(), R = 13; for (const s of [-.8, .8]) { k.ekle(new THREE.TorusGeometry(R, .14, 6, 48), 0xe8e8e8, 0, 0, s); for (let i = 0; i < 12; i++) k.cubuk(0xd0342c, [0, 0, s], [Math.cos(i * Math.PI / 6) * R, Math.sin(i * Math.PI / 6) * R, s], .06); } g.add(k.yap()); for (let i = 0; i < 12; i++) { const c = new Kume(); c.kutu([0xd0342c, 0xf0b52a, 0x2f7fc4, 0x3d9a57][i % 4], 0, -1.2, 0, 1.7, 1.2, 1.5).kutu(0xffffff, 0, .1, 0, 1.8, .1, 1.6); const m = c.yap(); m.position.set(Math.cos(i * Math.PI / 6) * R, Math.sin(i * Math.PI / 6) * R, 0); g.add(m); } g.position.set(x, 15.5, z); g.don = true; sahne.add(g); donenler.push(g); simge.push(g); const a = new Kume(); for (const s of [-1.6, 1.6]) for (const t of [-6, 6]) a.cubuk(0x9aa0a6, [x + t, 0, z + s], [x, 15.5, z + s], .25, .2); sahne.add(a.yap()); engelKoy({ x, z, w: 14, d: 5, a: 0 }); }
  // Kültür Parkı: havuz, köşk
  { const [x, z] = YER.park, k = new Kume(); k.ekle(new THREE.CylinderGeometry(15, 15.6, .7, 40), 0xc4beb0, x, .3, z).ekle(new THREE.CylinderGeometry(14.3, 14.3, .1, 40), 0x2f7f9c, x, .66, z).cubuk(0xd8d3c8, [x, .6, z], [x, 2.6, z], .5, .25); for (let i = 0; i < 6; i++) { const a = i * 1.047, X = x + Math.cos(a) * 42, Z = z + Math.sin(a) * 42; for (let j = 0; j < 6; j++) k.cubuk(0x6d4a30, [X + Math.cos(j * 1.047) * 2.6, 0, Z + Math.sin(j * 1.047) * 2.6], [X + Math.cos(j * 1.047) * 2.6, 2.7, Z + Math.sin(j * 1.047) * 2.6], .11); k.ekle(new THREE.ConeGeometry(3.6, 1.7, 6), 0x9a4a33, X, 3.5, Z); } sahne.add(k.yap(M.parlak)); engelKoy({ x, z, w: 24, d: 24, a: 0 }); }
  // Harput: kuzeydeki tepe, kale ve eğri minare (uzak manzara)
  { const g = new THREE.Group(), k = new Kume(), T = 0xb09468, hz = -520, hx = 420; const dag = (x, z, r, h, c) => { const G = new THREE.ConeGeometry(1, 1, 18, 5), p = G.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < .45) { const s = 1 + Math.sin(i * 12.9898) * .13; p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s); p.setY(i, y + Math.sin(i * 7.1) * .035); } } G.computeVertexNormals(); k.ekle(G, c, x, h / 2 - 4, z, 0, x, 0, r, h, r); };
    for (let i = 0; i < 22; i++) dag(-1900 + i * 190, -1250 - 520 - (i * 37 % 5) * 70, 330 + (i * 53 % 160), 130 + (i * 71 % 120), [0x8c8468, 0x7f7c62, 0x988c70][i % 3]); for (let i = 0; i < 20; i++) dag(-1900 + i * 200, 1950 + (i * 41 % 4) * 90, 340, 110 + (i * 61 % 130), [0x7d8468, 0x8d8a6e][i % 2]);
    const Z = -1250 + hz + 80, Y = 128; k.ekle(new THREE.CylinderGeometry(120, 260, 134, 20), 0x91866a, hx, 62, Z, 0, 0, 0, 1.3, 1, .8); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283, b = (i + 1) / 11 * 6.283, x = hx + Math.cos(a) * 118, z = Z + Math.sin(a) * 66, x2 = hx + Math.cos(b) * 118, z2 = Z + Math.sin(b) * 66, L = Math.hypot(x2 - x, z2 - z); k.kutu(T, (x + x2) / 2, Y + 10, (z + z2) / 2, 5, 24, L, Math.atan2(x2 - x, z2 - z)).ekle(new THREE.CylinderGeometry(10, 12, 38, 10), i % 2 ? T : 0xa58a60, x, Y + 14, z); } k.kutu(0xbfa276, hx + 20, Y + 20, Z, 56, 40, 34).cubuk(0xa8643f, [hx + 190, 62, Z + 60], [hx + 197, 128, Z + 60], 6, 5).ekle(new THREE.ConeGeometry(5.5, 12, 12), 0x5f6b72, hx + 197.6, 134, Z + 60, 0, 0, -.1);
    MANZ = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }); g.add(k.yap(MANZ, false, false)); g.renderOrder = -9.5; g.children[0].renderOrder = -9.5; MANZ.depthWrite = false; MANZ.depthTest = false; MANZ.side = THREE.FrontSide; sahne.add(g); }
}
let MANZ;

/* ---------- İnsan ---------- */
function loft(hk, seg = 14) { // halkalar: [y, rx, rz, cx, cz]
  const p = [], ix = []; hk.forEach(([y, a, b, cx = 0, cz = 0]) => { for (let i = 0; i < seg; i++) { const t = i / seg * 6.2832; p.push(cx + Math.sin(t) * a, y, cz + Math.cos(t) * b); } });
  for (let j = 0; j < hk.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg, c = a + seg, d = b + seg; ix.push(a, b, d, a, d, c); }
  for (const [s, j] of [[1, 0], [-1, hk.length - 1]]) { const o = p.length / 3, h = hk[j]; p.push(h[3] || 0, h[0], h[4] || 0); for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg; s > 0 ? ix.push(o, b, a) : ix.push(o, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); return g;
}
const BASG = [0, 1, 2, 3].map(q => { const g = new THREE.SphereGeometry(1, 30, 24), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y < 0) { x *= 1 - .30 * Math.pow(-y, 1.4); z *= z > 0 ? 1 - .1 * y * y : 1 - .35 * -y; } if (z > .55 && Math.abs(x) < .13 && y > -.32 && y < .12) z += .15 * (1 - Math.abs(x) / .13) * (.45 - (y + .1)); if (z > 0 && y > .05 && y < .22) z -= .03; p.setXYZ(i, x * .078, y * .118, z * .098 + (y < 0 ? .004 : 0)); u.setXY(i, (Math.min(.999, u.getX(i) + .25) + q % 2) / 2, (u.getY(i) + 1 - (q >> 1)) / 2); } g.computeVertexNormals(); return g; });
const TENLER = [0xd9a582, 0xc48f6b, 0xe3b698, 0xb07d5b];
const G_ = {}; const gk = (ad, f) => G_[ad] ||= f();
class Insan {
  constructor({ ust = 0x3a5a86, alt = 0x2a2f3a, sac = 0x1d1512, yuz = Math.random() * 4 | 0, kadin = false, samet = false, polis = false, ayak = 0x17171a, sacsiz = false, boy = 1 } = {}) {
    const g = this.g = new THREE.Group(), ten = samet ? 0xd9a582 : TENLER[yuz], J = this.j = {}, ek = (ust_, ad, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); ust_.add(o); return J[ad] = o; };
    const parca = (o, f) => { const k = new Kume(); f(k); const m = k.yap(M.kumas); o.add(m); return m; }, resmi = samet || polis, kol = resmi ? 0x15161a : ust;
    const kalca = ek(g, 'kalca', 0, .93, 0), gov = ek(kalca, 'govde', 0, .04, 0), bas = ek(gov, 'bas', 0, .60, .01);
    parca(kalca, k => k.ekle(loft([[-.1, .1, .1], [-.05, .155, .115], [.03, .165, .118], [.1, .155, .108]]), alt));
    const w = kadin ? .9 : 1;
    parca(gov, k => { if (resmi) k.ekle(loft([[0, .165, .12], [.1, .165, .12], [.24, .185, .128]]), 0x15161a).ekle(loft([[.225, .19, .131], [.262, .192, .132]]), 0xdddddd).ekle(loft([[.25, .19, .13], [.36, .205, .132], [.45, .19, .115], [.5, .12, .08], [.53, .06, .06]]), 0xa51220).kutu(0x15161a, 0, .2, .125, .012, .4, .012).ekle(loft([[0, .172, .127], [.05, .172, .127]]), 0x0b0b0d).kutu(0x777a80, 0, .025, .128, .05, .04, .012).kutu(0x0b0b0d, .17, -.03, .03, .05, .14, .08).kutu(0x0b0b0d, -.17, .0, .02, .05, .09, .07).top(0xd9b04a, -.085, .38, .125, .026, 1, 1.25, .4).kutu(0x0b0b0d, .1, .42, .105, .035, .08, .03);
      else k.ekle(loft([[-.02, .158 * w, .115], [.12, .15 * w, .112], [.27, .182 * w, .125], [.38, .195 * w, .125], [.45, .18 * w, .108], [.5, .11, .078], [.53, .062, .06]]), ust).kutu(0x000000, 0, .25, .126, .008, .3, .004);
      k.ekle(loft([[.49, .058, .058], [.6, .05, .052, 0, .008]]), ten); });
    if (samet) parca(gov, k => k.ekle(loft([[.5, .075, .07], [.545, .068, .066, 0, .004]]), 0x2b5f9a).ekle(loft([[.535, .068, .066, 0, .004], [.56, .063, .062, 0, .005]]), 0xd8d5cc));
    const b = new THREE.Mesh(BASG[samet ? 0 : yuz], YUZM); b.position.y = .1; b.castShadow = true; bas.add(b);
    parca(bas, k => { for (const s of [-1, 1]) k.top(ten, s * .078, .1, -.008, .018, .5, 1.5, 1); });
    this.sac = parca(bas, k => { if (sacsiz) return; if (samet) { k.ekle(new THREE.SphereGeometry(1, 20, 12, 0, 6.2832, 0, 1.75), 0x17100d, 0, .118, -.014, -.28, 0, 0, .084, .115, .1); const t = new THREE.ConeGeometry(.026, .09, 5); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt(i / 46) * .074; k.ekle(t, i % 5 ? 0x17100d : 0x2b1e18, Math.cos(a) * r, .245 - r * r * 7, Math.sin(a) * r - .012, Math.sin(a) * .9 + .45, a, -Math.cos(a) * .9 + (i % 3 - 1) * .3); } } else if (kadin) k.ekle(new THREE.SphereGeometry(1, 20, 12, 0, 6.2832, 0, 1.7), sac, 0, .115, -.012, -.3, 0, 0, .088, .12, .108).ekle(loft([[-.1, .055, .03, 0, -.075], [0, .08, .045, 0, -.07], [.12, .085, .06, 0, -.045]]), sac); else k.ekle(new THREE.SphereGeometry(1, 20, 12, 0, 6.2832, 0, 1.62), sac, 0, .112, -.01, -.32, 0, 0, .083, .116, .104); });
    if (samet) { const y = .124; parca(bas, k => { for (const s of [-1, 1]) k.ekle(new THREE.CylinderGeometry(.0285, .0285, .006, 20), 0x0b0908, s * .034, y, .096, Math.PI / 2, 0, -s * .2).ekle(new THREE.TorusGeometry(.029, .0028, 6, 22), 0xb8913f, s * .034, y, .099, 0, s * .2, 0).cubuk(0xb8913f, [s * .062, y + .004, .088], [s * .08, y, -.005], .0022); k.cubuk(0xb8913f, [-.006, y + .004, .102], [.006, y + .004, .102], .0028).top(0x0a0a0a, .08, .088, .008, .01); });
      this.kask = parca(bas, k => k.ekle(new THREE.SphereGeometry(.137, 26, 16, 0, 6.2832, 0, 1.86), 0xf1f1ef, 0, .118, -.012).ekle(new THREE.SphereGeometry(.1385, 26, 5, 0, 6.2832, 1.1, .16), 0xb3121f, 0, .118, -.012).ekle(new THREE.SphereGeometry(.142, 20, 6, .6, 1.94, 1.08, .34), 0x20262c, 0, .122, -.004)); this.kask.material = M.parlak; this.kask.visible = false; }
    for (const s of [-1, 1]) {
      const o = ek(gov, s < 0 ? 'omL' : 'omR', s * (kadin ? .185 : .205), .44, 0), d = ek(o, s < 0 ? 'diL' : 'diR', 0, -.275, 0);
      parca(o, k => k.ekle(loft([[-.3, .043, .043], [-.16, .053, .053], [-.03, .062, .062], [.03, .05, .052, -s * .012], [.05, .02, .025, -s * .02]], 10), kol)); if (resmi) parca(o, k => k.ekle(loft([[-.11, .061, .061], [-.02, .067, .067], [.04, .055, .056, -s * .012], [.058, .02, .025, -s * .02]], 10), 0xa51220));
      parca(d, k => { k.ekle(loft([[-.24, .032, .034], [-.1, .042, .042], [.02, .045, .045]], 10), kol); if (resmi) k.ekle(loft([[-.2, .0405, .042], [-.165, .043, .044]], 10), 0xe8e8e8).ekle(loft([[-.165, .043, .044], [-.135, .0445, .045]], 10), 0xa51220); const el = resmi ? 0x0e0e10 : ten; k.ekle(loft([[-.36, .014, .026, 0, .006], [-.31, .024, .04, 0, .004], [-.26, .026, .034], [-.235, .025, .027]], 8), el).cubuk(el, [-s * .012, -.27, .03], [-s * .02, -.315, .052], .011, .009, 6); });
      const u = ek(kalca, s < 0 ? 'uyL' : 'uyR', s * .088, -.05, 0), z = ek(u, s < 0 ? 'dzL' : 'dzR', 0, -.41, 0);
      parca(u, k => { k.ekle(loft([[-.43, .058, .062], [-.25, .074, .078], [-.06, .088, .094], [.03, .08, .09]], 12), alt); if (resmi) k.ekle(TOP, 0x26282d, 0, -.41, .035, 0, 0, 0, .06, .075, .045); });
      parca(z, k => { k.ekle(loft([[-.4, .042, .046], [-.18, .056, .062, 0, -.008], [.02, .06, .063]], 12), alt); if (resmi) k.ekle(loft([[-.42, .053, .058], [-.2, .062, .068, 0, -.006], [-.17, .058, .062, 0, -.006]], 12), 0x0c0c0e); k.ekle(loft([[-.475, .045, .115, 0, .045], [-.45, .05, .122, 0, .045], [-.41, .045, .08, 0, .015], [-.37, .042, .047]], 12), resmi ? 0x0c0c0e : ayak); });
    }
    g.scale.setScalar(boy); g.traverse(m => { if (m.isMesh) m.castShadow = true; }); sahne.add(g); this.faz = Math.random() * 9;
  }
  yuru(hiz, dt) { // hız m/s: yürüyüş ya da koşu
    const J = this.j, k = Math.min(1, hiz / 1.3), kos = clamp((hiz - 2) / 3, 0, 1); this.faz += dt * (hiz > .1 ? 3.6 + hiz * 1.75 : 0); const f = this.faz, A = (.42 + kos * .5) * k;
    for (const [s, u, z, o, d] of [[0, 'uyL', 'dzL', 'omR', 'diR'], [Math.PI, 'uyR', 'dzR', 'omL', 'diL']]) { const w = Math.sin(f + s); J[u].rotation.set(-w * A, 0, 0); J[z].rotation.set((Math.max(0, Math.cos(f + s)) * (.75 + kos * .9) + .06) * k, 0, 0); J[o].rotation.x = -w * A * -.9 * -1 * .85; J[d].rotation.x = -(.18 + kos * 1.25) * k - .05; }
    for (const s of ['omL', 'omR']) J[s].rotation.z = s === 'omL' ? -.07 : .07; J.govde.rotation.set(.03 + kos * .16, Math.sin(f) * .07 * k, 0); J.kalca.position.y = .93 + Math.abs(Math.cos(f)) * .035 * k; J.bas.rotation.set(-kos * .1, 0, 0); J.kalca.rotation.set(0, 0, 0);
  }
  dur(t) { const J = this.j, n = Math.sin(t * 1.6 + this.faz) * .012; for (const a of ['uyL', 'uyR', 'dzL', 'dzR']) J[a].rotation.set(0, 0, 0); J.omL.rotation.set(.04, 0, -.09); J.omR.rotation.set(.04, 0, .09); J.diL.rotation.x = J.diR.rotation.x = -.12; J.govde.rotation.set(n, 0, 0); J.bas.rotation.set(0, Math.sin(t * .5 + this.faz) * .25, 0); J.kalca.position.y = .93; J.kalca.rotation.set(0, 0, 0); }
  teslim() { const J = this.j; this.dur(0); J.omL.rotation.set(-2.75, 0, .25); J.omR.rotation.set(-2.75, 0, -.25); J.diL.rotation.x = J.diR.rotation.x = -.5; J.bas.rotation.x = .1; }
  el(t) { const J = this.j; J.omR.rotation.set(0, 0, 2.5 + Math.sin(t * 7) * .25); J.diR.rotation.x = -.3; }
  sur(donus = 0) { const J = this.j; J.kalca.position.y = 0; J.kalca.rotation.set(.1, 0, 0); J.govde.rotation.set(.2, 0, 0); J.bas.rotation.set(-.2, 0, 0); for (const [s, u, z, o, d] of [[-1, 'uyL', 'dzL', 'omL', 'diL'], [1, 'uyR', 'dzR', 'omR', 'diR']]) { J[u].rotation.set(-1.2, 0, s * .33); J[z].rotation.set(1.42, 0, 0); J[o].rotation.set(-1.02 - donus * s * .16, 0, s * .27); J[d].rotation.set(-.42 + donus * s * .1, 0, 0); } }
  sil() { sahne.remove(this.g); }
}
M.kumas = SM({ vertexColors: true, roughness: .95, envMapIntensity: .22 });
const rasInsan = () => { const k = Math.random() < .42; return new Insan({ kadin: k, yuz: k ? 2 : pick([0, 1, 2, 3]), ust: pick([0x31435c, 0x5b2a2e, 0x2f4a3b, 0x77716a, 0x1f2126, 0x8a7a5c, 0x9aa3ad, 0xb9b0a0, 0x6a4a63, 0x3d5f7c]), alt: pick([0x20242c, 0x2c3542, 0x3b3530, 0x17181b, 0x4a4f57]), sac: pick([0x1b1310, 0x2e2019, 0x4a3424, 0x77746f, 0x120e0c]), boy: rnd(.93, 1.05) }); };

/* ---------- Gece gündüz ---------- */
const SAAT = [[0, 0x050a1c, 0x141c33, 0x8fa6ff, .28, .20, 1], [.2, 0x050a1c, 0x141c33, 0x8fa6ff, .28, .20, 1], [.255, 0x3a5c94, 0xf0b48a, 0xffa566, 1.1, .4, .35], [.33, 0x2f6fb8, 0xc4d8e6, 0xffe2b8, 2.5, .55, 0], [.62, 0x2f6fb8, 0xc4d8e6, 0xfff0d8, 2.7, .58, 0], [.7, 0x3d5f9c, 0xf2b07c, 0xff9a55, 2, .46, 0], [.76, 0x1c2c58, 0xb06a5c, 0xff7a45, .8, .32, .5], [.82, 0x050a1c, 0x141c33, 0x8fa6ff, .28, .20, 1], [1, 0x050a1c, 0x141c33, 0x8fa6ff, .28, .20, 1]].map(r => [r[0], RK(r[1]), RK(r[2]), RK(r[3]), r[4], r[5], r[6]]);
let geceMi = 0, sonCevre = -1;
function isikla(saat, x, z, t) {
  let i = 0; while (SAAT[i + 1][0] < saat) i++; const a = SAAT[i], b = SAAT[i + 1], f = (saat - a[0]) / (b[0] - a[0]), U = GOKMAT.uniforms;
  U.ust.value.lerpColors(a[1], b[1], f); U.alt.value.lerpColors(a[2], b[2], f); U.gr.value.lerpColors(a[3], b[3], f); U.gece.value = geceMi = lerp(a[6], b[6], f); U.t.value = t; sahne.fog.color.copy(U.alt.value); gunes.color.copy(U.gr.value); gunes.intensity = lerp(a[4], b[4], f) * .52; hemi.intensity = lerp(a[5], b[5], f) * .42;
  const g = saat > .23 && saat < .79 ? (saat - .23) / .56 * Math.PI : 1.1, yon = V(-Math.cos(g) * 80, 34 + Math.sin(g) * 78, 52); U.gun.value.copy(yon); gunes.position.set(x, 0, z).add(yon); gunes.target.position.set(x, 0, z);
  M.cephe.emissiveIntensity = geceMi * 1.15; M.dukkan.emissiveIntensity = geceMi * .95; M.lamba.color.setRGB(1, .86, .6).multiplyScalar(.35 + geceMi * 1.3); if (MANZ) MANZ.color.copy(U.alt.value).lerp(beyaz, .42 * (1 - geceMi)).multiplyScalar(lerp(1.25, .5, geceMi));
  if (Math.abs(saat - sonCevre) > .035) { sonCevre = saat; cevreYenile(); }
}
yollariKur(); simgeleriKur(); parcaIndeksle(); avluKur();
