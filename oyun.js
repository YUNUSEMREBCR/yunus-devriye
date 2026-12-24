'use strict';
{
const $ = id => document.getElementById(id);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const karistir = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const yaz = s => s.replaceAll('{ad}', AD);

/* ---------- Sahne ---------- */
const cv = $('c');
const ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
let oran = Math.min(devicePixelRatio || 1, 2);
ren.shadowMap.enabled = true;
ren.shadowMap.type = THREE.PCFSoftShadowMap;
const sahne = new THREE.Scene();
sahne.fog = new THREE.Fog(0x9fd0ee, 130, 520);
const kam = new THREE.PerspectiveCamera(60, 1, 0.2, 900);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8478, 0.62);
const gunes = new THREE.DirectionalLight(0xfff0d8, 0.62);
gunes.castShadow = true;
gunes.shadow.mapSize.set(1536, 1536);
Object.assign(gunes.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 220 });
gunes.shadow.bias = -0.0006; gunes.shadow.normalBias = 0.05;
sahne.add(hemi, gunes, gunes.target);

const gok = new THREE.Mesh(new THREE.SphereGeometry(700, 24, 12), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { ust: { value: new THREE.Color() }, alt: { value: new THREE.Color() } },
  vertexShader: 'varying float y;void main(){y=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform vec3 ust,alt;varying float y;void main(){gl_FragColor=vec4(mix(alt,ust,smoothstep(0.,.5,y)),1.);}'
}));
sahne.add(gok);

/* ---------- Parça birleştirici: çok parçayı tek çizime indirir ---------- */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color();
class Kume {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
  ekle(geo, renk, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    _m.compose(V(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), V(sx, sy, sz));
    return this.matris(geo, renk, _m);
  }
  matris(geo, renk, m) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m);
    const a = g.attributes; _c.set(renk);
    for (let i = 0; i < a.position.count; i++) {
      this.p.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i));
      this.n.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i));
      this.u.push(0.004, 0.004); this.c.push(_c.r, _c.g, _c.b);
    }
    return this;
  }
  kutu(renk, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) { return this.ekle(KUTU, renk, x, y, z, rx, ry, rz, w, h, d); }
  // iki nokta arasında kol, bacak, boru
  cubuk(renk, a, b, r, r2 = r) {
    const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length();
    const g = new THREE.CylinderGeometry(r2, r, L, 8);
    _q.setFromUnitVectors(V(0, 1, 0), d.normalize());
    return this.matris(g, renk, new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), _q, V(1, 1, 1)));
  }
  top(renk, x, y, z, r, sx = 1, sy = 1, sz = 1) { return this.ekle(TOP, renk, x, y, z, 0, 0, 0, r * sx, r * sy, r * sz); }
  // dışarı bakan duvar yüzü (nx,nz yönünde)
  duvar(renk, cx, y, cz, nx, nz, w, h, u0, v0, u1, v1) {
    const rx = nz * w / 2, rz = -nx * w / 2; _c.set(renk);
    const k = [[-1, 0, u0, v0], [1, 0, u1, v0], [1, 1, u1, v1], [-1, 0, u0, v0], [1, 1, u1, v1], [-1, 1, u0, v1]];
    for (const [s, t, u, v] of k) {
      this.p.push(cx + rx * s, y + h * t, cz + rz * s); this.n.push(nx, 0, nz); this.u.push(u, v); this.c.push(_c.r, _c.g, _c.b);
    }
  }
  yap(mat, golge = true, alir = true) {
    const g = new THREE.BufferGeometry();
    for (const [k, d, n] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, n));
    const m = new THREE.Mesh(g, mat || MAT); m.castShadow = golge; m.receiveShadow = alir; return m;
  }
}
const KUTU = new THREE.BoxGeometry(1, 1, 1), TOP = new THREE.SphereGeometry(1, 14, 10), KURE = new THREE.IcosahedronGeometry(1, 1);
const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
const ISIK = new THREE.MeshBasicMaterial({ vertexColors: true });

/* ---------- Şehir ---------- */
const P = 64, N = 6, YY = 7, KAL = 3.6, SINIR = N * P / 2;       // blok aralığı, blok sayısı, yarım yol, kaldırım
const dugum = i => (i - N / 2) * P;
let tohum = 7; const sr = () => (tohum = tohum * 16807 % 2147483647) / 2147483647;
const engeller = [];                                              // {x0,x1,z0,z1}
const plan = ['bbbpbb', 'bbbbmb', 'pbbkbb', 'bbcbbb', 'bpbbbp', 'bbbbcb'];

function tuval(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; }
const pencere = gece => tuval(256, 256, g => {
  g.fillStyle = gece ? '#000' : '#fff'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = i * 64 + 14, y = j * 64 + 12;
    if (gece) { if ((i * 7 + j * 5) % 3) continue; g.fillStyle = (i + j) % 2 ? '#ffd27a' : '#ffe9b8'; g.fillRect(x, y, 36, 34); continue; }
    g.fillStyle = '#e9e9ea'; g.fillRect(x - 4, y - 4, 44, 44);
    g.fillStyle = '#5d7f98'; g.fillRect(x, y, 36, 34); g.fillStyle = '#86a9c0'; g.fillRect(x, y, 36, 11);
    g.fillStyle = '#e9e9ea'; g.fillRect(x + 16, y, 4, 34); g.fillStyle = '#b9b9bd'; g.fillRect(x - 5, y + 38, 46, 4);
  }
});
const binaDoku = pencere(false), binaGece = pencere(true);
for (const t of [binaDoku, binaGece]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
const BINA = new THREE.MeshLambertMaterial({ vertexColors: true, map: binaDoku, emissive: 0xffffff, emissiveMap: binaGece, emissiveIntensity: 0 });

const TABELA = [['HARPUT KÖFTECİSİ', '#c8202c', '#fff'], ['ÇAYDA ÇIRA ÇAY EVİ', '#0f6b4f', '#ffe9a8'], ['BERBER GAKGOŞ', '#1d4fa3', '#fff'], ['PEYNİRLİ EKMEK FIRINI', '#e08a1e', '#3a1c00'],
  ['ORCİKÇİ', '#f3c614', '#5b1c00'], ['CEPÇİ TEKİN', '#1b2a6b', '#ffd21f'], ['MANAV NECATİ', '#3d8b2f', '#fff'], ['HAZAR BALIK', '#20242e', '#6fd0ff']];
const dukkanDoku = tuval(1024, 1024, g => TABELA.forEach(([ad, bg, fg], i) => {
  const x = i % 2 * 512, y = (i >> 1) * 256;
  g.fillStyle = '#d8d4cb'; g.fillRect(x, y, 512, 256);
  g.fillStyle = bg; g.fillRect(x + 8, y + 6, 496, 84);
  g.fillStyle = fg; g.font = '800 58px "Barlow Condensed",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ad, x + 256, y + 51, 470);
  if (i % 3 === 2) { g.fillStyle = '#bcbdb9'; g.fillRect(x + 20, y + 100, 472, 156); g.fillStyle = '#9fa19e'; for (let k = 0; k < 13; k++) g.fillRect(x + 20, y + 104 + k * 12, 472, 4); }
  else { g.fillStyle = '#33424e'; g.fillRect(x + 20, y + 100, 300, 140); g.fillStyle = '#ffdf9a'; g.fillRect(x + 30, y + 110, 280, 26); g.fillStyle = '#6d8797'; g.fillRect(x + 30, y + 140, 280, 92);
    g.fillStyle = '#4a3527'; g.fillRect(x + 340, y + 100, 150, 156); g.fillStyle = '#8fb0c0'; g.fillRect(x + 354, y + 114, 122, 110); }
}));
const DUKKAN = new THREE.MeshLambertMaterial({ vertexColors: true, map: dukkanDoku, emissive: 0xffffff, emissiveMap: dukkanDoku, emissiveIntensity: 0 });

const levhaDoku = tuval(512, 512, g => [['HARPUT  ↑', '#7a4a1e'], ['HAZAR GÖLÜ  ↑', '#7a4a1e'], ['GAZİ CADDESİ', '#1450a8'], ['ELAZIĞ', '#1450a8']].forEach(([t, r], i) => {
  g.fillStyle = '#fff'; g.fillRect(0, i * 128, 512, 128); g.fillStyle = r; g.fillRect(7, i * 128 + 7, 498, 114);
  g.fillStyle = '#fff'; g.font = '800 76px "Barlow Condensed",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 256, i * 128 + 67, 470);
}));
const LEVHA = new THREE.MeshLambertMaterial({ vertexColors: true, map: levhaDoku, emissive: 0xffffff, emissiveMap: levhaDoku, emissiveIntensity: .12 }), levhalar = new Kume();
function levha(no, x, z, yon, w = 4) { // yon: levhanın baktığı z yönü
  const h = w / 4; for (const t of [-1, 1]) sehir.cubuk(0x9aa0a6, [x + t * w * .32, 0, z - yon * .06], [x + t * w * .32, 2.8 + h, z - yon * .06], .05);
  sehir.kutu(0x9aa0a6, x, 2.8 + h / 2, z - yon * .04, w, h, .05); levhalar.duvar(0xffffff, x, 2.8, z, 0, yon, w, h, .002, 1 - (no + 1) / 4 + .002, .998, 1 - no / 4 - .002);
}
const zemin = new Kume(), sehir = new Kume(), binalar = new Kume(), dukkanlar = new Kume(), suslu = new Kume();
const RENK = [0xe9d8b8, 0xd9b48f, 0xf0e6d6, 0xc9836b, 0xe6c27c, 0xb9cbd0, 0xdcdfe0, 0xd2a59a, 0xa9c0a6];
const harita = tuval(420, 420, () => 0).image, hg = harita.getContext('2d');
const hs = v => (v + SINIR + 18) * 420 / (2 * SINIR + 36);

function agac(x, z, b = 1) {
  sehir.cubuk(0x6b4a33, [x, 0, z], [x, 2.1 * b, z], .17, .13);
  const y = [0x3f8f46, 0x4f9e44, 0x2f7d49][sr() * 3 | 0];
  sehir.ekle(KURE, y, x, 3 * b, z, sr(), sr() * 6, 0, 1.5 * b, 1.4 * b, 1.5 * b).ekle(KURE, y, x + .6 * b, 3.9 * b, z + .3, 0, sr() * 6, 0, b, b, b);
}
function bina(x, z, w, d, h, yonler, engel = true) {
  const r = RENK[sr() * RENK.length | 0], tu = 12.8;
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const g = nx ? d : w, u = Math.max(1, Math.round(g / 3.2)) / 4, k = Math.round((h - 4) / 3.2);
    binalar.duvar(r, x + nx * w / 2, 4, z + nz * d / 2, nx, nz, g, h - 4, 0, 0, u, k / 4);
    if (yonler.some(y => y[0] === nx && y[1] === nz)) {
      const kac = Math.max(1, Math.floor(g / 8));
      for (let i = 0; i < kac; i++) {
        const t = sr() * 8 | 0, o = ((i + .5) / kac - .5) * g, u0 = t % 2 / 2, v0 = 1 - ((t >> 1) + 1) / 4;
        dukkanlar.duvar(0xffffff, x + nx * w / 2 + nz * o, 0, z + nz * d / 2 - nx * o, nx, nz, g / kac, 4, u0 + .002, v0 + .002, u0 + .498, v0 + .248);
      }
      suslu.kutu([0xc8202c, 0xf0f0ec, 0x1d5fa3, 0x2f8b57][sr() * 4 | 0], x + nx * (w / 2 + .75), 2.95, z + nz * (d / 2 + .75), nx ? 1.5 : g * .92, .1, nx ? g * .92 : 1.5, 0, nz * .22, -nx * .22);
    } else binalar.duvar(r, x + nx * w / 2, 0, z + nz * d / 2, nx, nz, g, 4, .004, .004, .005, .005);
  }
  sehir.kutu(0xbdb6aa, x, h + .15, z, w + .5, .3, d + .5);
  if (h < 17) { // kiremit çatı
    const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1); g.rotateY(Math.PI / 4);
    sehir.ekle(g, 0xb5523a, x, h + 1.6, z, 0, 0, 0, w + .9, 2.7, d + .9);
  } else {
    sehir.kutu(0x9a958b, x, h + .7, z, w * .3, 1.4, d * .3).ekle(new THREE.CylinderGeometry(.7, .7, 1.6, 10), 0xd9dde0, x + w * .3, h + 1.1, z - d * .28);
  }
  if (engel) engeller.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
}

function sehirKur() {
  const tam = 2 * SINIR + 14;
  hg.fillStyle = '#5c9a55'; hg.fillRect(0, 0, 420, 420);
  hg.fillStyle = '#3f9fd0'; hg.fillRect(0, hs(SINIR + 9), 420, 60);
  hg.fillStyle = '#565b66'; hg.fillRect(hs(-SINIR - 7), hs(-SINIR - 7), hs(SINIR + 7) - hs(-SINIR - 7), hs(SINIR + 7) - hs(-SINIR - 7));
  zemin.kutu(0x6fa75c, 0, -.35, -210, 1400, .4, 830);
  zemin.kutu(0x4d5058, 0, -.1, 0, tam, .2, tam);
  zemin.kutu(0xcbbfa8, 0, -.05, SINIR + 12, tam + 60, .3, 10);            // sahil yolu
  // yol çizgileri ve yaya geçitleri
  for (let i = 0; i <= N; i++) for (let j = 0; j < N; j++) {
    for (let k = 0; k < 7; k++) {
      const a = dugum(i), b = dugum(j) + 14 + k * 6;
      zemin.kutu(0xf2f0e6, a, .005, b, .18, .02, 2.6).kutu(0xf2f0e6, b, .005, a, 2.6, .02, .18);
    }
    for (const u of [9, P - 9]) for (let k = -3; k <= 3; k++) {
      zemin.kutu(0xf2f0e6, dugum(i) + k * 1.85, .005, dugum(j) + u, .95, .02, 2.4).kutu(0xf2f0e6, dugum(j) + u, .005, dugum(i) + k * 1.85, 2.4, .02, .95);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const cx = dugum(i) + P / 2, cz = dugum(j) + P / 2, B = P - 2 * YY, tip = plan[j][i], ic = B - 2 * KAL;
    zemin.kutu(0xc9c4ba, cx, .06, cz, B, .16, B).kutu({ b: 0xb8b0a2, p: 0x6fb257, m: 0xd8c9ad, k: 0xbdb9b0, c: 0xc7b596 }[tip], cx, .08, cz, ic, .16, ic);
    hg.fillStyle = { b: '#d8c9ae', p: '#7cc163', m: '#efe2c4', k: '#ff5464', c: '#e8b45c' }[tip]; hg.fillRect(hs(cx - B / 2), hs(cz - B / 2), B * 420 / (2 * SINIR + 36), B * 420 / (2 * SINIR + 36));
    for (const s of [-1, 1]) for (const t of [-14, 14]) {                  // kaldırım ağaçları ve lambalar
      agac(cx + t, cz + s * (B / 2 - 1.2), .8);
      const lx = cx + s * (B / 2 - .8), lz = cz + t; sehir.cubuk(0x3b4048, [lx, 0, lz], [lx, 5.6, lz], .09, .06).cubuk(0x3b4048, [lx, 5.6, lz], [lx + s * 1.5, 5.8, lz], .06); lamba.kutu(0xfff1c4, lx + s * 1.5, 5.72, lz, .7, .12, .3);
    }
    if (tip === 'b') {
      const kol = sr() < .5 ? 2 : 3, bos = 3.4, w = (ic - bos * (kol - 1)) / kol, d = (ic - bos) / 2;
      for (let a = 0; a < kol; a++) for (let b = 0; b < 2; b++) {
        const x = cx - ic / 2 + w / 2 + a * (w + bos), z = cz - ic / 2 + d / 2 + b * (d + bos), y = [[0, b ? 1 : -1]];
        if (a === 0) y.push([-1, 0]); if (a === kol - 1) y.push([1, 0]);
        bina(x, z, w, d, 4 + 3.2 * (2 + (sr() * (j < 4 ? 6 : 4) | 0)), y);
      }
    } else if (tip === 'p') {
      zemin.kutu(0xd9c69c, cx, .09, cz, ic, .16, 3).kutu(0xd9c69c, cx, .09, cz, 3, .17, ic);
      for (let k = 0; k < 16; k++) { const x = cx + (sr() - .5) * (ic - 5), z = cz + (sr() - .5) * (ic - 5); if (Math.abs(x - cx) > 3 && Math.abs(z - cz) > 3) agac(x, z, 1 + sr() * .5); }
      sehir.ekle(new THREE.CylinderGeometry(3.4, 3.6, .7, 20), 0xd8d3c8, cx, .4, cz).ekle(new THREE.CylinderGeometry(3, 3, .1, 20), 0x4fb4dd, cx, .75, cz).cubuk(0xd8d3c8, [cx, .4, cz], [cx, 2.2, cz], .3, .18);
      engeller.push({ x0: cx - 3, x1: cx + 3, z0: cz - 3, z1: cz + 3 });
    } else if (tip === 'm') { // cami ve meydan
      const T = 0xe6e0d2, K = 0x6d8b98;
      sehir.kutu(T, cx, 4, cz, 17, 8, 17).ekle(new THREE.CylinderGeometry(6.6, 7, 2, 16), T, cx, 9, cz).ekle(new THREE.SphereGeometry(6.5, 20, 10, 0, 7, 0, Math.PI / 2), K, cx, 10, cz).cubuk(0xd9b23c, [cx, 16, cz], [cx, 18.2, cz], .12);
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) sehir.ekle(new THREE.SphereGeometry(2.4, 12, 7, 0, 7, 0, Math.PI / 2), K, cx + a * 6, 8, cz + b * 6);
      for (const a of [-1, 1]) sehir.cubuk(T, [cx + a * 11, 0, cz + 8], [cx + a * 11, 22, cz + 8], .95, .8).ekle(new THREE.CylinderGeometry(1.5, 1, .8, 12), T, cx + a * 11, 16.5, cz + 8).ekle(new THREE.ConeGeometry(1, 5, 12), K, cx + a * 11, 24.5, cz + 8);
      for (let k = 0; k < 4; k++) sehir.kutu(0x53606b, cx - 5.4 + k * 3.6, 4, cz + 8.52, 1.7, 4.2, .1);
      engeller.push({ x0: cx - 12, x1: cx + 12, z0: cz - 8.5, z1: cz + 9 });
      for (let k = 0; k < 10; k++) agac(cx + (k % 5 - 2) * 8, cz + (k < 5 ? -17 : 17), .9);
    } else if (tip === 'k') { // merkez bina
      sehir.kutu(0xf1f1ee, cx, 5, cz, 28, 10, 16).kutu(0x1c4f9c, cx, 9.3, cz, 28.2, 1.4, 16.2).kutu(0x1c4f9c, cx, 1.6, cz + 9.2, 8, .3, 3).kutu(0x31404d, cx, 1.6, cz + 8.05, 4, 3.2, .1);
      for (let k = 0; k < 8; k++) if (k !== 3 && k !== 4) sehir.kutu(0x5d7f98, cx - 11.9 + k * 3.4, 2.6, cz + 8.05, 2, 1.7, .1);
      for (let k = 0; k < 8; k++) sehir.kutu(0x5d7f98, cx - 11.9 + k * 3.4, 6.4, cz + 8.05, 2, 1.7, .1);
      sehir.cubuk(0xdddddd, [cx - 17, 0, cz + 12], [cx - 17, 11, cz + 12], .12).kutu(0xd9152b, cx - 15.2, 9.8, cz + 12, 3.4, 2.1, .06);
      engeller.push({ x0: cx - 14, x1: cx + 14, z0: cz - 8, z1: cz + 8 });
    } else { // pazar
      for (let a = -1; a <= 1; a++) for (let b = -2; b <= 2; b++) {
        const x = cx + a * 12, z = cz + b * 8, r = [0xd8343f, 0x2f7fc4, 0xf0a72c, 0x3f9d58][sr() * 4 | 0];
        for (const s of [-1, 1]) for (const t of [-1, 1]) sehir.cubuk(0x8b8f95, [x + s * 3, 0, z + t * 1.6], [x + s * 3, 2.7, z + t * 1.6], .06);
        sehir.kutu(r, x, 3, z + 1, 7, .1, 2.4, 0, .3).kutu(0xf4f1e8, x, 3, z - 1, 7, .1, 2.4, 0, -.3).kutu(0x9b6b42, x, .8, z, 5.8, .8, 1.6);
        for (let k = 0; k < 7; k++) sehir.ekle(KURE, [0xe2571e, 0x3f8f2f, 0xd01f2e, 0xf4c52b][(k + b + 2) % 4], x - 2.4 + k * .8, 1.35, z, 0, k, 0, .4, .36, .5);
        engeller.push({ x0: x - 3, x1: x + 3, z0: z - 1, z1: z + 1 });
      }
    }
  }
  // levhalar: kuzey Harput, güney Hazar Gölü, ortadaki yol Gazi Caddesi
  for (const i of [1, 3, 5]) for (const j of [2, 5]) levha(0, dugum(i) + 9.4, dugum(j) + 12, 1);
  for (const i of [2, 3, 4]) for (const j of [1, 4]) levha(1, dugum(i) - 9.4, dugum(j) - 12, -1);
  for (const j of [1, 3, 5]) levha(2, dugum(3) - 9, dugum(j) + 12, 1, 3.4);
  levha(3, dugum(0) + 9.4, dugum(2) + 12, 1, 5);
  // Harput: tepe, kale surları ve eğri minare
  { const hz = -SINIR - 175, T = 0xb8976a, Y = 47;
    sehir.ekle(new THREE.CylinderGeometry(52, 96, 34, 18, 1), 0x9c9160, 0, 13, hz, 0, .2, 0, 1.15, 1, .8).ekle(new THREE.CylinderGeometry(42, 56, 18, 13, 1), 0xa8936a, 0, 38, hz, 0, .5, 0, 1.15, 1, .7);
    const K = 9, kose = Array.from({ length: K }, (_, k) => [Math.cos(k / K * 6.283) * 40, hz + Math.sin(k / K * 6.283) * 21]);
    kose.forEach(([x, z], k) => { const [x2, z2] = kose[(k + 1) % K], L = Math.hypot(x2 - x, z2 - z), a = Math.atan2(x2 - x, z2 - z);
      sehir.kutu(T, (x + x2) / 2, Y + 4, (z + z2) / 2, 2, 10, L, a).ekle(new THREE.CylinderGeometry(4, 4.8, 16, 8), k % 2 ? T : 0xa98a5f, x, Y + 6, z);
      for (let m = 0; m < 6; m++) { const t = (m + .5) / 6; sehir.kutu(T, lerp(x, x2, t), Y + 9.8, lerp(z, z2, t), 2, 1.8, L / 12, a); }
      for (let m = 0; m < 6; m++) sehir.kutu(T, x + Math.cos(m * 1.047) * 3.3, Y + 14.8, z + Math.sin(m * 1.047) * 3.3, 1.5, 1.8, 1.5); });
    sehir.kutu(0xc9ab7c, 6, Y + 8, hz, 20, 16, 13).kutu(0x8e7048, 6, Y + 16.6, hz, 21.5, 1.4, 14.5);
    const ux = 66, uz = hz + 34, B = 0xb06a42; sehir.kutu(0xc7ac82, ux - 13, 31, uz, 20, 12, 13).ekle(new THREE.CylinderGeometry(2.6, 3.4, 27, 12), B, ux + 2.2, 43, uz, 0, 0, -.13).ekle(new THREE.CylinderGeometry(3.7, 3, 2, 12), 0x8f5230, ux + 3.7, 54.5, uz, 0, 0, -.13).ekle(new THREE.CylinderGeometry(1.9, 1.9, 6, 12), B, ux + 4.2, 58.4, uz, 0, 0, -.13).ekle(new THREE.ConeGeometry(2.4, 4, 12), 0x6b7177, ux + 4.85, 63.3, uz, 0, 0, -.13);
    sehir.ekle(new THREE.CylinderGeometry(14, 26, 22, 12), 0xa8936a, ux - 6, 17, uz); }
  // şehir dışı: arka mahalle ve dağlar
  for (let k = 0; k < 13; k++) { const a = -SINIR - 5 + k * 33; if (Math.abs(a) > 75) bina(a, -SINIR - 24, 22, 14, 4 + 3.2 * (3 + (sr() * 6 | 0)), [], 0); bina(-SINIR - 26, a, 14, 22, 4 + 3.2 * (2 + (sr() * 6 | 0)), [], 0); bina(SINIR + 26, a, 14, 22, 4 + 3.2 * (2 + (sr() * 6 | 0)), [], 0); }
  for (let k = 0; k < 26; k++) agac(-SINIR + k * 15.4, SINIR + 14.5, .9);
  for (let k = 0; k < 40; k++) suslu.kutu(0xf3f3ef, -SINIR + k * 9.8, .75, SINIR + 17, .2, 1.1, .2).kutu(0xf3f3ef, -SINIR + 4.9 + k * 9.8, 1.1, SINIR + 17, 9.8, .1, .1);
  for (let k = 0; k < 16; k++) { const a = -450 + k * 60; sehir.ekle(new THREE.ConeGeometry(1, 1, 6), [0x6f9a63, 0x86a56e, 0x5f8d6b][k % 3], a, 8, 430 + (k % 2) * 45, 0, k, 0, 70, 40 + (k * 37 % 46), 50); }
  for (let k = 0; k < 5; k++) { const x = -150 + k * 72, z = SINIR + 45 + k % 2 * 30; sehir.kutu(0xf4f4f0, x, .4, z, 2.4, 1.2, 7).kutu([0xd8343f, 0x2f7fc4][k % 2], x, 1.05, z, 2.6, .25, 7.2).kutu(0xffffff, x, 1.9, z - 1, 1.6, 1.5, 2); }
}
const lamba = new Kume();
sehirKur();
const lambaM = new THREE.MeshBasicMaterial({ color: 0x999999 });
sahne.add(zemin.yap(null, false), sehir.yap(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })), binalar.yap(BINA), dukkanlar.yap(DUKKAN, false), suslu.yap(), levhalar.yap(LEVHA, false), lamba.yap(lambaM, false, false));
const deniz = new THREE.Mesh(new THREE.PlaneGeometry(1400, 420, 60, 24), new THREE.MeshPhongMaterial({ color: 0x2f93c0, shininess: 90, specular: 0x88aabb, flatShading: true }));
deniz.rotation.x = -Math.PI / 2; deniz.position.set(0, -.6, SINIR + 17 + 210); sahne.add(deniz);

/* ---------- Yunus Samet ve motoru ---------- */
const TEN = 0xe9b795, KIR = 0xd9152b, KOY = 0x17181c, GRI = 0x3a3d44, BEY = 0xf2f2f2;
function kahraman() {
  const g = new THREE.Group(), k = new Kume(), bas = new THREE.Group(), kb = new Kume(), sac = new Kume(), kask = new Kume();
  // bacaklar: diz korumalı pantolon, çizme
  for (const s of [-1, 1]) {
    k.cubuk(KOY, [s * .15, 1.0, -.28], [s * .34, .88, .2], .145, .115).cubuk(KOY, [s * .34, .88, .2], [s * .33, .42, .0], .11, .095).cubuk(0x0c0c0e, [s * .33, .56, .02], [s * .33, .27, -.04], .115, .1)
      .ekle(TOP, 0x0c0c0e, s * .33, .26, .06, 0, 0, 0, .09, .075, .19).top(GRI, s * .345, .89, .235, .11, 1, 1.1, .7).cubuk(BEY, [s * .34, .66, .1], [s * .336, .6, .075], .113);
    // kollar: siyah kol, kırmızı omuz, reflektörlü bilek, eldiven
    k.top(KIR, s * .3, 1.62, -.2, .135).cubuk(KOY, [s * .31, 1.6, -.2], [s * .47, 1.3, .05], .1, .085).cubuk(KOY, [s * .47, 1.3, .05], [s * .4, 1.24, .42], .085, .07)
      .cubuk(BEY, [s * .43, 1.265, .24], [s * .42, 1.256, .29], .084).cubuk(KIR, [s * .42, 1.256, .29], [s * .413, 1.25, .33], .084).cubuk(BEY, [s * .413, 1.25, .33], [s * .407, 1.245, .37], .083).top(0x0a0a0c, s * .4, 1.24, .47, .085, 1, .9, 1.2);
  }
  // gövde: altı siyah, üstü kırmızı, beyaz şerit
  k.ekle(TOP, KOY, 0, 1.05, -.28, 0, 0, 0, .245, .2, .2).cubuk(KOY, [0, 1.02, -.29], [0, 1.4, -.24], .225, .25).cubuk(BEY, [0, 1.39, -.24], [0, 1.42, -.236], .258).cubuk(KIR, [0, 1.42, -.236], [0, 1.66, -.21], .257, .22).ekle(TOP, KIR, 0, 1.655, -.21, 0, 0, 0, .27, .1, .2)
    .cubuk(0x0c0c0e, [0, 1.0, -.29], [0, 1.07, -.286], .238).top(0xffc83d, -.1, 1.52, .005, .042, 1, 1.2, .5).cubuk(0x2b6fb3, [0, 1.68, -.2], [0, 1.77, -.18], .115, .1).cubuk(BEY, [0, 1.735, -.19], [0, 1.755, -.186], .117).cubuk(KIR, [.0, 1.7, -.197], [0, 1.715, -.194], .119);
  g.add(k.yap());
  // baş
  kb.ekle(TOP, TEN, 0, .2, 0, 0, 0, 0, .165, .2, .175).ekle(TOP, TEN, 0, .1, .05, 0, 0, 0, .115, .09, .115).ekle(TOP, 0xdca482, 0, .17, .175, 0, 0, 0, .026, .042, .035);
  for (const s of [-1, 1]) {
    kb.top(TEN, s * .165, .18, -.005, .035, .6, 1.2, 1);
    kb.ekle(new THREE.CylinderGeometry(.062, .062, .014, 20), 0x14100c, s * .07, .222, .168, Math.PI / 2, 0, -s * .12).ekle(new THREE.TorusGeometry(.063, .007, 6, 20), 0xc9a24a, s * .07, .222, .174, 0, s * .12, 0)
      .cubuk(0xc9a24a, [s * .13, .23, .155], [s * .168, .215, .0], .006).ekle(KUTU, 0x1c1512, s * .07, .302, .16, 0, s * .2, -s * .12, .085, .018, .02);
  }
  kb.cubuk(0xc9a24a, [-.012, .232, .18], [.012, .232, .18], .007).ekle(KUTU, 0xb06a5a, 0, .095, .158, 0, 0, 0, .07, .013, .012).top(0x111111, .18, .17, .02, .02);
  // saç: yanlar kısa, üst gür ve dağınık
  sac.ekle(TOP, 0x1b1411, 0, .235, -.03, 0, 0, 0, .176, .185, .17).cubuk(0x1b1411, [-.166, .2, .035], [-.166, .28, .03], .018).cubuk(0x1b1411, [.166, .2, .035], [.166, .28, .03], .018);
  const tel = new THREE.ConeGeometry(.052, .17, 6);
  for (let i = 0; i < 30; i++) { const a = i * 2.4, r = Math.sqrt(i / 30) * .145; sac.ekle(tel, i % 4 ? 0x1b1411 : 0x2e211b, Math.cos(a) * r, .41 - r * .55, Math.sin(a) * r - .005, Math.sin(a) * .7 + .35, a, -Math.cos(a) * .7 + (i % 3 - 1) * .3); }
  // sürüşte açık yüzlü kask
  kask.ekle(new THREE.SphereGeometry(.232, 20, 12, 0, 7, 0, Math.PI * .56), BEY, 0, .225, -.02).ekle(new THREE.SphereGeometry(.236, 20, 6, 0, 7, Math.PI * .38, .22), KIR, 0, .225, -.02).ekle(TOP, KOY, 0, .34, .17, .3, 0, 0, .15, .025, .1);
  const sacM = sac.yap(), kaskM = kask.yap(); bas.add(kb.yap(), sacM, kaskM); bas.position.set(0, 1.76, -.17); bas.scale.setScalar(1.22); g.add(bas);
  const sirt = new THREE.Mesh(new THREE.PlaneGeometry(.4, .17), new THREE.MeshBasicMaterial({ transparent: true, map: tuval(256, 108, c => { c.fillStyle = '#fff'; c.font = '800 88px "Barlow Condensed",Impact,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('YUNUS', 128, 58, 250); }) }));
  sirt.position.set(0, 1.53, -.475); sirt.rotation.set(.1, Math.PI, 0); g.add(sirt);
  return { g, bas, sac: sacM, kask: kaskM };
}
function motor() {
  const g = new THREE.Group(), yat = new THREE.Group(), k = new Kume(), on = new THREE.Group(), ko = new Kume(), teker = [];
  const lastik = () => { const w = new Kume(); w.ekle(new THREE.TorusGeometry(.33, .1, 8, 22), 0x131316, 0, 0, 0, 0, Math.PI / 2); w.ekle(new THREE.TorusGeometry(.235, .025, 6, 20), 0xb98a2e, 0, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; w.cubuk(0xc9ccd2, [0, -Math.sin(a) * .23, -Math.cos(a) * .23], [0, Math.sin(a) * .23, Math.cos(a) * .23], .012); } w.ekle(new THREE.CylinderGeometry(.15, .15, .03, 14), 0xa9adb4, .07, 0, 0, 0, 0, Math.PI / 2); const m = w.yap(); teker.push(m); return m; };
  const ark = lastik(); ark.position.set(0, .43, -.78); yat.add(ark);
  // motor bloğu, şasi, depo, sele
  k.kutu(0x6b6f76, 0, .58, .0, .3, .34, .42).cubuk(0x84888f, [0, .62, .1], [0, .86, .2], .13).kutu(GRI, 0, .4, .02, .26, .14, .5)
    .ekle(TOP, KOY, 0, 1.0, .24, -.25, 0, 0, .2, .19, .34).ekle(TOP, KIR, 0, 1.03, .27, -.25, 0, 0, .205, .1, .3).kutu(0x101013, 0, .97, -.32, .3, .1, .75, 0, -.04).kutu(KOY, 0, .86, -.6, .24, .16, .55, 0, .12)
    .cubuk(0x55585f, [-.1, .55, -.15], [-.1, .43, -.78], .04).cubuk(0x55585f, [.1, .55, -.15], [.1, .43, -.78], .04).cubuk(0x9da1a8, [.2, .42, .15], [.24, .6, -.85], .05, .075);
  for (const s of [-1, 1]) {
    k.ekle(KUTU, KOY, s * .2, .93, .52, 0, s * .22, s * .1, .05, .34, .52).ekle(KUTU, KIR, s * .222, .9, .5, .5, s * .22, s * .1, .05, .1, .46).ekle(KUTU, BEY, s * .224, .98, .47, .5, s * .22, s * .1, .05, .03, .4);
    k.kutu(0x1b1c20, s * .4, .84, -.76, .24, .38, .46).kutu(BEY, s * .523, .84, -.76, .01, .09, .4).kutu(KIR, s * .524, .76, -.76, .01, .05, .4);        // yan çantalar
    k.cubuk(0x1b1c20, [s * .3, .42, .32], [s * .3, .78, .42], .025).cubuk(0x1b1c20, [s * .3, .78, .42], [s * .12, .8, .68], .025);                          // koruma demiri
    k.ekle(new THREE.CylinderGeometry(.095, .04, .15, 14), 0x0c0c0e, s * .27, .67, .6, Math.PI / 2);                                                        // siren kornaları
    k.cubuk(0x222222, [s * .28, .4, -.05], [s * .42, .4, -.05], .03);
  }
  k.kutu(0x1b1c20, 0, 1.12, -.86, .42, .3, .36).kutu(KIR, 0, 1.12, -1.045, .3, .06, .01);
  yat.add(k.yap());
  // ön takım
  const onT = lastik(); onT.position.set(0, .43, .86); on.add(onT);
  for (const s of [-1, 1]) {
    ko.cubuk(0xd6d8dc, [s * .11, .43, .86], [s * .11, 1.0, .6], .035).cubuk(0x222327, [0, 1.16, .5], [s * .42, 1.23, .44], .022).cubuk(0x0b0b0c, [s * .3, 1.21, .455], [s * .46, 1.235, .435], .034)
      .kutu(0x1d1e22, s * .44, 1.25, .54, .19, .14, .05, s * .3).kutu(0xffb020, s * .45, 1.25, .568, .12, .02, .02, s * .3).cubuk(0x111111, [s * .3, 1.24, .46], [s * .36, 1.47, .5], .012).ekle(TOP, 0x111114, s * .38, 1.5, .5, 0, 0, s * .3, .085, .065, .02);
  }
  ko.ekle(new THREE.TorusGeometry(.46, .035, 5, 14, 1.7), KIR, 0, .43, .86, 0, Math.PI / 2, 0).kutu(KOY, 0, .97, .68, .32, .28, .22, 0, -.35).kutu(KOY, 0, .85, .9, .13, .05, .34, 0, .25);
  on.add(ko.yap());
  const cam = new THREE.Mesh(new THREE.CylinderGeometry(.25, .3, .46, 12, 1, true, -.85, 1.7), new THREE.MeshPhongMaterial({ color: 0xdff2ff, transparent: true, opacity: .38, side: THREE.DoubleSide, shininess: 100 }));
  cam.position.set(0, 1.33, .47); cam.rotation.x = -.38; on.add(cam);
  const far = new Kume(); for (const s of [-1, 1]) far.ekle(TOP, 0xfff6d8, s * .085, .98, .79, 0, 0, 0, .075, .055, .04); on.add(far.yap(ISIK, false, false));
  const tepe = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(.1, .15, .1), new THREE.MeshBasicMaterial({ color: 0x1b4fd0 })); m.position.set(s * .23, 1.2, .64); on.add(m); return m; });
  const arka = new THREE.Mesh(new THREE.BoxGeometry(.34, .07, .08), new THREE.MeshBasicMaterial({ color: 0x1b4fd0 })); arka.position.set(0, 1.31, -.9); yat.add(arka); tepe.push(arka);
  const stop = new Kume(); stop.kutu(0xff2a2a, 0, .93, -.9, .22, .06, .04); const stopM = stop.yap(new THREE.MeshBasicMaterial({ color: 0x991111 }), false, false); yat.add(stopM);
  yat.add(on); g.add(yat);
  return { g, yat, on, teker, tepe, stop: stopM };
}
const mot = motor(), kah = kahraman(); mot.yat.add(kah.g); sahne.add(mot.g);
const mavi = new THREE.PointLight(0x2f6bff, 0, 26, 1.6); mavi.position.set(0, 2.4, .4); mot.g.add(mavi);
const far = new THREE.SpotLight(0xfff2cf, 0, 46, .5, .6, 1.2); far.position.set(0, 1.2, .9); far.target.position.set(0, 0, 14); mot.g.add(far, far.target);
const ok = new THREE.Group(); { const s = new Kume(); s.ekle(new THREE.ConeGeometry(.42, .9, 4), 0xffc83d, 0, 0, .55, Math.PI / 2).kutu(0xffc83d, 0, 0, -.2, .3, .3, .8); ok.add(s.yap(ISIK, false, false)); } ok.visible = false; sahne.add(ok);

/* ---------- Avatar çizimi (skor, sonuç) ---------- */
const AVATAR = `<svg viewBox="0 0 120 120" aria-label="${AD}"><path d="M8 122c2-24 16-33 36-36h32c20 3 34 12 36 36z" fill="#d9152b"/><path d="M8 122c1-13 6-22 14-28l8 28zM112 122c-1-13-6-22-14-28l-8 28z" fill="#17181c"/><path d="M27 111h66v3H27z" fill="#fff"/><path d="M27 114h66v8H27z" fill="#17181c"/><circle cx="80" cy="102" r="5" fill="#ffc83d"/><path d="M44 78h32l3 14q-19 9-38 0z" fill="#f2ede2"/><path d="M45 84l8-5 6 6-8 6zM62 82l9-3 5 8-9 4z" fill="#2b6fb3"/><path d="M55 90l8-5 5 7-7 3z" fill="#d9152b"/><path d="M36 50c0 28 11 38 24 38s24-10 24-38c0-20-48-20-48 0z" fill="#e9b795"/><ellipse cx="35" cy="57" rx="4" ry="7" fill="#e0a988"/><ellipse cx="85" cy="57" rx="4" ry="7" fill="#e0a988"/><path d="M34 54C28 30 34 22 40 21c-1-5 3-7 6-6 2-7 9-8 12-5 5-6 12-4 13 0 7-2 11 3 10 7 7 1 9 11 5 37l-4-14c-3-6-7-7-11-7-12 3-22 1-28 2-4 3-7 8-9 19z" fill="#1b1411"/><path d="M42 24l9-10-3 11 12-13-4 12 14-10-6 11 13-5-8 9" fill="none" stroke="#3a2a22" stroke-width="2"/><path d="M40 45q8-5 15-1M65 44q8-4 15 1" stroke="#1b1411" stroke-width="3.4" fill="none" stroke-linecap="round"/><g fill="#15120f" stroke="#c9a24a" stroke-width="2"><circle cx="48" cy="56" r="10"/><circle cx="72" cy="56" r="10"/></g><path d="M58 55q2-2 4 0M38 54l-4-1M82 54l4-1" stroke="#c9a24a" stroke-width="2" fill="none"/><path d="M42 52q4-5 9-4M66 52q4-5 9-4" stroke="#fff8" stroke-width="2" fill="none"/><path d="M60 61l-3 8q3 2 6 0" fill="none" stroke="#c98f70" stroke-width="2"/><path d="M53 77q8 4 15-1" stroke="#a65b4c" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M36 61v6q2 14 9 20" stroke="#222" stroke-width="1.4" fill="none"/><circle cx="36" cy="60" r="2.4" fill="#111"/></svg>`;
function soforCiz(kemer, i) {
  const ten = ['#e9b795', '#d9a27c', '#c98d68'][i % 3], sac = ['#241a15', '#5a3a22', '#8b8b8b', '#15110f'][i % 4], gom = ['#2f7f6d', '#7a4fa3', '#c96a1f', '#3563a8', '#a33a4f'][i % 5];
  return `<svg viewBox="0 0 116 130"><path d="M0 0h116v130H0z" fill="#9fc3d8"/><path d="M0 74h116v56H0z" fill="#59636e"/><path d="M14 132c0-34 18-44 44-44s44 10 44 44z" fill="${gom}"/>${kemer ? '<path d="M84 90L30 132h14L94 97z" fill="#15171b"/>' : ''}<path d="M48 76h20v16q-10 8-20 0z" fill="${ten}"/><ellipse cx="58" cy="58" rx="23" ry="28" fill="${ten}"/><path d="M34 56c-4-34 52-36 48 0-3-14-8-19-24-19s-21 5-24 19z" fill="${sac}"/><circle cx="49" cy="57" r="3" fill="#111"/><circle cx="67" cy="57" r="3" fill="#111"/>${i % 2 ? `<path d="M44 71q14-9 28 0-14 4-28 0z" fill="${sac}"/>` : '<path d="M50 74q8 5 16 0" stroke="#8a4a3c" stroke-width="3" fill="none"/>'}<path d="M0 0h116v130H0zM8 8v114h100V8z" fill="#22262d" fill-rule="evenodd"/></svg>`;
}

/* ---------- Arabalar ve insanlar ---------- */
const profil = (n, d, b) => { const s = new THREE.Shape(); n.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 1 }); g.translate(0, 0, -d / 2); g.rotateY(-Math.PI / 2); return g; };
const KASA = profil([[-2.1, .42], [2.1, .42], [2.15, .8], [1.9, .98], [.95, 1.06], [-1.6, 1.06], [-2.1, .98]], 1.56, .08);
const KABIN = profil([[-1.55, 1.05], [1.0, 1.05], [.35, 1.55], [-1.0, 1.58]], 1.36, .05), TAVAN = profil([[-.98, 1.6], [.33, 1.57], [.28, 1.63], [-.92, 1.66]], 1.3, .04);
const LASTIK = new THREE.CylinderGeometry(.34, .34, .24, 14); LASTIK.rotateZ(Math.PI / 2);
const JANT = new THREE.CylinderGeometry(.19, .19, .26, 10); JANT.rotateZ(Math.PI / 2);
function araba(renk, taksi) {
  const g = new THREE.Group(), k = new Kume(), l = new Kume(); g.renk = renk;
  k.ekle(KASA, renk).ekle(KABIN, 0x2b3a47).ekle(TAVAN, renk).kutu(0x24262b, 0, .45, 2.14, 1.6, .16, .16).kutu(0x24262b, 0, .45, -2.12, 1.6, .16, .16).kutu(BEY, 0, .62, 2.25, .5, .13, .02).kutu(BEY, 0, .66, -2.2, .5, .13, .04);
  for (const s of [-1, 1]) { for (const z of [-1.3, 1.32]) k.ekle(LASTIK, 0x141417, s * .8, .34, z).ekle(JANT, 0xc3c7cd, s * .81, .34, z); k.kutu(renk, s * 1.0, 1.1, .62, .2, .13, .1); l.kutu(0xfff3cf, s * .62, .78, 2.2, .34, .14, .06).kutu(0xff3030, s * .64, .84, -2.17, .32, .14, .06); }
  if (taksi) l.kutu(0xfff6c0, 0, 1.8, -.3, .6, .2, .22);
  g.add(k.yap(), l.yap(ISIK, false, false)); sahne.add(g); return g;
}
function insan({ ust = 0x3a78c2, alt = 0x2d3440, sac = 0x2a1c14, ten = TEN, esya, kol = ust, kafa = 'sabit' } = {}) {
  const g = new THREE.Group(), k = new Kume(), uz = [];
  k.cubuk(ust, [0, .82, 0], [0, 1.4, 0], .2, .235).top(ust, 0, 1.4, 0, .235, 1, .5, .85).cubuk(ten, [0, 1.42, 0], [0, 1.58, 0], .08);
  const kb = kafa === 'sabit' ? k : new Kume(), y = kafa === 'sabit' ? 0 : -1.52; // ayrı kafa şaplakta öne düşebilsin diye
  if (kafa !== 'yok') kb.ekle(TOP, ten, 0, 1.76 + y, 0, 0, 0, 0, .18, .21, .19).ekle(TOP, sac, 0, 1.82 + y, -.035, 0, 0, 0, .19, .19, .19).top(0x111111, -.065, 1.77 + y, .175, .022).top(0x111111, .065, 1.77 + y, .175, .022).top(ten, 0, 1.72 + y, .19, .03);
  if (kafa === 'ayri') { g.kafa = kb.yap(); g.kafa.position.y = 1.52; g.add(g.kafa); }
  const yk = new Kume();
  if (esya === 'tepsi') yk.kutu(0xc9ced4, 0, 1.2, .42, .62, .05, .42).kutu(0xd98f2b, 0, 1.26, .42, .54, .08, .34).kutu(0x5f9b36, 0, 1.31, .42, .5, .02, .06);
  if (esya === 'cuval') yk.ekle(KURE, 0xb98a4f, 0, 1.25, -.36, 0, 0, 0, .3, .36, .26);
  g.add(k.yap()); if (esya) { g.yuk = yk.yap(); g.add(g.yuk); }
  for (const [s, bac] of [[-1, 1], [1, 1], [-1, 0], [1, 0]]) {
    const u = new Kume(); bac ? u.cubuk(alt, [0, 0, 0], [0, -.72, 0], .1, .08).ekle(TOP, 0x1a1a1d, 0, -.78, .05, 0, 0, 0, .085, .07, .15) : u.cubuk(kol, [0, 0, 0], [0, -.32, 0], .08, .07).cubuk(ten, [0, -.3, 0], [0, -.58, 0], .055).top(ten, 0, -.62, 0, .07);
    const m = u.yap(); m.position.set(s * (bac ? .11 : .28), bac ? .86 : 1.38, 0); uz.push(m); g.add(m);
  }
  g.uz = uz; g.elde = !!esya && esya === 'tepsi'; sahne.add(g); return g;
}
function yuru(g, faz, a) { const s = Math.sin(faz) * a, [b1, b2, k1, k2] = g.uz; b1.rotation.x = s; b2.rotation.x = -s; k1.rotation.x = g.elde ? -1.3 : -s; k2.rotation.x = g.elde ? -1.3 : s; }

/* ---------- Yol takibi: düğümden düğüme, dönüşlerde eğri ---------- */
const komsu = ([i, j]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i + a, j + b]).filter(([a, b]) => a >= 0 && b >= 0 && a <= N && b <= N);
const nx = n => dugum(n[0]), nz = n => dugum(n[1]);
class Yolcu {
  constructor(a, b, ofs, bosluk, sec) { Object.assign(this, { a, b, ofs, bosluk, sec, s: 0, x: 0, z: 0, h: 0, yan: 0 }); this.duz(); }
  uc(n, dx, dz, t) { return [nx(n) + dx * t - dz * this.ofs, nz(n) + dz * t + dx * this.ofs]; }
  yon(a, b) { return [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])]; }
  duz() { const [dx, dz] = this.yon(this.a, this.b); this.p0 = this.uc(this.a, dx, dz, this.bosluk); this.p2 = this.uc(this.b, dx, dz, -this.bosluk); this.p1 = null; this.L = Math.hypot(this.p2[0] - this.p0[0], this.p2[1] - this.p0[1]); }
  ilerle(m) {
    this.s += m;
    while (this.s >= this.L) {
      this.s -= this.L;
      if (!this.p1) { // kavşak
        const c = this.sec(this.a, this.b, komsu(this.b).filter(k => k[0] !== this.a[0] || k[1] !== this.a[1])), [dx, dz] = this.yon(this.a, this.b), [ex, ez] = this.yon(this.b, c);
        this.c = c; this.p0 = this.p2; this.p2 = this.uc(this.b, ex, ez, this.bosluk);
        this.p1 = dx === ex && dz === ez ? [(this.p0[0] + this.p2[0]) / 2, (this.p0[1] + this.p2[1]) / 2] : dx ? [this.p2[0], this.p0[1]] : [this.p0[0], this.p2[1]];
        this.L = Math.max(.1, (Math.hypot(this.p1[0] - this.p0[0], this.p1[1] - this.p0[1]) + Math.hypot(this.p2[0] - this.p1[0], this.p2[1] - this.p1[1])) * .9);
      } else { this.a = this.b; this.b = this.c; this.duz(); }
    }
    const t = this.s / this.L, { p0, p1, p2 } = this; let dx, dz;
    if (p1) { const u = 1 - t; this.x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0]; this.z = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]; dx = u * (p1[0] - p0[0]) + t * (p2[0] - p1[0]); dz = u * (p1[1] - p0[1]) + t * (p2[1] - p1[1]); }
    else { dx = p2[0] - p0[0]; dz = p2[1] - p0[1]; this.x = p0[0] + dx * t; this.z = p0[1] + dz * t; }
    if (dx || dz) this.h = Math.atan2(dx, dz);
    this.x -= Math.cos(this.h) * this.yan; this.z += Math.sin(this.h) * this.yan;
  }
}
const rastgeleSec = (a, b, k) => pick(k);
const rasDugum = () => [Math.random() * (N + 1) | 0, Math.random() * (N + 1) | 0];

const trafik = [0xf5f5f2, 0x2f5fa8, 0xf0b400, 0x9aa0a8, 0x24272d, 0xc33b2e, 0xf0b400, 0x3f7d5a, 0xe8e4d8, 0x5b88b5, 0xf0b400, 0x8a3b3b].map((r, i) => {
  const g = araba(r, r === 0xf0b400), a = rasDugum(), y = new Yolcu(a, pick(komsu(a)), 3.5, 9, rastgeleSec);
  y.ilerle(rnd(40)); return { g, y, v: 0, hiz: rnd(8, 12), dur: 0, i };
});
const yayalar = Array.from({ length: 16 }, (_, i) => {
  const g = insan({ ust: [0xc94f3d, 0x3a78c2, 0xe0b030, 0x5a9a5f, 0x8a5aa8, 0xe8e4dc][i % 6], alt: [0x2d3440, 0x55452f, 0x20242b][i % 3], sac: [0x2a1c14, 0x6a4a2a, 0x999999, 0x15100d][i % 4] });
  return { g, i: Math.random() * N | 0, j: Math.random() * N | 0, s: rnd(180), v: rnd(1.1, 1.7) * (i % 2 ? 1 : -1), kac: 0, kx: 0, kz: 0, ses: 0 };
});

/* ---------- Oyuncu ve kontrol ---------- */
const o = { x: 0, z: 0, h: 0, v: 0, yat: 0, dir: 0 }, gir = { x: 0, y: 0 }, tus = {};
let siren = false, sarsinti = 0;
{
  const j = $('joy'), nk = j.firstElementChild; let id = null, bx, by;
  cv.addEventListener('pointerdown', e => {
    if (G.mod !== 'oyun' || id !== null) return; id = e.pointerId; cv.setPointerCapture(id); bx = e.clientX; by = e.clientY;
    j.style.cssText = `left:${bx - 66}px;top:${by - 66}px;bottom:auto`;
  });
  cv.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return; let x = e.clientX - bx, y = e.clientY - by; const L = Math.hypot(x, y), M = 58; if (L > M) { x *= M / L; y *= M / L; }
    gir.x = x / M; gir.y = -y / M; nk.style.transform = `translate(${x}px,${y}px)`;
  });
  const bit = e => { if (e.pointerId !== id) return; id = null; gir.x = gir.y = 0; nk.style.transform = ''; j.style.cssText = ''; };
  cv.addEventListener('pointerup', bit); cv.addEventListener('pointercancel', bit);
  addEventListener('blur', () => { for (const k in tus) tus[k] = 0; });
  addEventListener('keydown', e => {
    if (/^(Arrow|Space)/.test(e.code) && G.mod === 'oyun') e.preventDefault();
    if (!e.repeat) { if (e.code === 'KeyE') sirenAc(); if (e.code === 'Enter' && !$('telsiz').hidden && document.activeElement?.tagName !== 'BUTTON') $('telsiz').querySelector('button').click(); }
    tus[e.code] = 1;
  });
  addEventListener('keyup', e => { tus[e.code] = 0; });
}

/* ---------- Ses ---------- */
let motorSes, sesli = true;
function sesKur() { if (!motorSes) try { motorSes = new MotorSesi(); } catch { } }
function sirenAc(d = !siren) { siren = d; $('siren').classList.toggle('on', d); }
$('siren').onclick = () => sirenAc();
$('ses').onclick = () => { sesli = !sesli; $('ses').textContent = sesli ? 'Ses açık' : 'Ses kapalı'; };

/* ---------- Oyun durumu ---------- */
const G = { mod: 'menu', puan: 0, sira: [], is: null, bekle: 0, t: 0, saat: .32, sayac: {} };
let rekor = 0; try { rekor = +localStorage.getItem('yunus-rekor') || 0; } catch { }
const rutbe = p => METIN.rutbeler.filter(r => p >= r[0]).pop()[1];
function puanYaz() { $('puan').textContent = G.puan; $('rutbe').textContent = rutbe(G.puan); }
function ekle(p) { G.puan = Math.max(0, G.puan + p); puanYaz(); }
let uyT = 0; function uyari(t, s = 1.6) { $('uyari').textContent = t; $('uyari').style.opacity = 1; uyT = s; }
function gorevYaz(b, s) { $('gorev').hidden = !b; if (b) { $('gorev').firstElementChild.textContent = b; $('gorev').lastElementChild.textContent = s; } }
const torba = {}; function sirayla(k) { if (!torba[k]?.length) torba[k] = karistir(METIN[k]); return torba[k].pop(); }

function kart(html, tuslar) {
  G.mod = 'kart'; gir.x = gir.y = 0; $('perde').hidden = false; $('kart').innerHTML = html; $('kart').scrollTop = 0;
  for (const [t, f, c] of tuslar || []) { const b = document.createElement('button'); b.textContent = t; b.className = c || 'go'; b.onclick = f; $('kart').append(b); }
}
function kartKapat() { $('perde').hidden = true; G.mod = 'oyun'; }

function vardiya() {
  G.sira = ['yaya', 'cevirme', 'ihbar', 'arac', 'ihbar', pick(['yaya', 'arac'])]; G.sayac = { yakalanan: 0, kontrol: 0, ihbar: 0 }; G.puan = 0; puanYaz(); G.bekle = 5; G.is = null; gorevYaz('Serbest devriye', 'Şehirde gez, anons gelecek');
}
let yazT;
function anons() {
  const tip = G.sira.shift(), m = sirayla(tip), T = $('telsiz'), p = T.querySelector('p'), metin = yaz(m.anons); G.bekle = Infinity;
  T.hidden = false; gorevYaz(''); p.textContent = '';
  let i = 0; clearInterval(yazT); yazT = setInterval(() => { p.textContent = metin.slice(0, i += 2); if (i >= metin.length) clearInterval(yazT); }, 32);
  T.querySelector('button').onclick = e => { e.target.blur(); clearInterval(yazT); T.hidden = true; isBaslat(tip, m); };
}

const isaret = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 26, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffc83d, transparent: true, opacity: .33, side: THREE.DoubleSide, depthWrite: false, fog: false })); isaret.position.y = 13; isaret.visible = false; sahne.add(isaret);
const hedefIs = new THREE.Mesh(new THREE.ConeGeometry(.55, 1.1, 4), new THREE.MeshBasicMaterial({ color: 0xff3040 })); hedefIs.rotation.x = Math.PI; hedefIs.visible = false; sahne.add(hedefIs);
const dubalar = new THREE.Group(); { const d = new Kume(); for (let i = 0; i < 5; i++) { const z = i * 2.4 - 4.8; d.kutu(0xe0591c, 0, .05, z, .6, .1, .6).ekle(new THREE.ConeGeometry(.24, .9, 12), 0xf0641e, 0, .52, z).ekle(new THREE.CylinderGeometry(.11, .16, .2, 12), BEY, 0, .55, z); } dubalar.add(d.yap()); } dubalar.visible = false; sahne.add(dubalar);

function uzakDugum(mn, mx) { let b, bs = 1e9; for (let k = 0; k < 60; k++) { const n = rasDugum(), d = Math.hypot(nx(n) - o.x, nz(n) - o.z), s = d < mn ? mn - d : d > mx ? d - mx : 0; if (s < bs) { bs = s; b = n; } } return b; }
const kacisSec = (a, b, k) => { let en, ep = -1e9; for (const c of k) { const p = Math.hypot(nx(c) - o.x, nz(c) - o.z) + rnd(38); if (p > ep) { ep = p; en = c; } } return en; };
function isBaslat(tip, m) {
  const is = G.is = { tip, m, ad: m.ad, dolu: 0, x: 0, z: 0 };
  if (tip === 'yaya' || tip === 'arac') {
    const a = uzakDugum(80, 150); is.sure = tip === 'yaya' ? 90 : 110;
    is.y = new Yolcu(a, pick(komsu(a)), tip === 'yaya' ? 8.4 : 1.4, tip === 'yaya' ? 9.4 : 9, kacisSec); is.y.ilerle(12);
    is.g = tip === 'yaya' ? insan({ ust: 0x2b2d33, alt: 0x4a4038, sac: 0x111111, kafa: 'ayri', esya: /Baklava/.test(m.ad) ? 'tepsi' : 'cuval' }) : araba(m.renk);
    if (tip === 'arac' && !siren) uyari('Sireni açmayı unutma!', 2.5);
  } else {
    const a = uzakDugum(70, 140), b = pick(komsu(a)), dx = Math.sign(b[0] - a[0]), dz = Math.sign(b[1] - a[1]);
    is.x = (nx(a) + nx(b)) / 2 - dz * 4.6; is.z = (nz(a) + nz(b)) / 2 + dx * 4.6; is.g = insan({ ust: tip === 'cevirme' ? 0xd9152b : 0x8a5aa8, alt: 0x17181c });
    is.g.position.set(is.x - dz * 4, .14, is.z + dx * 4); is.g.rotation.y = Math.atan2(dz, -dx);
    if (tip === 'cevirme') { dubalar.visible = true; dubalar.position.set(is.x + dz * 2.6, 0, is.z - dx * 2.6); dubalar.rotation.y = Math.atan2(dx, dz); }
    isaret.visible = true; isaret.position.set(is.x, 13, is.z);
  }
}
function isBitir() {
  const is = G.is; if (is?.g) { sahne.remove(is.g); is.g.traverse(m => m.geometry?.dispose()); }
  if (is?.sofor) { sahne.remove(is.sofor); is.sofor.traverse(m => m.geometry?.dispose()); }
  if (teslim) { teslim = null; ayakta.visible = false; kah.g.visible = true; $('perde').classList.remove('acik'); $('hud').hidden = false; for (const t of trafik) t.g.visible = true; kamIlk = true; }
  G.is = null; isaret.visible = hedefIs.visible = dubalar.visible = ok.visible = false; $('halka').setAttribute('hidden', ''); sirenAc(false);
  $('perde').hidden = true; G.mod = 'oyun';
  if (G.sira.length) { G.bekle = rnd(5, 8); gorevYaz('Serbest devriye', `${G.sira.length} anons kaldı`); } else vardiyaSonu();
}
/* ---------- Teslim sahnesi ve enseye şaplak ---------- */
const ayakta = insan({ ust: KIR, alt: KOY, kol: KOY, kafa: 'yok' }); // motordan inmiş Samet
{ const b = kah.bas.clone(); b.children[1].visible = true; b.children[2].visible = false; b.position.set(0, 1.5, .02); b.rotation.set(0, 0, 0); b.scale.setScalar(1.12); ayakta.add(b); ayakta.visible = false; }
let teslim = null;
function yakaladin() {
  const is = G.is, h = is.y.h, sx = Math.sin(h), sz = Math.cos(h), arac = is.tip === 'arac';
  const p = 100 + Math.ceil(is.sure) * (arac ? 2 : 1); ekle(p); G.sayac.yakalanan++; o.v = 0; sirenAc(false);
  let x = is.y.x, z = is.y.z, s = is.g;
  if (arac) { x += Math.cos(h) * 1.9; z -= Math.sin(h) * 1.9; s = insan({ ust: 0x2f7f6d, sac: 0x241a15, kafa: 'ayri' }); is.sofor = s; }
  const bx = is.y.x - sx * (arac ? 5 : 3.2), bz = is.y.z - sz * (arac ? 5 : 3.2); if (!icinde(bx, bz)) { o.x = bx; o.z = bz; o.h = h; }
  const yan = arac || !icinde(x + Math.cos(h) * 4.6, z - Math.sin(h) * 4.6) ? 1 : -1;
  s.position.set(x, .1, z); s.rotation.set(0, h, 0); s.elde = false; yuru(s, 0, 0); uyT = .01;
  if (s.yuk) s.yuk.position.set(-yan * .1, -1, 1.0); // çaldığını yere bıraktı
  s.uz[2].rotation.x = s.uz[3].rotation.x = Math.PI;
  ayakta.position.set(x - sx * .74, .1, z - sz * .74); ayakta.rotation.y = h; ayakta.visible = true; yuru(ayakta, 0, 0); kah.g.visible = false;
  hedefIs.visible = ok.visible = false; $('halka').setAttribute('hidden', ''); gorevYaz('');
  for (const t of trafik) t.g.visible = Math.hypot(t.y.x - x, t.y.z - z) > 9;
  teslim = { s, x, z, h, yan, t: -1, p }; $('perde').classList.add('acik'); $('hud').hidden = true;
  kart(`<h2>${is.ad} yakalandı <span class="arti">+${p}</span></h2><p>“${is.m.bahane}”</p>`, [['Enseye Şaplak', saplak], ['Merkeze götür', isBitir, 'go alt']]);
}
function saplak() { if (teslim.t < 0) { teslim.t = 0; $('perde').hidden = true; } }
function saplakAdim(dt) {
  const T = teslim, e = T.t; T.t += dt; const t = T.t, kol = ayakta.uz[T.yan > 0 ? 3 : 2], VUR = .5;
  kol.rotation.x = t < .36 ? -3.0 * Math.min(1, t / .26) : t < VUR ? lerp(-3.0, -1.85, (t - .36) / (VUR - .36)) : lerp(-1.85, 0, clamp((t - .85) / .4, 0, 1));
  kol.rotation.z = t < 1.2 ? -.28 * T.yan : 0; ayakta.rotation.x = t > .3 && t < .9 ? .1 : 0;
  if (e < VUR && t >= VUR) { sarsinti = .35; $('sap').removeAttribute('hidden'); try { navigator.vibrate?.(60); } catch { } }
  if (t > VUR) { const u = t - VUR, s = Math.exp(-3 * u) * Math.cos(u * 11); T.s.kafa.rotation.x = .95 * s; T.s.rotation.x = .3 * s; T.s.uz[2].rotation.x = T.s.uz[3].rotation.x = u < .9 ? 2.75 : Math.PI; }
  if (t > 1.9) { T.t = -2; $('sap').setAttribute('hidden', ''); ekle(25); kart(`<h2>Enseye şaplak <span class="arti">+25</span></h2><p>“${pick(METIN.saplak)}”</p>`, [['Devriyeye devam', isBitir]]); }
}
function kactiGitti() { kart(`<h2>Bu sefer kaçtı</h2><p>${pick(METIN.kacti)}</p>`, [['Çayı içtim, devam', isBitir]]); }
function ihbarAc() {
  const is = G.is, b = karistir(is.m.sec); G.sayac.ihbar++;
  kart(`<h2>${is.ad}</h2><p>${is.m.soru}</p>`, b.map(([t, p, r]) => [t, () => { ekle(p); kart(`<div class="poz">${AVATAR}<div><h2>Olay kapandı</h2><span class="arti">+${p} puan</span></div></div><p>${r}</p>`, [['Devriyeye devam', isBitir]]); }, 'alt']));
}

/* ---------- Çevirme ---------- */
const plaka = () => `${rnd(82, 99) | 0} ${pick(['YNS', 'KRN', 'VTS', 'TKR', 'SNY', 'RMP'])} ${rnd(100, 999) | 0}`; // 82 ve üstü il kodu yok, kimsenin plakası çıkmaz
let cevT;
function cevirmeAc() {
  const aranan = plaka(), sira = karistir(['temiz', 'aranan', ...karistir(['muayene', 'alkol', 'kemer', 'plaka', 'temiz']).slice(0, 3)]), ad = karistir(METIN.isimler), tz = karistir(METIN.temizLaf), lk = karistir(METIN.lekeLaf);
  let n = 0, top = 0, dogru = 0;
  const sonraki = () => {
    if (n >= sira.length) return kart(`<div class="poz">${AVATAR}<div><h2>Çevirme bitti</h2><span class="arti">+${top} puan</span></div></div><p>5 araçtan ${dogru} tanesinde doğru karar. ${dogru === 5 ? 'Gözünden sinek kaçmaz.' : dogru > 2 ? 'Fena değil, amir başını salladı.' : 'Amir gözlüğünü çıkarıp sildi, tekrar taktı.'}</p>`, [['Devriyeye devam', isBitir]]);
    const h = sira[n], p = h === 'aranan' ? aranan : plaka(), i = n++, A = [2, 5, 8, 11][i % 4];
    const muayene = h === 'muayene' ? `${rnd(10, 28) | 0}.0${rnd(1, 5) | 0}.2027` : `${rnd(10, 28) | 0}.${String(A).padStart(2, '0')}.2028`, promil = h === 'alkol' ? '0,' + (rnd(60, 98) | 0) : pick(['0,00', '0,00', '0,12']);
    const cevap = { temiz: 0, muayene: 1, alkol: 1, kemer: 1, aranan: 2, plaka: 2 }[h];
    const neden = { temiz: 'Evraklar tertemizdi.', muayene: `Muayenesi ${muayene} tarihinde bitmişti.`, alkol: `${promil} promil, sınır 0,50.`, kemer: 'Kemeri takılı değildi.', aranan: 'Bu araç aranıyordu!', plaka: 'Ruhsattaki plaka araca uymuyordu.' }[h];
    kart(`<div class="bilgi"><span>Bugün 14.06.2027</span><span>Aranan: ${aranan}</span></div><div class="sure"><i></i></div><div class="sofor">${soforCiz(h !== 'kemer', i + ad[i].length)}<blockquote>${h === 'temiz' ? tz[i % 4] : lk[i]}</blockquote></div>
      <dl><dt>Sürücü</dt><dd>${ad[i]}</dd><dt>Araç plakası</dt><dd>${p}</dd><dt>Ruhsattaki plaka</dt><dd>${h === 'plaka' ? plaka() : p}</dd><dt>Muayene bitişi</dt><dd>${muayene}</dd><dt>Alkolmetre</dt><dd>${promil} promil</dd></dl><div class="uc"></div>`);
    const uc = $('kart').querySelector('.uc'), cb = $('kart').querySelector('.sure i'); let kal = 20; clearInterval(cevT);
    const karar = c => {
      clearInterval(cevT); const d = c === cevap; if (d) { dogru++; top += 40; ekle(40); } G.sayac.kontrol++;
      uc.outerHTML = `<p style="margin:4px 0 0"><b style="font-size:25px;color:${d ? '#ffc83d' : '#ff6b7a'}">${d ? 'Doğru karar, +40' : c < 0 ? 'Süre doldu, araç gitti' : 'Olmadı'}</b><br>${neden}</p>`;
      const b = document.createElement('button'); b.className = 'go'; b.textContent = n < sira.length ? 'Sıradaki araç' : 'Çevirmeyi bitir'; b.onclick = sonraki; $('kart').append(b); b.scrollIntoView({ block: 'nearest' });
    };
    ['Yolun açık olsun', 'Ceza yaz', 'Merkeze götür'].forEach((t, c) => { const b = document.createElement('button'); b.textContent = t; b.style.background = ['#23804f', '#b87400', '#d9152b'][c]; b.onclick = () => karar(c); uc.append(b); });
    cevT = setInterval(() => { kal -= .1; cb.style.width = kal * 5 + '%'; if (kal <= 0) karar(-1); }, 100);
  };
  kart(`<h2>Çevirme başladı</h2><p>5 araç gelecek. Plakayı aranan plakayla ve ruhsatla karşılaştır; muayene tarihine, alkole (sınır 0,50) ve şoförün kemerine bak.</p>`, [['İlk aracı durdur', sonraki]]);
}
function vardiyaSonu() {
  const yeni = G.puan > rekor; if (yeni) { rekor = G.puan; try { localStorage.setItem('yunus-rekor', rekor); } catch { } }
 
  kart(`<div class="poz">${AVATAR}<div><h2>Vardiya bitti</h2><span class="arti">${G.puan} puan</span><br>${rutbe(G.puan)}</div></div><div class="son"><div><b>${G.sayac.yakalanan}</b>yakalanan</div><div><b>${G.sayac.kontrol}</b>araç kontrolü</div><div><b>${G.sayac.ihbar}</b>çözülen ihbar</div></div><p>${yeni ? 'Yeni rekor! Amir mesajı görmüş, cevap yazmamış ama görmüş.' : `Rekor hâlâ ${rekor} puan.`}</p>`, [['Yeni vardiya', () => { kartKapat(); vardiya(); }]]);
}

/* ---------- Adım ---------- */
function carpis(r) { // binalar ve sınır
  for (const e of engeller) {
    if (o.x < e.x0 - r || o.x > e.x1 + r || o.z < e.z0 - r || o.z > e.z1 + r) continue;
    const cx = clamp(o.x, e.x0, e.x1), cz = clamp(o.z, e.z0, e.z1); let dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz);
    if (d >= r) continue;
    if (d < .001) { const m = [[o.x - e.x0, -1, 0], [e.x1 - o.x, 1, 0], [o.z - e.z0, 0, -1], [e.z1 - o.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]; o.x += m[1] * (m[0] + r); o.z += m[2] * (m[0] + r); dx = m[1]; dz = m[2]; d = 1; }
    else { o.x = cx + dx / d * r; o.z = cz + dz / d * r; }
    vurus(dx / d, dz / d);
  }
  const X = SINIR + 9, Z = SINIR + 14; if (Math.abs(o.x) > X) { o.x = clamp(o.x, -X, X); o.v *= .9; } if (o.z < -X || o.z > Z) { o.z = clamp(o.z, -X, Z); o.v *= .9; }
}
function vurus(nx, nz) { // sert çarpınca yavaşlat, sürtünürken duvar boyunca kaydır
  const yon = Math.sign(o.v || 1), sx = Math.sin(o.h) * yon, sz = Math.cos(o.h) * yon, y = -(sx * nx + sz * nz);
  if (y <= 0) return;
  const hiz = Math.abs(o.v) * y;
  if (hiz > 9) { sarsinti = .5; }
  o.v *= 1 - y * (hiz > 4 ? .6 : .06);
  if (y < .12) return;
  // burnu duvardayken oyuncunun çevirdiği yöne, değilse en yakın yöne dön
  const oyuncu = y > .75 && Math.abs(o.dir) > .2;
  o.h += (oyuncu ? -Math.sign(o.dir) * yon : -Math.sign(sx * nz - sz * nx)) * .06;
}

function adim(dt) {
  G.t += dt; G.saat = (G.saat + dt / 420) % 1; const is = G.is;
  // sürüş
  let gx = gir.x + (tus.ArrowRight || tus.KeyD ? 1 : 0) - (tus.ArrowLeft || tus.KeyA ? 1 : 0), gy = gir.y + (tus.ArrowUp || tus.KeyW ? 1 : 0) - (tus.ArrowDown || tus.KeyS ? 1 : 0);
  gx = clamp(gx, -1, 1); gy = clamp(gy, -1, 1); if (Math.abs(gx) < .1) gx = 0;
  if (gir.x || gir.y) { if (gy > -.45) gy = Math.min(1, Math.hypot(gx, gy)); } // kolu yana itmek de gaz verir, geri çekmek frendir
  if (gy > 0) gy *= 1 - .6 * Math.abs(gx);                                    // viraja girerken kendiliğinden yavaşlar
  let ust = siren ? 31 : 26;
  if (is?.y) { const d = Math.hypot(is.y.x - o.x, is.y.z - o.z), yk = is.tip === 'yaya' ? 16 : 24; if (d < yk) ust = Math.min(ust, is.hiz + 4 + d * .35); } // kovalarken dibinde kalmayı kolaylaştırır
  o.gaz = Math.max(0, gy);
  if (gy > .1) { const h = gy * ust; o.v += (o.v < h ? 13 * (1 - o.v / 42) : -9 - 15 * Math.abs(gx)) * dt; } else if (gy < -.25) o.v = o.v > .3 ? Math.max(0, o.v - 30 * dt) : Math.max(-4.5, o.v - 7 * dt); else o.v -= Math.sign(o.v) * Math.min(Math.abs(o.v), (4 + Math.abs(o.v) * .25) * dt);
  o.dir = lerp(o.dir, gx, 1 - Math.exp(-14 * dt)); o.h -= o.dir * 3.3 * Math.min(1, (Math.abs(o.v) + 1.8) / 3.5) * (1 - Math.abs(o.v) / 52) * Math.sign(o.v || 1) * dt;
  o.x += Math.sin(o.h) * o.v * dt; o.z += Math.cos(o.h) * o.v * dt; carpis(.9);
  o.fren = gy < -.25 && o.v > 0;
  // trafik
  const fx = Math.sin(o.h), fz = Math.cos(o.h);
  for (const a of trafik) {
    const y = a.y, sx = Math.sin(y.h), sz = Math.cos(y.h); let hed = y.p1 ? a.hiz * .6 : a.hiz;
    const bak = (x, z, m) => { const dx = x - y.x, dz = z - y.z, on = dx * sx + dz * sz; if (on > 0 && on < m && Math.abs(dx * sz - dz * sx) < 1.9) hed = Math.min(hed, Math.max(0, (on - 5.5) * 1.2)); };
    bak(o.x, o.z, 13); for (const b of trafik) if (b !== a && Math.cos(b.y.h - y.h) > -.3) bak(b.y.x, b.y.z, 12);
    const dx = y.x - o.x, dz = y.z - o.z, d = Math.hypot(dx, dz), yol = siren && d < 36 && dx * fx + dz * fz > -2; if (yol) hed *= .45;
    a.dur = a.v < .4 ? a.dur + dt : 0; if (a.dur > 7 && d > 9) hed = a.hiz * .6;
    y.yan = lerp(y.yan, yol && !y.p1 ? 2 : 0, 1 - Math.exp(-3 * dt)); a.v += clamp(hed - a.v, -16 * dt, 5 * dt); y.ilerle(a.v * dt);
    if (d < 5) { // çarpışma: aracı iki daire say
      for (const s of [-1.15, 1.15]) { const ex = o.x - y.x - sx * s, ez = o.z - y.z - sz * s, e = Math.hypot(ex, ez) || 1; if (e < 1.95) { const sert = Math.abs(o.v) > 9; o.x += ex / e * (1.95 - e); o.z += ez / e * (1.95 - e); vurus(ex / e, ez / e); a.v = 0; if (sert && G.t - (a.vur || -9) > 2) { a.vur = G.t; ekle(-15); uyari(pick(METIN.carpma) + ' −15'); sarsinti = .5; } } }
    }
  }
  // yayalar
  for (const y of yayalar) {
    const K = (P - 14) / 2 - 1.9, C = 8 * K; if (y.kac <= 0) y.s = (y.s + y.v * dt + C) % C; const e = y.s / (2 * K) | 0, u = y.s % (2 * K) - K, [ax, az, h] = [[u, -K, Math.PI / 2], [K, u, 0], [-u, K, -Math.PI / 2], [-K, -u, Math.PI]][e];
    let x = dugum(y.i) + P / 2 + ax + y.kx, z = dugum(y.j) + P / 2 + az + y.kz; const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz) || 1;
    if (d < 1.5 + Math.abs(o.v) * .17 && Math.abs(o.v) > 2) { const g = 11 * dt, yn = Math.sign(dx * fz - dz * fx) || 1; y.kx += (fz * yn + dx / d * .4) * g; y.kz += (-fx * yn + dz / d * .4) * g; y.kac = .7; if (G.t - y.ses > 3) { y.ses = G.t; if (d < 4) uyari(pick(METIN.yayaKacti), 1); } }
    else { y.kac -= dt; if (y.kac <= 0) { y.kx *= 1 - 1.5 * dt; y.kz *= 1 - 1.5 * dt; } }
    y.g.position.set(x, .14 + (y.kac > 0 ? Math.abs(Math.sin(y.kac * 9)) * .5 : 0), z); y.g.rotation.y = h + (y.v < 0 ? Math.PI : 0); yuru(y.g, G.t * (y.kac > 0 ? 18 : 6) + y.s, .55);
  }
  // görev
  if (!is) { if (G.bekle < 1e9 && (G.bekle -= dt) <= 0) anons(); }
  else if (is.y) {
    is.sure -= dt; const y = is.y, d = Math.hypot(y.x - o.x, y.z - o.z), yaya = is.tip === 'yaya';
    is.hiz = yaya ? (d < 14 ? 7.2 : 5) : d < 45 ? (siren ? 15.5 : 18) : 12; if (y.p1 && !yaya) is.hiz *= .75;
    y.yan = lerp(y.yan, d < 14 ? Math.sin(G.t * 2.1) * (yaya ? 2.2 : 1.8) : 0, dt * 3); y.ilerle(is.hiz * dt); is.x = y.x; is.z = y.z;
    is.g.position.set(y.x, yaya ? .1 : 0, y.z); is.g.rotation.y = y.h; if (yaya) yuru(is.g, G.t * 15, 1); else is.g.rotation.z = Math.sin(G.t * 9) * .012;
    hedefIs.visible = true; hedefIs.position.set(y.x, (yaya ? 3 : 3.2) + Math.sin(G.t * 5) * .25, y.z); hedefIs.rotation.y = G.t * 3;
    const yakin = d < (yaya ? 6.5 : 12), izin = yaya || siren; is.dolu = clamp(is.dolu + (yakin && izin ? dt / (yaya ? 2.5 : 6) : -dt * .22), 0, 1);
    if (yakin && !izin && uyT <= 0) uyari('Siren kapalı! Sireni aç', 1);
    gorevYaz(is.ad, `${yakin ? 'Yanında kal!' : Math.round(d) + ' m uzakta'} · ${Math.ceil(is.sure)} sn`);
    is.dolu > 0 ? $('halka').removeAttribute('hidden') : $('halka').setAttribute('hidden', ''); $('dolu').setAttribute('stroke-dashoffset', 264 * (1 - is.dolu));
    if (is.dolu >= 1) yakaladin(); else if (is.sure <= 0) kactiGitti();
  } else {
    const d = Math.hypot(is.x - o.x, is.z - o.z); is.g.uz[2].rotation.x = Math.PI; is.g.uz[2].rotation.z = Math.sin(G.t * 7) * .4;
    gorevYaz(is.ad, d < 7 ? 'Burada dur' : `${Math.round(d)} m uzakta`); isaret.material.opacity = .25 + Math.sin(G.t * 4) * .08;
    if (d < 6 && Math.abs(o.v) < 4) { o.v = 0; is.tip === 'cevirme' ? cevirmeAc() : ihbarAc(); }
  }
  ok.visible = !!G.is && Math.hypot(G.is.x - o.x, G.is.z - o.z) > 18; if (G.is) { ok.position.set(o.x, 2.95, o.z); ok.scale.setScalar(.5); ok.rotation.y = Math.atan2(G.is.x - o.x, G.is.z - o.z); }
}

/* ---------- Gece gündüz ---------- */
const RK = [ // saat, üst gök, ufuk, güneş, güneş gücü, ortam
  [0, 0x0a1230, 0x1f2c55, 0x7f97ff, .22, .36], [.2, 0x0a1230, 0x1f2c55, 0x7f97ff, .22, .36], [.27, 0x4f7fc0, 0xffc79a, 0xffc08a, .45, .52], [.36, 0x3f93dc, 0xbfe3f4, 0xfff0d8, .62, .62], [.62, 0x3f93dc, 0xbfe3f4, 0xfff0d8, .62, .62], [.72, 0x3a5fa8, 0xff9d6b, 0xff9a5c, .55, .5], [.8, 0x0a1230, 0x1f2c55, 0x7f97ff, .22, .36], [1, 0x0a1230, 0x1f2c55, 0x7f97ff, .22, .36]
].map(r => [r[0], ...r.slice(1, 4).map(c => new THREE.Color(c)), r[4], r[5]]);
function isikla() {
  let i = 0; while (RK[i + 1][0] < G.saat) i++; const a = RK[i], b = RK[i + 1], t = (G.saat - a[0]) / (b[0] - a[0]), U = gok.material.uniforms;
  U.ust.value.lerpColors(a[1], b[1], t); U.alt.value.lerpColors(a[2], b[2], t); sahne.fog.color.copy(U.alt.value); gunes.color.lerpColors(a[3], b[3], t); gunes.intensity = lerp(a[4], b[4], t); hemi.intensity = lerp(a[5], b[5], t);
  const g = clamp((.6 - hemi.intensity) / .2, 0, 1); BINA.emissiveIntensity = g * .9; DUKKAN.emissiveIntensity = g * .55; LEVHA.emissiveIntensity = .12 + g * .5; lambaM.color.setScalar(.55 + g * .45); far.intensity = g * 1.5;
  gunes.position.set(o.x + 40, 95, o.z + 48); gunes.target.position.set(o.x, 0, o.z);
}

/* ---------- Çizim ---------- */
let kamH = 0, kamR = 6, kamIlk = true;
const icinde = (x, z) => engeller.some(e => x > e.x0 - .6 && x < e.x1 + .6 && z > e.z0 - .6 && z < e.z1 + .6);
function goster(dt) {
  const m = mot, menude = G.mod === 'menu', hizli = Math.abs(o.v);
  m.g.position.set(o.x, 0, o.z); m.g.rotation.y = o.h; o.yat = lerp(o.yat, o.dir * Math.min(.55, hizli * .045), 1 - Math.exp(-8 * dt)); m.yat.rotation.z = menude ? .07 : o.yat; m.on.rotation.y = -o.dir * .16;
  if (G.mod === 'oyun') for (const w of m.teker) w.rotation.x += o.v * dt / .43;
  kah.kask.visible = !menude && G.mod !== 'kart'; kah.sac.visible = !kah.kask.visible; kah.bas.rotation.y = menude ? -.4 + Math.sin(G.gor * .7) * .2 : -o.dir * .35; kah.g.rotation.x = menude ? 0 : Math.min(.12, hizli * .004);
  m.stop.material.color.setHex(o.fren ? 0xff3030 : 0x881111);
  const f = Math.sin(G.gor * 22) > 0; m.tepe.forEach((t, i) => t.material.color.setHex(siren ? (i % 2 === +f ? 0x9cc4ff : 0x0f2f9a) : 0x2458c8)); mavi.intensity = siren ? (f ? 2.4 : .5) : 0;
  for (const a of trafik) { a.g.position.set(a.y.x, 0, a.y.z); a.g.rotation.y = a.y.h; }
  const dik = innerHeight > innerWidth;
  if (menude) {
    const a = o.h - .6 + Math.sin(G.gor * .22) * .35, r = dik ? 5.3 : 4.1; kam.position.set(o.x + Math.sin(a) * r, 1.45, o.z + Math.cos(a) * r); kam.lookAt(o.x, dik ? 1.12 : 1.25, o.z); kamIlk = true;
  } else if (teslim) {
    const T = teslim, r = dik ? (T.t >= 0 ? 4.1 : 5.2) : 3.6, a = T.h + T.yan * 1.25, m = -.37; sarsinti = Math.max(0, sarsinti - dt); const sr = () => rnd(-.25, .25) * sarsinti;
    const mx = T.x + Math.sin(T.h) * m, mz = T.z + Math.cos(T.h) * m, y = dik ? .35 : .8;
    kam.position.set(mx + Math.sin(a) * r + sr(), 1.75 + sr(), mz + Math.cos(a) * r); kam.lookAt(mx, T.t >= 0 ? 1.2 : y, mz);
  } else {
    if (kamIlk) { kamH = o.h; kamIlk = false; }
    kamH += Math.atan2(Math.sin(o.h - kamH), Math.cos(o.h - kamH)) * (1 - Math.exp(-6 * dt));
    let r = 5.6 + hizli * .06; while (r > 2.4 && icinde(o.x - Math.sin(kamH) * r, o.z - Math.cos(kamH) * r)) r -= .4;
    kamR = lerp(kamR, r, 1 - Math.exp(-(r < kamR ? 12 : 3) * dt)); sarsinti = Math.max(0, sarsinti - dt); const sr = () => rnd(-.2, .2) * sarsinti;
    kam.position.set(o.x - Math.sin(kamH) * kamR + sr(), 3.1 + Math.max(0, 5 - kamR) * .5 + sr(), o.z - Math.cos(kamH) * kamR);
    kam.lookAt(o.x + Math.sin(kamH) * 5, 1.5, o.z + Math.cos(kamH) * 5);
  }
  const fov = (dik ? 68 : 56) + (menude || teslim ? -18 : hizli * .35); if (Math.abs(fov - kam.fov) > .1) { kam.fov = lerp(kam.fov, fov, menude || teslim ? 1 : .1); kam.updateProjectionMatrix(); }
  gok.position.copy(kam.position); isikla();
  { const p = deniz.geometry.attributes.position; if (kam.position.z > 40) { for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * .13 + G.gor * 1.1) * .22 + Math.sin(p.getY(i) * .2 + G.gor) * .2); p.needsUpdate = true; } }
  ren.render(sahne, kam);
}
const mc = $('map').getContext('2d');
function kucukHarita() {
  const c = mc, s = 1.35, k = 420 / (2 * SINIR + 36); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#5c9a55'; c.fillRect(0, 0, 208, 208); c.translate(104, 104); c.rotate(o.h + Math.PI); c.scale(s, s); c.drawImage(harita, -hs(o.x), -hs(o.z));
  const is = G.is; if (is) { let dx = (is.x - o.x) * k, dz = (is.z - o.z) * k; const L = Math.hypot(dx, dz), M = 66; if (L > M) { dx *= M / L; dz *= M / L; } c.fillStyle = is.y ? '#ff2038' : '#ffc83d'; c.strokeStyle = '#111'; c.lineWidth = 2; c.beginPath(); c.arc(dx, dz, 6.5, 0, 7); c.fill(); c.stroke(); }
  c.setTransform(1, 0, 0, 1, 104, 104); c.fillStyle = '#fff'; c.strokeStyle = '#111'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -15); c.lineTo(10, 11); c.lineTo(0, 5); c.lineTo(-10, 11); c.closePath(); c.stroke(); c.fill();
}
function neredeyiz() {
  if (o.z > SINIR - 8) return 'Hazar Gölü sahili';
  if (o.z < -SINIR + 8) return 'Harput yolu';
  if (Math.abs(o.x) < 10) return 'Gazi Caddesi';
  const t = plan[clamp((o.z + SINIR) / P | 0, 0, N - 1)][clamp((o.x + SINIR) / P | 0, 0, N - 1)];
  return { c: 'Çarşı', m: 'Cami önü', p: 'Park', k: 'Merkez', b: 'Elazığ' }[t];
}
function boyut() { ren.setPixelRatio(oran); ren.setSize(innerWidth, innerHeight, false); kam.aspect = innerWidth / innerHeight; kam.updateProjectionMatrix(); }
addEventListener('resize', boyut); boyut();

G.gor = 0; let kare = 0;
function tik(dt, ciz = true) {
  G.gor += dt; if (G.mod === 'oyun') adim(dt); if (teslim?.t >= 0) saplakAdim(dt);
  if (uyT > 0 && (uyT -= dt) <= 0) $('uyari').style.opacity = 0;
  motorSes?.guncelle(o.v, o.gaz || 0, sesli && G.mod === 'oyun', dt);
  if (ciz) { goster(dt); if (G.mod !== 'menu' && kare++ % 3 === 0) { kucukHarita(); $('yer').textContent = neredeyiz(); $('hiz').firstElementChild.textContent = Math.round(Math.abs(o.v) * 3.6); } }
}
// başlangıç: fotoğraftaki gibi, dükkân önünde
o.x = dugum(0) + 30; o.z = dugum(2) - 5; o.h = Math.PI / 2 - .2;
$('ad').textContent = AD; $('yuz').innerHTML = AVATAR; $('basla').onclick = () => { sesKur(); motorSes?.ac.resume(); $('menu').hidden = true; $('hud').hidden = false; o.h = Math.PI / 2; G.mod = 'oyun'; vardiya(); };
document.fonts?.ready.then(() => { }); document.addEventListener('visibilitychange', () => { if (document.hidden) motorSes?.ac.suspend(); else motorSes?.ac.resume(); });

let son = 0, yavas = 0, dur = false;
function dongu(t) {
  if (dur) return; requestAnimationFrame(dongu); const g = (t - son) / 1000; son = t; tik(Math.min(g, .05));
  if (g < .2) { yavas = lerp(yavas, g, .02); if (yavas > .029 && G.gor > 4) { yavas = .016; if (oran > 1) { oran = Math.max(1, oran - .35); boyut(); } else if (ren.shadowMap.enabled) { ren.shadowMap.enabled = false; sahne.traverse(m => { if (m.material) m.material.needsUpdate = true; }); } } }
}
requestAnimationFrame(dongu);
window.oyun = { get motorSes() { return motorSes; }, get teslim() { return teslim; }, G, o, gir, tik, isBaslat, anons, sirenAc, trafik, engeller, durdur() { dur = true; } }; // test için
}
