// "Dünya 5 saniye dursa?" dikey video çizici. window.render(t) verilen saniyedeki kareyi çizer.
const W = 1080, H = 1920;
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
const TM = window.TIMING;
const F = 'Inter';

// ---------- yardımcılar ----------
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const E = {
  out: t => 1 - Math.pow(1 - t, 3),
  inOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  back: t => { const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  expo: t => t >= 1 ? 1 : 1 - Math.pow(2, -10 * t),
  in: t => t * t * t,
};
const D2R = Math.PI / 180;
const TR = s => s.toLocaleUpperCase('tr-TR');

function text(str, x, y, size, color, o = {}) {
  ctx.save();
  ctx.font = `${o.weight || 900} ${size}px ${F}`;
  ctx.textAlign = o.align || 'center';
  ctx.textBaseline = 'middle';
  ctx.globalAlpha *= (o.alpha ?? 1);
  if (o.scale && o.scale !== 1) { ctx.translate(x, y); ctx.scale(o.scale, o.scale); x = 0; y = 0; }
  if (o.stroke !== false) {
    ctx.lineJoin = 'round'; ctx.lineWidth = o.lw || size * 0.16; ctx.strokeStyle = o.strokeColor || 'rgba(0,0,0,0.92)';
    ctx.strokeText(str, x, y);
  }
  if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.glowBlur || 30; }
  ctx.fillStyle = color; ctx.fillText(str, x, y);
  ctx.restore();
}
function measure(str, size, weight = 900) { ctx.font = `${weight} ${size}px ${F}`; return ctx.measureText(str).width; }

// ---------- arka plan ----------
const R0 = rng(7);
const stars = [...Array(520)].map(() => ({ x: R0() * W, y: R0() * H, r: R0() * 1.9 + 0.3, a: R0() * 0.7 + 0.25, p: R0() * 6.28, z: R0() }));
function neb(x, y, r, c) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
function drawSpace(t, streak = 0, drift = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#03040d'); g.addColorStop(0.55, '#071030'); g.addColorStop(1, '#02030b');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  neb(200, 520, 620, 'rgba(110,60,220,0.13)');
  neb(900, 1450, 700, 'rgba(20,130,220,0.11)');
  neb(700, 250, 400, 'rgba(220,60,140,0.06)');
  ctx.fillStyle = '#fff';
  for (const s of stars) {
    const x = (((s.x + drift * (0.4 + s.z)) % W) + W) % W;
    const tw = 0.65 + 0.35 * Math.sin(t * 2.2 + s.p);
    ctx.globalAlpha = s.a * tw;
    if (streak > 0.02) {
      ctx.strokeStyle = '#cfe3ff'; ctx.lineWidth = s.r; ctx.beginPath();
      ctx.moveTo(x, s.y); ctx.lineTo(x - streak * (60 + 140 * s.z), s.y); ctx.stroke();
    } else { ctx.beginPath(); ctx.arc(x, s.y, s.r, 0, 6.283); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
}

// ---------- küre ----------
const proj = d3.geoOrthographic().precision(0.6).clipAngle(90);
const path = d3.geoPath(proj, ctx);
const grat = d3.geoGraticule10();
const sphere = { type: 'Sphere' };
function heatColor(v) { // v = cos(enlem): 1 ekvator, 0 kutup
  const stops = [[0, [58, 208, 255]], [0.18, [93, 242, 160]], [0.45, [255, 225, 77]], [0.72, [255, 159, 28]], [1, [255, 59, 59]]];
  for (let i = 1; i < stops.length; i++) if (v <= stops[i][0]) {
    const [a, ca] = stops[i - 1], [b, cb] = stops[i]; const k = (v - a) / (b - a);
    return `rgb(${ca.map((c, j) => Math.round(lerp(c, cb[j], k))).join(',')})`;
  }
  return 'rgb(255,59,59)';
}
function setProj(g) { proj.translate([g.cx, g.cy]).scale(g.r).rotate([-g.lon, -g.lat, 0]); }
function visible(g, lon, lat) { return d3.geoDistance([lon, lat], [g.lon, g.lat]) < Math.PI / 2 - 0.02; }
function drawGlobe(g) {
  const { cx, cy, r } = g;
  setProj(g);
  // atmosfer parıltısı
  const ag = ctx.createRadialGradient(cx, cy, r * 0.92, cx, cy, r * 1.32);
  ag.addColorStop(0, `rgba(90,180,255,${0.55 * (g.glow ?? 1)})`); ag.addColorStop(0.35, `rgba(60,120,255,${0.18 * (g.glow ?? 1)})`); ag.addColorStop(1, 'rgba(40,80,255,0)');
  ctx.fillStyle = ag; ctx.beginPath(); ctx.arc(cx, cy, r * 1.32, 0, 6.283); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.clip();
  // okyanus
  const og = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.05, cx, cy, r);
  og.addColorStop(0, '#2a86e8'); og.addColorStop(0.45, '#0f4aa8'); og.addColorStop(1, '#051a4d');
  ctx.fillStyle = og; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  // grid
  ctx.beginPath(); path(grat); ctx.strokeStyle = 'rgba(160,210,255,0.10)'; ctx.lineWidth = 1.2; ctx.stroke();
  // kara
  const ghosts = g.blur ? [[g.blur * 2, 0.18], [g.blur, 0.35]] : [];
  for (const [off, a] of ghosts) {
    proj.rotate([-(g.lon + off), -g.lat, 0]);
    ctx.globalAlpha = a; ctx.beginPath(); path(LAND); ctx.fillStyle = '#4cc47f'; ctx.fill();
  }
  proj.rotate([-g.lon, -g.lat, 0]); ctx.globalAlpha = 1;
  ctx.beginPath(); path(LAND);
  const lg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  lg.addColorStop(0, '#6fdc8c'); lg.addColorStop(0.5, '#3da86a'); lg.addColorStop(1, '#c8b26a');
  ctx.fillStyle = lg; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1; ctx.stroke();
  // hız ısı haritası
  if (g.heat > 0) {
    ctx.globalAlpha = 0.62 * g.heat;
    for (let lat = -90; lat < 90; lat += 3) {
      const band = { type: 'Polygon', coordinates: [[...Array(73)].map((_, i) => [-180 + i * 5, lat]).concat([...Array(73)].map((_, i) => [180 - i * 5, lat + 3])).concat([[-180, lat]])] };
      // d3 küresel çokgen yönü: saat yönü iç kısımdır; ters çıkarsa kendimiz çevirelim
      const area = d3.geoArea(band);
      if (area > 2 * Math.PI) band.coordinates[0].reverse();
      ctx.beginPath(); path(band); ctx.fillStyle = heatColor(Math.cos((lat + 1.5) * D2R)); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // Türkiye
  if (g.turkey > 0) {
    ctx.save(); ctx.globalAlpha = g.turkey;
    ctx.shadowColor = '#ff9a2e'; ctx.shadowBlur = 40;
    ctx.beginPath(); path(TURKEY); ctx.fillStyle = '#ff8a1f'; ctx.fill();
    ctx.shadowBlur = 0; ctx.strokeStyle = '#ffe0b0'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }
  // gölge (gece tarafı) ve parlama
  const sg = ctx.createRadialGradient(cx - r * 0.45, cy - r * 0.5, 0, cx - r * 0.2, cy - r * 0.2, r * 1.6);
  sg.addColorStop(0, 'rgba(255,255,255,0.16)'); sg.addColorStop(0.3, 'rgba(255,255,255,0)');
  sg.addColorStop(0.7, 'rgba(0,4,25,0.45)'); sg.addColorStop(1, 'rgba(0,2,15,0.85)');
  ctx.fillStyle = sg; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  const rim = ctx.createRadialGradient(cx, cy, r * 0.82, cx, cy, r);
  rim.addColorStop(0, 'rgba(120,200,255,0)'); rim.addColorStop(1, 'rgba(140,210,255,0.42)');
  ctx.fillStyle = rim; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  if (g.dim) { ctx.fillStyle = `rgba(${g.red ? '60,0,0' : '0,0,0'},${g.dim})`; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r); }
  ctx.restore();
}
function marker(g, lon, lat, t, color = '#ffb347') {
  if (!visible(g, lon, lat)) return null;
  setProj(g); const [x, y] = proj([lon, lat]);
  for (let k = 0; k < 2; k++) {
    const p = ((t * 0.9 + k * 0.5) % 1);
    ctx.strokeStyle = color; ctx.globalAlpha = (1 - p) * 0.9; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, 12 + p * 60, 0, 6.283); ctx.stroke();
  }
  ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.shadowColor = color; ctx.shadowBlur = 25;
  ctx.beginPath(); ctx.arc(x, y, 11, 0, 6.283); ctx.fill(); ctx.shadowBlur = 0;
  return [x, y];
}
function shockRing(x, y, t0, t, r0, r1, color = 'rgba(255,255,255,', dur = 0.7) {
  const p = prog(t, t0, t0 + dur); if (p <= 0 || p >= 1) return;
  ctx.strokeStyle = color + (1 - p) * 0.8 + ')'; ctx.lineWidth = 14 * (1 - p) + 2;
  ctx.beginPath(); ctx.arc(x, y, lerp(r0, r1, E.out(p)), 0, 6.283); ctx.stroke();
}
// "SEN" noktası fırlar
function flyer(x0, y0, t0, t, dir = 1) {
  const p = prog(t, t0, t0 + 1.1); if (t < t0) return;
  const e = E.in(clamp(p * 1.25));
  const x = x0 + dir * e * 900, y = y0 - e * 60;
  // iz
  const tl = 40 + 520 * clamp(p * 3);
  const tg = ctx.createLinearGradient(x - dir * tl, y, x, y);
  tg.addColorStop(0, 'rgba(255,225,77,0)'); tg.addColorStop(1, 'rgba(255,240,170,0.95)');
  ctx.strokeStyle = tg; ctx.lineWidth = 16; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - dir * tl, y + 4); ctx.lineTo(x, y); ctx.stroke();
  // ses duvarı konisi
  for (let k = 0; k < 4; k++) {
    const q = clamp(p * 3 - k * 0.25); if (q <= 0) continue;
    ctx.strokeStyle = `rgba(255,255,255,${0.45 * (1 - k * 0.2)})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x - dir * (60 + k * 70), y, 22 + k * 24, 70 + k * 50, 0, dir > 0 ? Math.PI / 2 : -Math.PI / 2, dir > 0 ? 1.5 * Math.PI : 0.5 * Math.PI); ctx.stroke();
  }
  ctx.fillStyle = '#fff'; ctx.shadowColor = '#ffe14d'; ctx.shadowBlur = 40;
  ctx.beginPath(); ctx.arc(x, y, 16, 0, 6.283); ctx.fill(); ctx.shadowBlur = 0;
  text('SEN', x, y - 62, 54, '#ffe14d', { alpha: 1 - clamp((p - 0.7) * 4) });
}

// ---------- efektler ----------
const IMPACTS = [{ t: 1.65, a: 34 }, { t: 9.39, a: 26 }, { t: 12.92, a: 22 }, { t: 28.51, a: 38 }];
const FLASHES = [{ t: 1.65, a: 0.9 }, { t: 9.39, a: 0.55 }, { t: 12.92, a: 0.35 }, { t: 28.51, a: 0.9 }];
const B = [0, 4.55, 9.25, 11.35, 14.7, 19.3, 22.0, 26.05, 30.7, 999];
function shake(t) {
  let x = 0, y = 0, rot = 0;
  for (const im of IMPACTS) {
    const d = t - im.t; if (d < 0 || d > 1.2) continue;
    const a = im.a * Math.exp(-d * 5);
    x += a * Math.sin(d * 83 + im.t); y += a * Math.cos(d * 71 + im.t * 3); rot += a * 0.0009 * Math.sin(d * 61);
  }
  // rüzgâr/dalga sahnesinde hafif sürekli sarsıntı
  if (t > 13.0 && t < 14.7) { const a = 7; x += a * Math.sin(t * 97); y += a * Math.cos(t * 113); }
  if (t > 20.4 && t < 21.9) { const a = 9 * prog(t, 20.4, 21.0); x += a * Math.sin(t * 91); y += a * Math.cos(t * 87); }
  return { x, y, rot };
}
function flashAlpha(t) {
  let a = 0;
  for (const f of FLASHES) { const d = t - f.t; if (d >= 0) a = Math.max(a, f.a * Math.exp(-d * 8)); }
  for (let i = 1; i < B.length - 1; i++) { const d = t - B[i]; if (d >= 0) a = Math.max(a, 0.22 * Math.exp(-d * 14)); }
  return a;
}
const grain = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const im = g.createImageData(256, 256); const r = rng(99);
  for (let i = 0; i < im.data.length; i += 4) { const v = r() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); return c;
})();
function post(t) {
  // vinyet
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, H * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  // gren
  const r = rng(Math.floor(t * 30) + 1);
  ctx.globalAlpha = 0.045; ctx.globalCompositeOperation = 'overlay';
  const ox = -Math.floor(r() * 256), oy = -Math.floor(r() * 256);
  for (let x = ox; x < W; x += 256) for (let y = oy; y < H; y += 256) ctx.drawImage(grain, x, y);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  const fa = flashAlpha(t);
  if (fa > 0.005) { ctx.fillStyle = `rgba(255,250,235,${fa})`; ctx.fillRect(0, 0, W, H); }
}

// ---------- altyazı ----------
const chunks = [];
{
  let cur = [];
  TM.words.forEach((w, i) => {
    cur.push(w);
    const next = TM.words[i + 1];
    const punct = /[.,?!:]$/.test(w.w);
    const len = cur.map(x => x.w).join(' ').length;
    if (punct || cur.length >= 3 || len >= 13 || !next || next.seg !== w.seg) { chunks.push(cur); cur = []; }
  });
}
const clean = w => TR(w.replace(/\.\.\.$/, '').replace(/[.,:]$/, ''));
function captions(t) {
  let k = -1;
  for (let i = 0; i < chunks.length; i++) if (t >= chunks[i][0].s - 0.06) k = i;
  if (k < 0) return;
  const ch = chunks[k];
  if (ch[0].seg === 0) return; // kancada büyük başlık var
  const nextS = chunks[k + 1] ? chunks[k + 1][0].s - 0.06 : 1e9;
  const endT = Math.min(nextS, ch[ch.length - 1].e + 0.6);
  if (t > endT) return;
  const appear = E.back(prog(t, ch[0].s - 0.06, ch[0].s + 0.1));
  const words = ch.map(w => clean(w.w));
  let size = 86; const gap = 24;
  let tot = words.reduce((s, w) => s + measure(w, size), 0) + gap * (words.length - 1);
  if (tot > 880) { size *= 880 / tot; tot = 880; }
  let x = W / 2 - tot / 2; const y = 1480;
  ctx.save(); ctx.translate(W / 2, y); ctx.scale(lerp(0.75, 1, appear), lerp(0.75, 1, appear)); ctx.translate(-W / 2, -y);
  ctx.globalAlpha = clamp(appear * 1.5);
  words.forEach((w, i) => {
    const wd = measure(w, size);
    const nw = ch[i + 1] ? ch[i + 1].s : ch[i].e + 0.3;
    const active = t >= ch[i].s - 0.03 && t < nw;
    const said = t >= ch[i].s - 0.03;
    const sc = active ? 1 + 0.08 * (1 - prog(t, ch[i].s, ch[i].s + 0.15)) : 1;
    text(w, x + wd / 2, y, size, active ? '#ffe14d' : (said ? '#ffffff' : 'rgba(255,255,255,0.55)'), { scale: sc, lw: size * 0.2, glow: active ? 'rgba(255,200,0,0.5)' : null, glowBlur: 24 });
    x += wd + gap;
  });
  ctx.restore();
}

// ---------- sahneler ----------
const TURKEY_LL = [35, 39.2];
function s1(t) { // kanca
  const stopT = 1.65;
  const spin = t < stopT;
  const lon = spin ? 33 + (stopT - t) * 230 : 33;
  const punch = t >= stopT ? 1 + 0.06 * Math.exp(-(t - stopT) * 7) * Math.cos((t - stopT) * 30) : 1;
  drawSpace(t, spin ? 1 : 0, spin ? t * 1600 : stopT * 1600);
  const g = { cx: 540, cy: 1110, r: lerp(380, 420, E.out(prog(t, 0, 1.6))) * punch, lon, lat: 24, blur: spin ? -7 : 0, turkey: t > stopT ? 1 : 0 };
  drawGlobe(g);
  // hız çizgileri
  if (spin) {
    const r = rng(5);
    for (let i = 0; i < 26; i++) {
      const y = 650 + r() * 820, len = 120 + r() * 260, sp = 2200 + r() * 1800;
      const x = ((r() * W + t * sp) % (W + 400)) - 200;
      ctx.strokeStyle = `rgba(200,230,255,${0.15 + r() * 0.25})`; ctx.lineWidth = 2 + r() * 3;
      ctx.beginPath(); ctx.moveTo(x - len, y); ctx.lineTo(x, y); ctx.stroke();
    }
  }
  shockRing(540, 1110, stopT, t, 420, 900, 'rgba(255,90,70,');
  shockRing(540, 1110, stopT + 0.08, t, 420, 700);
  const tp = t >= 2.4 ? marker(g, ...TURKEY_LL, t) : null;
  if (t > stopT) { setProj(g); const [x, y] = proj(TURKEY_LL); flyer(x, y, 2.55, t, 1); }
  // başlık
  if (t < 2.5) {
    const a1 = Math.max(0.6, E.back(prog(t, -0.1, 0.12))), a2 = E.back(prog(t, 0.8, 0.98)), a3 = E.back(prog(t, 1.62, 1.8));
    text('DÜNYA', 540, 270, 132, '#fff', { scale: a1, alpha: clamp(a1 * 2) });
    text('5 SANİYE', 540, 415, 132, '#ffe14d', { scale: a2, alpha: clamp(a2 * 2), glow: 'rgba(255,200,0,0.45)' });
    if (t > 1.62) text('DURSA?', 540, 575, 150, '#ff4d4d', { scale: a3, alpha: clamp(a3 * 2), glow: 'rgba(255,60,60,0.6)' });
  } else {
    const out = 1 - prog(t, 4.25, 4.55);
    const b1 = E.back(prog(t, 2.8, 2.98)), b2 = E.back(prog(t, 3.35, 3.53));
    text('SES HIZINDA', 540, 330, 120, '#ffe14d', { scale: b1, alpha: clamp(b1 * 2) * out, glow: 'rgba(255,200,0,0.45)' });
    text('FIRLARDIN', 540, 470, 132, '#fff', { scale: b2, alpha: clamp(b2 * 2) * out });
  }
}
function s2(t) { // şu an dönüyorsun
  drawSpace(t, 0, t * 20);
  const lon = 58 - (t - 4.55) * 7.5;
  const g = { cx: 540, cy: 1090, r: 430, lon, lat: 24, turkey: E.out(prog(t, 4.6, 5.2)) };
  drawGlobe(g);
  // 39. paralel, akan çizgi
  setProj(g);
  ctx.save(); ctx.beginPath(); ctx.arc(g.cx, g.cy, g.r, 0, 6.283); ctx.clip();
  ctx.setLineDash([26, 18]); ctx.lineDashOffset = -t * 120;
  ctx.beginPath(); path({ type: 'LineString', coordinates: [...Array(121)].map((_, i) => [-180 + i * 3, 39.2]) });
  ctx.strokeStyle = 'rgba(255,190,90,0.9)'; ctx.lineWidth = 5; ctx.shadowColor = '#ff9a2e'; ctx.shadowBlur = 16; ctx.stroke();
  ctx.restore();
  marker(g, ...TURKEY_LL, t);
  // sayaç
  const p = E.out(prog(t, 5.0, 7.95));
  const v = Math.round(1300 * p / 10) * 10;
  const a = E.back(prog(t, 4.7, 4.9));
  text('ŞU AN DÖNÜŞ HIZIN', 540, 235, 48, '#a9bcff', { alpha: clamp(a * 2), weight: 800, lw: 8 });
  text(v.toLocaleString('tr-TR'), 540, 380, 200, '#fff', { scale: a * (1 + 0.05 * (t > 7.95 ? Math.exp(-(t - 7.95) * 6) : 0)), alpha: clamp(a * 2), glow: 'rgba(120,180,255,0.6)' });
  text('km/sa', 540, 510, 64, '#ffe14d', { alpha: clamp(a * 2), weight: 800, lw: 10 });
  const sa = E.out(prog(t, 8.35, 8.6));
  if (sa > 0) {
    const label = 'SES HIZI ≈ 1.225 km/sa';
    text(label, 540, 598, 40, '#cfd8ff', { alpha: sa, weight: 700, lw: 7 });
  }
}
function s3(t) { // dünya durur
  const stopT = 9.39;
  const lon0 = 58 - (stopT - 4.55) * 7.5;
  const lonRun = 58 - (t - 4.55) * 7.5;
  const z = E.inOut(prog(t, 9.5, 10.35));
  const lon = t < stopT ? lonRun : lerp(lon0, TURKEY_LL[0], z);
  const lat = lerp(24, TURKEY_LL[1], z);
  drawSpace(t, 0, 0);
  const punch = t >= stopT ? 1 + 0.05 * Math.exp(-(t - stopT) * 7) * Math.cos((t - stopT) * 30) : 1;
  const g = { cx: 540, cy: lerp(1090, 980, z), r: lerp(430, 1700, z) * punch, lon, lat, turkey: 1, glow: 1 - z * 0.6 };
  drawGlobe(g);
  shockRing(540, 1060, stopT, t, 400, 850, 'rgba(255,90,70,');
  if (t > stopT) {
    const pos = marker(g, ...TURKEY_LL, t);
    if (pos) flyer(pos[0], pos[1], 10.55, t, 1);
  }
  if (t > stopT && t < 10.3) {
    const a = E.back(prog(t, stopT, stopT + 0.18));
    text('DURDU!', 540, 330, 150, '#ff4d4d', { scale: a, alpha: clamp(a * 2) * (1 - prog(t, 10.1, 10.3)), glow: 'rgba(255,60,60,0.6)' });
  }
}
// şehir
const city = (() => {
  const r = rng(21); const back = [], front = [];
  for (let x = -40; x < W + 40;) { const w = 70 + r() * 110, h = 260 + r() * 520; back.push({ x, w, h, win: r() }); x += w + 6; }
  for (let x = -60; x < W + 60;) { const w = 90 + r() * 140, h = 180 + r() * 380; front.push({ x, w, h, win: r() }); x += w + 14 + r() * 30; }
  return { back, front };
})();
function drawBuilding(b, ground, col, winCol, seed) {
  ctx.fillStyle = col; ctx.fillRect(b.x, ground - b.h, b.w, b.h);
  const r = rng(seed);
  for (let y = ground - b.h + 22; y < ground - 30; y += 34) for (let x = b.x + 12; x < b.x + b.w - 18; x += 26) {
    if (r() < 0.42) { ctx.fillStyle = winCol; ctx.globalAlpha = 0.35 + r() * 0.6; ctx.fillRect(x, y, 12, 16); }
  }
  ctx.globalAlpha = 1;
}
const debris = (() => {
  const r = rng(33); const arr = [];
  for (let i = 0; i < 9; i++) arr.push({ k: 'car', x: -60 + i * 150 + r() * 40, y: 1388, w: 110, h: 44, c: ['#e94b4b', '#f5c542', '#4b9be9', '#e0e0e0', '#9b59d0'][i % 5], v: 2300 + r() * 900, lift: 80 + r() * 220, spin: (r() - 0.3) * 5, d: r() * 0.12 });
  for (let i = 0; i < 14; i++) arr.push({ k: 'man', x: r() * W, y: 1372, v: 2600 + r() * 1200, lift: 160 + r() * 360, spin: 4 + r() * 8, d: r() * 0.1 });
  for (let i = 0; i < 90; i++) arr.push({ k: 'bit', x: r() * W * 1.1 - 60, y: 900 + r() * 480, s: 6 + r() * 16, v: 2000 + r() * 2500, lift: r() * 300 - 80, spin: (r() - 0.5) * 20, d: r() * 0.2, c: r() < 0.5 ? '#9aa6c9' : '#d9c79a' });
  return arr;
})();
function stick(x, y, rot, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.strokeStyle = '#f2f2f2'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, -58, 11, 0, 6.283); ctx.fillStyle = '#f2f2f2'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, -46); ctx.lineTo(0, -14); ctx.moveTo(0, -38); ctx.lineTo(-18, -22); ctx.moveTo(0, -38); ctx.lineTo(18, -26);
  ctx.moveTo(0, -14); ctx.lineTo(-14, 10); ctx.moveTo(0, -14); ctx.lineTo(14, 10); ctx.stroke();
  ctx.restore();
}
function s4(t) { // fırlama
  const ground = 1410;
  const sky = ctx.createLinearGradient(0, 0, 0, ground);
  sky.addColorStop(0, '#060a24'); sky.addColorStop(0.6, '#1b1850'); sky.addColorStop(1, '#ff7a3d');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, ground);
  neb(540, ground, 700, 'rgba(255,140,60,0.25)');
  const r = rng(3); ctx.fillStyle = '#fff';
  for (let i = 0; i < 120; i++) { ctx.globalAlpha = r() * 0.6; ctx.fillRect(r() * W, r() * 800, 2, 2); }
  ctx.globalAlpha = 1;
  city.back.forEach((b, i) => drawBuilding(b, ground, '#191c46', '#ffd27a', 100 + i));
  city.front.forEach((b, i) => drawBuilding(b, ground, '#0c0e26', '#ffcf6b', 300 + i));
  ctx.fillStyle = '#07081a'; ctx.fillRect(0, ground, W, H - ground);
  ctx.fillStyle = '#20223f'; ctx.fillRect(0, ground + 8, W, 10);
  const ft = 12.92;
  // rüzgâr çizgileri
  const wa = prog(t, ft, ft + 0.3);
  if (wa > 0) {
    const rr = rng(8);
    for (let i = 0; i < 60; i++) {
      const y = rr() * 1500 + 100, len = 150 + rr() * 380, sp = 3500 + rr() * 3000;
      const x = ((rr() * W + (t - ft) * sp) % (W + 600)) - 300;
      ctx.strokeStyle = `rgba(230,240,255,${(0.12 + rr() * 0.3) * wa})`; ctx.lineWidth = 2 + rr() * 3;
      ctx.beginPath(); ctx.moveTo(x - len, y); ctx.lineTo(x, y); ctx.stroke();
    }
  }
  for (const d of debris) {
    const tt = Math.max(0, t - ft - d.d);
    const e = tt > 0 ? tt * tt * 0.9 + tt * 0.15 : 0; // hızlanma
    const x = d.x + d.v * e * 0.9;
    const y = d.y - d.lift * Math.sin(Math.min(tt * 2.2, Math.PI / 2));
    const rot = d.spin * tt;
    if (x > W + 200) continue;
    if (d.k === 'car') {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot * 0.5);
      ctx.fillStyle = d.c; ctx.beginPath(); ctx.roundRect(-d.w / 2, -d.h, d.w, d.h * 0.7, 10); ctx.fill();
      ctx.beginPath(); ctx.roundRect(-d.w * 0.3, -d.h * 1.35, d.w * 0.55, d.h * 0.5, 10); ctx.fill();
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(-d.w * 0.28, -d.h * 0.28, 11, 0, 6.283); ctx.arc(d.w * 0.28, -d.h * 0.28, 11, 0, 6.283); ctx.fill();
      ctx.restore();
    } else if (d.k === 'man') { stick(x, y, rot, 0.9); }
    else if (tt > 0) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = d.c; ctx.fillRect(-d.s / 2, -d.s / 2, d.s, d.s * 0.6); ctx.restore(); }
  }
  // doğu oku
  const a = E.back(prog(t, 11.5, 11.7));
  const pulse = t > ft ? 1 + 0.06 * Math.sin((t - ft) * 18) : 1;
  text('DOĞU →', 540, 300, 120, '#ffe14d', { scale: a * pulse, alpha: clamp(a * 2), glow: 'rgba(255,200,0,0.5)' });
  if (t > ft) text('≈ 1.300 km/sa', 540, 420, 58, '#fff', { alpha: E.out(prog(t, ft, ft + 0.2)), weight: 800, lw: 10 });
}
const winds = (() => { const r = rng(44); return [...Array(900)].map(() => ({ lon: r() * 360 - 180, lat: Math.asin(r() * 2 - 1) / D2R, ph: r() })); })();
function s5(t) { // rüzgâr
  drawSpace(t, 0, 0);
  const g = { cx: 540, cy: 1080, r: 390, lon: 30, lat: 22, turkey: 0.8 };
  drawGlobe(g);
  setProj(g);
  const a = E.out(prog(t, 14.8, 15.4));
  ctx.save(); ctx.beginPath(); ctx.arc(g.cx, g.cy, g.r * 1.03, 0, 6.283); ctx.clip(); ctx.lineCap = 'round';
  for (const w of winds) {
    const c = Math.cos(w.lat * D2R);
    const lon = ((w.lon + (t - 14.8) * 95 * c + 540) % 360) - 180;
    const pts = [...Array(6)].map((_, i) => [lon - i * 4.5 * c - 0.1, w.lat]);
    if (!visible(g, lon, w.lat)) continue;
    ctx.beginPath(); path({ type: 'LineString', coordinates: pts });
    ctx.strokeStyle = `rgba(225,245,255,${0.85 * c * a})`; ctx.lineWidth = 2.6; ctx.stroke();
  }
  ctx.restore();
  // karşılaştırma çubukları
  const L = 120, maxW = 840;
  const p1 = E.out(prog(t, 15.9, 16.4)), p2 = E.out(prog(t, 17.35, 17.95));
  if (p1 > 0) {
    text('EN GÜÇLÜ HORTUM', L, 240, 44, '#c7cfea', { align: 'left', alpha: clamp(p1 * 2), weight: 800, lw: 8 });
    ctx.fillStyle = '#8a93b8'; ctx.beginPath(); ctx.roundRect(L, 275, Math.max(4, maxW * 480 / 1300 * p1), 56, 14); ctx.fill();
    text('≈480 km/sa', L + maxW * 480 / 1300 * p1 + 20, 304, 42, '#fff', { align: 'left', alpha: p1, weight: 800, lw: 8 });
  }
  if (p2 > 0) {
    text('BU RÜZGÂR', L, 395, 44, '#ffd1c4', { align: 'left', alpha: clamp(p2 * 2), weight: 800, lw: 8 });
    const bg = ctx.createLinearGradient(L, 0, L + maxW, 0); bg.addColorStop(0, '#ff4d4d'); bg.addColorStop(1, '#ffb03b');
    ctx.fillStyle = bg; ctx.shadowColor = 'rgba(255,90,60,0.7)'; ctx.shadowBlur = 25;
    ctx.beginPath(); ctx.roundRect(L, 430, Math.max(4, maxW * p2), 56, 14); ctx.fill(); ctx.shadowBlur = 0;
    text('≈1.300 km/sa', L + maxW * p2 - 20, 459, 42, '#fff', { align: 'right', alpha: p2, weight: 800, lw: 8 });
    const b = E.back(prog(t, 17.62, 17.82));
    if (b > 0) text('~3×', 900, 360, 96, '#ffe14d', { scale: b, glow: 'rgba(255,200,0,0.6)' });
  }
}
function s6(t) { // okyanus
  const sea = 1340;
  const sky = ctx.createLinearGradient(0, 0, 0, sea);
  sky.addColorStop(0, '#060d1e'); sky.addColorStop(0.7, '#1a3456'); sky.addColorStop(1, '#3a5f86');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // ay ve bulutlar
  neb(820, 330, 260, 'rgba(200,220,255,0.18)');
  ctx.fillStyle = '#e8eefc'; ctx.beginPath(); ctx.arc(820, 330, 55, 0, 6.283); ctx.fill();
  // şimşek
  const lf = Math.max(0, 1 - Math.abs(t - 19.9) * 12) + Math.max(0, 1 - Math.abs(t - 20.1) * 16) * 0.6;
  if (lf > 0) { ctx.fillStyle = `rgba(210,225,255,${lf * 0.4})`; ctx.fillRect(0, 0, W, H); }
  // kıyı şehri
  const rr = rng(12);
  for (let x = 380; x < W + 40; x += 56 + rr() * 26) {
    const h = 120 + rr() * 330, w = 48 + rr() * 26;
    ctx.fillStyle = '#0b1630'; ctx.fillRect(x, sea - h, w, h);
    for (let y = sea - h + 16; y < sea - 20; y += 30) for (let xx = x + 8; xx < x + w - 10; xx += 18)
      if (rr() < 0.45) { ctx.fillStyle = `rgba(255,210,120,${0.4 + rr() * 0.5})`; ctx.fillRect(xx, y, 8, 12); }
  }
  ctx.fillStyle = '#0a1226'; ctx.fillRect(0, sea, W, H - sea);
  // sakin deniz şeridi
  ctx.fillStyle = '#0d3550'; ctx.fillRect(0, sea, W, 40);
  // dev dalga
  const h = 760 * E.out(prog(t, 19.2, 20.0));
  const xc = lerp(40, 1250, prog(t, 19.3, 22.0));
  const prof = (x, hh, c, back = 620, front = 150) => {
    const d = x - c; const w = d < 0 ? back : front;
    return sea + 30 - hh * Math.exp(-(d * d) / (w * w)) + Math.sin(x * 0.025 + t * 4) * 8;
  };
  const drawWave = (hh, c, top, mid, alpha) => {
    if (hh < 2) return;
    const g = ctx.createLinearGradient(0, sea - hh, 0, sea + 200);
    g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, '#04121f');
    ctx.globalAlpha = alpha; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-20, H);
    for (let x = -20; x <= W + 20; x += 6) ctx.lineTo(x, prof(x, hh, c));
    ctx.lineTo(W + 20, H); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  };
  drawWave(h * 0.6, xc - 330, '#1c6f93', '#0a3a56', 0.9);
  drawWave(h, xc, '#3cc6ea', '#0e5c86', 1);
  // kıvrık uç
  if (h > 80) {
    const cy = prof(xc, h, xc);
    const lip = h * 0.22;
    const g = ctx.createLinearGradient(xc, cy, xc + lip * 1.4, cy + lip);
    g.addColorStop(0, '#5fd8f5'); g.addColorStop(1, '#1b7aa6');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(xc - 40, cy + 4);
    ctx.bezierCurveTo(xc + lip * 0.9, cy - lip * 0.25, xc + lip * 1.45, cy + lip * 0.35, xc + lip * 1.05, cy + lip * 0.85);
    ctx.bezierCurveTo(xc + lip * 0.8, cy + lip * 0.45, xc + lip * 0.4, cy + lip * 0.3, xc + 10, cy + lip * 0.5);
    ctx.closePath(); ctx.fill();
    // köpük
    ctx.strokeStyle = 'rgba(240,252,255,0.95)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let x = xc - 380; x <= xc; x += 6) { const y = prof(x, h, xc) + 3; x === xc - 380 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
    ctx.bezierCurveTo(xc + lip * 0.9, cy - lip * 0.25, xc + lip * 1.45, cy + lip * 0.35, xc + lip * 1.05, cy + lip * 0.85);
    ctx.stroke();
    // açık renk akış çizgileri
    ctx.strokeStyle = 'rgba(180,240,255,0.18)'; ctx.lineWidth = 4;
    for (let k = 1; k < 6; k++) {
      ctx.beginPath();
      for (let x = xc - 600; x <= xc + 40; x += 10) { const y = prof(x, h, xc) + k * 55 + Math.sin(x * 0.03 + k + t * 5) * 6; x === xc - 600 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      ctx.stroke();
    }
    // serpinti
    const sr = rng(Math.floor(t * 30));
    for (let i = 0; i < 160; i++) {
      const a = sr() * Math.PI, rad = sr() * lip * 1.6;
      const x = xc + lip * 0.6 + Math.cos(a) * rad, y = cy - Math.sin(a) * rad * 0.8 + sr() * 30;
      ctx.fillStyle = `rgba(235,250,255,${0.25 + sr() * 0.6})`; ctx.beginPath(); ctx.arc(x, y, 2 + sr() * 6, 0, 6.283); ctx.fill();
    }
  }
  // yağmur
  ctx.strokeStyle = 'rgba(190,215,245,0.22)'; ctx.lineWidth = 2;
  const rr2 = rng(77);
  for (let i = 0; i < 130; i++) { const x = (rr2() * W + t * 700) % W, y = (rr2() * H + t * 1800) % H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 18, y - 50); ctx.stroke(); }
}
function s7(t) { // kutuplar
  drawSpace(t, 0, 0);
  const tilt = E.inOut(prog(t, 22.95, 23.8));
  const g = { cx: 540, cy: 1070, r: 400, lon: 30 - (t - 22) * 4, lat: lerp(12, 62, tilt), heat: E.out(prog(t, 22.1, 22.6)) };
  drawGlobe(g);
  if (t > 23.1) {
    setProj(g); const [x, y] = proj([0, 90]);
    for (let k = 0; k < 3; k++) { const p = (t * 0.8 + k / 3) % 1; ctx.strokeStyle = `rgba(93,242,160,${(1 - p) * 0.9})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, 20 + p * 110, 0, 6.283); ctx.stroke(); }
  }
  const c1 = E.back(prog(t, 22.15, 22.35)), c2 = E.back(prog(t, 23.05, 23.25));
  const chip = (label, val, y, col, s) => {
    if (s <= 0) return;
    ctx.save(); ctx.translate(540, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(8,12,30,0.78)'; ctx.strokeStyle = col; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(-400, -54, 800, 108, 54); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(-335, 0, 20, 0, 6.283); ctx.fill();
    ctx.restore();
    text(label, 540 - 290 * s, y, 50 * s, '#fff', { align: 'left', weight: 900, stroke: false });
    text(val, 540 + 370 * s, y, 50 * s, col, { align: 'right', weight: 900, stroke: false });
  };
  chip('EKVATOR', '1.670 km/sa', 250, '#ff4d4d', c1);
  chip('KUTUPLAR', '≈ 0 km/sa', 385, '#5df2a0', c2);
}
function s8(t) { // 5 saniye sonra
  const rs = 28.51;
  const after = t >= rs;
  const k = after ? t - rs : 0;
  const lon = 30 - (after ? (k * 30 + 140 * (1 - Math.exp(-k * 3)) / 3 * 3) : 0);
  drawSpace(t, after ? Math.exp(-k * 2) : 0, after ? k * 900 : 0);
  const g = { cx: 540, cy: 1070, r: 400 * (after ? 1 + 0.06 * Math.exp(-k * 6) : 1), lon, lat: 22, dim: after ? 0.5 * Math.exp(-k * 4) : 0.55, red: 1, blur: after ? -8 * Math.exp(-k * 2.5) : 0 };
  drawGlobe(g);
  shockRing(540, 1070, rs, t, 400, 950, 'rgba(255,90,70,');
  shockRing(540, 1070, rs + 0.1, t, 400, 760);
  if (!after) {
    // geri sayım
    const t0 = 26.72, step = 0.355;
    const i = Math.floor((t - t0) / step);
    if (i >= 0 && i < 5) {
      const lt = (t - t0 - i * step) / step;
      text(String(5 - i), 540, 1070, 380, '#fff', { scale: lerp(1.35, 0.95, E.out(lt)), alpha: 1 - lt * 0.5, glow: 'rgba(255,80,80,0.8)', glowBlur: 50, lw: 30 });
    }
    const a = E.back(prog(t, 26.15, 26.35));
    text('5 SANİYE SONRA', 540, 300, 96, '#ff6b6b', { scale: a, alpha: clamp(a * 2), glow: 'rgba(255,60,60,0.5)' });
  } else {
    const a = E.back(prog(t, rs, rs + 0.2));
    text('2. DARBE', 540, 300, 150, '#ff4d4d', { scale: a, alpha: clamp(a * 2), glow: 'rgba(255,60,60,0.7)' });
    // batıya savrulan parçalar
    const st = t - 28.85;
    if (st > 0) {
      const r = rng(61);
      for (let i = 0; i < 110; i++) {
        const y = 650 + r() * 850, sp = 1800 + r() * 2600, len = 60 + r() * 220, x0 = 300 + r() * 700;
        const x = x0 - st * sp; if (x < -300) continue;
        ctx.strokeStyle = `rgba(255,${180 + r() * 60 | 0},${120 + r() * 80 | 0},${0.25 + r() * 0.5})`; ctx.lineWidth = 2 + r() * 4;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
      }
    }
  }
}
function s9(t) { // soru
  drawSpace(t, 0, t * 15);
  const g = { cx: 540, cy: 1080, r: 370, lon: 40 - (t - 30.7) * 12, lat: 24, turkey: 1 };
  drawGlobe(g);
  marker(g, ...TURKEY_LL, t);
  const opts = [['EKVATOR', '#ff4d4d', 31.34], ['TÜRKİYE', '#ff9f1c', 31.6], ['KUTUP', '#5df2a0', 31.86]];
  const a0 = E.back(prog(t, 30.8, 31.0));
  text('NEREDE OLMAK', 540, 245, 92, '#fff', { scale: a0, alpha: clamp(a0 * 2) });
  text('İSTERDİN?', 540, 350, 104, '#ffe14d', { scale: a0, alpha: clamp(a0 * 2), glow: 'rgba(255,200,0,0.45)' });
  opts.forEach(([l, c, t0], i) => {
    const s = E.back(prog(t, t0, t0 + 0.2)); if (s <= 0) return;
    const x = 200 + i * 340, y = 490;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(8,12,30,0.8)'; ctx.strokeStyle = c; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(-150, -44, 300, 88, 44); ctx.fill(); ctx.stroke(); ctx.restore();
    text(l, x, y, 42 * s, c, { stroke: false, weight: 900 });
  });
  // aşağı ok
  const b = prog(t, 32.5, 32.7);
  if (b > 0) {
    const y = 1640 + Math.sin(t * 9) * 14;
    ctx.globalAlpha = b; ctx.fillStyle = '#ffe14d'; ctx.shadowColor = 'rgba(255,200,0,0.6)'; ctx.shadowBlur = 25;
    ctx.beginPath(); ctx.moveTo(540 - 44, y - 30); ctx.lineTo(540 + 44, y - 30); ctx.lineTo(540, y + 26); ctx.fill();
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  }
}
const SCENES = [s1, s2, s3, s4, s5, s6, s7, s8, s9];

window.render = function (t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  let i = 0; while (t >= B[i + 1]) i++;
  const sh = shake(t);
  ctx.save();
  const zin = 1 + 0.07 * Math.exp(-(t - B[i]) * 9) * (i > 0 ? 1 : 0);
  ctx.translate(W / 2 + sh.x, H / 2 + sh.y); ctx.rotate(sh.rot); ctx.scale(zin * 1.03, zin * 1.03); ctx.translate(-W / 2, -H / 2);
  SCENES[i](t);
  ctx.restore();
  captions(t);
  post(t);
};
window.ready = document.fonts.load(`900 100px ${F}`).then(() => document.fonts.load(`800 100px ${F}`)).then(() => document.fonts.load(`700 100px ${F}`)).then(() => true);
