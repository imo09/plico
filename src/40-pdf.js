// Riferimento: componi e scomponi nel browser. Dipende da pdf.js, da getStroke (perfect-freehand) e da 36-segni.js.
// componi(pdfjs, base, segni, { getStroke, pdfjs: { standardFontDataUrl, wasmUrl }, password, tolleranza, impronta }) -> PDF con i segni
// Revisione 2: "base" può essere un Uint8Array o un Blob; con "impronta" nota non si rilegge l'originale. Senza segni torna "base" com'è.
// scomponi(file) -> { base, segni, plico }: se il file non viene da plico, base è il file intero e segni è vuoto
import { poligonoDi, semplifica, asseDi, impacchetta, spacchetta } from './36-segni.js';
import { getStroke } from './35-freehand.js';
import { emetti } from './20-base.js';
import { leggi, segniDi } from './30-archivio.js';
const enc = new TextEncoder();
async function comprimi(testo) {
  const s = new Blob([testo]).stream().pipeThrough(new CompressionStream('deflate'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
async function espandi(bytes) {
  const s = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
  return await new Response(s).text();
}
function inBase64(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); }
function daBase64(t) { const s = atob(t); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
async function impronta(bytes) { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)); return Array.from(h.subarray(0, 8), x => x.toString(16).padStart(2, '0')).join(''); }

async function bloccoPlico(lung, ultimo, impr, segni) {
  let json = JSON.stringify(impacchetta(segni)), b64;
  for (;;) { b64 = inBase64(await comprimi(json)); if (!/startxref|%%EOF/.test(b64)) break; json += ' '; }
  const righe = b64.match(/.{1,76}/g).map(r => '%' + r).join('\n');
  const nl = (ultimo === 0x0a || ultimo === 0x0d) ? '' : '\n';
  return enc.encode(`${nl}%plico1 ${lung} ${impr} ${b64.length}\n${righe}\n`);
}
const linea = poli => { const a = new Array(poli.length * 3); for (let i = 0, j = 0; i < poli.length; i += 2) { a[j++] = NaN; a[j++] = NaN; a[j++] = NaN; a[j++] = NaN; a[j++] = poli[i]; a[j++] = poli[i + 1]; } return a; };
const rgb = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
function rettangolo(poli, m) { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const p of poli) for (let i = 0; i < p.length; i += 2) { if (p[i] < x0) x0 = p[i]; if (p[i] > x1) x1 = p[i]; if (p[i + 1] < y0) y0 = p[i + 1]; if (p[i + 1] > y1) y1 = p[i + 1]; } return [x0 - m, y0 - m, x1 + m, y1 + m]; }

export async function componi(pdfjs, base, segni, opzioni = {}) {
  const vivi = segni.filter(s => !s.eliminato);
  if (!vivi.length) return base;                                         // nessun segno: il file resta l'originale, byte per byte
  const blob = base instanceof Blob, lung = blob ? base.size : base.length;
  const ultimo = blob ? new Uint8Array(await base.slice(lung - 1).arrayBuffer())[0] : base[lung - 1];
  const impr = opzioni.impronta || await impronta(blob ? await base.arrayBuffer() : base);
  const coda = await bloccoPlico(lung, ultimo, impr, segni);
  const dati = new Uint8Array(lung + coda.length);
  if (blob) await copiaBlob(base, dati); else dati.set(base);
  dati.set(coda, lung);
  const compito = pdfjs.getDocument({ data: dati, password: opzioni.password, ...opzioni.pdfjs });
  const doc = await compito.promise;
  try {
    const T = pdfjs.AnnotationEditorType, st = doc.annotationStorage;
    let n = 0; const metti = v => st.setValue('pdfjs_internal_editor_plico' + (n++), v);
    const pagine = new Map();
    for (const s of vivi) { if (!pagine.has(s.pagina)) pagine.set(s.pagina, []); pagine.get(s.pagina).push(s); }
    for (const [pagina, lista] of pagine) {
      const comune = { pageIndex: pagina, rotation: 0, user: 'plico' };
      for (const s of lista) if (s.tipo === 'evidenzia') {   // 1. evidenziazioni del testo (sotto)
        const quad = [], contorni = [];
        for (const [x0, y0, x1, y1] of s.riquadri) { quad.push(x0, y1, x1, y1, x0, y0, x1, y0); contorni.push([x0, y0, x1, y0, x1, y1, x0, y1]); }
        metti({ ...comune, annotationType: T.HIGHLIGHT, rect: rettangolo(contorni, 0), color: rgb(s.colore), opacity: 1, quadPoints: quad, outlines: contorni });
      }
      const contorno = s => semplifica(s._poligono || (s._poligono = poligonoDi(s, opzioni.getStroke)), opzioni.tolleranza ?? 0.03);
      for (const s of lista) if (s.tipo === 'tratto' && s.strumento === 'evidenziatore') {   // 2. evidenziatore a mano: una nota Ink per tratto, fusione "moltiplica"
        const poli = contorno(s);
        metti({ ...comune, annotationType: T.HIGHLIGHT, rect: rettangolo([poli], 1), color: rgb(s.colore), opacity: 1, thickness: s.spessore, outlines: { outline: linea(poli), points: [asseDi(s)] } });
      }
      for (const s of lista) if (s.tipo === 'immagine' && s.dati) {                   // 2b. immagini e firme in immagine (2.2): timbro con la bitmap
        const bmp = await bitmapDa(s.dati), g = s.rot ? await ruotata(s, bmp.width / (s.rett[2] - s.rett[0]), (c, w, h) => c.drawImage(bmp, 0, 0, w, h)) : { bitmap: bmp, rect: s.rett };
        metti({ ...comune, annotationType: T.STAMP, bitmapId: 'plico_' + s.id, bitmap: g.bitmap, rect: g.rect, isSvg: false });
      }
      const perColore = new Map();                                                    // 3. penna e forme: un timbro vettoriale per colore
      for (const s of lista) if (s.tipo === 'tratto' && s.strumento !== 'evidenziatore') { if (!perColore.has(s.colore)) perColore.set(s.colore, []); perColore.get(s.colore).push(contorno(s)); }
      for (const [colore, poli] of perColore) metti({ ...comune, annotationType: T.SIGNATURE, isSignature: true, areContours: true, rect: rettangolo(poli, 1), color: rgb(colore), thickness: 0, lines: poli.map(linea) });
      for (const s of lista) if (s.tipo === 'testo') {                                // 4. testo da tastiera (sopra)
        const righe = righeTesto(s.testo, s.corpo, s.largh);
        if (!s.rot) { metti({ ...comune, annotationType: T.FREETEXT, rect: s.rett, color: rgb(s.colore), fontSize: s.corpo, value: righe.join('\n') }); continue; }
        const g = await ruotata(s, 4, (c, w, h, k) => { c.font = s.corpo * k + 'px ' + FONT_TESTO; c.fillStyle = s.colore; righe.forEach((r, i) => c.fillText(r, 0, s.corpo * k * (1 + i * 1.35))); });   // 2.5: testo ruotato come timbro
        metti({ ...comune, annotationType: T.STAMP, bitmapId: 'plico_' + s.id, bitmap: g.bitmap, rect: g.rect, isSvg: false });
      }
    }
    return await doc.saveDocument();
  } finally { await compito.destroy(); }
}

// 2.5: immagine o testo ruotati -> bitmap già ruotata e riquadro che la contiene (le note PDF di pdf.js non ruotano di angoli qualsiasi)
async function ruotata(s, k, disegna) {
  const [a, b, c, d] = s.rett, w = c - a, h = d - b, co = Math.abs(Math.cos(s.rot)), si = Math.abs(Math.sin(s.rot));
  const bw = w * co + h * si, bh = w * si + h * co, cx = (a + c) / 2, cy = (b + d) / 2;
  k = Math.max(1, Math.min(6, k, 4000 / Math.max(bw, bh)));
  const tela = new OffscreenCanvas(Math.ceil(bw * k), Math.ceil(bh * k)), ctx = tela.getContext('2d');
  ctx.translate(tela.width / 2, tela.height / 2); ctx.rotate(-s.rot); ctx.translate(-w * k / 2, -h * k / 2);
  disegna(ctx, w * k, h * k, k);
  return { bitmap: await createImageBitmap(tela), rect: [cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2] };
}
async function bitmapDa(dati) {   // data URL -> ImageBitmap, senza fetch (la regola di sicurezza non apre data: alle connessioni)
  const [testa, b64] = dati.split(','), tipo = (/data:([^;]+)/.exec(testa) || [])[1] || 'image/png';
  return createImageBitmap(new Blob([daBase64(b64)], { type: tipo }));
}
async function copiaBlob(blob, dest) {   // copia un Blob in un buffer già pronto, a pezzi, senza una seconda copia intera
  const r = blob.stream().getReader(); let pos = 0;
  for (;;) { const { done, value } = await r.read(); if (done) break; dest.set(value, pos); pos += value.length; }
}
function cercaIndietro(file, ago) {   // ultima posizione di "ago" (bytes) nel file, -1 se manca
  let i = file.length - ago.length;
  while (i >= 0) {
    i = file.lastIndexOf(ago[0], i); if (i < 0) return -1;
    let k = 1; while (k < ago.length && file[i + k] === ago[k]) k++;
    if (k === ago.length) return i;
    i--;
  }
  return -1;
}
export async function scomponi(file) {
  const esterno = { base: file, segni: [], plico: false };
  const ago = enc.encode('%plico1 ');
  const qui = cercaIndietro(file, ago);
  if (qui < 0) return esterno;
  const dec = new TextDecoder('latin1');
  const fineRiga = file.indexOf(0x0a, qui);
  const m = /^%plico1 (\d+) ([0-9a-f]{16}) (\d+)$/.exec(dec.decode(file.subarray(qui, fineRiga)));
  if (!m) return esterno;
  const lung = Number(m[1]), car = Number(m[3]);
  if (qui !== lung && qui !== lung + 1) return esterno;                 // l'intestazione sta subito dopo l'originale
  const base = file.subarray(0, lung);
  if (await impronta(base) !== m[2]) return esterno;
  let i = fineRiga + 1, b64 = '';
  while (b64.length < car && file[i] === 0x25) { const f = file.indexOf(0x0a, i); b64 += dec.decode(file.subarray(i + 1, f)); i = f + 1; }
  if (b64.length !== car) return esterno;
  const resto = dec.decode(file.subarray(i));
  if (resto.length && (resto.match(/%%EOF/g) || []).length !== 1) return esterno;   // qualcun altro ha scritto dopo plico
  try { return { base, segni: spacchetta(JSON.parse(await espandi(daBase64(b64)))), plico: true }; } catch { return esterno; }
}

// ---- aggiunte della 2.0 (non nell'appendice A2) ----
const CODA = 16 * 1048576;
// come scomponi, ma su un Blob: cerca il blocco negli ultimi 16 MB e prende l'originale come fetta, senza copiarlo
export async function scomponiBlob(file) {
  const da = Math.max(0, file.size - CODA);
  const coda = new Uint8Array(await file.slice(da).arrayBuffer());
  const esterno = { base: file, segni: [], plico: false };
  const qui = cercaIndietro(coda, enc.encode('%plico1 '));
  if (qui < 0) return esterno;   // il blocco e l'aggiornamento di pdf.js stanno negli ultimi 16 MB (500 tratti pesano circa 0,19 MB)
  const dec = new TextDecoder('latin1');
  const fineRiga = coda.indexOf(0x0a, qui);
  if (fineRiga < 0) return esterno;
  const m = /^%plico1 (\d+) ([0-9a-f]{16}) (\d+)$/.exec(dec.decode(coda.subarray(qui, fineRiga)));
  if (!m) return esterno;
  const lung = Number(m[1]), car = Number(m[3]), assoluto = da + qui;
  if (assoluto !== lung && assoluto !== lung + 1) return esterno;
  const base = file.slice(0, lung, 'application/pdf');
  if (await impronta(await base.arrayBuffer()) !== m[2]) return esterno;
  let i = fineRiga + 1, b64 = '';
  while (b64.length < car && coda[i] === 0x25) { const f = coda.indexOf(0x0a, i); if (f < 0) return esterno; b64 += dec.decode(coda.subarray(i + 1, f)); i = f + 1; }
  if (b64.length !== car) return esterno;
  const resto = dec.decode(coda.subarray(i));
  if (resto.length && (resto.match(/%%EOF/g) || []).length !== 1) return esterno;
  try { return { base, segni: spacchetta(JSON.parse(await espandi(daBase64(b64)))), plico: true, impronta: m[2] }; } catch { return esterno; }
}

let pronto = null;
export function carica() {
  return pronto || (pronto = (async () => {
    const pdfjs = await import('./lib/pdfjs/pdf.min.mjs');
    globalThis.pdfjsLib = pdfjs;                               // serve prima di caricare il visore
    const visore = await import('./lib/pdfjs/pdf_viewer.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('lib/pdfjs/pdf.worker.min.mjs', location.href).href;
    const OPZIONI = { standardFontDataUrl: new URL('lib/pdfjs/standard_fonts/', location.href).href,
      wasmUrl: new URL('lib/pdfjs/wasm/', location.href).href,
      cMapUrl: new URL('lib/pdfjs/cmaps/', location.href).href, cMapPacked: true, isEvalSupported: false };
    class TrasportoBlob extends pdfjs.PDFDataRangeTransport {
      constructor(blob) { super(blob.size, null); this.blob = blob; }
      requestDataRange(da, a) {
        this.blob.slice(da, a).arrayBuffer().then(b => this.onDataRange(da, new Uint8Array(b)), e => console.error('Lettura del PDF', e));
      }
    }
    return { pdfjs, visore, OPZIONI, TrasportoBlob };
  })().catch(e => { pronto = null; throw e; }));
}

// apre un PDF a pezzi dal Blob. chiediPassword(sbagliata) -> Promise<string|null>
export async function apriDocumento(blob, { chiediPassword } = {}) {
  const { pdfjs, OPZIONI, TrasportoBlob } = await carica();
  const compito = pdfjs.getDocument({ range: new TrasportoBlob(blob), length: blob.size, rangeChunkSize: 1048576, disableAutoFetch: true, disableStream: true, ...OPZIONI });
  let password = null;
  if (chiediPassword) compito.onPassword = async (rispondi, motivo) => {
    const p = await chiediPassword(motivo === pdfjs.PasswordResponses.INCORRECT_PASSWORD);
    if (p === null) { compito.destroy(); return; }
    password = p; rispondi(p);
  };
  const doc = await compito.promise;
  return { compito, doc, password: () => password };
}

// immagini decodificate per lo schermo: quando una è pronta, chi disegna viene avvisato
const IMMAGINI = new Map();
export function immagineDi(dati) {
  let v = IMMAGINI.get(dati);
  if (!v) { const img = new Image(); v = { img, pronta: false }; IMMAGINI.set(dati, v); img.onload = () => { v.pronta = true; emetti('immagine:pronta'); }; img.src = dati; }
  return v.pronta ? v.img : null;
}
export function precaricaImmagini(lista) {
  return Promise.all(lista.filter(s => s.tipo === 'immagine' && !s.eliminato).map(s => new Promise(ok => { if (immagineDi(s.dati)) ok(); else { const v = IMMAGINI.get(s.dati); v.img.addEventListener('load', ok, { once: true }); v.img.addEventListener('error', ok, { once: true }); } })));
}
export const FONT_TESTO = 'Helvetica, Arial, "Liberation Sans", sans-serif';
let misuratore = null;
// righe del testo: con "largh" (punti PDF, 2.5) le parole vanno a capo dentro il riquadro, come nella casella mentre scrivi
export function righeTesto(testo, corpo, largh) {
  misuratore ||= document.createElement('canvas').getContext('2d');
  misuratore.font = corpo + 'px ' + FONT_TESTO;
  const out = [];
  for (const riga of String(testo).split('\n')) {
    if (!largh) { out.push(riga); continue; }
    let r = '';
    for (let parola of riga.split(/(?<=\s)/)) {
      if (r && misuratore.measureText(r + parola.trimEnd()).width > largh - 2) { out.push(r.trimEnd()); r = ''; }
      while (misuratore.measureText(parola.trimEnd()).width > largh - 2 && parola.length > 1) {   // parola più larga del riquadro: si spezza
        let i = 1; while (i < parola.length && misuratore.measureText(parola.slice(0, i + 1)).width <= largh - 2) i++;
        out.push(parola.slice(0, i)); parola = parola.slice(i);
      }
      r += parola;
    }
    out.push(r.trimEnd());
  }
  return out;
}
export function misuraTesto(testo, corpo, largh) {   // in punti PDF, con le stesse regole del FreeText di pdf.js (interlinea 1,35)
  const righe = righeTesto(testo, corpo, largh);
  return { w: largh || Math.max(4, ...righe.map(r => misuratore.measureText(r).width)) + 2, h: righe.length * 1.35 * corpo, righe };
}
// disegna i segni di una pagina su un contesto: sx, sy = pixel della tela per px CSS del viewport
// ordine (punto 116): evidenziazioni, immagini, penna e forme, testo
export function disegnaSegni(ctx, lista, viewport, sx, sy, { evidenziatori = true, penne = true, miscela = false } = {}) {
  const vivi = lista.filter(s => !s.eliminato && !s._nascosto);
  ctx.save();
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  ctx.transform(...viewport.transform);
  const riempi = s => {
    const p = s._poligono || (s._poligono = poligonoDi(s, getStroke));
    if (p.length < 6) return;
    ctx.beginPath(); ctx.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
    ctx.closePath(); ctx.fillStyle = s.colore; ctx.fill();
  };
  if (evidenziatori) {
    if (miscela) ctx.globalCompositeOperation = 'multiply';
    for (const s of vivi) if (s.tipo === 'evidenzia') { ctx.fillStyle = s.colore; for (const [a, b, c, d] of s.riquadri) ctx.fillRect(a, b, c - a, d - b); }
    for (const s of vivi) if (s.tipo === 'tratto' && s.strumento === 'evidenziatore') riempi(s);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
  if (!penne) return;
  const inVista = (x, y) => viewport.convertToViewportPoint(x, y);
  ctx.save(); ctx.setTransform(sx, 0, 0, sy, 0, 0);
  for (const s of vivi) if (s.tipo === 'immagine') {
    const img = immagineDi(s.dati); if (!img) continue;
    const [a, b] = inVista(s.rett[0], s.rett[3]), [c, d] = inVista(s.rett[2], s.rett[1]), w = Math.abs(c - a), h = Math.abs(d - b);
    ctx.save(); ctx.translate((a + c) / 2, (b + d) / 2); ctx.rotate(-(s.rot || 0));
    ctx.drawImage(img, -w / 2, -h / 2, w, h); ctx.restore();
  }
  ctx.restore();
  ctx.save(); ctx.setTransform(sx, 0, 0, sy, 0, 0); ctx.transform(...viewport.transform);
  for (const s of vivi) if (s.tipo === 'tratto' && s.strumento !== 'evidenziatore') riempi(s);
  ctx.restore();
  ctx.save(); ctx.setTransform(sx, 0, 0, sy, 0, 0);
  for (const s of vivi) if (s.tipo === 'testo' && s.testo) {
    const fs = s.corpo * viewport.scale, [x, y] = inVista(s.rett[0], s.rett[3]), [x2, y2] = inVista(s.rett[2], s.rett[1]);
    ctx.save(); ctx.translate((x + x2) / 2, (y + y2) / 2); ctx.rotate(-(s.rot || 0)); ctx.translate(-(x + x2) / 2, -(y + y2) / 2);
    ctx.font = fs + 'px ' + FONT_TESTO; ctx.fillStyle = s.colore; ctx.textBaseline = 'alphabetic';
    righeTesto(s.testo, s.corpo, s.largh).forEach((r, i) => ctx.fillText(r, x, y + fs + i * 1.35 * fs));
    ctx.restore();
  }
  ctx.restore();
}

// miniatura della prima pagina con i suoi segni, larga 320 px, in WebP
export async function miniatura(doc, segni) {
  const pagina = await doc.getPage(1);
  const v1 = pagina.getViewport({ scale: 1 });
  const viewport = pagina.getViewport({ scale: 320 / v1.width });
  const c = document.createElement('canvas');
  c.width = Math.round(viewport.width); c.height = Math.round(viewport.height);
  const ctx = c.getContext('2d', { alpha: false });
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, c.width, c.height);
  await pagina.render({ canvasContext: ctx, canvas: c, viewport }).promise;
  await precaricaImmagini((segni || []).filter(s => s.pagina === 0));
  disegnaSegni(ctx, (segni || []).filter(s => s.pagina === 0), viewport, c.width / viewport.width, c.height / viewport.height, { miscela: true });
  const b = await new Promise(r => c.toBlob(r, 'image/webp', 0.8));
  c.width = c.height = 0;
  return b;
}

// il file da dare fuori: l'originale con i segni (punto 110), oppure l'originale identico se non ci sono segni
export async function fileDi(scheda, { password, segni } = {}) {
  const base = await leggi('basi', scheda.id);
  if (!base) throw new Error('Manca il PDF originale di "' + scheda.nome + '" su questo dispositivo.');
  const lista = segni || await segniDi(scheda.id);
  if (!lista.some(s => !s.eliminato)) return base;
  const { pdfjs, OPZIONI } = await carica();
  const out = await componi(pdfjs, base, lista, { getStroke, pdfjs: OPZIONI, password, impronta: scheda.impronta });
  return out instanceof Blob ? out : new Blob([out], { type: 'application/pdf' });
}
