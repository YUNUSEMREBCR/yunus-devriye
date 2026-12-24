'use strict';
// Motor sesi: iki silindirli, 270 derece krankın düzensiz ateşlemesi ("pat-pat ... pat-pat") hesapla üretilir.
// Her ateşleme bir egzoz darbesidir; darbeler egzoz borusunda yansır, gövdede tınlar.
const MOTOR_DEVIR = [1250, 2400, 3900, 5800];

function motorDongusu(devir, hz, sn = 2.4) {
  const tur = Math.max(4, Math.round(sn * devir / 120)), n = Math.round(tur * 120 / devir * hz), cevrim = n / tur;
  let t = devir; const r = () => (t = (t * 48271) % 2147483647) / 2147483647 * 2 - 1;
  const darbe = new Float32Array(n), gurultu = new Float32Array(n);
  for (let c = 0; c < tur; c++) for (const [faz, guc] of [[0, 1], [.375, .86]]) {
    const bas = Math.round((c + faz + r() * .006) * cevrim), g = guc * (1 + r() * .16), uz = hz * .03;
    for (let i = 0; i < uz; i++) {
      const s = i / hz, k = ((bas + i) % n + n) % n;
      darbe[k] += g * (1 - Math.exp(-s / .0005)) * (Math.exp(-s / .0032) - .42 * Math.exp(-s / .009));
      gurultu[k] += g * r() * Math.exp(-s / .0045) * (1 - Math.exp(-s / .0004));
    }
    for (let i = 0; i < hz * .0025; i++) gurultu[((bas + Math.round(cevrim * .19) + i) % n + n) % n] += r() * .1 * Math.exp(-i / hz / .0006); // supap tıkırtısı
  }
  // iki tur çalıştırılır, ikincisi kaydedilir: döngü eki duyulmaz
  const boru = Math.round(hz * .0052), hat = new Float32Array(boru), cik = new Float32Array(n);
  const tin = [[95, 1.6, .16], [230, 2, .55], [480, 2.2, .95], [920, 2.2, 1.05], [1800, 1.8, .8]].map(([f, q, g]) => { const w = 2 * Math.PI * f / hz, a = Math.sin(w) / (2 * q), b = 1 + a; return { g, b0: a / b, a1: -2 * Math.cos(w) / b, a2: (1 - a) / b, x1: 0, x2: 0, y1: 0, y2: 0 }; });
  let lp = 0, ng = 0, dc = 0;
  for (let i = 0; i < 2 * n; i++) {
    const k = i % n; ng += (gurultu[k] - ng) * .32; const x = darbe[k] + ng * 1.5;
    lp += (hat[i % boru] - lp) * .38; const e = x - .46 * lp; hat[i % boru] = e;
    let y = e * .22;
    for (const f of tin) { const o = f.b0 * (e - f.x2) - f.a1 * f.y1 - f.a2 * f.y2; f.x2 = f.x1; f.x1 = e; f.y2 = f.y1; f.y1 = o; y += o * f.g * 2.2; }
    y = Math.tanh(y * 1.25); dc += (y - dc) * .004; if (i >= n) cik[k] = y - dc;
  }
  let et = 0; for (const v of cik) et += v * v; et = .2 / Math.sqrt(et / n); for (let i = 0; i < n; i++) cik[i] *= et;
  return cik;
}

class MotorSesi {
  constructor() {
    const ac = this.ac = new (window.AudioContext || window.webkitAudioContext)();
    this.ses = ac.createGain(); this.ses.gain.value = 0;
    this.sis = ac.createBiquadFilter(); this.sis.type = 'lowpass'; this.sis.frequency.value = 1500; this.sis.Q.value = .4;
    this.sis.connect(this.ses).connect(ac.destination);
    this.kat = MOTOR_DEVIR.map(d => {
      const v = motorDongusu(d, 32000), b = ac.createBuffer(1, v.length, 32000); b.copyToChannel(v, 0);
      const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(this.sis); s.start(); return { d, s, g };
    });
    this.devir = 1250; this.vites = 0; this.degis = 0;
  }
  guncelle(hiz, gaz, acik, dt) {
    const UST = [7, 12, 18, 24, 33], t = this.ac.currentTime; hiz = Math.abs(hiz);
    let v = this.vites; if (v < 4 && hiz > UST[v] * .93) v++; else if (v && hiz < UST[v - 1] * .68) v--;
    if (v !== this.vites) { this.vites = v; this.degis = .13; }
    this.degis -= dt;
    const hedef = Math.max(1250 + gaz * 900 * (hiz < 2), hiz / UST[v] * 5400); // boşta gaz verince de devir çıkar
    this.devir += (hedef - this.devir) * (1 - Math.exp(-11 * dt));
    const D = MOTOR_DEVIR, r = this.devir; let i = 0; while (i < D.length - 2 && r > D[i + 1]) i++;
    const o = Math.min(1, Math.max(0, (r - D[i]) / (D[i + 1] - D[i])));
    this.kat.forEach((k, j) => { k.s.playbackRate.setTargetAtTime(r / k.d, t, .03); k.g.gain.setTargetAtTime(j === i ? Math.cos(o * Math.PI / 2) : j === i + 1 ? Math.sin(o * Math.PI / 2) : 0, t, .04); });
    const yuk = this.degis > 0 ? .1 : gaz;
    this.sis.frequency.setTargetAtTime(1300 + r * .35 + yuk * 2600, t, .06);
    this.ses.gain.setTargetAtTime(acik ? .4 + yuk * .35 + r / 5400 * .2 : 0, t, .07);
  }
}
if (typeof module !== 'undefined') module.exports = { motorDongusu, MOTOR_DEVIR };
