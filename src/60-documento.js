// Documento: visore pdf.js, Lettura, barra in alto, pagina, ricerca nel testo, menu del documento.
import { $, el, emetti, ascolta, limita, stretta, rimanda, numero } from './20-base.js';
import { icona, bottoneCiclo, bottoneIcona, menu, avviso, chiedi, striscia, indietro, vai, chiudiUltimo, livelliAperti, apriLivello } from './25-interfaccia.js';
import { leggi, scrivi, segniDi, imposta } from './30-archivio.js';
import { carica, apriDocumento, miniatura } from './40-pdf.js';
import { E, togliEsterno } from './48-esterni.js';
import { L, salvaScheda, impostaL, rinomina, sposta, preferito, condividi, salvaCopia, dettagli, spostaNelCestino, dimenticaMiniatura, importa } from './50-libreria.js';

// stato del documento aperto. "strumenti" lo registra 65-scrittura.js
export const D = { aperto: false, scheda: null, segni: [], compito: null, doc: null, v: null, bus: null, contenitore: null, stato: 'lettura', password: null, strumenti: null, miniDaRifare: false, radice: null, fondo: null, ultimaPenna: -1e9, intero: false };

// ---------- 2.3: la penna e il tasto Indietro ----------
// Su alcuni tablet Samsung il tasto della S Pen arriva al browser anche come "Indietro": prima chiudeva il documento.
// Finché un documento è aperto c'è un livello di fondo che intercetta Indietro: se la penna era appena vicina allo schermo
// lo ignora (in Scrittura accende o spegne la gomma, 2.5); altrimenti esce dallo schermo intero, poi da Scrittura, e solo dopo torna alla libreria.
const pennaRecente = () => performance.now() - D.ultimaPenna < 1500;
for (const t of ['pointerdown', 'pointermove', 'pointerover', 'pointerup']) addEventListener(t, e => { if (e.pointerType === 'pen') D.ultimaPenna = performance.now(); }, { capture: true, passive: true });
let guardiaDoc = null;
function armaGuardiaDoc() {
  if (guardiaDoc || !D.aperto) return;
  guardiaDoc = apriLivello(motivo => {
    guardiaDoc = null;
    if (motivo !== 'indietro' || !D.aperto) return;
    if (pennaRecente()) { if (D.stato === 'scrittura') emetti('penna:indietro'); armaGuardiaDoc(); return; }   // 2.5: in Scrittura diventa la gomma
    if (D.intero) { schermoIntero(false); armaGuardiaDoc(); return; }
    if (D.stato === 'scrittura') { impostaStato('lettura', { daUtente: true }); armaGuardiaDoc(); return; }
    indietro();
  }, { fondo: true });
}

// ---------- 2.3: schermo intero, in Lettura e in Scrittura ----------
export async function schermoIntero(acceso = !D.intero) {
  if (!D.radice) return;
  D.intero = acceso;
  D.radice.classList.toggle('intero', acceso);
  for (const b of D.radice.querySelectorAll('.esci-intero, .indicatore-intero')) b.hidden = !acceso;
  try {
    if (acceso && !document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    if (!acceso && document.fullscreenElement) await document.exitFullscreen();
  } catch { /* il browser non lo concede: resta la vista senza barre */ }
  emetti('documento:intero', acceso);
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && D.intero) { D.intero = false; D.radice?.classList.remove('intero'); for (const b of D.radice?.querySelectorAll('.esci-intero, .indicatore-intero') || []) b.hidden = true; } });

const MIN = 0.5, MAX = 5;
export const stratoLettura = () => D.stato === 'lettura';
export function vistaPagina(n) { return D.v?.getPageView(n); }   // n da 0

export function mostraSalvataggio(salvando) {
  const n = D.radice?.querySelector('.salvataggio'); if (!n) return;
  n.replaceChildren(icona(salvando ? 'attesa' : 'fatto'), el('span', { testo: salvando ? 'Salvataggio in corso' : 'Salvato' }));
}

function aggiornaIndicatore() {
  if (!D.radice || !D.v) return;
  const n = D.v.currentPageNumber, t = D.doc?.numPages ?? '-';
  for (const b of D.radice.querySelectorAll('.indicatore, .indicatore-intero')) { b.textContent = n + ' / ' + t; b.setAttribute('aria-label', 'Pagina ' + n + ' di ' + t + ', scorri le pagine'); }
  scorri?.aggiorna(n);
}

// ---------- 2.4: barra per scorrere le pagine ----------
// Si apre toccando il numero di pagina (in alto, o in schermo intero il numero accanto al pulsante per uscire).
// Mostra tutte le pagine in fila, con un punto su quelle che hanno segni: trascinando il dito si passa subito alla pagina
// sotto il dito, con l'anteprima. Si chiude al primo tocco fuori dalla barra (sulla pagina o su un altro pulsante), con Esc o Indietro.
let scorri = null;
const anteprime = new Map();
async function anteprimaPagina(n) {
  if (anteprime.has(n)) return anteprime.get(n);
  const p = (async () => {
    const doc = D.doc; if (!doc) return null;
    const pg = await doc.getPage(n), v0 = pg.getViewport({ scale: 1 }), k = 84 / v0.width, d = Math.min(2, devicePixelRatio || 1);
    const vp = pg.getViewport({ scale: k * d }), c = el('canvas', { width: Math.ceil(vp.width), height: Math.ceil(vp.height), style: { width: Math.ceil(vp.width / d) + 'px', height: Math.ceil(vp.height / d) + 'px' } });
    await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    return c;
  })().catch(() => null);
  anteprime.set(n, p);
  if (anteprime.size > 60) anteprime.delete(anteprime.keys().next().value);
  return p;
}
export function chiudiScorri() { if (!scorri) return false; scorri.chiudi(); return true; }
export function apriScorri() {
  if (!D.doc || !D.v || !D.radice) return;
  if (scorri) { scorri.chiudi(); return; }
  chiudiCerca();
  const tot = D.doc.numPages, conSegni = new Set(D.segni.filter(x => !x.eliminato).map(x => x.pagina));
  const binario = el('div.binario', { role: 'slider', tabindex: '0', 'aria-label': 'Trascina per scorrere le pagine', 'aria-valuemin': '1', 'aria-valuemax': String(tot) });
  const fila = el('div.fila-pagine' + (tot > 160 ? '.fitta' : ''));
  if (tot <= 160) for (let i = 0; i < tot; i++) fila.append(el('span.tacca' + (conSegni.has(i) ? '.segnata' : '')));
  else for (const i of conSegni) fila.append(el('span.punto-segni', { style: { left: ((i + 0.5) / tot * 100) + '%' } }));
  const cursore = el('span.cursore-pagine', { 'aria-hidden': 'true' });
  const bolla = el('div.bolla-pagina', { 'aria-hidden': 'true', hidden: true }, el('div.bolla-anteprima'), el('span.bolla-numero'));
  binario.append(fila, cursore, bolla);
  const numero_ = el('span.scorri-numero', { 'aria-hidden': 'true' });
  const barra = el('div.barra-scorri', { role: 'group', 'aria-label': 'Barra delle pagine' }, numero_, binario,
    bottoneIcona('vai', 'Vai alla pagina', () => { chiudiScorri(); vaiAPagina(); }), bottoneIcona('chiudi', 'Chiudi la barra delle pagine', () => chiudiScorri()));
  D.radice.querySelector('.zona').append(barra);
  let attuale = D.v.currentPageNumber, trascina = null, rafPag = 0, voluta = attuale, richiesta = 0;
  const frazione = n => (tot === 1 ? 0.5 : (n - 1) / (tot - 1));
  const mostra = n => {
    attuale = n; numero_.textContent = n + ' / ' + tot;
    binario.setAttribute('aria-valuenow', String(n)); binario.setAttribute('aria-valuetext', 'Pagina ' + n + ' di ' + tot);
    cursore.style.left = (frazione(n) * 100) + '%';
    if (tot <= 160) { fila.querySelector('.qui')?.classList.remove('qui'); fila.children[n - 1]?.classList.add('qui'); }
  };
  const anteprimaDi = n => {
    bolla.style.left = (frazione(n) * 100) + '%'; bolla.querySelector('.bolla-numero').textContent = 'Pagina ' + n;
    const r = ++richiesta;
    anteprimaPagina(n).then(c => { if (r !== richiesta || !c) return; bolla.querySelector('.bolla-anteprima').replaceChildren(c.cloneNode ? copiaTela(c) : c); });
  };
  const vaiA = n => {
    n = limita(n, 1, tot); if (n === attuale && n === voluta) return;
    mostra(n); voluta = n;
    if (!rafPag) rafPag = requestAnimationFrame(() => { rafPag = 0; if (D.v && D.v.currentPageNumber !== voluta) D.v.currentPageNumber = voluta; });
  };
  const daPunto = x => { const r = binario.getBoundingClientRect(); return Math.round(limita((x - r.left) / Math.max(1, r.width), 0, 1) * (tot - 1)) + 1; };
  binario.addEventListener('pointerdown', e => {
    e.preventDefault(); trascina = e.pointerId; try { binario.setPointerCapture(e.pointerId); } catch {}
    binario.classList.add('attivo'); bolla.hidden = false;
    const n = daPunto(e.clientX); vaiA(n); anteprimaDi(n);
  });
  binario.addEventListener('pointermove', e => { if (trascina !== e.pointerId) return; e.preventDefault(); const n = daPunto(e.clientX); if (n !== attuale) { vaiA(n); anteprimaDi(n); } });
  const lascia = e => { if (trascina !== e.pointerId) return; trascina = null; binario.classList.remove('attivo'); bolla.hidden = true; };
  binario.addEventListener('pointerup', lascia); binario.addEventListener('pointercancel', lascia);
  binario.addEventListener('keydown', e => {
    const passi = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: 10, PageUp: -10 };
    if (e.key in passi) { e.preventDefault(); vaiA(attuale + passi[e.key]); }
    else if (e.key === 'Home') { e.preventDefault(); vaiA(1); } else if (e.key === 'End') { e.preventDefault(); vaiA(tot); }
    else if (e.key === 'Escape') { e.preventDefault(); chiudiScorri(); }
  });
  const fuori = e => { if (!barra.contains(e.target) && !e.target.closest?.('.indicatore, .indicatore-intero')) chiudiScorri(); };
  let chiuso = false;
  const chiusura = () => {
    if (chiuso) return; chiuso = true;
    document.removeEventListener('pointerdown', fuori, true);
    cancelAnimationFrame(rafPag); barra.remove(); scorri = null;
    for (const b of D.radice?.querySelectorAll('.indicatore, .indicatore-intero') || []) b.setAttribute('aria-expanded', 'false');
  };
  const chiudiLivello = apriLivello(chiusura);
  scorri = { chiudi: () => { chiudiLivello(); chiusura(); }, aggiorna: n => { if (trascina === null && n !== attuale) { voluta = n; mostra(n); } } };
  for (const b of D.radice.querySelectorAll('.indicatore, .indicatore-intero')) b.setAttribute('aria-expanded', 'true');
  setTimeout(() => document.addEventListener('pointerdown', fuori, true), 0);
  mostra(attuale);
  binario.focus({ preventScroll: true });
}
function copiaTela(c) { const n = el('canvas', { width: c.width, height: c.height, style: { width: c.style.width, height: c.style.height } }); n.getContext('2d').drawImage(c, 0, 0); return n; }
const salvaPosizione = rimanda(async () => {
  const s = D.scheda; if (!s || !D.v) return;
  s.pagina = D.v.currentPageNumber; s.aperto = Date.now();
  try { await salvaScheda(s, { metadati: false }); } catch (e) { console.error(e); }
}, 800);

export async function vaiAPagina() {
  if (!D.doc) return;
  const t = D.doc.numPages;
  const v = await chiedi('Vai alla pagina', { tipo: 'number', etichetta: 'Pagina, da 1 a ' + t, valore: D.v.currentPageNumber, min: 1, max: t, ok: 'Vai',
    controlla: x => (/^\d+$/.test(x) && +x >= 1 && +x <= t ? '' : 'Scrivi un numero da 1 a ' + t + '.') });
  if (v) D.v.currentPageNumber = Number(v);
}

// ---------- ricerca nel testo ----------
let barraCerca = null;
export function cerca() {
  if (!D.doc) return;
  chiudiScorri();
  if (barraCerca) { barraCerca.querySelector('input').focus(); barraCerca.querySelector('input').select(); return; }
  const campo = el('input', { type: 'search', placeholder: 'Cerca nel testo', 'aria-label': 'Cerca nel testo', enterkeyhint: 'search' });
  const esito = el('span.esito', { role: 'status' });
  const manda = (tipo, indietro = false) => D.bus.dispatch('find', { source: null, type: tipo, query: campo.value, caseSensitive: false, entireWord: false, highlightAll: true, findPrevious: indietro, matchDiacritics: false });
  campo.addEventListener('input', () => manda(''));
  campo.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); manda('again', e.shiftKey); } if (e.key === 'Escape') { e.preventDefault(); chiudiCerca(); } });
  barraCerca = el('div.barra-cerca', { role: 'search' }, icona('lente'), campo, esito,
    bottoneIcona('su', 'Risultato precedente', () => manda('again', true)), bottoneIcona('giu', 'Risultato successivo', () => manda('again', false)), bottoneIcona('chiudi', 'Chiudi la ricerca', chiudiCerca));
  barraCerca._esito = esito;
  D.radice.querySelector('.zona').append(barraCerca);
  campo.focus();
}
export function chiudiCerca() {
  if (!barraCerca) return false;
  barraCerca.remove(); barraCerca = null;
  D.bus?.dispatch('findbarclose', { source: null });
  return true;
}
function esitoRicerca({ matchesCount, state }) {
  if (!barraCerca) return;
  const q = barraCerca.querySelector('input').value.trim();
  const tot = matchesCount?.total ?? 0, i = matchesCount?.current ?? 0;
  barraCerca._esito.textContent = !q ? '' : (state === 1 || !tot) ? 'Nessun risultato' : i + ' di ' + tot;
}

// ---------- stato: Lettura e Scrittura (punto 58) ----------
export async function impostaStato(nuovo, { daUtente = false } = {}) {
  if (!D.aperto || (nuovo === 'scrittura' && D.scheda?.esterno)) return;   // 2.7: in sola lettura non si scrive
  if (daUtente) {
    if (nuovo === 'lettura' && L.imp.haPenna) impostaL('letturaScelta', true);   // in memoria subito, sul disco dopo
    if (nuovo === 'scrittura') impostaL('letturaScelta', false);
  }
  D.stato = nuovo;
  D.contenitore.classList.toggle('lettura', nuovo === 'lettura');
  D.contenitore.classList.toggle('scrittura', nuovo === 'scrittura');
  D.radice.querySelector('.scrivi').hidden = nuovo !== 'lettura' || !!D.scheda.esterno;
  if (nuovo === 'scrittura') D.strumenti?.attiva(); else D.strumenti?.disattiva();
}

// ---------- ingrandimento ----------
export function ingrandisci(fattore, origine) {
  if (!D.v) return;
  const nuova = limita(D.v.currentScale * fattore, MIN, MAX);
  if (Math.abs(nuova - D.v.currentScale) < 0.005) return;
  D.v.updateScale({ scaleFactor: nuova / D.v.currentScale, origin: origine, drawingDelay: 400 });
}
// due dita in Lettura (punto 143): touch non passivi; con due tocchi si ingrandisce
// doppio tocco (2.2): ingrandisce al doppio attorno al punto, oppure torna alla misura iniziale
let ultimoTocco = null;
export function toccoDoppio(x, y) {
  const ora = performance.now(), u = ultimoTocco;
  ultimoTocco = { ora, x, y };
  if (!u || ora - u.ora > 320 || Math.hypot(x - u.x, y - u.y) > 30 || !D.v) return false;
  ultimoTocco = null;
  const base = D.scalaBase || D.v.currentScale;
  if (D.v.currentScale > base * 1.3) D.v.currentScaleValue = stretta() ? 'page-width' : 'auto';
  else D.v.updateScale({ scaleFactor: limita(base * 2, MIN, MAX) / D.v.currentScale, origin: [x, y], drawingDelay: 200 });
  return true;
}
function gestoLettura(c) {
  let g = null, tocco = null;
  c.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && D.stato === 'lettura' && e.isPrimary) tocco = { x: e.clientX, y: e.clientY, t: performance.now() }; else tocco = null; });
  c.addEventListener('pointerup', e => {
    if (!tocco || e.pointerType !== 'touch' || D.stato !== 'lettura') return;
    if (performance.now() - tocco.t < 250 && Math.hypot(e.clientX - tocco.x, e.clientY - tocco.y) < 10) toccoDoppio(e.clientX, e.clientY);
    tocco = null;
  });
  c.addEventListener('pointercancel', () => { tocco = null; });
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const centro = t => [(t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2];
  c.addEventListener('touchstart', e => {
    if (D.stato !== 'lettura' || e.touches.length !== 2) return;
    e.preventDefault(); g = { d0: dist(e.touches), s0: D.v.currentScale, c: centro(e.touches) };
  }, { passive: false });
  c.addEventListener('touchmove', e => {
    if (!g || D.stato !== 'lettura') return;
    if (e.touches.length !== 2) { g = null; return; }
    e.preventDefault();
    const obiettivo = limita(g.s0 * dist(e.touches) / g.d0, MIN, MAX), ce = centro(e.touches);
    const pan = [ce[0] - g.c[0], ce[1] - g.c[1]]; g.c = ce;
    if (Math.abs(obiettivo - D.v.currentScale) >= 0.01) D.v.updateScale({ scaleFactor: obiettivo / D.v.currentScale, origin: ce, drawingDelay: 400, pan });
    else if (pan[0] || pan[1]) { c.scrollLeft -= pan[0]; c.scrollTop -= pan[1]; }
  }, { passive: false });
  const fine = e => { if (e.touches.length < 2) g = null; };
  c.addEventListener('touchend', fine); c.addEventListener('touchcancel', fine);
  c.addEventListener('wheel', e => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    ingrandisci(Math.exp(-e.deltaY / 300), [e.clientX, e.clientY]);
  }, { passive: false });
}
// in Lettura la penna è un segnale: se plico non ha ancora scelto Leggi, passa a Scrittura
function sentePenna(c) {
  const sente = e => {
    if (e.pointerType !== 'pen' || D.stato !== 'lettura' || D.scheda?.esterno) return;
    if (L.imp.letturaScelta && L.imp.haPenna) return;
    if (!L.imp.haPenna) impostaL('haPenna', true);
    if (L.imp.letturaScelta) return;
    impostaStato('scrittura').then(() => { if (e.type === 'pointerdown') D.strumenti?.iniziaDa?.(e); });
  };
  c.addEventListener('pointermove', sente); c.addEventListener('pointerdown', sente); c.addEventListener('pointerover', sente);
}

// ---------- tasti (punto 63) ----------
function tasti(e) {
  if (!D.aperto || livelliAperti()) return;
  const inCampo = e.target.closest?.('input, textarea, [contenteditable]');
  const ctrl = e.ctrlKey || e.metaKey;
  if (ctrl && (e.key === 'f' || e.key === 'F')) { e.preventDefault(); cerca(); return; }
  if (inCampo) return;
  if (ctrl && (e.key === '+' || e.key === '=')) { e.preventDefault(); ingrandisci(1.1); return; }
  if (ctrl && e.key === '-') { e.preventDefault(); ingrandisci(1 / 1.1); return; }
  if (D.strumenti?.tasto?.(e)) return;
  if (e.key === 'Escape') { if (chiudiScorri() || chiudiCerca()) { e.preventDefault(); return; } if (D.intero) { e.preventDefault(); schermoIntero(false); return; } }
  if (e.key === 'F11' || ((e.key === 'f' || e.key === 'F') && D.stato === 'lettura' && !ctrl && !e.altKey)) { e.preventDefault(); schermoIntero(); return; }
  if (ctrl || e.altKey) return;
  const c = D.contenitore, h = c.clientHeight;
  const passi = { ArrowDown: 60, ArrowUp: -60, PageDown: h * 0.9, PageUp: -h * 0.9, ' ': e.shiftKey ? -h * 0.9 : h * 0.9 };
  if (e.key in passi) { e.preventDefault(); c.scrollBy({ top: passi[e.key] }); }
  if (e.key === 'ArrowRight') { e.preventDefault(); c.scrollBy({ left: 60 }); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); c.scrollBy({ left: -60 }); }
  if (e.key === 'Home' && !e.shiftKey) { e.preventDefault(); D.v.currentPageNumber = 1; }
  if (e.key === 'End' && !e.shiftKey) { e.preventDefault(); D.v.currentPageNumber = D.doc.numPages; }
}
addEventListener('keydown', tasti);

// ---------- menu del documento aperto (punto 77) ----------
// 2.7: il PDF aperto in sola lettura entra in libreria e si riapre alla stessa pagina, pronto per scriverci
async function aggiungiEsterno() {
  const est = E.attuale; if (!est || !D.scheda?.esterno) return;
  const pagina = D.v?.currentPageNumber || 1;
  const [s] = await importa([est.file], { cartella: null });
  if (!s) return;
  s.pagina = pagina; await salvaScheda(s, { metadati: false });
  await togliEsterno(est.voce.id);
  vai('#doc-' + s.id, { sostituisci: true });
}
function menuAperto(ancora) {
  const s = D.scheda;
  if (s.esterno) return menu(ancora, [
    { testo: 'Aggiungi alla libreria', icona: 'importa', fai: aggiungiEsterno },
    { separatore: true },
    { testo: 'Cerca nel testo', icona: 'lente', fai: cerca },
    { testo: 'Vai alla pagina', icona: 'vai', valore: D.v ? D.v.currentPageNumber + ' / ' + D.doc.numPages : '', fai: vaiAPagina },
    { testo: 'Scorri le pagine', icona: 'pagine', fai: apriScorri },
    { testo: D.intero ? 'Esci dallo schermo intero' : 'Schermo intero', icona: D.intero ? 'finestra' : 'schermo', fai: () => schermoIntero() }
  ], { titolo: s.nome });
  menu(ancora, [
    { testo: 'Cerca nel testo', icona: 'lente', fai: cerca },
    { testo: 'Vai alla pagina', icona: 'vai', valore: D.v ? D.v.currentPageNumber + ' / ' + D.doc.numPages : '', fai: vaiAPagina },
    { testo: 'Scorri le pagine', icona: 'pagine', fai: apriScorri },
    { testo: 'Pagine', icona: 'pagine', fai: () => emetti('azione:pagine') },
    { testo: 'Aggiungi pagine o documenti', icona: 'inserisci', fai: () => emetti('azione:inserisci', { dopo: (D.v?.currentPageNumber || 1) - 1 }) },
    { testo: 'Sfondo del foglio', icona: 'sfondo', fai: () => emetti('azione:sfondo') },
    { testo: D.intero ? 'Esci dallo schermo intero' : 'Schermo intero', icona: D.intero ? 'finestra' : 'schermo', fai: () => schermoIntero() },
    { separatore: true },
    { testo: 'Rinomina', icona: 'rinomina', fai: rinominaAperto },
    { testo: 'Sposta in una cartella', icona: 'cartella', fai: () => sposta(s) },
    { testo: s.preferito ? 'Togli dai preferiti' : 'Aggiungi ai preferiti', icona: 'stella', fai: () => preferito(s) },
    { separatore: true },
    { testo: 'Condividi', icona: 'condividi', fai: condividiAperto },
    { testo: 'Salva una copia', icona: 'copia', fai: async () => { await D.strumenti?.salvaOra(); salvaCopia(s, D.password); } },
    { separatore: true },
    { testo: 'Dettagli', icona: 'dettagli', fai: () => dettagli(s) },
    { separatore: true },
    { testo: 'Sposta nel cestino', icona: 'cestino', pericolo: true, fai: () => spostaNelCestino(s, { dopo: () => indietro() }) }
  ], { titolo: s.nome });
}
async function condividiAperto() { await D.strumenti?.salvaOra(); condividi(D.scheda, D.password); }
async function rinominaAperto() { if (!D.scheda.esterno && await rinomina(D.scheda)) { D.radice.querySelector('.titolo').textContent = D.scheda.nome; document.title = D.scheda.nome + ' - plico'; } }
// ---------- apertura e chiusura ----------
// ricarica: lo stesso documento con le pagine cambiate; restano (2.6) lettura o scrittura e l'ingrandimento. pagina: dove andare
export async function apri(idd, { ricarica = false, pagina } = {}) {
  if (D.aperto && D.scheda?.id === idd && !ricarica) return;
  const prima = ricarica && D.v ? { stato: D.stato, scala: D.v.currentScaleValue } : null;
  await chiudi({ silenzioso: ricarica });
  const est = E.attuale?.voce.id === idd ? E.attuale : null;   // 2.7: sola lettura, il PDF si legge dal file e non dall'archivio
  const s = est ? est.voce : L.docs.get(idd) || await leggi('documenti', idd);
  if (!s || s.rimosso) { avviso('Questo documento non c\'è più.'); vai('#libreria', { sostituisci: true }); return; }
  const base = est ? est.file : await leggi('basi', idd);
  if (!base) { avviso('Il PDF di questo documento non è ancora su questo dispositivo. Arriverà con la sincronizzazione.', { durata: 6000 }); vai('#libreria', { sostituisci: true }); return; }
  if (pagina) s.pagina = pagina;
  D.scheda = s; D.segni = est ? [] : await segniDi(idd); D.aperto = true; D.miniDaRifare = false; D.password = null;
  const stretto = stretta();

  const contenitore = el('div.visore.lettura', { tabindex: '-1' }, el('div.pdfViewer'));
  const scriviBtn = el('button.tondo.scrivi', { type: 'button', 'aria-label': 'Scrivi', title: 'Scrivi', hidden: true, onclick: () => impostaStato('scrittura', { daUtente: true }) }, icona('penna'));   // compare a documento pronto
  const zona = el('div.zona', null, contenitore, scriviBtn, el('div.copertura', { testo: 'Apro il documento' }));
  const titoli = el('button.titoli', { type: 'button', title: 'Rinomina', onclick: rinominaAperto }, el('span.titolo', { testo: s.nome, translate: 'no' }), el('span.salvataggio'));
  const puntini = bottoneIcona('puntini', 'Altre azioni', e => menuAperto(e.currentTarget));
  const testa = el('header.testa-doc', null,
    bottoneIcona('indietro', 'Torna alla libreria', () => indietro()), titoli,
    est ? el('span.pillola-sola', { title: 'Questo PDF non è salvato in plico' }, icona('occhio'), el('span', { testo: 'Sola lettura' })) : null,
    est ? el('button.btn.primario.piccolo.aggiungi-libreria', { type: 'button', title: 'Aggiungi alla libreria', onclick: aggiungiEsterno }, icona('importa'), el('span', { testo: 'Aggiungi alla libreria' })) : null,
    el('button.indicatore', { type: 'button', onclick: apriScorri, testo: '- / -', title: 'Scorri le pagine', 'aria-expanded': 'false' }),
    bottoneIcona('lente', 'Cerca nel testo (Ctrl+F)', cerca, 'bi solo-largo'), bottoneIcona('schermo', 'Schermo intero (F)', () => schermoIntero(true), 'bi solo-largo'), est ? null : bottoneIcona('condividi', 'Condividi il PDF con i segni', condividiAperto, 'bi solo-largo'), bottoneCiclo(), puntini);
  const esciIntero = el('button.esci-intero', { type: 'button', 'aria-label': 'Esci dallo schermo intero', title: 'Esci dallo schermo intero (Esc)', hidden: true, onclick: () => schermoIntero(false) }, icona('finestra'));
  const indicatoreIntero = el('button.indicatore-intero', { type: 'button', onclick: apriScorri, testo: '- / -', title: 'Scorri le pagine', 'aria-expanded': 'false', hidden: true });
  zona.append(esciIntero, indicatoreIntero);
  D.radice = el('div.documento' + (D.intero ? '.intero' : ''), null, testa, zona);
  if (D.intero) esciIntero.hidden = indicatoreIntero.hidden = false;
  D.contenitore = contenitore;
  $('#app').replaceChildren(D.radice);
  document.title = s.nome + ' - plico';
  mostraSalvataggio(false);

  let pdf;
  try {
    pdf = await carica();
    const aperto = await apriDocumento(base, { chiediPassword: sbagliata => chiedi('Questo PDF è protetto', { tipo: 'password', etichetta: 'Password', ok: 'Apri', sotto: sbagliata ? 'Password non corretta. Riprova.' : 'plico non salva la password: la chiede a ogni apertura.' }) });
    if (D.scheda?.id !== idd) { aperto.compito.destroy(); return; }
    D.compito = aperto.compito; D.doc = aperto.doc; D.password = aperto.password();
  } catch (e) {
    if (D.scheda?.id !== idd) return;
    D.aperto = false; D.scheda = null;
    if (e?.name !== 'PasswordException' && !/destroy|Worker was/i.test(String(e?.message))) { console.error(e); avviso('Questo file non è un PDF leggibile.', { durata: 5000 }); }
    vai('#libreria', { sostituisci: true });
    return;
  }
  const { pdfjs, visore } = pdf;
  D.bus = new visore.EventBus();
  const link = new visore.PDFLinkService({ eventBus: D.bus, externalLinkTarget: visore.LinkTarget.BLANK, externalLinkRel: 'noopener noreferrer nofollow' });
  const trova = new visore.PDFFindController({ eventBus: D.bus, linkService: link });
  D.v = new visore.PDFViewer({ container: contenitore, viewer: contenitore.firstChild, eventBus: D.bus, linkService: link, findController: trova,
    textLayerMode: 1, annotationMode: pdfjs.AnnotationMode.ENABLE, annotationEditorMode: pdfjs.AnnotationEditorType.DISABLE, removePageBorders: true, maxCanvasPixels: matchMedia('(pointer: coarse)').matches ? 8388608 : 16777216 });   // revisione 3: meno memoria grafica su tablet e telefono
  link.setViewer(D.v);
  D.link = link; D.trova = trova;
  D.bus.on('pagesinit', () => {
    D.v.currentScaleValue = stretto ? 'page-width' : 'auto';
    D.scalaBase = D.v.currentScale;
    if (prima && +prima.scala > 0) D.v.currentScaleValue = prima.scala;
    const p = limita(s.pagina || 1, 1, D.doc.numPages);
    if (p > 1) D.v.currentPageNumber = p; else contenitore.scrollTop = 0;   // la prima pagina col suo margine in alto
    aggiornaIndicatore();
    zona.querySelector('.copertura')?.remove();
  });
  D.bus.on('pagechanging', () => { aggiornaIndicatore(); salvaPosizione(); });
  // 2.4: si riadatta la misura solo se cambia la larghezza (o, per "pagina intera", anche l'altezza). Entrando e uscendo dallo
  // schermo intero, e quando le barre di sistema compaiono, cambia quasi sempre solo l'altezza: prima ogni volta pdf.js
  // ridisegnava tutte le pagine e le tele dei segni, e si vedevano dei lampi.
  let misura = { w: contenitore.clientWidth, h: contenitore.clientHeight }, rafMisura = 0;
  new ResizeObserver(() => {
    if (rafMisura) return;
    rafMisura = requestAnimationFrame(() => {
      rafMisura = 0;
      const v = D.v, w = contenitore.clientWidth, h = contenitore.clientHeight;
      if (!v || !w || !h) return;
      const cambiaW = Math.abs(w - misura.w) > 1, cambiaH = Math.abs(h - misura.h) > 1;
      misura = { w, h };
      if (!cambiaW && !(cambiaH && v.currentScaleValue === 'page-fit')) return;
      if (['auto', 'page-width', 'page-fit'].includes(v.currentScaleValue)) v.currentScaleValue = v.currentScaleValue;
    });
  }).observe(contenitore);
  D.bus.on('updatefindmatchescount', esitoRicerca);
  D.bus.on('updatefindcontrolstate', esitoRicerca);
  D.bus.on('pagerendered', e => D.strumenti?.paginaPronta(e));
  D.bus.on('scalechanging', () => D.strumenti?.scalaCambiata?.());
  D.v.setDocument(D.doc); link.setDocument(D.doc); trova.setDocument(D.doc);
  gestoLettura(contenitore); sentePenna(contenitore);
  contenitore.addEventListener('contextmenu', e => { if (e.pointerType === 'pen' || pennaRecente()) e.preventDefault(); });   // tasto della penna: niente menu del browser
  D.strumenti?.prepara(zona);

  // se il numero di pagine non era noto (PDF protetto importato), ora lo è
  if (s.pagine !== D.doc.numPages) { s.pagine = D.doc.numPages; salvaScheda(s, { metadati: false }); }
  if (s.protetto && !(await leggi('miniature', s.id))) D.miniDaRifare = true;
  s.aperto = Date.now(); salvaScheda(s, { metadati: false });
  if (!est) await impostaL('ultimoAperto', s.id);

  const inScrittura = !est && (L.apriInScrittura === s.id || (L.imp.haPenna && !L.imp.letturaScelta));
  L.apriInScrittura = null;
  await impostaStato(prima ? prima.stato : inScrittura ? 'scrittura' : 'lettura');
  armaGuardiaDoc();
  emetti('documento:aperto', { id: s.id });
}

export async function chiudi({ silenzioso = false } = {}) {
  if (!D.aperto && !D.compito) return;
  const s = D.scheda, password = D.password;
  chiudiCerca(); chiudiScorri(); anteprime.clear();
  if (guardiaDoc && !silenzioso) { const g = guardiaDoc; guardiaDoc = null; g(); }   // ricaricando, la guardia resta
  if (D.intero && !silenzioso) await schermoIntero(false);
  try { await D.strumenti?.chiudi(); } catch (e) { console.error(e); }
  salvaPosizione.subito();
  if (s && D.v) { s.pagina = D.v.currentPageNumber || s.pagina; s.aperto = Date.now(); try { await salvaScheda(s, { metadati: false }); } catch (e) { console.error(e); } }
  if (s && D.doc && D.miniDaRifare) {
    try { const m = await miniatura(D.doc, D.segni); if (m) { await scrivi('miniature', m, s.id); dimenticaMiniatura(s.id); } } catch (e) { console.error(e); }
  }
  const compito = D.compito;
  try { D.v?.setDocument(null); D.link?.setDocument(null); D.trova?.setDocument(null); } catch {}
  D.v = null; D.doc = null; D.compito = null; D.bus = null; D.aperto = false; D.scheda = null; D.segni = []; D.password = null; D.radice = null; D.contenitore = null;
  if (compito) setTimeout(() => compito.destroy().catch(() => {}), 800);   // il visore vecchio finisce le letture in corso, poi si libera (niente errori "Transport destroyed")
  if (s && !silenzioso && !s.esterno) emetti('documento:chiuso', { id: s.id, password });
}
ascolta('libreria:cambiata', ({ doc } = {}) => {   // un cambio dalla sincronizzazione o da un menu: tieni aggiornato il titolo
  if (D.aperto && doc === D.scheda?.id && D.radice) { const t = D.radice.querySelector('.titolo'); if (t) t.textContent = D.scheda.nome; }
});
