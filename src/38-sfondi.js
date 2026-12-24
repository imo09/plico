// Sfondi e modelli dei fogli (2.3), puro: niente DOM, niente archivio.
// Uno sfondo è un oggetto "spec"; lo stesso spec diventa il disegno nel PDF (flusso) e l'anteprima sullo schermo (disegna).
// spec: { motivo, passo (mm), colore, spessore (punti), carta, margine, testata (mm), data, colonne, cornell, caselle, agenda, titolo }
// 2.6, linee spostate o cambiate nell'editor: margineX (mm); cornellX, cornellY, oreX (parte del foglio, false = tolta); colonneX (elenco);
// stili: { [id della linea]: { colore, spessore, tratto } }; liberi: elementi aggiunti, con le misure come parte del foglio:
// { id, t: 'o' | 'v', p, a, b } linee, { id, t: 'riquadro', x, y, w, h }, { id, t: 'testo', x, y, corpo, testo }, più colore, spessore, tratto
import { t } from './22-lingua.js';
export const MM = 72 / 25.4;
export const FORMATI = { A4: [595.28, 841.89], A4o: [841.89, 595.28], A5: [419.53, 595.28], A5o: [595.28, 419.53], A3: [841.89, 1190.55], A3o: [1190.55, 841.89],
  Letter: [612, 792], Lettero: [792, 612], Quadrato: [595.28, 595.28] };
export const NOMI_FORMATI = [['A4', 'A4 verticale'], ['A4o', 'A4 orizzontale'], ['A5', 'A5'], ['Letter', 'Lettera'], ['Quadrato', 'Quadrato']];
// 2.4: A3, orientamento per ogni formato e misure personalizzate, scritte come "mm:210x297" (larghezza x altezza in millimetri)
export const TAGLIE = [['A5', 'A5'], ['A4', 'A4'], ['A3', 'A3'], ['Letter', 'Lettera'], ['Quadrato', 'Quadrato'], ['mm', 'Personalizzato']];
export const MISURA_MIN = 50;
export const MISURA_MAX = 1000;
export function formatoPersonale(w, h) { return 'mm:' + Math.round(w) + 'x' + Math.round(h); }
export function leggiFormato(f) {   // -> { taglia, verso, w, h } con w e h in millimetri
  const m = /^mm:(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)$/.exec(String(f || ''));
  if (m) { const w = +m[1], h = +m[2]; return { taglia: 'mm', verso: w > h ? 'o' : 'v', w, h }; }
  const k = FORMATI[f] ? f : 'A4', o = k.endsWith('o') && k !== 'Quadrato', base = o ? k.slice(0, -1) : k, [pw, ph] = FORMATI[k];
  return { taglia: base, verso: o ? 'o' : 'v', w: pw / MM, h: ph / MM };
}
export function componiFormato(taglia, verso, w, h) {
  if (taglia === 'mm') return formatoPersonale(w, h);
  if (taglia === 'Quadrato') return 'Quadrato';
  return verso === 'o' ? taglia + 'o' : taglia;
}
export function misuraFormato(f) {   // in punti PDF
  const m = /^mm:(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)$/.exec(String(f || ''));
  if (m) { const w = Math.min(MISURA_MAX, Math.max(MISURA_MIN, +m[1])), h = Math.min(MISURA_MAX, Math.max(MISURA_MIN, +m[2])); return [Math.round(w * MM * 100) / 100, Math.round(h * MM * 100) / 100]; }
  return FORMATI[f] || FORMATI.A4;
}
export function nomeFormato(f) {
  const x = leggiFormato(f);
  if (x.taglia === 'mm') return t(String(Math.round(x.w)) + ' x ' + Math.round(x.h) + ' mm');
  if (x.taglia === 'Quadrato') return t('Quadrato');
  return t(x.taglia === 'Letter' ? 'Lettera' : x.taglia) + ' ' + t(x.verso === 'o' ? 'orizzontale' : 'verticale');
}
export const MOTIVI = [['bianco', 'Vuoto'], ['puntini', 'Puntini'], ['righe', 'Righe'], ['quadretti', 'Quadretti'], ['isometrico', 'Isometrico'], ['pentagramma', 'Pentagramma']];
export const COLORI_SFONDO = [['#C9D1D3', 'Grigio'], ['#A9C4DE', 'Azzurro'], ['#E3B5AE', 'Rosa'], ['#B8D8CB', 'Verde'], ['#E6CF9E', 'Sabbia'], ['#5F7280', 'Ardesia']];
export const CARTE = [['#FFFFFF', 'Bianca'], ['#FBF6EA', 'Avorio'], ['#F3F6F7', 'Perla'], ['#22303B', 'Lavagna']];

const BASE = { motivo: 'bianco', passo: 6, colore: '#C9D1D3', spessore: 0.5, carta: '#FFFFFF', margine: false, testata: 0, data: false, colonne: 1, cornell: false, caselle: false, agenda: null, titolo: '' };
export const MODELLI = [
  { id: 'vuoto', nome: 'Vuoto', motivo: 'bianco' },
  { id: 'puntini', nome: 'Puntini', motivo: 'puntini', passo: 5 },
  { id: 'righe', nome: 'Righe', motivo: 'righe', passo: 8, margine: true, testata: 18 },
  { id: 'quadretti', nome: 'Quadretti', motivo: 'quadretti', passo: 5 },
  { id: 'isometrico', nome: 'Isometrico', motivo: 'isometrico', passo: 6 },
  { id: 'pentagramma', nome: 'Pentagramma', motivo: 'pentagramma', passo: 2 },
  { id: 'cornell', nome: 'Appunti Cornell', motivo: 'righe', passo: 8, cornell: true, testata: 22, data: true, titolo: 'Topic' },
  { id: 'colonne', nome: 'Due colonne', motivo: 'righe', passo: 7, colonne: 2, testata: 18, data: true },
  { id: 'attivita', nome: 'Lista attività', motivo: 'righe', passo: 9, caselle: true, testata: 22, data: true, titolo: 'To do' },
  { id: 'riunione', nome: 'Riunione', motivo: 'righe', passo: 8, testata: 34, data: true, titolo: 'Meeting', agenda: 'riunione' },
  { id: 'giorno', nome: 'Planner giornaliero', motivo: 'righe', passo: 8, testata: 22, data: true, agenda: 'giorno' },
  { id: 'settimana', nome: 'Planner settimanale', motivo: 'bianco', testata: 18, agenda: 'settimana' }
];
export const sfondoDi = m => ({ ...BASE, ...(typeof m === 'string' ? (VECCHI[m] || MODELLI.find(x => x.id === m) || {}) : m || {}) });
const VECCHI = { bianco: { motivo: 'bianco' }, righe: { motivo: 'righe', passo: 8.47 }, quadretti: { motivo: 'quadretti', passo: 5 } };   // stili della 2.2
export function nomeSfondo(s) {
  const p = sfondoDi(s), m = MODELLI.find(x => x.id === p.modello) || MODELLI.find(x => x.id === p.id);
  if (p.nome) return p.nome;
  if (m) return m.nome;
  return (MOTIVI.find(x => x[0] === p.motivo) || MOTIVI[0])[1];
}
const n2 = v => (Math.round(v * 100) / 100).toString();
const rgbPdf = h => { const c = /^#?([0-9a-f]{6})$/i.exec(h || '') ? h.replace('#', '') : 'C9D1D3'; return [0, 2, 4].map(i => n2(parseInt(c.slice(i, i + 2), 16) / 255)).join(' '); };
// carta scura (lavagna): linee chiare
const scura = h => { const c = (h || '#FFFFFF').replace('#', ''); const [r, g, b] = [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16)); return 0.299 * r + 0.587 * g + 0.114 * b < 110; };
// 2.5: le scritte stampate sui fogli sono solo in inglese, in qualsiasi lingua dell'app (i titoli italiani dei modelli personali passano in inglese)
export const GIORNI = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Notes'];
const TITOLI_VECCHI = { Argomento: 'Topic', 'Da fare': 'To do', Riunione: 'Meeting' };

// ---------- 2.6: linee di separazione ed elementi liberi del foglio ----------
export const TRATTI = [['pieno', 'Continua'], ['tratteggio', 'Tratteggiata'], ['punti', 'Puntini']];
const bordoDi = L => 14 * MM * Math.min(1, L / 595.28 + 0.15) * 0.6;   // margine del disegno sul foglio
const NOMI_LINEE = { testata: 'Linea della testata', margine: 'Margine', cornellX: 'Colonna Cornell', cornellY: 'Riga del riassunto', oreX: 'Colonna delle ore' };
// tutto ciò che nell'editor si seleziona, in punti, dal basso verso l'alto: { id, t, nome, libero, x0, y0, x1, y1, colore, spessore, tratto, testo, corpo }
export function elementiDi(spec, L, A) {
  const s = sfondoDi(spec), sp = Math.max(0.1, +s.spessore || 0.5), m = bordoDi(L), top = s.testata > 0 ? s.testata * MM : 0, out = [];
  const forte = scura(s.carta) ? '#8FA3B3' : '#8A9AA6', rosa = scura(s.carta) ? '#C97F75' : '#E0A39A';
  const metti = (id, x0, y0, x1, y1, spessore, colore = forte) => out.push({ id, t: x0 === x1 ? 'v' : 'o', nome: NOMI_LINEE[id] || 'Separatore di colonna', libero: false, x0, y0, x1, y1, colore, spessore, tratto: 'pieno', ...(s.stili?.[id] || {}) });
  if (top) metti('testata', m, top, L - m, top, sp * 1.6);
  if (s.cornell) {
    const y = s.cornellY === false ? A : A * (s.cornellY ?? 0.79), x = L * (s.cornellX || 0.3);
    if (s.cornellX !== false) metti('cornellX', x, top, x, y, sp * 1.6);
    if (s.cornellY !== false) metti('cornellY', 0, y, L, y, sp * 1.6);
  }
  colonneDi(s, L).forEach((x, i) => metti('colonna' + i, x, top + 4, x, A - m, sp * 1.4));
  if (s.agenda === 'giorno' && s.oreX !== false) { const x = s.oreX ? L * s.oreX : m + 38; metti('oreX', x, top, x, A - 10, sp * 1.4); }
  if (s.margine && s.agenda !== 'settimana') { const x = margineDi(s, L); metti('margine', x, 0, x, A, sp * 1.3, rosa); }
  for (const e of s.liberi || []) {
    const g = e.t === 'o' ? [e.a * L, e.p * A, e.b * L, e.p * A] : e.t === 'v' ? [e.p * L, e.a * A, e.p * L, e.b * A] : e.t === 'riquadro' ? [e.x * L, e.y * A, (e.x + e.w) * L, (e.y + e.h) * A]
      : [e.x * L, e.y * A - e.corpo, e.x * L + Math.max(12, String(e.testo).length * e.corpo * 0.52), e.y * A + e.corpo * 0.25];
    out.push({ colore: forte, spessore: sp * 1.6, tratto: 'pieno', ...e, nome: { o: 'Linea orizzontale', v: 'Linea verticale', riquadro: 'Riquadro', testo: 'Scritta' }[e.t], libero: true, x0: g[0], y0: g[1], x1: g[2], y1: g[3] });
  }
  return out;
}
const margineDi = (s, L) => (s.margineX ? s.margineX * MM : bordoDi(L) / 0.6 + 6);
function colonneDi(s, L) {   // posizione dei separatori fra le colonne
  const n = Math.min(4, s.colonne | 0); if (n < 2) return [];
  if (s.colonneX?.length === n - 1) return s.colonneX.map(f => f * L);
  const m = bordoDi(L), w = (L - 2 * m - (n - 1) * 8) / n;
  return Array.from({ length: n - 1 }, (_, i) => m + (i + 1) * (w + 8) - 4);
}
const tra = (v, a, b) => Math.min(Math.max(a, b), Math.max(a, v)), q4 = v => Math.round(v * 1e5) / 1e5;
const conLibero = (s, id, f) => ({ ...s, liberi: s.liberi.map(e => (e.id === id ? { ...e, ...f(e) } : e)) });
// sposta un elemento con l'angolo in alto a sinistra (o la linea) in (x, y), in punti; torna uno spec nuovo
export function spostaElemento(spec, id, x, y, L, A) {
  const s = sfondoDi(spec), e = elementiDi(s, L, A).find(v => v.id === id); if (!e) return s;
  if (e.libero) return conLibero(s, id, o => (o.t === 'o' ? { p: q4(tra(y, 0, A) / A) } : o.t === 'v' ? { p: q4(tra(x, 0, L) / L) }
    : { x: q4(tra(x, 0, L - Math.min(L, e.x1 - e.x0)) / L), y: q4((tra(y, 0, A - (e.y1 - e.y0)) + (o.t === 'testo' ? o.corpo : 0)) / A) }));
  if (id === 'testata') return { ...s, testata: Math.round(tra(y, 6 * MM, A * 0.6) / MM * 100) / 100 };
  if (id === 'margine') return { ...s, margineX: Math.round(tra(x, 4 * MM, L * 0.7) / MM * 100) / 100 };
  if (id === 'cornellX') return { ...s, cornellX: q4(tra(x, L * 0.08, L * 0.85) / L) };
  if (id === 'cornellY') return { ...s, cornellY: q4(tra(y, s.testata * MM + 40, A - 24) / A) };
  if (id === 'oreX') return { ...s, oreX: q4(tra(x, bordoDi(L) + 26, L * 0.7) / L) };
  const i = +id.slice(7), c = colonneDi(s, L), m = bordoDi(L);
  c[i] = tra(x, (i ? c[i - 1] : m) + 20, (i < c.length - 1 ? c[i + 1] : L - m) - 20);
  return { ...s, colonneX: c.map(v => q4(v / L)) };
}
// estremi di una linea libera (capo 'a' o 'b') o angolo in basso a destra di un riquadro
export function allungaElemento(spec, id, capo, x, y, L, A) {
  return conLibero(sfondoDi(spec), id, o => {
    if (o.t === 'riquadro') return { w: q4(Math.max(0.02, tra(x, 0, L) / L - o.x)), h: q4(Math.max(0.01, tra(y, 0, A) / A - o.y)) };
    const v = q4(o.t === 'o' ? tra(x, 0, L) / L : tra(y, 0, A) / A);
    return capo === 'a' ? { a: Math.min(v, o.b - 0.03) } : { b: Math.max(v, o.a + 0.03) };
  });
}
export function cambiaElemento(spec, id, campi) {   // colore, spessore, tratto; per le scritte anche testo e corpo
  const s = sfondoDi(spec);
  return s.liberi?.some(e => e.id === id) ? conLibero(s, id, () => campi) : { ...s, stili: { ...s.stili, [id]: { ...s.stili?.[id], ...campi } } };
}
export function aggiungiElemento(spec, e) {   // -> [spec nuovo, id]
  const s = sfondoDi(spec), id = 'e' + (1 + Math.max(0, ...(s.liberi || []).map(x => +x.id.slice(1) || 0)));
  return [{ ...s, liberi: [...(s.liberi || []), { ...e, id }] }, id];
}
export function eliminaElemento(spec, id, L, A) {
  const s = sfondoDi(spec), stili = { ...s.stili }; delete stili[id];
  if (s.liberi?.some(e => e.id === id)) return { ...s, liberi: s.liberi.filter(e => e.id !== id) };
  const o = { ...s, stili };
  if (id === 'testata') return { ...o, testata: 0 };
  if (id === 'margine') return { ...o, margine: false, margineX: null };
  if (id === 'oreX') return { ...o, oreX: false };
  if (id === 'cornellX' || id === 'cornellY') return s[id === 'cornellX' ? 'cornellY' : 'cornellX'] === false ? { ...o, cornell: false, cornellX: null, cornellY: null } : { ...o, [id]: false };
  const i = +id.slice(7), c = colonneDi(s, L).filter((_, k) => k !== i);
  for (let k = i; k < 3; k++) { delete stili['colonna' + k]; if (s.stili?.['colonna' + (k + 1)]) stili['colonna' + k] = s.stili['colonna' + (k + 1)]; }
  return { ...o, colonne: c.length + 1, colonneX: c.length ? c.map(v => q4(v / L)) : null };
}

// forme del foglio in punti, origine in alto a sinistra: { linee: [x0,y0,x1,y1,larg,colore,tratto], punti: [x,y,r,colore], rett: [x,y,w,h,larg,colore,tratto], testi: [x,y,corpo,testo,colore] }
export function forme(spec, L, A) {
  const s = sfondoDi(spec), linee = [], punti = [], rett = [], testi = [];
  const col = s.colore, sp = Math.max(0.1, +s.spessore || 0.5), passo = Math.max(1.5, +s.passo || 6) * MM;
  const forte = scura(s.carta) ? '#8FA3B3' : '#8A9AA6', bordo = bordoDi(L) / 0.6, top = s.testata > 0 ? s.testata * MM : 0;
  const elementi = elementiDi(s, L, A);
  for (const e of elementi) {
    if (e.t === 'testo') testi.push([e.x0, e.y0 + e.corpo, e.corpo, e.testo, e.colore]);
    else if (e.t === 'riquadro') rett.push([e.x0, e.y0, e.x1 - e.x0, e.y1 - e.y0, e.spessore, e.colore, e.tratto]);
    else linee.push([e.x0, e.y0, e.x1, e.y1, e.spessore, e.colore, e.tratto]);
  }
  const dove = id => elementi.find(e => e.id === id);
  // testata: titolo e data
  if (top) {
    if (s.titolo) testi.push([bordo * 0.6, top - 6, 9, TITOLI_VECCHI[s.titolo] || s.titolo, forte]);
    if (s.data) { const x = L - bordo * 0.6 - 120; testi.push([x, top - 6, 9, 'Date', forte]); linee.push([x + 26, top - 5, L - bordo * 0.6, top - 5, sp, col]); }
  }
  const y0 = top ? top + passo * 0.8 : passo, fondo = A - (s.motivo === 'pentagramma' ? 30 : 0);
  // aree del foglio: colonne e Cornell
  let aree = [[0, L]];
  const xC = dove('cornellX')?.x0 ?? null, yC = dove('cornellY')?.y0 ?? A;
  if (s.cornell) {
    if (xC !== null) testi.push([10, top + 14, 8, 'Keywords', forte]);
    if (yC < A) testi.push([10, yC + 14, 8, 'Summary', forte]);
  }
  const sep = colonneDi(s, L);
  if (sep.length) aree = [bordo * 0.6 - 4, ...sep].map((a, i) => [a + 4, (sep[i] ?? L - bordo * 0.6 + 4) - 4]);
  const agenda = s.agenda;
  if (agenda === 'settimana') {
    const m = bordo * 0.6, a = top + 8, cols = L > A ? 4 : 2, righe = 8 / cols, w = (L - 2 * m) / cols, h = (A - a - m) / righe;
    GIORNI.forEach((g, i) => {
      const x = m + (i % cols) * w, y = a + Math.floor(i / cols) * h;
      rett.push([x + 3, y + 3, w - 6, h - 6, sp * 1.2, forte]); testi.push([x + 10, y + 18, 10, g, forte]);
      for (let r = y + 30; r < y + h - 10; r += 7 * MM) linee.push([x + 10, r, x + w - 10, r, sp, col]);
    });
    testi.push([m, top - 6, 9, 'Week of', forte]); linee.push([m + 62, top - 5, m + 200, top - 5, sp, col]);
    return { carta: s.carta, linee, punti, rett, testi };
  }
  if (agenda === 'giorno') {
    let ora = 7;
    for (let y = y0; y < A - 12 && ora <= 22; y += passo * 2) { testi.push([bordo * 0.6, y - 3, 8, String(ora).padStart(2, '0') + ':00', forte]); ora++; }
  }
  if (agenda === 'riunione') {
    const m = bordo * 0.6;
    testi.push([m, 26, 8, 'Participants', forte]); linee.push([m + 58, 27, L - m, 27, sp, col]);
  }
  const xIni = s.margine ? margineDi(s, L) + 8 : 0;
  const inArea = (fx) => aree.map(([a, b]) => [Math.max(a, fx(a)), b]);
  if (s.motivo === 'righe') {
    for (let y = y0; y < A - 6; y += passo) for (const [a, b] of inArea(a => (aree.length === 1 ? Math.max(a, xIni) : a))) {
      if (s.cornell && y > yC - 2 && y < yC + 2) continue;
      const xa = s.cornell ? (y < yC && xC !== null ? xC + 6 : 10) : a + (aree.length === 1 && !s.margine ? bordo * 0.6 : 0), xb = b - (aree.length === 1 ? bordo * 0.6 : 0);
      linee.push([xa, y, xb, y, sp, col]);
      if (s.caselle && aree.length === 1) rett.push([xa + 2, y - Math.min(10, passo * 0.7) - 2, Math.min(10, passo * 0.7), Math.min(10, passo * 0.7), sp * 1.2, forte]);
    }
  } else if (s.motivo === 'quadretti') {
    for (let x = passo; x < L - 0.5; x += passo) linee.push([x, top, x, A, sp, col]);
    for (let y = top ? top + passo : passo; y < A - 0.5; y += passo) linee.push([0, y, L, y, sp, col]);
  } else if (s.motivo === 'puntini') {
    const r = Math.max(0.35, sp * 1.1);
    for (let y = top ? top + passo : passo; y < A - passo * 0.4; y += passo) for (let x = passo; x < L - passo * 0.4; x += passo) punti.push([x, y, r, col]);
  } else if (s.motivo === 'isometrico') {
    const r = Math.max(0.35, sp * 1.1), h = passo * Math.sqrt(3) / 2;
    let i = 0;
    for (let y = top ? top + h : h; y < A - h * 0.4; y += h, i++) for (let x = (i % 2 ? passo / 2 : 0) + passo / 2; x < L - passo * 0.3; x += passo) punti.push([x, y, r, col]);
  } else if (s.motivo === 'pentagramma') {
    const linea = Math.max(1.4, +s.passo || 2) * MM, gruppo = linea * 4, salto = gruppo + linea * 6, m = bordo * 0.6;
    for (let y = (top || 0) + 40; y + gruppo < fondo; y += salto) for (let k = 0; k < 5; k++) linee.push([m, y + k * linea, L - m, y + k * linea, sp, col]);
  }
  return { carta: s.carta, linee, punti, rett, testi };
}

// testo per i PDF: solo caratteri WinAnsi (font standard), con le parentesi protette
export function testoPdf(t) {
  let o = '';
  for (const ch of String(t)) {
    const c = ch.codePointAt(0);
    const w = c < 128 || (c >= 160 && c <= 255) ? c : (WIN[c] || (ch.normalize('NFD')[0].charCodeAt(0) < 128 ? ch.normalize('NFD').charCodeAt(0) : 63));
    const v = String.fromCharCode(w);
    o += v === '(' || v === ')' || v === '\\' ? '\\' + v : w < 32 || w > 126 ? '\\' + w.toString(8).padStart(3, '0') : v;
  }
  return o;
}
export const WIN = { 0x20ac: 128, 0x201a: 130, 0x192: 131, 0x201e: 132, 0x2026: 133, 0x2020: 134, 0x2021: 135, 0x2c6: 136, 0x2030: 137, 0x160: 138, 0x2039: 139, 0x152: 140, 0x17d: 142,
  0x2018: 145, 0x2019: 146, 0x201c: 147, 0x201d: 148, 0x2022: 149, 0x2013: 150, 0x2014: 151, 0x2dc: 152, 0x2122: 153, 0x161: 154, 0x203a: 155, 0x153: 156, 0x17e: 158, 0x178: 159 };

const trattini = (tr, w) => (tr === 'tratteggio' ? [6, 4 + w] : tr === 'punti' ? [0.01, 2 + w * 1.6] : []);   // estremi tondi: 0,01 è un punto
// flusso di contenuto del PDF per lo sfondo (font /F1 = Helvetica, se ci sono testi)
export function flusso(spec, L, A) {
  const f = forme(spec, L, A), Y = y => n2(A - y);
  let c = '';
  if (f.carta && f.carta.toUpperCase() !== '#FFFFFF') c += `${rgbPdf(f.carta)} rg 0 0 ${n2(L)} ${n2(A)} re f\n`;
  const gruppi = new Map();
  for (const l of f.linee) { const k = l[5] + '|' + l[4] + '|' + (l[6] || 'pieno'); if (!gruppi.has(k)) gruppi.set(k, []); gruppi.get(k).push(l); }
  for (const [k, lista] of gruppi) {
    const [col, w, tr] = k.split('|'), d = trattini(tr, +w);
    c += `${rgbPdf(col)} RG ${n2(+w)} w 1 J\n${d.length ? `[${d.map(n2).join(' ')}] 0 d\n` : ''}`;
    for (const [x0, y0, x1, y1] of lista) c += `${n2(x0)} ${Y(y0)} m ${n2(x1)} ${Y(y1)} l\n`;
    c += d.length ? 'S\n[] 0 d\n' : 'S\n';
  }
  for (const [x, y, w, h, lw, col, tr] of f.rett) { const d = trattini(tr, lw); c += `${rgbPdf(col)} RG ${n2(lw)} w ${d.length ? `[${d.map(n2).join(' ')}] 0 d ` : ''}${n2(x)} ${Y(y + h)} ${n2(w)} ${n2(h)} re S${d.length ? ' [] 0 d' : ''}\n`; }
  if (f.punti.length) {
    const perColore = new Map(); for (const p of f.punti) { if (!perColore.has(p[3])) perColore.set(p[3], []); perColore.get(p[3]).push(p); }
    for (const [col, lista] of perColore) { c += `${rgbPdf(col)} RG ${n2(lista[0][2] * 2)} w 1 J\n`; for (const [x, y] of lista) c += `${n2(x)} ${Y(y)} m ${n2(x)} ${Y(y)} l\n`; c += 'S\n'; }
  }
  for (const [x, y, corpo, tx, col] of f.testi) c += `BT ${rgbPdf(col)} rg /F1 ${n2(corpo)} Tf ${n2(x)} ${Y(y)} Td (${testoPdf(tx)}) Tj ET\n`;
  return { flusso: c, testi: f.testi.length > 0 };
}

// anteprima su una tela: k = px per punto
export function disegna(ctx, spec, L, A, k = 1) {
  const f = forme(spec, L, A);
  ctx.save(); ctx.scale(k, k);
  ctx.fillStyle = f.carta || '#FFFFFF'; ctx.fillRect(0, 0, L, A);
  ctx.lineCap = 'round';
  for (const [x0, y0, x1, y1, w, col, tr] of f.linee) { ctx.strokeStyle = col; ctx.setLineDash(trattini(tr, w)); ctx.lineWidth = Math.max(w, 0.6 / k); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
  for (const [x, y, w, h, lw, col, tr] of f.rett) { ctx.strokeStyle = col; ctx.setLineDash(trattini(tr, lw)); ctx.lineWidth = Math.max(lw, 0.6 / k); ctx.strokeRect(x, y, w, h); }
  for (const [x, y, r, col] of f.punti) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, Math.max(r, 0.7 / k), 0, Math.PI * 2); ctx.fill(); }
  for (const [x, y, corpo, tx, col] of f.testi) { ctx.fillStyle = col; ctx.font = corpo + 'px Helvetica, Arial, sans-serif'; ctx.fillText(tx, x, y); }
  ctx.restore();
}
