// Scrittura: tele sopra le pagine, ingressi (penna, dito, mouse), strumenti, annulla, salvataggio dei segni.
// Testo, Seleziona, evidenziatore agganciato al testo, firma e immagini stanno in 66-strumenti.js e si registrano in EXTRA.
import { el, limita, stretta, rimanda, id as nuovoId, scarica, nomePulito, ascolta, numero } from './20-base.js';
import { icona, iconaColore, bottoneIcona, avviso, striscia, interruttore, segmenti, livelliAperti, menu } from './25-interfaccia.js';
import { insieme } from './30-archivio.js';
import { getStroke } from './35-freehand.js';
import { poligonoDi, toccaTratto, linea, arrotonda, pulito, forma, riconosci, ritaglia } from './36-segni.js';
import { disegnaSegni, fileDi } from './40-pdf.js';
import { L, salvaScheda, impostaL } from './50-libreria.js';
import { D, impostaStato, mostraSalvataggio, vistaPagina, toccoDoppio } from './60-documento.js';

export const COLORI_PENNA = [['#0E1D2A', 'Inchiostro'], ['#2E5E9E', 'Blu'], ['#B4544A', 'Ruggine'], ['#2F9184', 'Verderame'], ['#71879A', 'Acciaio'], ['#C99A4E', 'Ottone']];
export const COLORI_EVID = [['#F5DE8C', 'Giallo'], ['#BFE3CF', 'Verde'], ['#F3C4BE', 'Rosa'], ['#BFDCEB', 'Azzurro']];
export const SPESSORI = { penna: [1.2, 1.8, 2.6, 3.6, 4.8], evidenziatore: [8, 11, 14, 19, 24] };
export const CORPI = [8, 10, 12, 16, 24];
export const FORME = [['linea', 'Linea'], ['freccia', 'Freccia'], ['rettangolo', 'Rettangolo'], ['ellisse', 'Ellisse']];
export const NOMI = { penna: 'Penna', evidenziatore: 'Evidenziatore', gomma: 'Gomma', forma: 'Forme', testo: 'Testo', seleziona: 'Seleziona' };
const TASTI = { penna: 'P', evidenziatore: 'E', gomma: 'G', forma: 'F', testo: 'T', seleziona: 'S' };
const ICONE = { penna: 'penna', evidenziatore: 'evidenziatore', gomma: 'gomma', forma: 'forme', testo: 'testo', seleziona: 'seleziona' };
const SPIEGA = {
  penna: 'Il tratto segue la pressione della penna. Chiudi un cerchio o un rettangolo e tieni premuto: diventa regolare.',
  evidenziatore: 'Il colore resta sotto il testo. Se parti da una parola, segue il testo. Cerchi e rettangoli tenuti premuti diventano regolari.',
  gomma: 'Cancella ciò che tocca.',
  forma: 'Trascina per tracciare la forma.',
  testo: 'Tocca la pagina e scrivi su una riga, oppure trascina un riquadro: il testo va a capo dentro i suoi lati. Tocca un testo per correggerlo; trascina la maniglia per spostarlo.',
  seleziona: 'Tocca un segno o trascina un riquadro intorno ai segni. Poi spostali, ridimensionali dagli angoli, ruotali dalla maniglia in alto o con due dita, cambia colore, copiali o eliminali.'
};
// 2.6: la gomma toglie il segno intero (predefinito) oppure solo la parte su cui passa; raggio in pixel dello schermo
export const MISURE_GOMMA = [6, 12, 22];
const gommaPuntuale = () => L.imp.gomma === 'punto';
const raggioGomma = () => (MISURE_GOMMA.includes(L.imp.gommaMisura) ? L.imp.gommaMisura : 12);
export const nomeColore = h => [...COLORI_PENNA, ...COLORI_EVID].find(c => c[0] === h)?.[1] || h;
export const EXTRA = {};   // strumenti registrati da 66-strumenti.js: testo, seleziona, evidenziaTesto, inserisci

export const S = { volo: null, attivo: false, tele: new Map(), viva: null, cv: null, zona: null, barra: null, opzioni: null, tratto: null, puntatori: new Map(),
  ultimaPenna: -1e9, pennaGiu: false, fatti: [], rifatti: [], daSalvare: new Map(), gesto: null, mano: null, inerzia: 0, errore: null, tastoSospeso: false, tastoMenu: false, gommaAlternata: false };

// ---------- impostazioni degli strumenti ----------
export const strumento = () => L.imp.strumento || 'penna';
export const chiaveColore = (st = strumento()) => (st === 'evidenziatore' ? 'evidenziatore' : st === 'testo' ? 'testo' : 'penna');
export const colori = () => ({ penna: '#2E5E9E', evidenziatore: '#F5DE8C', testo: '#0E1D2A', ...(L.imp.colori || {}) });
const recenti = () => ({ penna: ['#2E5E9E', '#B4544A', '#0E1D2A'], evidenziatore: ['#F5DE8C', '#BFE3CF', '#F3C4BE'], testo: ['#0E1D2A', '#2E5E9E', '#B4544A'], ...(L.imp.coloriRecenti || {}) });
export const spessori = () => ({ penna: 1.8, evidenziatore: 14, ...(L.imp.spessori || {}) });
export const corpo = () => L.imp.corpo || 12;
export async function scegliStrumento(n) {
  if (strumento() !== n) EXTRA[strumento()]?.lascia?.();
  S.anima = { nome: ICONE[n], da: performance.now() };
  await impostaL('strumento', n); disegnaBarra(); if (S.opzioni) chiudiOpzioni();
}
export async function scegliColore(hex) {
  if (strumento() === 'gomma') await impostaL('strumento', 'penna');
  if (EXTRA[strumento()]?.colore?.(hex)) { disegnaBarra(); chiudiOpzioni(); return; }
  const k = chiaveColore(), c = colori(), r = recenti();
  c[k] = hex; r[k] = [hex, ...(r[k] || []).filter(x => x !== hex)].slice(0, 3);
  await impostaL('colori', c); await impostaL('coloriRecenti', r);
  EXTRA[strumento()]?.cambiato?.();
  disegnaBarra(); chiudiOpzioni();   // 2.4: la tavolozza sparisce appena scelto
}
async function scegliSpessore(v) { const k = chiaveColore(), s = spessori(); s[k === 'evidenziatore' ? 'evidenziatore' : 'penna'] = v; await impostaL('spessori', s); disegnaBarra(); chiudiOpzioni(); }

// ---------- tele (punti 135-137, 135b; revisione 3: solo le pagine in vista) ----------
// al massimo 3 pagine con le tele e 8 milioni di pixel per tela: sul tablet la memoria grafica resta sotto i 100 MB circa
// 2.4: fino a 6 pagine in vista (schermo intero, pagine rimpicciolite): con 3 le tele della quarta pagina visibile si
// liberavano e si ricreavano a ogni scorrimento, e i segni lampeggiavano. Su tablet e telefono 4 milioni di pixel per tela.
const MAX_PIXEL = matchMedia('(pointer: coarse)').matches ? 4194304 : 8388608, MAX_PAGINE = 6;
function crea(classe) { return el('canvas.tela.' + classe, { 'aria-hidden': 'true', style: { position: 'absolute', left: '0', top: '0', width: '100%', height: '100%', pointerEvents: 'none' } }); }
function libera(t) { for (const c of [t.penna, t.ev]) if (c) { c.width = c.height = 0; c.remove(); } }
const segniPagina = i => D.segni.filter(s => s.pagina === i && !s.eliminato);
export function pagineInVista() {   // indici (da 0) delle pagine visibili, le più vicine al centro per prime
  if (!D.v || !D.contenitore) return [];
  const c = D.contenitore.getBoundingClientRect(), centro = (c.top + c.bottom) / 2, n = D.doc?.numPages || 0, cur = (D.v.currentPageNumber || 1) - 1, out = [];
  for (let i = Math.max(0, cur - 3); i < Math.min(n, cur + 4); i++) {
    const r = vistaPagina(i)?.div?.getBoundingClientRect(); if (!r) continue;
    if (r.bottom > c.top && r.top < c.bottom && r.right > c.left && r.left < c.right) out.push([i, Math.abs((r.top + r.bottom) / 2 - centro)]);
  }
  return out.sort((a, b) => a[1] - b[1]).slice(0, MAX_PAGINE).map(x => x[0]);
}
export function telaDi(i, crea_ = true) {
  const pv = vistaPagina(i); if (!pv?.div) return null;
  const wrap = pv.div.querySelector('.canvasWrapper'); if (!wrap) return null;
  let t = S.tele.get(i);
  if (!t || t.penna.parentNode !== wrap) {
    if (t) libera(t);
    if (!crea_) { S.tele.delete(i); return null; }
    t = { penna: crea('tela-penna'), ev: null, w: 0, h: 0 }; wrap.append(t.penna); S.tele.set(i, t);
  }
  const vp = pv.viewport, k = Math.min(devicePixelRatio || 1, Math.sqrt(MAX_PIXEL / (vp.width * vp.height)));
  const w = Math.max(1, Math.floor(vp.width * k)), h = Math.max(1, Math.floor(vp.height * k));
  t.vp = vp;
  if (t.w !== w || t.h !== h) { t.w = w; t.h = h; t.penna.width = w; t.penna.height = h; if (t.ev) { t.ev.width = w; t.ev.height = h; } t.sporca = true; }
  return t;
}
function evDi(t) {
  if (!t.ev) { t.ev = crea('tela-ev'); t.ev.style.mixBlendMode = 'multiply'; t.ev.width = t.w; t.ev.height = t.h; t.penna.before(t.ev); }
  return t.ev;
}
export function ridisegnaPagina(i) {
  if (!S.tele.has(i) && !pagineInVista().includes(i)) return;   // pagina fuori vista: si disegnerà quando torna
  const t = telaDi(i); if (!t) return;
  const lista = segniPagina(i), conEv = lista.some(s => s.strumento === 'evidenziatore' || s.tipo === 'evidenzia');
  const cp = t.penna.getContext('2d'); cp.setTransform(1, 0, 0, 1, 0, 0); cp.clearRect(0, 0, t.w, t.h);
  disegnaSegni(cp, lista, t.vp, t.w / t.vp.width, t.h / t.vp.height, { evidenziatori: false });
  if (conEv || t.ev) {
    const ce = evDi(t).getContext('2d'); ce.setTransform(1, 0, 0, 1, 0, 0); ce.clearRect(0, 0, t.w, t.h);
    disegnaSegni(ce, lista, t.vp, t.w / t.vp.width, t.h / t.vp.height, { penne: false });
  }
  t.sporca = false;
}
function aggiungiSuPagina(s) {   // disegna un segno nuovo senza ridisegnare tutta la pagina
  const t = telaDi(s.pagina); if (!t) return;
  if (t.sporca || s.tipo !== 'tratto') { ridisegnaPagina(s.pagina); return; }
  const ev = s.strumento === 'evidenziatore';
  disegnaSegni((ev ? evDi(t) : t.penna).getContext('2d'), [s], t.vp, t.w / t.vp.width, t.h / t.vp.height, { evidenziatori: ev, penne: !ev });
}
export function aggiornaTele() {   // crea le tele delle pagine in vista, libera tutte le altre
  if (!D.aperto) return;
  const vista = new Set(pagineInVista());
  for (const [i, t] of S.tele) if (!vista.has(i) || !t.penna.isConnected) { libera(t); S.tele.delete(i); }
  for (const i of vista) { const prima = S.tele.get(i); const t = telaDi(i); if (t && (t !== prima || t.sporca)) ridisegnaPagina(i); }
  EXTRA.seleziona?.posiziona?.(); EXTRA.testo?.posiziona?.();
}
let rafTele = 0;
const aggiornaTeleDopo = () => { if (!rafTele) rafTele = requestAnimationFrame(() => { rafTele = 0; aggiornaTele(); }); };
ascolta('immagine:pronta', () => { for (const i of S.tele.keys()) ridisegnaPagina(i); });

// ---------- tela viva: il tratto in corso (punto 138; revisione 3: senza "desynchronized", che su Android può mostrare nero) ----------
function misuraViva() {
  if (!S.viva || !S.zona) return;
  const d = Math.min(2, devicePixelRatio || 1), w = S.zona.clientWidth, h = S.zona.clientHeight;
  S.viva.style.width = w + 'px'; S.viva.style.height = h + 'px';
  S.viva.width = Math.round(w * d); S.viva.height = Math.round(h * d); S.dViva = d;
}
export function pulisciViva() { if (S.cv) { S.cv.setTransform(1, 0, 0, 1, 0, 0); S.cv.clearRect(0, 0, S.viva.width, S.viva.height); } }
// prepara il contesto della tela viva per disegnare in punti PDF sulla pagina i (con ritaglio ai bordi della pagina)
export function contestoViva(wrap, vp) {
  const r = wrap.getBoundingClientRect(), z = S.zona.getBoundingClientRect(), d = S.dViva || 1, c = S.cv;
  c.save(); c.setTransform(d, 0, 0, d, 0, 0);
  c.beginPath(); c.rect(r.left - z.left, r.top - z.top, r.width, r.height); c.clip();
  c.translate(r.left - z.left, r.top - z.top); c.scale(r.width / vp.width, r.height / vp.height); c.transform(...vp.transform);
  return c;
}
export function riempiViva(c, s, alfa = 1) {
  const p = poligonoDi(s, getStroke); if (p.length < 6) return;
  c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath();
  c.globalAlpha = alfa; c.fillStyle = s.colore; c.fill(); c.globalAlpha = 1;
}
let rafViva = 0;
function disegnaViva() {
  if (rafViva) return;
  rafViva = requestAnimationFrame(() => {
    rafViva = 0; pulisciViva();
    const t = S.tratto; if (!t) return;
    if (t.gomma) { if (t.qui) disegnaGomma(t.qui); return; }
    if (t.punti.length < 3) return;
    const c = contestoViva(t.wrap, t.vp);
    riempiViva(c, { strumento: t.strumento, spessore: t.spessore, scala: t.scala, colore: t.colore, punti: new Float32Array(t.punti) }, t.strumento === 'evidenziatore' ? 0.6 : 1);
    c.restore();
  });
}

function disegnaGomma([x, y]) {   // 2.6: il cerchio mostra quanto cancella la gomma
  const c = S.cv, d = S.dViva || 1, z = S.zona.getBoundingClientRect();
  c.setTransform(d, 0, 0, d, 0, 0); c.beginPath(); c.arc(x - z.left, y - z.top, raggioGomma(), 0, Math.PI * 2);
  c.fillStyle = 'rgba(255,255,255,.45)'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#5F7280'; c.stroke();
}

// ---------- ingressi (punti 61-66, 140-142) ----------
const pennaVicina = () => S.pennaGiu || performance.now() - S.ultimaPenna < 700;
const scriveIlDito = () => !L.imp.haPenna || !!L.imp.dito;
// gomma (2.3): la gomma in fondo alla penna (tasto 5, bit 32) e il tasto laterale (tasto 2, bit 2), anche premuto mentre la penna
// è sospesa sopra lo schermo. Nelle impostazioni: tieni premuto (predefinito), premi una volta per alternare, oppure nessuna azione.
const tastoPenna = () => L.imp.tastoPenna || 'gomma';
// 2.5: anche il secondo tasto (bit 4, tasto 1) e il menu contestuale della penna con il tasto destro
const lateralePremuto = e => e.pointerType === 'pen' && ((e.buttons & 6) > 0 || e.button === 2 || e.button === 1);
function gommaPremuta(e) {
  if ((e.buttons & 32) === 32 || e.button === 5) return true;
  if (e.pointerType !== 'pen') return false;
  if (tastoPenna() === 'alterna') return S.gommaAlternata;
  return tastoPenna() === 'gomma' && (lateralePremuto(e) || S.tastoSospeso || S.tastoMenu || S.gommaAlternata);
}
// 2.5: sul Galaxy Tab S6 il tasto della S Pen può arrivare solo come "Indietro" (azioni a distanza della S Pen):
// 60-documento.js lo intercetta se la penna era appena vicina allo schermo e qui diventa un interruttore della gomma.
function alternaGomma() {
  if (!S.attivo || tastoPenna() === 'nessuno') return;
  S.gommaAlternata = !S.gommaAlternata; S.tastoSospeso = false;
  disegnaBarra(); avviso(S.gommaAlternata ? 'Gomma: tocca i segni da cancellare' : 'Di nuovo ' + NOMI[strumento()].toLowerCase());
}
ascolta('penna:indietro', alternaGomma);
function menuPenna(e) {   // menu contestuale con il tasto della penna premuto: da qui il tratto cancella
  if (!S.attivo || e.pointerType !== 'pen' || !(e.button === 2 || (e.buttons & 2)) || tastoPenna() === 'nessuno') return;
  if (tastoPenna() === 'alterna') { alternaGomma(); return; }
  S.tastoMenu = true;
  const t = S.tratto;
  if (t && !t.gomma && !t.esterno && t.tipo === 'pen') { chiudiTratto(true); iniziaTratto({ pointerId: t.id, pointerType: 'pen', clientX: e.clientX, clientY: e.clientY, buttons: 0 }); }
}
function sospesa(e) {   // penna vicina allo schermo senza toccarlo: legge il tasto laterale
  if (e.pointerType !== 'pen' || (e.buttons & 1)) return;
  const premuto = lateralePremuto(e) || (e.buttons & 32) === 32;
  if (premuto && !S.tastoSospeso && tastoPenna() === 'alterna') { S.gommaAlternata = !S.gommaAlternata; disegnaBarra(); avviso(S.gommaAlternata ? 'Gomma: tocca i segni da cancellare' : 'Di nuovo ' + NOMI[strumento()].toLowerCase()); }
  S.tastoSospeso = premuto;
}
export function paginaSotto(x, y) {
  const n = document.elementFromPoint(x, y)?.closest?.('.page');
  if (!n || !D.contenitore.contains(n)) return null;
  const i = Number(n.dataset.pageNumber) - 1, pv = vistaPagina(i);
  const wrap = n.querySelector('.canvasWrapper');
  return pv && wrap ? { i, pv, wrap, vp: pv.viewport } : null;
}
export function inPdf(t, x, y) {   // punto dello schermo -> punti PDF della pagina (t: { wrap, vp })
  const r = t.wrap.getBoundingClientRect();
  return t.vp.convertToPdfPoint((x - r.left) * t.vp.width / r.width, (y - r.top) * t.vp.height / r.height);
}
export function suSchermo(i, x, y) {   // punti PDF della pagina i -> coordinate rispetto alla zona del documento
  const pv = vistaPagina(i), wrap = pv?.div?.querySelector('.canvasWrapper'); if (!wrap) return null;
  const r = wrap.getBoundingClientRect(), z = S.zona.getBoundingClientRect(), [vx, vy] = pv.viewport.convertToViewportPoint(x, y);
  return [r.left - z.left + vx * r.width / pv.viewport.width, r.top - z.top + vy * r.height / pv.viewport.height];
}
export const pxPerPunto = t => t.wrap.getBoundingClientRect().width / (t.vp.width / t.vp.scale);

function iniziaTratto(e) {
  const p = paginaSotto(e.clientX, e.clientY); if (!p) return;
  const st = gommaPremuta(e) ? 'gomma' : strumento();
  if (st === 'gomma' && e.pointerType === 'pen') e.preventDefault?.();
  telaDi(p.i);
  if (st === 'evidenziatore' && L.imp.agganciaTesto !== false && EXTRA.evidenziaTesto?.prova(e, p)) { S.tratto = { id: e.pointerId, esterno: EXTRA.evidenziaTesto }; catturaPuntatore(e); return; }
  const k = st === 'evidenziatore' ? 'evidenziatore' : 'penna';
  const t = { id: e.pointerId, tipo: e.pointerType, pagina: p.i, wrap: p.wrap, vp: p.vp, scala: p.vp.scale, gomma: st === 'gomma', strumento: st,
    colore: colori()[k], spessore: spessori()[k], punti: [], ultimo: null, tolti: [], nati: new Set(), fermo: null, timer: 0, dritto: false };
  if (st === 'forma') { t.forma = L.imp.forma || 'rettangolo'; t.inizio = inPdf(t, e.clientX, e.clientY); }
  S.tratto = t;
  catturaPuntatore(e);
  if (t.gomma) { cancellaVerso(t, e.clientX, e.clientY); disegnaViva(); }
  else if (st === 'forma') aggiornaForma(t, e);
  else aggiungiPunto(t, e, true);
}
function catturaPuntatore(e) { try { D.contenitore.setPointerCapture(e.pointerId); } catch {} }
function aggiornaForma(t, e) {
  const fine = inPdf(t, e.clientX, e.clientY);
  t.punti = Array.from(forma(t.forma, t.inizio, fine, 2 / pxPerPunto(t) * 2));
  t.fine = fine;
}
function pressione(t, e, primo, distanza) {
  if (t.tipo === 'pen') return Math.max(0.05, Math.min(1, e.pressure || 0.5));
  return primo ? 0.55 : limita(0.8 - distanza / 40, 0.3, 0.8);
}
function aggiungiPunto(t, e, primo = false) {
  const x = e.clientX, y = e.clientY;
  const dist = t.ultimo ? Math.hypot(x - t.ultimo[0], y - t.ultimo[1]) : 0;
  if (!primo && dist < 0.8) return;
  const [px, py] = inPdf(t, x, y);
  if (t.dritto) { t.punti = Array.from(linea([t.punti[0], t.punti[1]], [px, py], t.pDritta)); t.ultimo = [x, y]; return; }   // raddrizzato: la retta segue la punta
  if (t.fissa) { t.ultimo = [x, y]; return; }   // 2.5: forma già regolare, resta com'è finché non alzi la penna
  t.punti.push(Math.round(px * 100) / 100, Math.round(py * 100) / 100, pressione(t, e, primo, dist));
  t.ultimo = [x, y];
  if ((t.strumento === 'penna' && (L.imp.raddrizza !== false || L.imp.formeAMano !== false)) || (t.strumento === 'evidenziatore' && L.imp.formeAMano !== false)) {   // punto 73
    if (!t.fermo || Math.hypot(x - t.fermo[0], y - t.fermo[1]) >= 3) {
      t.fermo = [x, y]; clearTimeout(t.timer);
      t.timer = setTimeout(() => raddrizza(t), 600);
    }
  }
}
// tenendo fermo il tratto: un cerchio o un rettangolo a mano diventa regolare (2.5, penna ed evidenziatore), altrimenti
// con la penna il tratto diventa una retta che segue la punta
function raddrizza(t) {
  if (S.tratto !== t || t.punti.length / 3 < 7 || t.fissa) return;
  const n = t.punti.length / 3, ps = []; for (let i = 0; i < n; i++) ps.push(t.punti[3 * i + 2]);
  ps.sort((a, b) => a - b);
  t.pDritta = ps[Math.floor(n / 2)];
  const f = L.imp.formeAMano !== false && riconosci(t.punti);
  if (f) { t.punti = Array.from(forma(f.tipo, f.a, f.b, 4 / pxPerPunto(t), t.pDritta)); t.fissa = true; navigator.vibrate?.(10); disegnaViva(); return; }
  if (t.strumento !== 'penna' || L.imp.raddrizza === false) return;
  const fine = [t.punti[3 * (n - 1)], t.punti[3 * (n - 1) + 1]];
  t.punti = Array.from(linea([t.punti[0], t.punti[1]], fine, t.pDritta));
  t.dritto = true; disegnaViva();
}
function cancellaVerso(t, x, y) {
  const [px, py] = inPdf(t, x, y), da = t.ultimoPdf || [px, py], raggio = raggioGomma() / pxPerPunto(t), punto = gommaPuntuale(), nuovi = [];
  t.ultimoPdf = [px, py]; t.qui = [x, y];
  let cambiato = false;
  for (const s of D.segni) {
    if (s.pagina !== t.pagina || s.eliminato) continue;
    if (punto) { const resti = ritaglia(s, da[0], da[1], px, py, raggio); if (!resti) continue; nuovi.push(...resti); }
    else if (!toccaTratto(s, da[0], da[1], px, py, raggio)) continue;
    s.eliminato = true; s.modificato = Date.now(); cambiato = true;
    if (!t.nati.delete(s)) t.tolti.push(s);   // un pezzo nato in questo stesso gesto sparisce senza lasciare traccia
  }
  if (!cambiato) return;
  if (punto) {
    const pezzi = nuovi.map(nuovoSegno);
    D.segni = D.segni.filter(s => !s.eliminato || !s._pezzo);
    for (const s of pezzi) { s._pezzo = true; t.nati.add(s); D.segni.push(s); }
  }
  if (t.pagina === 0) D.miniDaRifare = true;
  if (!t.raf) t.raf = requestAnimationFrame(() => { t.raf = 0; ridisegnaPagina(t.pagina); });
}
function chiudiGomma(t, annullato) {   // con due dita sullo schermo il gesto non era una cancellatura: torna tutto com'era
  const nati = [...t.nati];
  if (annullato) { for (const s of t.tolti) { s.eliminato = false; s.modificato = Date.now(); } D.segni = D.segni.filter(s => !t.nati.has(s)); ridisegnaPagina(t.pagina); return; }
  for (const s of nati) delete s._pezzo;
  if (t.tolti.length) { registra({ aggiunti: nati, tolti: t.tolti }); daSalvare([...t.tolti, ...nati]); }
}
// nuovo segno del documento aperto, con id, chiave e data
export function nuovoSegno(campi) {
  const idd = nuovoId(), doc = D.scheda.id;
  return { id: idd, doc, chiave: doc + ':' + idd, modificato: Date.now(), eliminato: false, ...campi };
}
// aggiunge segni al documento: disegno, annulla, salvataggio
export function aggiungiSegni(nuovi, tolti = []) {
  const ora = Date.now();
  for (const s of tolti) { s.eliminato = true; s.modificato = ora; }
  D.segni.push(...nuovi);
  const pagine = new Set([...nuovi, ...tolti].map(s => s.pagina));
  if (!tolti.length && nuovi.length === 1) aggiungiSuPagina(nuovi[0]); else for (const p of pagine) ridisegnaPagina(p);
  if (pagine.has(0)) D.miniDaRifare = true;
  registra({ aggiunti: nuovi, tolti });
  daSalvare([...nuovi, ...tolti]);
}
function chiudiTratto(annullato = false) {
  const t = S.tratto; if (!t) return;
  S.tratto = null; clearTimeout(t.timer);
  if (t.esterno) { t.esterno.su(annullato); return; }
  pulisciViva();
  if (t.gomma) { chiudiGomma(t, annullato); return; }
  if (annullato || !t.punti.length) return;
  let punti = t.punti;
  if (t.strumento === 'forma') {
    if (!t.fine || Math.hypot(t.fine[0] - t.inizio[0], t.fine[1] - t.inizio[1]) * pxPerPunto(t) < 6) return;   // tocco senza trascinare: nessuna forma
  }
  if (t.strumento === 'evidenziatore' && !t.fissa && L.imp.lineaDritta !== false && punti.length >= 6) {   // punto 74
    const k = pxPerPunto(t); let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, sy = 0; const n = punti.length / 3;
    for (let i = 0; i < n; i++) { const x = punti[3 * i], y = punti[3 * i + 1]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); sy += y; }
    if ((y1 - y0) * k < 18 && (x1 - x0) * k > 30) punti = Array.from(linea([x0, sy / n], [x1, sy / n], 0.5));
  }
  const s = nuovoSegno({ tipo: 'tratto', pagina: t.pagina, strumento: t.strumento, colore: t.colore, spessore: t.spessore, scala: Math.round(t.scala * 10000) / 10000, punti: arrotonda(new Float32Array(punti)) });
  if (t.strumento === 'forma') s.forma = t.forma;
  aggiungiSegni([s]);
}

function giu(e) {
  if (!S.attivo || !D.aperto) return;
  if (e.pointerType === 'pen') {
    S.ultimaPenna = performance.now(); S.pennaGiu = true;
    if (!L.imp.haPenna) impostaL('haPenna', true).then(disegnaBarra);   // plico ha visto una penna (punto 58)
  }
  if (S.opzioni) chiudiOpzioni();
  if (e.pointerType === 'touch') {
    if (pennaVicina()) { e.preventDefault(); return; }                         // palmo (punto 64)
    S.puntatori.set(e.pointerId, { x: e.clientX, y: e.clientY });
    fermaInerzia();
    if (S.puntatori.size >= 2) {   // due dita scorrono (e ingrandiscono, se il dito non scrive); tre dita ingrandiscono sempre (2.6)
      if (S.tratto && S.tratto.tipo === 'touch') chiudiTratto(true);
      if (S.tratto?.esterno) chiudiTratto(true);
      EXTRA[strumento()]?.annullaGesto?.();
      S.mano = null;
      const [a, b] = [...S.puntatori.values()];
      if (S.gesto?.sel) S.gesto.sel.fineDueDita(true);
      if (S.puntatori.size === 2 && EXTRA[strumento()]?.dueDita?.(a, b)) { S.gesto = { sel: EXTRA[strumento()] }; return; }   // 2.5: due dita sulla selezione la ruotano e la ridimensionano
      iniziaGesto(); return;
    }
    if (!scriveIlDito()) { iniziaMano(e); return; }
  }
  if (e.pointerType === 'mouse' && e.button === 1) { e.preventDefault(); iniziaMano(e); return; }
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  if (S.tratto) return;
  const ex = EXTRA[strumento()];
  if (ex?.giu && !gommaPremuta(e) && !(S.gommaAlternata && e.pointerType === 'pen')) { e.preventDefault(); if (ex.giu(e) !== false) catturaPuntatore(e); return; }
  e.preventDefault();
  iniziaTratto(e);
}
function muovi(e) {
  if (e.pointerType === 'pen') { S.ultimaPenna = performance.now(); sospesa(e); }
  if (!S.attivo) return;
  if (S.puntatori.has(e.pointerId)) { S.puntatori.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (S.gesto) { muoviGesto(); return; } }
  if (S.mano && S.mano.id === e.pointerId) { muoviMano(e); return; }
  const ex = EXTRA[strumento()];
  if (ex?.inCorso?.(e.pointerId)) { ex.muovi(e); return; }
  const t = S.tratto; if (!t || t.id !== e.pointerId) return;
  if (t.esterno) { t.esterno.muovi(e); return; }
  const lista = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  if (!t.gomma && gommaPremuta(e)) { chiudiTratto(); iniziaTratto(e); return; }   // tasto premuto a metà tratto: da qui si cancella
  if (t.strumento === 'forma') { aggiornaForma(t, e); disegnaViva(); return; }
  for (const c of (lista.length ? lista : [e])) { if (t.gomma) cancellaVerso(t, c.clientX, c.clientY); else aggiungiPunto(t, c); }
  disegnaViva();
}
function su(e) {
  if (e.pointerType === 'pen') { S.ultimaPenna = performance.now(); S.pennaGiu = false; S.tastoMenu = false; }
  if (S.puntatori.delete(e.pointerId) && S.gesto) { if (S.puntatori.size < 2 || S.gesto.sel) fineGesto(); else iniziaGesto(); }
  if (S.mano && S.mano.id === e.pointerId) { lasciaMano(e); return; }
  const ex = EXTRA[strumento()];
  if (ex?.inCorso?.(e.pointerId)) { ex.su(e); return; }
  if (S.tratto && S.tratto.id === e.pointerId) chiudiTratto(e.type === 'pointercancel' && !S.tratto.gomma && (S.tratto.punti?.length || 0) < 6);
}
// dito che scorre in Scrittura, con inerzia (punto 141); tasto centrale del mouse; doppio tocco per ingrandire
export function iniziaMano(e) { S.mano = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now(), tipo: e.pointerType, campioni: [[performance.now(), e.clientX, e.clientY]] }; D.contenitore.classList.add('trascina-mano'); catturaPuntatore(e); }
// scorre il documento; arrivati in fondo, ciò che avanza tira su un foglio nuovo (2.6, in 67-pagine.js)
function scorriDi(dx, dy) { if (D.fondo?.tira(dy)) dy = 0; D.contenitore.scrollBy(dx, dy); }
function campiona(lista, x, y) { const ora = performance.now(); lista.push([ora, x, y]); while (lista.length > 2 && ora - lista[0][0] > 100) lista.shift(); }
function muoviMano(e) {
  const m = S.mano; scorriDi(m.x - e.clientX, m.y - e.clientY); m.x = e.clientX; m.y = e.clientY;
  campiona(m.campioni, e.clientX, e.clientY);
}
function lasciaMano(e) {
  const m = S.mano; S.mano = null; D.contenitore.classList.remove('trascina-mano');
  if (!m || D.fondo?.lascia(e?.type === 'pointercancel')) return;
  if (m.tipo === 'touch' && performance.now() - m.t0 < 250 && Math.hypot(m.x - m.x0, m.y - m.y0) < 10) { toccoDoppio(m.x0, m.y0); return; }
  lancia(m.campioni);
}
function lancia(campioni) {   // inerzia dopo aver lasciato
  if (campioni.length < 2) return;
  const a = campioni[0], b = campioni[campioni.length - 1], dt = b[0] - a[0]; if (dt <= 0) return;
  let vx = (a[1] - b[1]) / dt, vy = (a[2] - b[2]) / dt;
  if (Math.hypot(vx, vy) < 0.3) return;
  let prima = performance.now();
  const passo = ora => {
    const d = ora - prima; prima = ora;
    D.contenitore?.scrollBy(vx * d, vy * d); vx *= 0.95; vy *= 0.95;
    S.inerzia = Math.hypot(vx, vy) > 0.02 && D.contenitore ? requestAnimationFrame(passo) : 0;
  };
  S.inerzia = requestAnimationFrame(passo);
}
function fermaInerzia() { if (S.inerzia) cancelAnimationFrame(S.inerzia); S.inerzia = 0; }
// gesti con più dita (2.6). Quando il dito scrive: due dita scorrono e basta, tre dita ingrandiscono. Quando il dito scorre
// (c'è la penna) il pizzico con due dita ingrandisce come sempre. Centro e apertura sono la media di tutte le dita.
function misuraDita() {
  const d = [...S.puntatori.values()], x = d.reduce((s, q) => s + q.x, 0) / d.length, y = d.reduce((s, q) => s + q.y, 0) / d.length;
  return { c: [x, y], apertura: d.reduce((s, q) => s + Math.hypot(q.x - x, q.y - y), 0) / d.length || 1 };
}
function iniziaGesto() {   // si richiama a ogni dito che si aggiunge o si alza: la misura riparte da lì, senza salti
  const p = S.gesto && !S.gesto.sel ? S.gesto : null, { c, apertura } = misuraDita(), dita = S.puntatori.size;
  S.gesto = { a0: apertura, s0: D.v.currentScale, c, c0: c, t0: p?.t0 ?? performance.now(), mosso: p?.mosso || 0, zoom: false, zoomato: p?.zoomato || p?.zoom, dita, max: Math.max(dita, p?.max || 0),
    puoZoom: dita >= 3 || !scriveIlDito(), campioni: [[performance.now(), ...c]] };
}
function muoviGesto() {
  const g = S.gesto; if (!g) return;
  if (g.sel) { const [a, b] = [...S.puntatori.values()]; if (b) g.sel.muoviDueDita(a, b); return; }
  const { c, apertura } = misuraDita(), pan = [c[0] - g.c[0], c[1] - g.c[1]]; g.c = c;
  g.mosso = Math.max(g.mosso, Math.hypot(c[0] - g.c0[0], c[1] - g.c0[1]));
  campiona(g.campioni, ...c);
  const rapporto = apertura / g.a0, obiettivo = limita(g.s0 * rapporto, 0.5, 5);
  if (Math.abs(rapporto - 1) > 0.04 && g.puoZoom && !g.zoom) { g.zoom = true; D.fondo?.lascia(true); }
  if (Math.abs(rapporto - 1) > 0.25 && !g.puoZoom && !L.imp.dettoTreDita) { impostaL('dettoTreDita', true); avviso('Quando il dito scrive, due dita scorrono e tre ingrandiscono', { durata: 5000 }); }
  if (g.zoom && Math.abs(obiettivo - D.v.currentScale) >= 0.01) D.v.updateScale({ scaleFactor: obiettivo / D.v.currentScale, origin: c, drawingDelay: 400, pan });
  else if (g.mosso > 6 || g.zoom) scorriDi(-pan[0], -pan[1]);
}
function fineGesto() {   // tocco con due dita: annulla (2.2)
  const g = S.gesto; S.gesto = null;
  if (g?.sel) { g.sel.fineDueDita(); return; }
  if (!g) return;
  if (D.fondo?.lascia()) return;
  if (!g.zoom && !g.zoomato && g.max === 2 && g.mosso < 12 && performance.now() - g.t0 < 300 && S.fatti.length) { annulla(); avviso('Annullato'); return; }
  if (!g.zoom && !g.zoomato && g.mosso > 12) lancia(g.campioni);
}
function sopra(e) { if (e.pointerType === 'pen') { S.ultimaPenna = performance.now(); if (e.type === 'pointerleave') S.tastoSospeso = false; else sospesa(e); } }

// ---------- annulla e ripeti (punto 145) ----------
export function registra(op) { S.fatti.push(op); if (S.fatti.length > 200) S.fatti.shift(); S.rifatti = []; disegnaBarra(); }
function applica(op, verso) {
  const ora = Date.now(), pagine = new Set(), cambiati = [];
  for (const s of op.aggiunti) { s.eliminato = verso < 0; s.modificato = ora; pagine.add(s.pagina); cambiati.push(s); }
  for (const s of op.tolti) { s.eliminato = verso > 0; s.modificato = ora; pagine.add(s.pagina); cambiati.push(s); }
  for (const p of pagine) { ridisegnaPagina(p); if (p === 0) D.miniDaRifare = true; }
  EXTRA.seleziona?.svuota?.();
  daSalvare(cambiati); disegnaBarra();
}
export function annulla() { const op = S.fatti.pop(); if (!op) return; S.rifatti.push(op); S.anima = { nome: 'annulla', da: performance.now() }; applica(op, -1); }
export function ripeti() { const op = S.rifatti.pop(); if (!op) return; S.fatti.push(op); S.anima = { nome: 'ripeti', da: performance.now() }; applica(op, 1); }
function cancellaPagina() {
  const i = (D.v?.currentPageNumber || 1) - 1, lista = segniPagina(i);
  chiudiOpzioni();
  if (!lista.length) { avviso('Questa pagina non ha segni.'); return; }
  const ora = Date.now(); for (const s of lista) { s.eliminato = true; s.modificato = ora; }
  ridisegnaPagina(i); if (i === 0) D.miniDaRifare = true;
  registra({ aggiunti: [], tolti: lista }); daSalvare(lista);
  avviso('Segni della pagina cancellati', { azione: { testo: 'Annulla', fai: annulla } });
}

// ---------- salvataggio (punto 146) ----------
export function daSalvare(lista) { for (const s of lista) S.daSalvare.set(s.chiave, s); mostraSalvataggio(true); salvaDopo(); }
const salvaDopo = rimanda(() => salvaOra(), 300);
let inCorso = null;
export async function salvaOra() {
  if (inCorso) await inCorso;
  if (!S.daSalvare.size || !D.scheda) return;
  const lista = [...S.daSalvare.values()], scheda = D.scheda; S.daSalvare.clear();
  inCorso = (async () => {
    try {
      await insieme(lista.map(s => ({ archivio: 'segni', valore: pulito(s) })));
      scheda.segniModificato = Date.now();
      scheda.conSegni = D.segni.some(s => !s.eliminato);
      await salvaScheda(scheda, { metadati: false });
      if (S.errore) { S.errore(); S.errore = null; }
      if (!S.daSalvare.size) mostraSalvataggio(false);
    } catch (e) {
      console.error(e);
      for (const s of lista) if (!S.daSalvare.has(s.chiave)) S.daSalvare.set(s.chiave, s);
      if (!S.errore) S.errore = striscia('plico non riesce a salvare su questo dispositivo. I segni restano finché tieni aperta questa pagina.', [
        { testo: 'Salva una copia', fai: async () => { try { const b = await fileDi(scheda, { password: D.password, segni: D.segni }); scarica(b, nomePulito(scheda.nome) + '.pdf'); avviso('Copia salvata'); } catch (x) { avviso('Non è stato possibile preparare la copia.'); } } },
        { testo: 'Riprova', fai: () => salvaOra() }]);
    }
  })();
  await inCorso; inCorso = null;
}
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { EXTRA.testo?.conferma?.(); salvaDopo.subito() || salvaOra(); } });
addEventListener('pagehide', () => { salvaOra(); });

// ---------- barra degli strumenti (punto 68) e opzioni (punti 69-72) ----------
const PRINCIPALI = ['penna', 'evidenziatore', 'gomma'], ALTRI = ['forma', 'testo', 'seleziona'];
// 2.6: icone a colori, ferme; quella appena scelta si anima una volta. La barra si ridisegna spesso: l'animazione riprende da dov'era.
const DURATA_ANIMA = 700;
function iconaBarra(nome) {
  return conAnima(iconaColore(nome, nome === 'penna' ? colori().penna : nome === 'evidenziatore' ? colori().evidenziatore : null), nome);
}
function conAnima(s, nome) {
  const a = S.anima, passati = a ? performance.now() - a.da : 1e9;
  if (a?.nome === nome && passati < DURATA_ANIMA) { s.classList.add('anima'); s.style.setProperty('--gia', -Math.round(passati) + 'ms'); }
  return s;
}
function animaTocco(e) {   // pulsanti che non cambiano strumento: dito, immagine, altri
  const s = e.target.closest?.('.strumento')?.querySelector('.ic'); if (!s) return;
  const nome = /\bi-([a-z]+)/.exec(s.getAttribute('class'))?.[1];
  if (nome) S.anima = { nome, da: performance.now() };
  s.classList.remove('anima'); void s.getBoundingClientRect(); s.style.removeProperty('--gia'); s.classList.add('anima');
}
function menuAltri(ancora) {
  menu(ancora, [
    ...ALTRI.map(n => ({ testo: NOMI[n], icona: iconaBarra(ICONE[n]), valore: TASTI[n], fai: () => scegliStrumento(n) })),
    { separatore: true },
    { testo: 'Immagine', icona: 'immagine', fai: () => EXTRA.inserisci?.immagine() },
    { testo: 'Firma', icona: 'firma', fai: () => EXTRA.inserisci?.firma() }
  ], { titolo: 'Altri strumenti' });
}
// 2.4: la barra sta su uno dei quattro lati. Tablet e PC: latoBarra (predefinito a destra); telefono: latoBarraTel (in basso).
export const LATI = ['destra', 'sinistra', 'alto', 'basso'];
export const latoBarra = () => { const v = stretta() ? L.imp.latoBarraTel : L.imp.latoBarra; return LATI.includes(v) ? v : stretta() ? 'basso' : 'destra'; };
function mettiLato(b, lato) {
  for (const x of LATI) b.classList.toggle(x, x === lato);
  b.classList.toggle('orizzontale', lato === 'alto' || lato === 'basso');
}
export function disegnaBarra() {
  const b = S.barra; if (!b) return;
  const stretto = stretta(), st = strumento(), k = chiaveColore(), attuale = colori()[k];
  if (!S.volo) { const lato = latoBarra(); mettiLato(b, lato); if (S.zona && S.attivo) S.zona.dataset.barra = lato; }
  const strum = n => el('button.strumento', { type: 'button', 'aria-label': NOMI[n], title: NOMI[n] + ' (' + TASTI[n] + ')', 'aria-pressed': String(st === n),
    onclick: () => (st === n ? (S.opzioni ? chiudiOpzioni() : apriOpzioni()) : scegliStrumento(n)) }, iconaBarra(ICONE[n]));
  const sep = () => el('span.sep', { 'aria-hidden': 'true' });
  const figli = [];
  if (L.imp.haPenna) figli.push(el('button.strumento.dito', { type: 'button', 'aria-label': 'Scrivi con il dito', title: 'Scrivi con il dito', 'aria-pressed': String(!!L.imp.dito),
    onclick: async () => { await impostaL('dito', !L.imp.dito); disegnaBarra(); avviso(L.imp.dito ? 'Ora il dito scrive, due dita scorrono, tre ingrandiscono' : 'Ora il dito scorre'); } }, iconaBarra('dito')), sep());
  figli.push(...PRINCIPALI.map(strum));
  if (S.gommaAlternata) figli.push(el('button.strumento.gomma-tasto', { type: 'button', 'aria-label': 'Gomma del tasto della penna attiva: tocca per spegnerla', title: 'Gomma del tasto della penna', 'aria-pressed': 'true', onclick: () => { S.gommaAlternata = false; disegnaBarra(); } }, iconaBarra('gomma')));
  if (stretto) {   // sul telefono: uno spazio per gli altri strumenti
    const altro = ALTRI.includes(st);
    figli.push(el('button.strumento', { type: 'button', 'aria-label': altro ? NOMI[st] + ', altri strumenti' : 'Altri strumenti', 'aria-pressed': String(altro),
      onclick: e => (altro && !S.opzioni ? apriOpzioni() : menuAltri(e.currentTarget)) }, iconaBarra(altro ? ICONE[st] : 'altri')));
  } else {
    figli.push(...ALTRI.map(strum), el('button.strumento', { type: 'button', 'aria-label': 'Inserisci un\'immagine o la firma', title: 'Inserisci un\'immagine o la firma', onclick: e => menu(e.currentTarget, [
      { testo: 'Immagine', icona: 'immagine', fai: () => EXTRA.inserisci?.immagine() }, { testo: 'Firma', icona: 'firma', fai: () => EXTRA.inserisci?.firma() }], { titolo: 'Inserisci' }) }, iconaBarra('immagine')));
  }
  figli.push(sep());
  const conColore = !['gomma', 'seleziona'].includes(st);
  if (conColore) {
    const lista = recenti()[k] || [attuale];
    const rapidi = stretto || innerHeight < 900 ? [attuale] : (lista.includes(attuale) ? lista : [attuale, ...lista]).slice(0, 3);   // schermi bassi: solo il colore attuale
    for (const h of rapidi) figli.push(el('button.strumento.colore', { type: 'button', 'aria-label': h === attuale ? 'Tavolozza: colore ' + nomeColore(h) : 'Colore ' + nomeColore(h), title: h === attuale ? 'Tavolozza' : nomeColore(h), 'aria-pressed': String(h === attuale),
      onclick: () => (h === attuale || stretto ? (S.opzioni ? chiudiOpzioni() : apriOpzioni()) : scegliColore(h)) }, el('span.punto-colore' + (h === attuale ? '.on' : ''), { style: { background: h } })));
    if (!stretto) {
      const testo = st === 'testo', sp = testo ? corpo() : spessori()[k === 'evidenziatore' ? 'evidenziatore' : 'penna'];
      const alto = testo ? sp / 3 : k === 'evidenziatore' ? sp / 3 : sp * 1.3;
      figli.push(el('button.strumento.colore', { type: 'button', 'aria-label': testo ? 'Dimensione e altri colori' : 'Spessore e altri colori', title: testo ? 'Dimensione e altri colori' : 'Spessore e altri colori', onclick: () => (S.opzioni ? chiudiOpzioni() : apriOpzioni()) },
        el('span.barra-spessore', { style: { height: Math.max(2, Math.round(alto)) + 'px', background: attuale } })));
    }
    figli.push(sep());
  }
  const a = bottoneIcona('annulla', 'Annulla (Ctrl+Z)', annulla, 'strumento.freccia-barra'), r = bottoneIcona('ripeti', 'Ripeti (Ctrl+Maiusc+Z)', ripeti, 'strumento.freccia-barra');
  conAnima(a.firstChild, 'annulla'); conAnima(r.firstChild, 'ripeti');
  a.disabled = !S.fatti.length; r.disabled = !S.rifatti.length;
  figli.push(a, r, sep(), el('button.strumento', { type: 'button', 'aria-label': 'Leggi', title: 'Leggi (Esc)', onclick: () => impostaStato('lettura', { daUtente: true }) }, iconaBarra('libro')));
  b.replaceChildren(...figli);
}
// tavolozza (2.3): colori, colori personali, spessore con anteprima del tratto. Resta aperta mentre scegli;
// tocca la pagina e si chiude, e il tratto parte già con il colore e lo spessore nuovi.
const personali = k => (L.imp.coloriPersonali || {})[k] || [];
async function aggiungiPersonale(hex) {
  const k = chiaveColore(), tutti = { ...(L.imp.coloriPersonali || {}) };
  tutti[k] = [hex, ...(tutti[k] || []).filter(x => x !== hex)].slice(0, 6);
  await impostaL('coloriPersonali', tutti);
  await scegliColore(hex);
}
function campioneTratto(colore, spessore, ev) {   // anteprima del tratto con lo spessore scelto
  const w = 220, h = 44, d = Math.min(2, devicePixelRatio || 1), c = el('canvas.campione', { width: w * d, height: h * d, style: { width: w + 'px', height: h + 'px' }, 'aria-hidden': 'true' });
  const ctx = c.getContext('2d'), pts = [];
  for (let i = 0; i <= 40; i++) { const t = i / 40; pts.push([14 + t * (w - 28), h / 2 + Math.sin(t * Math.PI * 2) * (h / 2 - 12), ev ? 0.5 : 0.35 + 0.5 * Math.sin(t * Math.PI)]); }
  const o = getStroke(pts, { size: (ev ? 1 : 0.755) * spessore * 1.6, thinning: ev ? 0 : 0.63, smoothing: 0.5, streamline: 0.15, simulatePressure: false, last: true });
  ctx.scale(d, d); ctx.globalAlpha = ev ? 0.75 : 1; ctx.fillStyle = colore; ctx.beginPath(); o.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill();
  return c;
}
export function apriOpzioni() {
  chiudiOpzioni();
  const st = strumento(), k = chiaveColore(), attuale = colori()[k];
  const o = el('div.opzioni.tavolozza', { role: 'dialog', 'aria-label': 'Tavolozza: ' + NOMI[st] }, el('div.testa-tav', null, el('h3', { testo: NOMI[st] }), bottoneIcona('chiudi', 'Chiudi la tavolozza', chiudiOpzioni)), el('p', { testo: SPIEGA[st] }));
  const tinte = (lista, scelto) => {
    const pers = personali(k).filter(h => !lista.some(x => x[0].toLowerCase() === h.toLowerCase())).map(h => [h, 'Colore personale ' + h]);
    return el('div.fila.colori-tav', { role: 'group', 'aria-label': 'Colore' }, [...lista, ...pers].map(([h, n]) =>
      el('button.tinta', { type: 'button', 'aria-label': n, title: n, 'aria-pressed': String(h.toLowerCase() === String(scelto).toLowerCase()), onclick: () => scegliColore(h) }, el('span.punto-colore' + (h.toLowerCase() === String(scelto).toLowerCase() ? '.on' : ''), { style: { background: h } }))),
      el('label.tinta.libera', { title: 'Altro colore' }, el('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(scelto) ? scelto : '#2E5E9E', 'aria-label': 'Altro colore', onchange: e => aggiungiPersonale(e.target.value) }), icona('piu')));
  };
  if (st === 'penna' || st === 'evidenziatore' || st === 'forma') {
    const ks = k === 'evidenziatore' ? 'evidenziatore' : 'penna', sp = spessori()[ks], ev = ks === 'evidenziatore';
    o.append(campioneTratto(attuale, sp, ev));
    o.append(tinte(ev ? COLORI_EVID : COLORI_PENNA, attuale));
    if (st === 'forma') o.append(el('div.fila', { role: 'group', 'aria-label': 'Forma' }, FORME.map(([f, n]) =>
      el('button.taglia', { type: 'button', 'aria-label': n, title: n, 'aria-pressed': String((L.imp.forma || 'rettangolo') === f), onclick: async () => { await impostaL('forma', f); chiudiOpzioni(); } }, icona('forma-' + f)))));
    o.append(el('div.fila', { role: 'group', 'aria-label': 'Spessore' }, SPESSORI[ks].map((v, i) => {
      const d = ev ? 8 + i * 4 : 4 + i * 3;
      return el('button.taglia', { type: 'button', 'aria-label': 'Spessore ' + (i + 1) + ' di 5', 'aria-pressed': String(Math.abs(v - sp) < 0.01), onclick: () => scegliSpessore(v) },
        el('span', { style: { width: d + 'px', height: d + 'px', background: attuale } }));
    })));
    const [min, max] = ev ? [4, 32] : [0.6, 8];
    const valore = el('span.valore-cursore', { testo: numero(sp) + ' pt' });
    o.append(el('div.riga-opz.cursore-tav', null, el('input.cursore', { type: 'range', min, max, step: ev ? 1 : 0.1, value: sp, 'aria-label': 'Spessore preciso',
      oninput: e => { valore.textContent = numero(+e.target.value) + ' pt'; const c = o.querySelector('.campione'); c?.replaceWith(campioneTratto(attuale, +e.target.value, ev)); },
      onchange: e => scegliSpessore(+e.target.value) }), valore));
    if (st === 'penna') o.append(el('div.riga-opz', null, el('span', { testo: 'Raddrizza tenendo premuto' }), interruttore(L.imp.raddrizza !== false, 'Raddrizza tenendo premuto', v => impostaL('raddrizza', v))));
    if (st === 'penna' || st === 'evidenziatore') o.append(el('div.riga-opz', null, el('span', { testo: 'Forme regolari tenendo premuto' }), interruttore(L.imp.formeAMano !== false, 'Forme regolari tenendo premuto', v => impostaL('formeAMano', v))));
    if (st === 'evidenziatore') o.append(
      el('div.riga-opz', null, el('span', { testo: 'Agganciato al testo' }), interruttore(L.imp.agganciaTesto !== false, 'Agganciato al testo', v => impostaL('agganciaTesto', v))),
      el('div.riga-opz', null, el('span', { testo: 'Linea dritta automatica' }), interruttore(L.imp.lineaDritta !== false, 'Linea dritta automatica', v => impostaL('lineaDritta', v))));
  } else if (st === 'testo') {
    const c = EXTRA.testo?.attuale?.() || { corpo: corpo(), colore: attuale };
    o.append(el('div.fila', { role: 'group', 'aria-label': 'Dimensione' }, CORPI.map(v => el('button.taglia', { type: 'button', 'aria-label': 'Dimensione ' + v + ' punti', 'aria-pressed': String(v === c.corpo),
      onclick: async () => { if (!EXTRA.testo?.corpo?.(v)) await impostaL('corpo', v); chiudiOpzioni(); disegnaBarra(); } }, el('span.lettera', { style: { fontSize: Math.round(v * 0.9 + 4) + 'px' }, testo: 'A' })))));
    o.append(tinte(COLORI_PENNA, c.colore));
  } else if (st === 'gomma') {
    const nota = () => (gommaPuntuale() ? 'Toglie solo la parte di tratto su cui passi. Testi e immagini si cancellano con Segno intero.' : 'Toglie per intero ogni segno che tocca.'), n = el('p.nota-tav', { testo: nota() });
    o.append(segmenti([['intero', 'Segno intero'], ['punto', 'Solo dove passi']], gommaPuntuale() ? 'punto' : 'intero', 'Come cancella la gomma', v => { impostaL('gomma', v); n.textContent = nota(); }), n);
    o.append(el('div.fila', { role: 'group', 'aria-label': 'Grandezza della gomma' }, MISURE_GOMMA.map((v, i) => el('button.taglia', { type: 'button', 'aria-label': 'Gomma ' + ['piccola', 'media', 'grande'][i], title: 'Gomma ' + ['piccola', 'media', 'grande'][i], 'aria-pressed': String(v === raggioGomma()),
      onclick: async () => { await impostaL('gommaMisura', v); chiudiOpzioni(); } }, el('span.giro', { style: { width: v * 2 + 'px', height: v * 2 + 'px' } })))));
    o.append(el('button.btn', { type: 'button', onclick: cancellaPagina }, icona('cestino'), 'Cancella i segni di questa pagina'));
    o.append(el('p.nota-tav', { testo: tastoPenna() === 'nessuno' ? 'Il tasto della penna non fa nulla: lo cambi nelle Impostazioni.' : tastoPenna() === 'alterna' ? 'Premi una volta il tasto della penna, vicino allo schermo, per passare alla gomma e tornare indietro.' : 'Con la penna basta tenere premuto il tasto laterale.' }));
  }
  const lato = latoBarra();
  for (const x of LATI) o.classList.toggle(x, x === lato);
  S.zona.append(o); S.opzioni = o;
  if (!stretta()) {   // accanto allo strumento attivo, dal lato libero della barra
    const btn = S.barra.querySelector('[aria-pressed="true"]:not(.dito):not(.colore)') || S.barra.querySelector('.strumento');
    const z = S.zona.getBoundingClientRect(), rb = (btn || S.barra).getBoundingClientRect(), rbar = S.barra.getBoundingClientRect(), W = S.zona.clientWidth, H = S.zona.clientHeight;
    if (lato === 'destra' || lato === 'sinistra') o.style.top = Math.max(16, Math.min(rb.top - z.top - 8, H - o.offsetHeight - 16)) + 'px';
    else {
      o.style.left = Math.max(16, Math.min(rb.left - z.left + rb.width / 2 - o.offsetWidth / 2, W - o.offsetWidth - 16)) + 'px';
      if (lato === 'alto') o.style.top = (rbar.bottom - z.top + 12) + 'px'; else { o.style.top = 'auto'; o.style.bottom = (z.bottom - rbar.top + 12) + 'px'; }
    }
  }
  setTimeout(() => document.addEventListener('pointerdown', fuori, true), 0);
}
function fuori(e) { if (S.opzioni && !S.opzioni.contains(e.target) && !S.barra.contains(e.target) && !e.target.closest?.('.editor-testo')) chiudiOpzioni(); }
export function chiudiOpzioni() { document.removeEventListener('pointerdown', fuori, true); S.opzioni?.remove(); S.opzioni = null; }

// ---------- 2.4: barra trascinabile ----------
// Tieni premuta la barra (anche sopra un pulsante) per circa mezzo secondo: si stacca e segue il dito, la penna o il mouse.
// Mentre la porti assume già la forma del lato più vicino (orizzontale in alto e in basso, verticale ai lati); lasciata, si aggancia lì.
const ATTESA_VOLO = 450;
function latoVicino(x, y) {
  const z = S.zona.getBoundingClientRect(), fx = (x - z.left) / z.width, fy = (y - z.top) / z.height;
  const d = { sinistra: fx, destra: 1 - fx, alto: fy, basso: 1 - fy };
  return Object.keys(d).reduce((a, b) => (d[b] < d[a] ? b : a));
}
function posizionaVolo(x, y) {
  const v = S.volo, b = S.barra, z = S.zona.getBoundingClientRect(), lato = latoVicino(x, y);
  if (lato !== v.lato) { v.lato = lato; mettiLato(b, lato); v.approdo.className = 'approdo ' + lato; }
  const w = b.offsetWidth, h = b.offsetHeight;
  b.style.left = Math.max(4, Math.min(x - z.left - w / 2, z.width - w - 4)) + 'px';
  b.style.top = Math.max(4, Math.min(y - z.top - h / 2, z.height - h - 4)) + 'px';
}
function iniziaVolo(e) {
  const b = S.barra; if (!b || !S.zona) return;
  chiudiOpzioni();
  S.volo = { id: e.pointerId, lato: latoBarra(), approdo: el('div.approdo.' + latoBarra(), { 'aria-hidden': 'true' }) };
  S.zona.append(S.volo.approdo);
  b.classList.add('in-volo');
  try { b.setPointerCapture(e.pointerId); } catch {}
  navigator.vibrate?.(12);
  posizionaVolo(S.volo.x ?? e.clientX, S.volo.y ?? e.clientY);
}
function fineVolo(annulla = false) {
  const v = S.volo; if (!v) return;
  S.volo = null;
  v.approdo.remove();
  const b = S.barra; if (!b) return;
  const prima = b.getBoundingClientRect();
  b.classList.remove('in-volo'); b.style.left = b.style.top = '';
  if (!annulla) {
    const chiave = stretta() ? 'latoBarraTel' : 'latoBarra';
    if (L.imp[chiave] !== v.lato) { impostaL(chiave, v.lato); avviso({ destra: 'Barra a destra', sinistra: 'Barra a sinistra', alto: 'Barra in alto', basso: 'Barra in basso' }[v.lato]); }
    L.imp[chiave] = v.lato;
  }
  disegnaBarra();
  if (annulla) return;
  const dopo = b.getBoundingClientRect();   // aggancio con un breve scivolamento (FLIP)
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && dopo.width) {
    const base = getComputedStyle(b).transform, pre = base && base !== 'none' ? base + ' ' : '';
    b.animate([{ transform: pre + `translate(${prima.left - dopo.left}px, ${prima.top - dopo.top}px)`, opacity: 0.85 }, { transform: pre + 'translate(0, 0)', opacity: 1 }], { duration: 180, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
}
function trascinabile(b) {
  let attesa = 0, giu = null, saltaClic = false;
  const ferma = () => { clearTimeout(attesa); attesa = 0; };
  b.addEventListener('pointerdown', e => {
    if (S.volo || (e.pointerType === 'mouse' && e.button !== 0)) return;
    giu = { id: e.pointerId, x: e.clientX, y: e.clientY };
    ferma();
    attesa = setTimeout(() => { attesa = 0; if (!giu) return; saltaClic = true; S.volo = null; iniziaVolo({ pointerId: giu.id, clientX: giu.x, clientY: giu.y }); }, ATTESA_VOLO);
  });
  b.addEventListener('pointermove', e => {
    if (S.volo && e.pointerId === S.volo.id) { e.preventDefault(); posizionaVolo(e.clientX, e.clientY); return; }
    if (giu && e.pointerId === giu.id) { if (Math.hypot(e.clientX - giu.x, e.clientY - giu.y) > 10) { ferma(); giu = null; } else { giu.x = e.clientX; giu.y = e.clientY; } }
  });
  const su = e => {
    ferma(); giu = null;
    if (S.volo && e.pointerId === S.volo.id) { e.preventDefault(); if (e.type === 'pointercancel') fineVolo(true); else { posizionaVolo(e.clientX, e.clientY); fineVolo(); } }
  };
  b.addEventListener('pointerup', su); b.addEventListener('pointercancel', su);
  b.addEventListener('lostpointercapture', e => { if (S.volo && e.pointerId === S.volo.id) fineVolo(); });
  b.addEventListener('click', e => { if (saltaClic) { e.preventDefault(); e.stopPropagation(); saltaClic = false; } }, true);
  b.addEventListener('pointerdown', () => { saltaClic = false; }, true);
  b.addEventListener('contextmenu', e => e.preventDefault());
  b.addEventListener('touchmove', e => { if (S.volo || attesa) e.preventDefault(); }, { passive: false });
}

// ---------- tasti in Scrittura (punto 63) ----------
function tasto(e) {
  if (!S.attivo || livelliAperti()) return false;
  if (e.target.closest?.('input, textarea, [contenteditable]')) return false;
  const ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (ctrl && k === 'z') { e.preventDefault(); e.shiftKey ? ripeti() : annulla(); return true; }
  if (ctrl && k === 'y') { e.preventDefault(); ripeti(); return true; }
  if (EXTRA.seleziona?.tasto?.(e)) return true;
  if (ctrl || e.altKey) return false;
  const per = { p: 'penna', e: 'evidenziatore', g: 'gomma', f: 'forma', t: 'testo', s: 'seleziona' };
  if (per[k]) { scegliStrumento(per[k]); return true; }
  if (e.key === 'Escape') { e.preventDefault(); if (S.volo) fineVolo(true); else if (S.opzioni) chiudiOpzioni(); else if (EXTRA.seleziona?.svuota?.()) {} else impostaStato('lettura', { daUtente: true }); return true; }
  return false;
}

// ---------- collegamento con il documento ----------
let osservaZona = null;
D.strumenti = {
  prepara(zona) {
    S.zona = zona; S.tele.clear(); S.fatti = []; S.rifatti = []; S.tratto = null; S.puntatori.clear(); S.mano = null; S.gesto = null;
    S.viva = el('canvas.tela-viva', { 'aria-hidden': 'true' });
    S.cv = S.viva.getContext('2d');
    S.barra = el('div.barra-strumenti', { role: 'toolbar', 'aria-label': 'Strumenti di scrittura', title: 'Tieni premuta la barra per spostarla', hidden: true });
    zona.append(S.viva, S.barra);
    trascinabile(S.barra); S.barra.addEventListener('click', animaTocco);
    misuraViva();
    osservaZona?.disconnect(); osservaZona = new ResizeObserver(() => { misuraViva(); disegnaBarra(); aggiornaTeleDopo(); }); osservaZona.observe(zona);
    const c = D.contenitore;
    c.addEventListener('pointerdown', giu); c.addEventListener('pointermove', muovi);
    c.addEventListener('pointerup', su); c.addEventListener('pointercancel', su);
    c.addEventListener('pointerover', sopra); c.addEventListener('pointerleave', sopra);
    c.addEventListener('contextmenu', e => { if (S.attivo) { e.preventDefault(); menuPenna(e); } });
    c.addEventListener('scroll', aggiornaTeleDopo, { passive: true });
  },
  attiva() { S.attivo = true; S.barra.hidden = false; disegnaBarra(); },
  disattiva() { if (S.tratto) chiudiTratto(); EXTRA[strumento()]?.lascia?.(); fineVolo(true); S.attivo = false; if (S.barra) S.barra.hidden = true; if (S.zona) delete S.zona.dataset.barra; chiudiOpzioni(); fermaInerzia(); },
  iniziaDa(e) { if (S.attivo && !S.tratto && e.pointerType === 'pen') giu(e); },
  paginaPronta() { aggiornaTeleDopo(); }, tasto, salvaOra,
  scalaCambiata() { if (S.tratto && !S.tratto.gomma) chiudiTratto(); aggiornaTeleDopo(); },
  aggiornaSegni(lista) {   // segni arrivati dalla sincronizzazione mentre il documento è aperto
    const per = new Map(D.segni.map(s => [s.chiave, s]));
    for (const s of lista) per.set(s.chiave, s);
    D.segni = [...per.values()];
    for (const i of new Set(lista.map(s => s.pagina))) ridisegnaPagina(i);
  },
  async chiudi() {
    if (S.tratto) chiudiTratto();
    EXTRA.testo?.conferma?.(); EXTRA.seleziona?.svuota?.();
    salvaDopo.subito(); await salvaOra();
    fineVolo(true); chiudiOpzioni(); fermaInerzia(); osservaZona?.disconnect(); osservaZona = null;
    for (const t of S.tele.values()) libera(t);
    S.tele.clear(); S.attivo = false; S.barra = null; S.viva = null; S.cv = null; S.zona = null; S.fatti = []; S.rifatti = [];
    if (S.errore) { S.errore(); S.errore = null; }
  }
};
