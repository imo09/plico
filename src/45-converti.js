// Altri formati (2.3): EPUB, FB2, fumetti CBZ, immagini, testo, Markdown e HTML diventano un PDF al momento dell'importazione.
// Il PDF che nasce ha il testo vero (font standard, codifica WinAnsi): si cerca, si evidenzia agganciato al testo, si annota come gli altri.
import { leggiZip } from './42-zip.js';
import { LARGHEZZE } from './44-metriche.js';
import { testoPdf, WIN } from './38-sfondi.js';

// ---------- riconoscimento ----------
export const ESTENSIONI = '.pdf,.epub,.fb2,.cbz,.txt,.md,.markdown,.html,.htm,.xhtml,.jpg,.jpeg,.png,.webp,.gif,.avif,.bmp';
export const TIPI_ACCETTATI = 'application/pdf,application/epub+zip,application/x-fictionbook+xml,application/vnd.comicbook+zip,application/x-cbz,text/plain,text/markdown,text/html,image/jpeg,image/png,image/webp,image/gif,image/avif,image/bmp,' + ESTENSIONI;
export const NOMI_FORMATO = { pdf: 'PDF', epub: 'EPUB', fb2: 'FB2', cbz: 'fumetto CBZ', immagine: 'immagine', testo: 'testo', markdown: 'Markdown', html: 'pagina HTML' };
const ext = n => (/\.([a-z0-9]+)$/i.exec(n || '') || [])[1]?.toLowerCase() || '';
export function senzaEstensione(n) { return String(n || '').replace(/\.(pdf|epub|fb2|cbz|txt|md|markdown|html?|xhtml|jpe?g|png|webp|gif|avif|bmp)$/i, '').trim() || 'Documento'; }
export function riconosci(nome, testa) {   // testa: primi byte del file (Uint8Array) -> formato o null
  const e = ext(nome), b = testa, s = new TextDecoder('latin1').decode(b.subarray(0, Math.min(b.length, 1024)));
  if (s.includes('%PDF-')) return 'pdf';
  if (b[0] === 0x50 && b[1] === 0x4b) { if (e === 'epub' || s.includes('application/epub+zip')) return 'epub'; return e === 'cbz' || e === 'zip' || e === '' ? 'cbz' : null; }
  if (b[0] === 0xff && b[1] === 0xd8 || b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 || s.startsWith('GIF8') || s.startsWith('RIFF') && s.slice(8, 12) === 'WEBP' || s.slice(4, 12) === 'ftypavif' || s.startsWith('BM')) return 'immagine';
  if (e === 'fb2' || /<FictionBook/i.test(s)) return 'fb2';
  if (e === 'md' || e === 'markdown') return 'markdown';
  if (e === 'html' || e === 'htm' || e === 'xhtml' || /^\s*(<!doctype html|<html)/i.test(s)) return 'html';
  if (e === 'txt') return 'testo';
  if (/^(jpe?g|png|webp|gif|avif|bmp)$/.test(e) && b.length) return 'immagine';
  return null;
}

// ---------- scrittore PDF minimo: pagine con flusso, font standard, immagini JPEG ----------
const FONT = ['Times-Roman', 'Times-Bold', 'Times-Italic', 'Times-BoldItalic', 'Helvetica', 'Helvetica-Bold', 'Courier'];
const lat1 = t => { const b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i) & 255; return b; };
async function comprimi(t) { return new Uint8Array(await new Response(new Blob([lat1(t)]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); }
class Scrittore {
  constructor() { this.pagine = []; this.immagini = []; }
  immagine(jpeg, w, h, comp = 3) { this.immagini.push({ jpeg, w, h, comp }); return 'Im' + this.immagini.length; }
  pagina(L, A, flusso, immagini = []) { this.pagine.push({ L, A, flusso, immagini }); }
  async pdf(titolo = '') {
    const parti = [], pos = []; let lung = 0, n = 0;
    const metti = x => { const b = typeof x === 'string' ? lat1(x) : x; parti.push(b); lung += b.length; };
    const ogg = async (corpo, flusso) => { n++; pos[n] = lung; metti(`${n} 0 obj\n`); if (flusso) { metti(corpo.replace('%L', flusso.length)); metti('\nstream\n'); metti(flusso); metti('\nendstream'); } else metti(corpo); metti('\nendobj\n'); return n; };
    metti('%PDF-1.7\n%\xE2\xE3\xCF\xD3\n');
    // 1 catalogo, 2 pagine: numeri fissi, scritti per primi con i riferimenti in avanti calcolati
    const fonti = FONT.length, nImm = this.immagini.length, primaPagina = 3 + fonti + nImm;
    await ogg('<< /Type /Catalog /Pages 2 0 R >>');
    await ogg(`<< /Type /Pages /Count ${this.pagine.length} /Kids [${this.pagine.map((_, i) => (primaPagina + 2 * i) + ' 0 R').join(' ')}] >>`);
    for (const f of FONT) await ogg(`<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`);
    for (const im of this.immagini) await ogg(`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /${im.comp === 1 ? 'DeviceGray' : im.comp === 4 ? 'DeviceCMYK' : 'DeviceRGB'} /BitsPerComponent 8 /Filter /DCTDecode${im.comp === 4 ? ' /Decode [1 0 1 0 1 0 1 0]' : ''} /Length %L >>`, im.jpeg);
    const risorse = `/Font << ${FONT.map((_, i) => `/F${i + 1} ${3 + i} 0 R`).join(' ')} >>`;
    for (const p of this.pagine) {
      const io = p.immagini.length ? ` /XObject << ${p.immagini.map(k => `/${k} ${2 + fonti + Number(k.slice(2))} 0 R`).join(' ')} >>` : '';
      await ogg(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p.L.toFixed(2)} ${p.A.toFixed(2)}] /Resources << ${risorse}${io} >> /Contents ${n + 2} 0 R >>`);
      const c = await comprimi(p.flusso);
      await ogg('<< /Length %L /Filter /FlateDecode >>', c);
    }
    const info = await ogg(`<< /Producer (plico)${titolo ? ` /Title (${testoPdf(titolo.slice(0, 200))})` : ''} >>`);
    const xref = lung;
    let x = `xref\n0 ${n + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= n; i++) x += String(pos[i]).padStart(10, '0') + ' 00000 n \n';
    metti(x + `trailer\n<< /Size ${n + 1} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    return new Blob(parti, { type: 'application/pdf' });
  }
}

// ---------- immagini: JPEG passa com'è, gli altri formati si ricodificano ----------
function misuraJpeg(b) {   // larghezza, altezza e componenti dal marcatore SOF
  let i = 2;
  while (i < b.length - 9) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1], l = (b[i + 2] << 8) | b[i + 3];
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: (b[i + 5] << 8) | b[i + 6], w: (b[i + 7] << 8) | b[i + 8], comp: b[i + 9], progressivo: m === 0xc2 };
    i += 2 + l;
  }
  return null;
}
export async function comeJpeg(dati, tipo = '', massimo = 2600) {
  const b = dati instanceof Uint8Array ? dati : new Uint8Array(await dati.arrayBuffer());
  if (b[0] === 0xff && b[1] === 0xd8) { const m = misuraJpeg(b); if (m && m.w && m.h && Math.max(m.w, m.h) <= massimo * 1.6) return { jpeg: b, ...m }; }
  const bmp = await createImageBitmap(new Blob([b], { type: tipo || undefined }));
  const k = Math.min(1, massimo / Math.max(bmp.width, bmp.height)), w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, w, h); ctx.drawImage(bmp, 0, 0, w, h); bmp.close?.();
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.88)); c.width = c.height = 0;
  return { jpeg: new Uint8Array(await blob.arrayBuffer()), w, h, comp: 3 };
}
const TIPO_IMG = /\.(jpe?g|png|webp|gif|avif|bmp)$/i;

// fumetti e immagini: una pagina per immagine, larga 595 punti, alta in proporzione
async function pdfDaImmagini(lista, titolo, avanza) {
  const sc = new Scrittore(); let i = 0;
  for (const { dati, tipo } of lista) {
    let im; try { im = await comeJpeg(dati, tipo); } catch (e) { console.error(e); continue; }
    const k = sc.immagine(im.jpeg, im.w, im.h, im.comp), L = 595.28, A = Math.round(L * im.h / im.w * 100) / 100;
    sc.pagina(L, A, `q ${L.toFixed(2)} 0 0 ${A.toFixed(2)} 0 0 cm /${k} Do Q\n`, [k]);
    avanza?.(++i / lista.length);
  }
  if (!sc.pagine.length) throw new Error('Nessuna immagine leggibile');
  return sc.pdf(titolo);
}

// ---------- testo in blocchi: { t: p|h1|h2|h3|li|quote|pre|hr|img|pagina|titolo, runs: [{ s, b, i, m }], img } ----------
const run = (s, st = {}) => ({ s, b: !!st.b, i: !!st.i, m: !!st.m });
const BLOCCHI = new Set(['p', 'div', 'section', 'article', 'header', 'footer', 'aside', 'main', 'nav', 'figure', 'figcaption', 'li', 'dt', 'dd', 'blockquote', 'pre', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'tr', 'table', 'ul', 'ol', 'dl', 'body', 'hr', 'title', 'subtitle', 'epigraph', 'poem', 'stanza', 'v', 'cite', 'text-author', 'empty-line', 'annotation']);
// da un albero DOM (HTML, XHTML o FB2) ai blocchi. immagine(nodo) -> Promise<{ dati, tipo } | null>
export async function blocchiDaDom(radice, immagine) {
  const out = []; let cur = null;
  const chiudi = () => { if (cur && cur.runs.some(r => r.s.trim())) out.push(cur); cur = null; };
  const apri = t => { chiudi(); cur = { t, runs: [] }; };
  const testo = (s, st) => { if (!cur) cur = { t: st.blocco || 'p', runs: [] }; cur.runs.push(run(s, st)); };
  const giro = async (n, st) => {
    for (const c of n.childNodes) {
      if (c.nodeType === 3) { const v = st.m ? c.nodeValue : c.nodeValue.replace(/\s+/g, ' '); if (v && (v.trim() || cur)) testo(v, st); continue; }
      if (c.nodeType !== 1) continue;
      const tag = (c.localName || c.nodeName || '').toLowerCase();
      if (tag === 'svg') { const im = c.getElementsByTagName('image')[0]; if (im) { const v = await immagine(im).catch(() => null); if (v) { chiudi(); out.push({ t: 'img', img: v }); } } continue; }
      if (['script', 'style', 'head', 'binary', 'math', 'noscript', 'template', 'description'].includes(tag)) continue;
      if (tag === 'br') { if (cur) cur.runs.push(run('\n', st)); continue; }
      if (tag === 'img' || tag === 'image') { const im = await immagine(c).catch(() => null); if (im) { chiudi(); out.push({ t: 'img', img: im }); } continue; }
      if (tag === 'hr') { chiudi(); out.push({ t: 'hr' }); continue; }
      const ns = { ...st };
      if (['b', 'strong', 'th'].includes(tag)) ns.b = true;
      if (['i', 'em', 'emphasis', 'cite', 'dfn', 'var'].includes(tag)) ns.i = true;
      if (['code', 'kbd', 'samp', 'tt'].includes(tag)) ns.m = true;
      if (BLOCCHI.has(tag)) {
        let t = 'p';
        if (/^h[1-6]$/.test(tag)) t = tag <= 'h1' ? 'h1' : tag === 'h2' ? 'h2' : 'h3';
        else if (tag === 'li') t = 'li';
        else if (tag === 'blockquote' || tag === 'epigraph' || tag === 'cite') t = 'quote';
        else if (tag === 'pre') { t = 'pre'; ns.m = true; }
        else if (tag === 'title') t = st.livello > 1 ? 'h2' : 'h1';
        else if (tag === 'subtitle') t = 'h3';
        else if (st.blocco === 'quote') t = 'quote';
        if (tag === 'section') ns.livello = (st.livello || 0) + 1;
        if (tag === 'empty-line') { chiudi(); continue; }
        if (tag === 'title' || tag === 'subtitle') { apri(t); ns.blocco = t; await giroTitolo(c, ns); chiudi(); continue; }
        if (t === 'li') { apri('li'); cur.n = st.ol ? ++st.ol.n : null; ns.blocco = 'li'; }
        else if (t !== 'p' || ['p', 'dt', 'dd', 'figcaption', 'v', 'text-author', 'tr'].includes(tag)) { apri(t); ns.blocco = t; }
        else chiudi();
        if (tag === 'ol') ns.ol = { n: 0 }; else if (tag === 'ul') ns.ol = null;
        if (t === 'quote') ns.blocco = 'quote';
        await giro(c, ns);
        if (tag === 'td' || tag === 'th') testo('   ', ns);
        chiudi();
        continue;
      }
      if (tag === 'td' || tag === 'th') { await giro(c, ns); testo('   ', ns); continue; }
      await giro(c, ns);
    }
  };
  const giroTitolo = async (n, st) => { for (const c of n.childNodes) { if (c.nodeType === 3) testo(c.nodeValue.replace(/\s+/g, ' '), st); else if (c.nodeType === 1) { if ((c.localName || '').toLowerCase() === 'p' && cur.runs.length) cur.runs.push(run(' ', st)); await giroTitolo(c, st); } } };
  await giro(radice, { livello: 0 });
  chiudi();
  for (const b of out) if (b.runs) { b.runs[0].s = b.runs[0].s.replace(/^\s+/, ''); const u = b.runs[b.runs.length - 1]; u.s = u.s.replace(/\s+$/, ''); }
  return out;
}
const leggiXml = (testo, tipo) => {
  let d = new DOMParser().parseFromString(testo, tipo);
  if (d.querySelector('parsererror')) d = new DOMParser().parseFromString(testo, 'text/html');
  return d;
};
function decodifica(bytes) {   // UTF-8, oppure la codifica dichiarata nell'XML
  const testa = new TextDecoder('latin1').decode(bytes.subarray(0, 300));
  const enc = (/encoding=["']([\w-]+)["']/i.exec(testa) || [])[1];
  try { return new TextDecoder(enc && !/utf-?8/i.test(enc) ? enc : 'utf-8').decode(bytes); } catch { return new TextDecoder('utf-8').decode(bytes); }
}
const unisciPercorso = (base, rel) => {
  const parti = (base.includes('/') ? base.slice(0, base.lastIndexOf('/') + 1) : '').concat(decodeURIComponent(rel.split('#')[0])).split('/'), out = [];
  for (const p of parti) { if (p === '..') out.pop(); else if (p && p !== '.') out.push(p); }
  return out.join('/');
};

async function blocchiEpub(file, avanza) {
  const voci = await leggiZip(file), mappa = new Map(voci.map(v => [v.nome, v]));
  const leggiTesto = async n => decodifica(await mappa.get(n).leggi());
  const cont = leggiXml(await leggiTesto('META-INF/container.xml'), 'application/xml');
  const opfNome = cont.querySelector('rootfile')?.getAttribute('full-path');
  if (!opfNome || !mappa.has(opfNome)) throw new Error('EPUB senza indice');
  const opf = leggiXml(await leggiTesto(opfNome), 'application/xml');
  const titolo = opf.getElementsByTagName('dc:title')[0]?.textContent?.trim() || opf.querySelector('title')?.textContent?.trim() || '';
  const autore = opf.getElementsByTagName('dc:creator')[0]?.textContent?.trim() || '';
  const man = new Map(); for (const it of opf.querySelectorAll('manifest > item')) man.set(it.getAttribute('id'), { href: unisciPercorso(opfNome, it.getAttribute('href')), tipo: it.getAttribute('media-type') || '', prop: it.getAttribute('properties') || '' });
  const coperta = [...man.values()].find(x => /cover-image/.test(x.prop)) || man.get(opf.querySelector('meta[name="cover"]')?.getAttribute('content'));
  const spina = [...opf.querySelectorAll('spine > itemref')].map(r => man.get(r.getAttribute('idref'))).filter(x => x && mappa.has(x.href));
  const out = [];
  if (coperta && mappa.has(coperta.href) && TIPO_IMG.test(coperta.href)) out.push({ t: 'img', img: { dati: await mappa.get(coperta.href).leggi(), tipo: coperta.tipo }, pagina: true }, { t: 'pagina' });
  else out.push({ t: 'titolo', titolo, autore }, { t: 'pagina' });
  let i = 0;
  for (const cap of spina) {
    const doc = leggiXml(await leggiTesto(cap.href), /html/.test(cap.tipo) && !/xhtml/.test(cap.tipo) ? 'text/html' : 'application/xhtml+xml');
    const corpo = doc.body || doc.documentElement;
    const blocchi = await blocchiDaDom(corpo, async n => {
      const src = n.getAttribute('src') || n.getAttribute('href') || n.getAttribute('xlink:href') || n.getAttributeNS?.('http://www.w3.org/1999/xlink', 'href');
      if (!src) return null;
      const p = unisciPercorso(cap.href, src); if (!mappa.has(p) || (coperta && p === coperta.href && i === 0)) return null;
      return { dati: await mappa.get(p).leggi(), tipo: '' };
    });
    if (blocchi.length) { if (out.length > 2 && out[out.length - 1].t !== 'pagina') out.push({ t: 'pagina' }); out.push(...blocchi); }
    avanza?.(++i / spina.length * 0.5);
  }
  return { titolo, blocchi: out };
}
async function blocchiFb2(file) {
  const d = leggiXml(decodifica(new Uint8Array(await file.arrayBuffer())), 'application/xml');
  const binari = new Map(); for (const b of d.getElementsByTagName('binary')) binari.set(b.getAttribute('id'), { b64: b.textContent.replace(/\s+/g, ''), tipo: b.getAttribute('content-type') || '' });
  const info = d.getElementsByTagName('title-info')[0];
  const titolo = info?.getElementsByTagName('book-title')[0]?.textContent?.trim() || '';
  const a = info?.getElementsByTagName('author')[0], autore = a ? [...a.children].filter(x => /name/.test(x.localName)).map(x => x.textContent.trim()).join(' ') : '';
  const daB64 = t => { const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  const img = async n => { const h = (n.getAttribute('l:href') || n.getAttribute('xlink:href') || n.getAttribute('href') || [...n.attributes].find(x => /href$/.test(x.name))?.value || '').replace(/^#/, ''); const b = binari.get(h); return b ? { dati: daB64(b.b64), tipo: b.tipo } : null; };
  const out = [];
  const cop = info?.getElementsByTagName('coverpage')[0]?.getElementsByTagName('image')[0];
  const ci = cop && await img(cop);
  out.push(ci ? { t: 'img', img: ci, pagina: true } : { t: 'titolo', titolo, autore }, { t: 'pagina' });
  for (const body of d.getElementsByTagName('body')) {
    if (body.getAttribute('name') === 'notes') out.push({ t: 'pagina' }, { t: 'h1', runs: [run('Note')] });
    out.push(...await blocchiDaDom(body, img));
  }
  return { titolo, blocchi: out };
}
function blocchiMarkdown(t) {
  const righe = t.replace(/\r\n?/g, '\n').split('\n'), out = []; let par = null, codice = null;
  const inline = s => {   // **grassetto**, *corsivo*, `codice`, [testo](url)
    const r = []; const re = /(\*\*|__)(.+?)\1|(\*|_)(?!\s)(.+?)\3|`([^`]+)`|!\[([^\]]*)\]\([^)]*\)|\[([^\]]+)\]\([^)]*\)/g; let i = 0, m;
    while ((m = re.exec(s))) { if (m.index > i) r.push(run(s.slice(i, m.index))); if (m[2]) r.push(run(m[2], { b: true })); else if (m[4]) r.push(run(m[4], { i: true })); else if (m[5]) r.push(run(m[5], { m: true })); else if (m[7]) r.push(run(m[7])); i = re.lastIndex; }
    if (i < s.length) r.push(run(s.slice(i)));
    return r;
  };
  const fine = () => { if (par) out.push(par); par = null; };
  for (const riga of righe) {
    if (codice) { if (/^\s*```/.test(riga)) { out.push(codice); codice = null; } else codice.runs.push(run(riga + '\n', { m: true })); continue; }
    if (/^\s*```/.test(riga)) { fine(); codice = { t: 'pre', runs: [] }; continue; }
    let m;
    if (!riga.trim()) { fine(); continue; }
    if ((m = /^(#{1,6})\s+(.*)$/.exec(riga))) { fine(); out.push({ t: m[1].length === 1 ? 'h1' : m[1].length === 2 ? 'h2' : 'h3', runs: inline(m[2].replace(/\s*#+\s*$/, '')) }); continue; }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(riga)) { fine(); out.push({ t: 'hr' }); continue; }
    if ((m = /^\s*[-*+]\s+(.*)$/.exec(riga))) { fine(); out.push({ t: 'li', runs: inline(m[1].replace(/^\[( |x)\]\s*/i, (x, v) => (v.trim() ? '\u2611 ' : '\u2610 '))) }); continue; }
    if ((m = /^\s*(\d+)[.)]\s+(.*)$/.exec(riga))) { fine(); out.push({ t: 'li', n: Number(m[1]), runs: inline(m[2]) }); continue; }
    if ((m = /^\s*>\s?(.*)$/.exec(riga))) { if (!par || par.t !== 'quote') { fine(); par = { t: 'quote', runs: [] }; } else par.runs.push(run(' ')); par.runs.push(...inline(m[1])); continue; }
    if (!par) par = { t: 'p', runs: [] }; else par.runs.push(run(' '));
    par.runs.push(...inline(riga.trim()));
  }
  fine(); if (codice) out.push(codice);
  return out;
}
function blocchiTesto(t) {
  return t.replace(/\r\n?/g, '\n').split(/\n\s*\n/).map(p => p.replace(/\s+$/, '')).filter(p => p.trim()).map(p => ({ t: 'p', runs: [run(p.replace(/[ \t]+/g, ' ').replace(/^\s+/, ''))] }));
}

// ---------- impaginazione: pagine A5, testo giustificato, numeri di pagina ----------
const W = LARGHEZZE;
const fontDi = r => (r.m ? 6 : r.b && r.i ? 3 : r.b ? 1 : r.i ? 2 : 0);
const nomeF = i => FONT[i];
function codici(s) { let o = ''; for (const ch of String(s).replace(/\t/g, ' ')) { const c = ch.codePointAt(0); o += c < 256 ? ch : WIN[c] ? String.fromCharCode(WIN[c]) : ch === '\u2610' || ch === '\u2611' ? (ch === '\u2611' ? '[x]' : '[ ]') : (ch.normalize('NFD')[0].charCodeAt(0) < 128 ? ch.normalize('NFD')[0] : '?'); } return o; }
function larghezza(s, f, corpo) {
  if (f === 6) return s.length * 0.6 * corpo;
  const t = W[nomeF(f)]; let w = 0;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); w += c >= 32 && c < 256 ? t[c - 32] || 500 : 500; }
  return w * corpo / 1000;
}
const esc = s => s.replace(/[\\()]/g, '\\$&').replace(/[\x80-\xff]/g, c => '\\' + c.charCodeAt(0).toString(8).padStart(3, '0'));
const STILI = { p: { corpo: 11, prima: 0, dopo: 5 }, h1: { corpo: 19, prima: 20, dopo: 12, b: true }, h2: { corpo: 15, prima: 16, dopo: 8, b: true }, h3: { corpo: 12.5, prima: 12, dopo: 6, b: true },
  li: { corpo: 11, prima: 0, dopo: 3, rientro: 16 }, quote: { corpo: 10.5, prima: 4, dopo: 8, rientro: 20, i: true }, pre: { corpo: 8.5, prima: 4, dopo: 8, m: true } };

async function pdfDaBlocchi(blocchi, titolo, avanza) {
  const L = 419.53, A = 595.28, mx = 44, mtop = 50, mgiu = 54, larg = L - 2 * mx, sc = new Scrittore();
  let flusso = '', imm = [], y = mtop, nPag = 0, vuota = true;
  const chiudiPagina = () => {
    nPag++;
    if (!vuota || imm.length) { const num = String(nPag); flusso += `BT /F5 8 Tf 0.45 0.5 0.55 rg ${(L / 2 - larghezza(num, 4, 8) / 2).toFixed(2)} ${(mgiu / 2).toFixed(2)} Td (${num}) Tj ET\n`; }
    sc.pagina(L, A, flusso, imm); flusso = ''; imm = []; y = mtop; vuota = true;
  };
  const spazio = h => { if (y + h > A - mgiu && !vuota) chiudiPagina(); };
  for (let bi = 0; bi < blocchi.length; bi++) {
    const b = blocchi[bi];
    if (b.t === 'pagina') { if (!vuota) chiudiPagina(); continue; }
    if (b.t === 'titolo') {
      const t = codici(b.titolo || titolo || 'Documento'), righe = spezza([{ s: t, f: 1 }], larg, 24);
      let yy = A * 0.32; for (const r of righe) { flusso += riga(r, mx, A - yy, 24, larg, 'centro'); yy += 30; }
      if (b.autore) { const a = codici(b.autore); flusso += `BT /F3 13 Tf ${(L / 2 - larghezza(a, 2, 13) / 2).toFixed(2)} ${(A - yy - 16).toFixed(2)} Td (${esc(a)}) Tj ET\n`; }
      vuota = false; continue;
    }
    if (b.t === 'hr') { spazio(24); y += 10; flusso += `0.6 0.65 0.7 RG 0.6 w ${(L / 2 - 40).toFixed(2)} ${(A - y).toFixed(2)} m ${(L / 2 + 40).toFixed(2)} ${(A - y).toFixed(2)} l S\n`; y += 14; vuota = false; continue; }
    if (b.t === 'img') {
      let im; try { im = await comeJpeg(b.img.dati, b.img.tipo, 1800); } catch { continue; }
      const k = sc.immagine(im.jpeg, im.w, im.h, im.comp);
      if (b.pagina) {   // copertina: tutta la pagina
        if (!vuota) chiudiPagina();
        const s = Math.min(L / im.w, A / im.h), w = im.w * s, h = im.h * s;
        flusso += `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${((L - w) / 2).toFixed(2)} ${((A - h) / 2).toFixed(2)} cm /${k} Do Q\n`; imm.push(k); vuota = false; chiudiPagina(); continue;
      }
      const alto = A - mtop - mgiu;
      let w = Math.min(larg, im.w * 0.75), h = w * im.h / im.w;
      if (h > alto) { h = alto; w = h * im.w / im.h; }
      if (y + h > A - mgiu && !vuota) chiudiPagina();
      y += 4;
      flusso += `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${(mx + (larg - w) / 2).toFixed(2)} ${(A - y - h).toFixed(2)} cm /${k} Do Q\n`; imm.push(k);
      y += h + 8; vuota = false; continue;
    }
    const st = STILI[b.t] || STILI.p, corpo = st.corpo, inter = corpo * (b.t === 'pre' ? 1.25 : 1.36);
    const pezzi = b.runs.map(r => ({ s: codici(r.s), f: fontDi({ b: r.b || st.b, i: st.i ? !r.i : r.i, m: r.m || st.m }) }));
    let rientro = st.rientro || 0, prefisso = null;
    if (b.t === 'li') prefisso = b.n ? b.n + '.' : '\x95';
    const righe = b.t === 'pre' ? pezzi.map(p => p.s).join('').replace(/\n$/, '').split('\n').flatMap(l => tagliaMono(l, larg - rientro, corpo).map(x => [{ s: x, f: 6 }])) : spezza(pezzi, larg - rientro, corpo);
    if (!vuota) y += st.prima; else if (b.t === 'h1') y += 6;
    if (/^h/.test(b.t)) spazio(inter * Math.min(3, righe.length + 2));   // un titolo non resta solo in fondo alla pagina
    righe.forEach((r, i) => {
      if (y + inter > A - mgiu && !vuota) chiudiPagina();
      const base = A - y - corpo * 0.95;
      if (i === 0 && prefisso) flusso += `BT /F1 ${corpo} Tf ${(mx + rientro - (b.n ? 16 : 11)).toFixed(2)} ${base.toFixed(2)} Td (${esc(prefisso)}) Tj ET\n`;
      const giust = (b.t === 'p' || b.t === 'quote' || b.t === 'li') && i < righe.length - 1 && !r.aCapo ? 'giusto' : 'sinistra';
      flusso += riga(r, mx + rientro, base, corpo, larg - rientro, giust);
      y += inter; vuota = false;
    });
    y += st.dopo;
    if (bi % 40 === 0) { avanza?.(0.5 + bi / blocchi.length * 0.5); await new Promise(r => setTimeout(r, 0)); }
  }
  if (!vuota || !sc.pagine.length) chiudiPagina();
  return sc.pdf(titolo);
}
function tagliaMono(l, larg, corpo) { const n = Math.max(10, Math.floor(larg / (0.6 * corpo))), o = []; for (let i = 0; i < l.length || i === 0; i += n) o.push(l.slice(i, i + n)); return o; }
// righe: [{ s, f }] parole e spazi; ogni riga ha .aCapo se finisce con un a capo forzato
function spezza(pezzi, larg, corpo) {
  const parole = [];   // { s, f, w, spazio: larghezza dello spazio dopo, aCapo }
  for (const p of pezzi) {
    const parti = p.s.split(/(\n| +)/);
    for (const x of parti) {
      if (!x) continue;
      if (x === '\n') { if (parole.length) parole[parole.length - 1].aCapo = true; else parole.push({ s: '', f: p.f, w: 0, sp: 0, aCapo: true }); continue; }
      if (/^ +$/.test(x)) { if (parole.length) parole[parole.length - 1].sp = larghezza(' ', p.f, corpo); continue; }
      const prec = parole[parole.length - 1];
      if (prec && !prec.sp && !prec.aCapo) parole.push({ s: x, f: p.f, w: larghezza(x, p.f, corpo), sp: 0, attaccata: true });   // continua la parola con un altro font
      else parole.push({ s: x, f: p.f, w: larghezza(x, p.f, corpo), sp: 0 });
    }
  }
  const righe = []; let r = [], w = 0;
  const chiudi = aCapo => { while (r.length && !r[r.length - 1].s) r.pop(); if (r.length || aCapo) { const o = r.map(x => ({ s: x.s, f: x.f, sp: x.sp })); o.aCapo = aCapo; righe.push(o); } r = []; w = 0; };
  for (const p of parole) {
    if (p.w > larg) {   // parola più lunga della riga: si spezza
      let resto = p.s;
      while (resto) { let n = resto.length; while (n > 1 && larghezza(resto.slice(0, n), p.f, corpo) > larg - w) n--; if (r.length && larghezza(resto.slice(0, n), p.f, corpo) > larg - w) { chiudi(false); continue; } r.push({ s: resto.slice(0, n), f: p.f, sp: 0 }); w += larghezza(resto.slice(0, n), p.f, corpo); resto = resto.slice(n); if (resto) chiudi(false); }
      if (r.length) r[r.length - 1].sp = p.sp; w += p.sp; if (p.aCapo) chiudi(true); continue;
    }
    if (r.length && w + p.w > larg && !p.attaccata) chiudi(false);
    r.push({ s: p.s, f: p.f, sp: p.sp }); w += p.w + p.sp;
    if (p.aCapo) chiudi(true);
  }
  chiudi(false);
  return righe;
}
function riga(r, x, y, corpo, larg, allinea) {
  const ultimo = r.length - 1;
  let w = 0, spazi = 0;
  r.forEach((p, i) => { w += larghezza(p.s, p.f, corpo); if (i < ultimo && p.sp) { w += p.sp; spazi++; } });
  let dx = 0, tw = 0;
  if (allinea === 'centro') dx = (larg - w) / 2;
  else if (allinea === 'giusto' && spazi && larg - w > 0 && (larg - w) / spazi < corpo * 0.9) tw = (larg - w) / spazi;
  let o = `BT ${(x + dx).toFixed(2)} ${y.toFixed(2)} Td ${tw ? tw.toFixed(3) + ' Tw ' : ''}`, f = -1;
  r.forEach((p, i) => {
    if (p.f !== f) { f = p.f; o += `/F${f + 1} ${corpo} Tf `; }
    const s = p.s + (i < ultimo && p.sp ? ' ' : '');
    if (s) o += `(${esc(s)}) Tj `;
  });
  return o + 'ET\n';
}

// ---------- ingresso ----------
// file -> Blob PDF. avanza(frazione) per i file lunghi
export async function convertiInPdf(file, formato, avanza) {
  const nome = senzaEstensione(file.name);
  if (formato === 'immagine') return pdfDaImmagini([{ dati: file, tipo: file.type }], nome, avanza);
  if (formato === 'cbz') {
    const voci = (await leggiZip(file)).filter(v => TIPO_IMG.test(v.nome) && !/(^|\/)(__MACOSX|\.)/.test(v.nome)).sort((a, b) => a.nome.localeCompare(b.nome, 'it', { numeric: true }));
    if (!voci.length) throw new Error('Nessuna immagine nel fumetto');
    const lista = []; for (const v of voci) lista.push({ dati: await v.leggi(), tipo: '' });
    return pdfDaImmagini(lista, nome, avanza);
  }
  if (formato === 'epub') { const { titolo, blocchi } = await blocchiEpub(file, avanza); return pdfDaBlocchi(blocchi, titolo || nome, avanza); }
  if (formato === 'fb2') { const { titolo, blocchi } = await blocchiFb2(file); return pdfDaBlocchi(blocchi, titolo || nome, avanza); }
  const testo = decodifica(new Uint8Array(await file.arrayBuffer()));
  if (formato === 'markdown') return pdfDaBlocchi(blocchiMarkdown(testo), nome, avanza);
  if (formato === 'testo') return pdfDaBlocchi(blocchiTesto(testo), nome, avanza);
  if (formato === 'html') { const d = leggiXml(testo, 'text/html'); const t = d.querySelector('title')?.textContent?.trim(); return pdfDaBlocchi(await blocchiDaDom(d.body || d.documentElement, async () => null), t || nome, avanza); }
  throw new Error('Formato non riconosciuto');
}
export const _prova = { spezza, larghezza, blocchiMarkdown, blocchiTesto, codici, misuraJpeg };
