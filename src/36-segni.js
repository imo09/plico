// Riferimento (puro, senza DOM): tratti, contorni, impacchettamento. Dipende solo da getStroke di perfect-freehand.
export function poligonoDi(s, getStroke) {
  // s.punti: Float32Array [x, y, pressione, ...] in punti PDF - s.scala: px per punto al momento della scrittura - s.spessore: punti PDF
  const k = s.scala, n = s.punti.length / 3, pts = new Array(n);
  for (let i = 0; i < n; i++) pts[i] = [s.punti[3 * i] * k, s.punti[3 * i + 1] * k, s.punti[3 * i + 2]];
  const penna = s.strumento === 'penna';
  const o = getStroke(pts, { size: (penna ? 0.755 : 1) * s.spessore * k, thinning: penna ? 0.63 : 0, smoothing: 0.5, streamline: 0.15, simulatePressure: false, last: true });
  const out = new Float32Array(o.length * 2);
  for (let i = 0; i < o.length; i++) { out[2 * i] = Math.round(o[i][0] / k * 100) / 100; out[2 * i + 1] = Math.round(o[i][1] / k * 100) / 100; }
  return out;
}
export function semplifica(p, tol) {
  // Ramer-Douglas-Peucker sul contorno [x, y, ...]: toglie i punti che spostano il bordo meno di "tol" punti PDF
  const n = p.length / 2; if (n < 8) return Array.from(p);
  const tieni = new Uint8Array(n); tieni[0] = tieni[n - 1] = 1;
  const pila = [[0, n - 1]];
  while (pila.length) {
    const [a, b] = pila.pop(); if (b - a < 2) continue;
    const ax = p[2 * a], ay = p[2 * a + 1], dx = p[2 * b] - ax, dy = p[2 * b + 1] - ay, l2 = dx * dx + dy * dy;
    let max = -1, im = -1;
    for (let i = a + 1; i < b; i++) {
      const ex = p[2 * i] - ax, ey = p[2 * i + 1] - ay;
      let t = l2 ? (ex * dx + ey * dy) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const d = Math.hypot(ex - t * dx, ey - t * dy);
      if (d > max) { max = d; im = i; }
    }
    if (max > tol) { tieni[im] = 1; pila.push([a, im], [im, b]); }
  }
  const out = []; for (let i = 0; i < n; i++) if (tieni[i]) out.push(p[2 * i], p[2 * i + 1]);
  return out;
}
export function asseDi(s, ogni = 4) {   // percorso della punta, alleggerito: finisce in /InkList
  const a = [], n = s.punti.length / 3;
  for (let i = 0; i < n; i += ogni) a.push(s.punti[3 * i], s.punti[3 * i + 1]);
  if ((n - 1) % ogni) a.push(s.punti[3 * (n - 1)], s.punti[3 * (n - 1) + 1]);
  return a;
}
export function impacchetta(segni) {    // segni in memoria -> oggetto per JSON (punti come interi a differenze, centesimi di punto)
  return { v: 1, app: 'plico', segni: segni.map(s => {
    const o = {}; for (const k in s) if (k[0] !== '_') o[k] = s[k];
    if (s.punti) { const a = s.punti, d = new Array(a.length); let px = 0, py = 0, pp = 0;
      for (let i = 0; i < a.length; i += 3) { const x = Math.round(a[i] * 100), y = Math.round(a[i + 1] * 100), p = Math.round(a[i + 2] * 100); d[i] = x - px; d[i + 1] = y - py; d[i + 2] = p - pp; px = x; py = y; pp = p; }
      o.punti = d; }
    return o; }) };
}
export function spacchetta(obj) {       // oggetto letto dal JSON -> segni in memoria
  if (!obj || obj.v !== 1 || !Array.isArray(obj.segni)) return [];
  return obj.segni.map(s => { const o = { ...s };
    if (Array.isArray(s.punti)) { const d = s.punti, a = new Float32Array(d.length); let x = 0, y = 0, p = 0;
      for (let i = 0; i < d.length; i += 3) { x += d[i]; y += d[i + 1]; p += d[i + 2]; a[i] = x / 100; a[i + 1] = y / 100; a[i + 2] = p / 100; }
      o.punti = a; }
    return o; });
}

// ---- aggiunte della 2.0 (non nell'appendice A1) ----
export function rettDi(s) {   // rettangolo [x0, y0, x1, y1] in punti PDF, con metà spessore
  if (s._rett) return s._rett;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  if (s.punti) for (let i = 0; i < s.punti.length; i += 3) { const x = s.punti[i], y = s.punti[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  else if (s.riquadri) for (const [a, b, c, d] of s.riquadri) { x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, c); y1 = Math.max(y1, d); }
  else if (s.rett) for (const [x, y] of angoliDi(s)) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const m = (s.spessore || 0) / 2;
  return (s._rett = [x0 - m, y0 - m, x1 + m, y1 + m]);
}
function distanzaSegmento(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
// true se il punto (x, y), in punti PDF, è entro "raggio" dal segno
export function tocca(s, x, y, raggio) {
  if (s.eliminato) return false;
  const [x0, y0, x1, y1] = rettDi(s);
  if (x < x0 - raggio || x > x1 + raggio || y < y0 - raggio || y > y1 + raggio) return false;
  if (s.punti) {
    const p = s.punti, r = raggio + (s.spessore || 0) / 2, n = p.length / 3;
    if (n === 1) return Math.hypot(x - p[0], y - p[1]) <= r;
    for (let i = 0; i < n - 1; i++) if (distanzaSegmento(x, y, p[3 * i], p[3 * i + 1], p[3 * i + 3], p[3 * i + 4]) <= r) return true;
    return false;
  }
  if (s.riquadri) return s.riquadri.some(([a, b, c, d]) => x >= a - raggio && x <= c + raggio && y >= b - raggio && y <= d + raggio);
  if (s.rot && s.rett) {   // 2.5: immagine o testo ruotati: il punto si riporta nel riquadro diritto
    const [a, b, c, d] = s.rett, cx = (a + c) / 2, cy = (b + d) / 2, co = Math.cos(-s.rot), si = Math.sin(-s.rot);
    const lx = cx + (x - cx) * co - (y - cy) * si, ly = cy + (x - cx) * si + (y - cy) * co;
    return lx >= a - raggio && lx <= c + raggio && ly >= b - raggio && ly <= d + raggio;
  }
  return true;
}
// true se il segmento da (ax, ay) a (bx, by) passa entro "raggio" dal segno (gomma veloce)
export function toccaTratto(s, ax, ay, bx, by, raggio) {
  const passi = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / Math.max(0.5, raggio / 2)));
  for (let i = 0; i <= passi; i++) if (tocca(s, ax + (bx - ax) * i / passi, ay + (by - ay) * i / passi, raggio)) return true;
  return false;
}
// tratto dritto da "da" ad "a", con pressione costante: [x, y, p, ...]
export function linea(da, a, pressione, passo = 2) {
  const n = Math.max(2, Math.ceil(Math.hypot(a[0] - da[0], a[1] - da[1]) / passo) + 1), out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const t = i / (n - 1); out[3 * i] = da[0] + (a[0] - da[0]) * t; out[3 * i + 1] = da[1] + (a[1] - da[1]) * t; out[3 * i + 2] = pressione; }
  return out;
}
export function arrotonda(punti) { const o = new Float32Array(punti.length); for (let i = 0; i < punti.length; i++) o[i] = Math.round(punti[i] * 100) / 100; return o; }
export function pulito(s) { const o = {}; for (const k in s) if (k[0] !== '_') o[k] = s[k]; return o; }   // senza le cache (_poligono, _rett)

// ---- aggiunte della 2.2: forme, spostare e ridimensionare (strumento Seleziona) ----
// punti di una forma tracciata trascinando da "a" a "b" (punti PDF), pressione costante
export function forma(tipo, a, b, passo = 2, pr = 0.5) {
  const [x0, y0] = a, [x1, y1] = b, out = [];
  const tratto = (p, q) => { const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / passo)); for (let i = out.length ? 1 : 0; i <= n; i++) out.push(p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n, pr); };
  if (tipo === 'rettangolo') { tratto([x0, y0], [x1, y0]); tratto([x1, y0], [x1, y1]); tratto([x1, y1], [x0, y1]); tratto([x0, y1], [x0, y0]); }
  else if (tipo === 'ellisse') {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = Math.abs(x1 - x0) / 2, ry = Math.abs(y1 - y0) / 2;
    const n = Math.max(24, Math.ceil(Math.PI * (rx + ry) / passo));
    for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2; out.push(cx + rx * Math.cos(t), cy + ry * Math.sin(t), pr); }
  } else if (tipo === 'freccia') {
    tratto([x0, y0], [x1, y1]);
    const ang = Math.atan2(y1 - y0, x1 - x0), l = Math.min(14, Math.max(6, Math.hypot(x1 - x0, y1 - y0) * 0.3));
    const p1 = [x1 - l * Math.cos(ang - 0.45), y1 - l * Math.sin(ang - 0.45)], p2 = [x1 - l * Math.cos(ang + 0.45), y1 - l * Math.sin(ang + 0.45)];
    tratto([x1, y1], p1); tratto(p1, [x1, y1]); tratto([x1, y1], p2);
  } else tratto([x0, y0], [x1, y1]);
  return arrotonda(new Float32Array(out));
}
// copia del segno spostata di (dx, dy), ridimensionata di k e ruotata di r (radianti, antiorario) attorno ad (ax, ay);
// spessore, corpo e larghezza del testo seguono la scala. Immagini e testi ruotano attorno al proprio centro (campo rot).
export function trasforma(s, { dx = 0, dy = 0, k = 1, r = 0, ax = 0, ay = 0 } = {}) {
  const co = Math.cos(r) * k, si = Math.sin(r) * k, q = v => Math.round(v * 100) / 100;
  const P = (x, y) => [ax + (x - ax) * co - (y - ay) * si + dx, ay + (x - ax) * si + (y - ay) * co + dy];
  const o = pulito(s);
  if (s.punti) { const p = new Float32Array(s.punti.length); for (let i = 0; i < p.length; i += 3) { const [x, y] = P(s.punti[i], s.punti[i + 1]); p[i] = q(x); p[i + 1] = q(y); p[i + 2] = s.punti[i + 2]; } o.punti = p; }
  if (s.spessore) o.spessore = q(s.spessore * k);
  if (s.rett) {
    const [a, b, c, d] = s.rett, [cx, cy] = P((a + c) / 2, (b + d) / 2), w = (c - a) * k / 2, h = (d - b) * k / 2;
    o.rett = [q(cx - w), q(cy - h), q(cx + w), q(cy + h)];
    const rot = ((s.rot || 0) + r) % (2 * Math.PI);
    if (Math.abs(rot) > 0.001) o.rot = Math.round(rot * 10000) / 10000; else delete o.rot;
  }
  if (s.corpo) o.corpo = Math.round(s.corpo * k * 10) / 10;
  if (s.largh) o.largh = q(s.largh * k);
  if (s.riquadri) o.riquadri = s.riquadri.map(([a, b, c, d]) => { const [x0, y0] = P(a, b), [x1, y1] = P(c, d); return [q(Math.min(x0, x1)), q(Math.min(y0, y1)), q(Math.max(x0, x1)), q(Math.max(y0, y1))]; });
  return o;
}
// i quattro angoli del riquadro di un'immagine o di un testo, ruotato di s.rot attorno al centro
export function angoliDi(s) {
  const [a, b, c, d] = s.rett, cx = (a + c) / 2, cy = (b + d) / 2, co = Math.cos(s.rot || 0), si = Math.sin(s.rot || 0);
  return [[a, b], [c, b], [c, d], [a, d]].map(([x, y]) => [cx + (x - cx) * co - (y - cy) * si, cy + (x - cx) * si + (y - cy) * co]);
}
export function rettDiTutti(lista) {   // rettangolo che contiene più segni
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of lista) { const r = rettDi(s); x0 = Math.min(x0, r[0]); y0 = Math.min(y0, r[1]); x1 = Math.max(x1, r[2]); y1 = Math.max(y1, r[3]); }
  return [x0, y0, x1, y1];
}
export function intersecano(a, b) { return a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1]; }

// ---- aggiunte della 2.5: forme a mano riconosciute ----
// punti [x, y, p, ...] di un tratto a mano -> { tipo: 'ellisse' | 'rettangolo', a, b } con gli angoli del riquadro, oppure null.
// Il tratto deve essere chiuso (fine vicina all'inizio) e stare vicino al contorno della forma scelta.
export function riconosci(punti, tolleranza = 0.09) {
  const n = punti.length / 3; if (n < 8) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, lung = 0;
  for (let i = 0; i < n; i++) {
    const x = punti[3 * i], y = punti[3 * i + 1];
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    if (i) lung += Math.hypot(x - punti[3 * i - 3], y - punti[3 * i - 2]);
  }
  const w = x1 - x0, h = y1 - y0, med = (w + h) / 2;
  if (Math.min(w, h) < 4 || Math.min(w, h) < 0.15 * Math.max(w, h)) return null;
  if (Math.hypot(punti[0] - punti[3 * n - 3], punti[1] - punti[3 * n - 2]) > 0.25 * Math.max(w, h)) return null;   // non chiuso
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = w / 2, ry = h / 2;
  let errE = 0, errR = 0;
  for (let i = 0; i < n; i++) {
    const x = punti[3 * i], y = punti[3 * i + 1], dx = x - cx, dy = y - cy, d = Math.hypot(dx / rx, dy / ry) || 1;
    errE += Math.abs(1 - 1 / d) * Math.hypot(dx, dy);
    errR += Math.min(Math.abs(x - x0), Math.abs(x - x1), Math.abs(y - y0), Math.abs(y - y1));
  }
  errE /= n * med; errR /= n * med;
  const perimetroE = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry))), perimetroR = 2 * (w + h);
  const tipo = errE <= errR ? 'ellisse' : 'rettangolo', err = Math.min(errE, errR), per = tipo === 'ellisse' ? perimetroE : perimetroR;
  if (err > tolleranza || lung < 0.8 * per || lung > 1.6 * per) return null;
  return { tipo, a: [x0, y0], b: [x1, y1] };
}

// ---- aggiunte della 2.6: gomma puntuale ----
// toglie dal segno solo la parte coperta dalla gomma, un cerchio di "raggio" che va da (ax, ay) a (bx, by) in punti PDF.
// Torna null se la gomma non lo tocca (o se il segno non si taglia: testi e immagini), altrimenti l'elenco dei pezzi che
// restano, senza id (anche vuoto). I tagli cadono sul bordo della gomma anche fra due punti lontani.
export function ritaglia(s, ax, ay, bx, by, raggio) {
  if (s.eliminato || !(s.punti || s.riquadri)) return null;
  const q = v => Math.round(v * 100) / 100, copia = campi => { const o = { ...pulito(s), ...campi }; for (const k of ['id', 'doc', 'chiave', 'modificato', 'eliminato', 'forma']) delete o[k]; return o; };
  if (s.riquadri) {   // evidenziazione del testo: si accorcia o si divide in orizzontale
    const x0 = Math.min(ax, bx) - raggio, x1 = Math.max(ax, bx) + raggio, y0 = Math.min(ay, by) - raggio, y1 = Math.max(ay, by) + raggio, out = []; let toccato = false;
    for (const r of s.riquadri) {
      if (r[2] <= x0 || r[0] >= x1 || r[3] <= y0 || r[1] >= y1) { out.push(r); continue; }
      toccato = true;
      if (x0 - r[0] > 1) out.push([r[0], r[1], q(x0), r[3]]);
      if (r[2] - x1 > 1) out.push([q(x1), r[1], r[2], r[3]]);
    }
    return toccato ? (out.length ? [copia({ riquadri: out })] : []) : null;
  }
  const r = raggio + (s.spessore || 0) / 2, p = s.punti, n = p.length / 3, [mx0, my0, mx1, my1] = rettDi(s);
  if (Math.max(ax, bx) + raggio < mx0 || Math.min(ax, bx) - raggio > mx1 || Math.max(ay, by) + raggio < my0 || Math.min(ay, by) - raggio > my1) return null;
  const dentro = (x, y) => distanzaSegmento(x, y, ax, ay, bx, by) < r;
  const pezzi = []; let pezzo = [], era = dentro(p[0], p[1]), toccato = era;
  const chiudi = () => { if (pezzo.length) pezzi.push(pezzo); pezzo = []; };
  if (!era) pezzo.push(p[0], p[1], p[2]);
  for (let i = 1; i < n; i++) {
    const [x0, y0, p0, x1, y1, p1] = p.subarray(3 * i - 3, 3 * i + 3), l = Math.hypot(x1 - x0, y1 - y0);
    const P = t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, p0 + (p1 - p0) * t];
    const passi = distanzaSegmento((x0 + x1) / 2, (y0 + y1) / 2, ax, ay, bx, by) > r + l / 2 ? 1 : Math.max(1, Math.ceil(l / (r / 4)));
    for (let k = 1; k <= passi; k++) {
      const ora = dentro(...P(k / passi));
      if (ora !== era) {   // il bordo della gomma sta fra questi due campioni: si cerca per bisezione
        let a = (k - 1) / passi, b = k / passi;
        for (let j = 0; j < 7; j++) { const m = (a + b) / 2; if (dentro(...P(m)) === era) a = m; else b = m; }
        pezzo.push(...P(era ? b : a)); if (ora) chiudi();
        toccato = true; era = ora;
      }
    }
    if (!era) pezzo.push(x1, y1, p1);
  }
  chiudi();
  if (!toccato) return null;
  const lungo = a => { let l = 0; for (let i = 3; i < a.length; i += 3) l += Math.hypot(a[i] - a[i - 3], a[i + 1] - a[i - 2]); return l; };
  return pezzi.filter(a => a.length >= 6 && lungo(a) > 0.8).map(a => copia({ punti: arrotonda(new Float32Array(a)) }));
}
