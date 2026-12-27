// Pannello Pagine (2.2, 2.3): miniature delle pagine; per ogni PDF aggiungi pagine vuote, documenti della libreria o file
// del dispositivo nel punto voluto, sposta, elimina, cambia lo sfondo dei fogli di plico.
// Le pagine si cambiano con doc.extractPages di pdf.js; i segni e gli sfondi seguono le loro pagine. Annulla rimette tutto com'era.
import { el, sha16, ascolta, limita, id as nuovoIdSegno } from './20-base.js';
import { icona, bottoneIcona, foglio, menu, avviso, conferma, segmenti } from './25-interfaccia.js';
import { leggi, insieme, togliSegniDi, segniDi } from './30-archivio.js';
import { pulito } from './36-segni.js';
import { disegnaSegni, precaricaImmagini, apriDocumento, scomponiBlob } from './40-pdf.js';
import { pdfVuoto } from './41-vuoto.js';
import { L, salvaScheda, sfondiDi, comePdf, leggiIntervallo, ordinaElementi, scegliFile } from './50-libreria.js';
import { formatoPersonale, MM } from './38-sfondi.js';
import { scegliSfondo, nomeDi, anteprima } from './55-fogli.js';
import { D, apri } from './60-documento.js';

// sfondi della scheda dopo un cambio: mappa porta l'indice vecchio nel nuovo (-1 = tolta); aggiunte: [[indice nuovo, spec]]
function rimappa(vecchi, mappa, totale, aggiunte = []) {
  const out = Array(totale).fill(null);
  vecchi.forEach((v, i) => { const n = mappa(i); if (n >= 0 && n < totale) out[n] = v; });
  for (const [k, v] of aggiunte) out[k] = v;
  return out;
}

// infos: per doc.extractPages. segniNuovi: segni da aggiungere (già con id e pagina nuova). sfondi: array lungo totale
async function cambiaPagine(descrizione, infos, mappa, totale, { sfondi, segniNuovi = [], vaiA } = {}) {
  const s = D.scheda; if (!s || !D.doc) return false;
  await D.strumenti?.salvaOra();
  const prima = { base: await leggi('basi', s.id), segni: D.segni.map(pulito), pagine: s.pagine, peso: s.peso, impronta: s.impronta, sfondi: s.sfondi, stile: s.stile };
  const vecchi = sfondiDi(s);
  let bytes;
  try { bytes = await D.doc.extractPages(infos); }
  catch (e) { console.error(e); avviso('plico non riesce a cambiare le pagine di questo PDF.', { durata: 5000 }); return false; }
  const base = new Blob([bytes], { type: 'application/pdf' }), ora = Date.now(), cambiati = [];
  for (const x of D.segni) {
    const n = mappa(x.pagina); if (n === x.pagina) continue;
    if (n < 0) { if (!x.eliminato) { x.eliminato = true; x.modificato = ora; cambiati.push(pulito(x)); } continue; }
    x.pagina = n; x.modificato = ora; cambiati.push(pulito(x));
  }
  for (const x of segniNuovi) cambiati.push({ ...pulito(x), doc: s.id, chiave: s.id + ':' + x.id, modificato: ora });
  const nuovi = sfondi || rimappa(vecchi, mappa, totale);
  s.sfondi = nuovi.some(Boolean) ? nuovi : null;
  s.pagine = totale; s.peso = base.size; s.impronta = await sha16(bytes);
  await insieme([{ archivio: 'basi', valore: base, chiave: s.id }, ...cambiati.map(v => ({ archivio: 'segni', valore: v }))]);
  await salvaScheda(s);
  await apri(s.id, { ricarica: true, pagina: vaiA });
  D.miniDaRifare = true;
  avviso(descrizione, { azione: { testo: 'Annulla', fai: async () => {
    s.pagine = prima.pagine; s.peso = prima.peso; s.impronta = prima.impronta; s.sfondi = prima.sfondi; s.stile = prima.stile;
    await togliSegniDi(s.id);
    await insieme([{ archivio: 'basi', valore: prima.base, chiave: s.id }, ...prima.segni.map(v => ({ archivio: 'segni', valore: { ...v, modificato: Date.now() } }))]);
    await salvaScheda(s); await apri(s.id, { ricarica: true }); D.miniDaRifare = true;
  } } });
  return true;
}
async function elimina(k) {
  const n = D.doc.numPages;
  if (n <= 1) { avviso('Un documento ha almeno una pagina.'); return; }
  const conSegni = D.segni.some(s => s.pagina === k && !s.eliminato);
  if (conSegni && !(await conferma('La pagina ' + (k + 1) + ' ha dei segni. Eliminarla insieme ai suoi segni?', { ok: 'Elimina' }))) return;
  await cambiaPagine('Pagina ' + (k + 1) + ' eliminata', [{ document: null, excludePages: [k] }], i => (i < k ? i : i === k ? -1 : i - 1), n - 1);
}
async function sposta(k, j) {
  const n = D.doc.numPages; if (j < 0 || j >= n || j === k) return;
  const ordine = Array.from({ length: n }, (_, i) => i); ordine.splice(k, 1); ordine.splice(j, 0, k);
  const pos = Array.from({ length: n }, (_, i) => ordine.indexOf(i));
  await cambiaPagine('Pagina spostata', [{ document: null, pageIndices: pos }], i => pos[i], n);
}
async function misuraDi(k) {
  const pg = await D.doc.getPage(Math.max(1, Math.min(D.doc.numPages, k + 1))), [x0, y0, x1, y1] = pg.view;
  return pg.rotate % 180 !== 0 ? [y1 - y0, x1 - x0] : [x1 - x0, y1 - y0];
}
const formatoDi = async k => { const [w, h] = await misuraDi(k); return formatoPersonale(w / MM, h / MM); };
// sfondo proposto per una pagina nuova: quello della pagina vicina se è un foglio di plico, altrimenti il predefinito delle impostazioni
export function sfondoProposto(k) {
  const v = D.scheda ? sfondiDi(D.scheda)[Math.max(0, k)] : null;
  return v || L.imp.sfondoPagina || 'bianco';
}
// aggiunge "quante" pagine vuote dopo l'indice k (-1 = in testa)
export async function aggiungiDopo(k, spec = sfondoProposto(k), quante = 1, vaiA) {
  const n = D.doc.numPages, misura = await misuraDi(Math.max(0, k));
  const bianca = pdfVuoto(quante, spec, misura);
  const aggiunte = Array.from({ length: quante }, (_, j) => [k + 1 + j, spec]);
  return cambiaPagine(quante === 1 ? 'Pagina aggiunta' : quante + ' pagine aggiunte', [{ document: null }, { document: bianca, insertAfter: k }],
    i => (i <= k ? i : i + quante), n + quante, { sfondi: rimappa(sfondiDi(D.scheda), i => (i <= k ? i : i + quante), n + quante, aggiunte), vaiA });
}
// ---------- 2.6: in fondo al documento, continuando a trascinare, si aggiungono fogli uguali all'ultimo ----------
// In Scrittura il trascinamento lo misura 65-scrittura.js, in Lettura gli eventi qui sotto. Vale anche per i PDF importati, per prendere
// appunti in coda: il foglio ha il formato dell'ultima pagina e lo sfondo predefinito. Oltre la soglia ogni tratto in più è un foglio in più.
const SOGLIA = 110, PASSO = 80, MASSIMO = 5;
let tiro = 0, nodoTiro = null, occupato = false;
const fogliTirati = () => (tiro < SOGLIA ? 0 : Math.min(MASSIMO, 1 + Math.floor((tiro - SOGLIA) / PASSO)));
function togliTiro() { tiro = 0; nodoTiro?.remove(); nodoTiro = null; }
function mostraTiro() {
  if (!nodoTiro?.isConnected) {
    const k = D.doc.numPages - 1, foglio_ = el('div.tira-foglio');
    nodoTiro = el('div.tira-fogli', { role: 'status' }, foglio_, el('span.tira-testo'));
    D.radice.querySelector('.zona').append(nodoTiro);
    misuraDi(k).then(([w, h]) => foglio_.replaceChildren(anteprima(sfondoProposto(k), 64, formatoPersonale(w / MM, h / MM)))).catch(() => {});
  }
  const n = fogliTirati(), testo = !n ? 'Continua a trascinare per aggiungere un foglio' : n === 1 ? 'Rilascia per aggiungere un foglio' : 'Rilascia per aggiungere ' + n + ' fogli';
  if (nodoTiro._n !== n) { if (n) navigator.vibrate?.(8); nodoTiro._n = n; nodoTiro.lastChild.textContent = testo; }
  nodoTiro.classList.toggle('pronto', n > 0);
  nodoTiro.style.setProperty('--tiro', limita(tiro / SOGLIA, 0, 1));
}
D.fondo = {
  tira(dy) {   // true se il movimento va al foglio nuovo e non allo scorrimento
    const c = D.contenitore; if (!c || !D.doc || occupato || !dy) return tiro > 0;
    if (!tiro && (dy < 0 || c.scrollTop + c.clientHeight < c.scrollHeight - 2)) return false;
    tiro = Math.max(0, tiro + dy);
    if (tiro) mostraTiro(); else togliTiro();
    return true;
  },
  lascia(annulla = false) {   // true se c'era un trascinamento oltre il fondo
    if (!tiro) return false;
    const n = annulla ? 0 : fogliTirati(), breve = tiro < 12; togliTiro();
    if (n && D.doc) { const k = D.doc.numPages - 1; occupato = true; aggiungiDopo(k, sfondoProposto(k), n, k + 2).catch(e => console.error(e)).finally(() => { occupato = false; }); }
    return !breve;
  }
};
ascolta('documento:aperto', () => {
  const c = D.contenitore; let y = null; togliTiro();
  if (D.scheda?.esterno) return;   // 2.7: in sola lettura non si aggiungono fogli
  c.addEventListener('touchstart', e => { if (D.stato !== 'lettura') return; if (e.touches.length > 1) D.fondo.lascia(true); y = e.touches.length === 1 ? e.touches[0].clientY : null; }, { passive: true });
  c.addEventListener('touchmove', e => { if (y === null || D.stato !== 'lettura') return; const q = e.touches[0].clientY; D.fondo.tira(y - q); y = q; }, { passive: true });
  c.addEventListener('touchend', () => { if (D.stato === 'lettura' && y !== null) { y = null; D.fondo.lascia(); } });
  c.addEventListener('touchcancel', () => { if (y !== null) { y = null; D.fondo.lascia(true); } });
});
// inserisce dopo l'indice k dei documenti: parti = [{ nome, base (Blob), segni, sfondi, tenute (indici o null) }]
export async function inserisciDocumenti(k, parti) {
  const n = D.doc.numPages, infos = [{ document: null }], aggiunte = [], segniNuovi = [];
  let ofs = 0;
  for (const p of parti) {
    let a; try { a = await apriDocumento(p.base); }
    catch (e) { avviso(e?.name === 'PasswordException' ? '"' + p.nome + '" è protetto da password: non si può inserire.' : '"' + p.nome + '" non si apre.', { durata: 6000 }); return false; }
    const tot = a.doc.numPages; a.compito.destroy().catch(() => {});
    const tenute = (p.tenute?.length ? p.tenute.filter(x => x >= 0 && x < tot) : Array.from({ length: tot }, (_, x) => x));
    if (!tenute.length) continue;
    const esclusi = []; for (let x = 0; x < tot; x++) if (!tenute.includes(x)) esclusi.push(x);
    infos.push({ document: new Uint8Array(await p.base.arrayBuffer()), insertAfter: k, ...(esclusi.length ? { excludePages: esclusi } : {}) });
    const posto = new Map(tenute.map((x, j) => [x, k + 1 + ofs + j]));
    for (const x of p.segni || []) if (!x.eliminato && posto.has(x.pagina)) segniNuovi.push({ ...x, id: nuovoIdSegno(), chiave: null, pagina: posto.get(x.pagina) });
    tenute.forEach((x, j) => aggiunte.push([k + 1 + ofs + j, p.sfondi?.[x] ?? null]));
    ofs += tenute.length;
  }
  if (!ofs) { avviso('Nessuna pagina da inserire.'); return false; }
  const mappa = i => (i <= k ? i : i + ofs);
  const testo = parti.length === 1 ? '"' + parti[0].nome + '" inserito' : parti.length + ' documenti inseriti';
  return cambiaPagine(testo + (ofs === 1 ? ' (1 pagina)' : ' (' + ofs + ' pagine)'), infos, mappa, n + ofs,
    { sfondi: rimappa(sfondiDi(D.scheda), mappa, n + ofs, aggiunte), segniNuovi });
}
// cambia lo sfondo della pagina k o di tutti i fogli di plico. Le pagine che vengono da un PDF restano come sono.
async function cambiaSfondo(k, spec, tutto) {
  const s = D.scheda, n = D.doc.numPages, sfondi = sfondiDi(s);
  const quali = tutto ? sfondi.map((v, i) => (v ? i : -1)).filter(i => i >= 0) : [k];
  if (!quali.length) { avviso('Questo documento non ha fogli di plico: lo sfondo si cambia solo sulle pagine create in plico.', { durata: 6000 }); return false; }
  const esclusi = new Set(quali), infos = [{ document: null, excludePages: quali }];
  for (const i of quali) {
    let prima = 0; for (let j = 0; j < i; j++) if (!esclusi.has(j)) prima++;
    infos.push({ document: pdfVuoto(1, spec, await misuraDi(i)), insertAfter: prima - 1 });
  }
  const nuovi = sfondi.map((v, i) => (esclusi.has(i) ? spec : v));
  const fatto = await cambiaPagine(tutto ? 'Sfondo cambiato in tutto il documento' : 'Sfondo della pagina ' + (k + 1) + ' cambiato', infos, i => i, n, { sfondi: nuovi });
  if (fatto && tutto && quali.length < n) avviso('Sfondo cambiato sui fogli di plico; le pagine del PDF restano come sono.', { durata: 5000 });
  return fatto;
}
export async function sceltaSfondo(k = (D.v?.currentPageNumber || 1) - 1) {
  if (!D.doc) return;
  const s = D.scheda, sfondi = sfondiDi(s), attuale = sfondi[k];
  const ciSonoFogli = sfondi.some(Boolean);
  if (!attuale && !ciSonoFogli) {
    if (await conferma('Questa pagina viene dal PDF: il suo sfondo non si cambia. Aggiungere dopo una pagina vuota con lo sfondo che scegli?', { ok: 'Aggiungi una pagina' })) inserisci({ dopo: k, scelta: 'vuota' });
    return;
  }
  const r = await scegliSfondo({ titolo: 'Sfondo del foglio', sotto: attuale ? 'Pagina ' + (k + 1) + ': ' + nomeDi(attuale) : 'La pagina ' + (k + 1) + ' viene dal PDF: puoi cambiare gli altri fogli di plico.', attuale: attuale || sfondi.find(Boolean), formato: await formatoDi(k), conAmbito: true });
  if (!r) return;
  if (r.ambito === 'pagina' && !attuale) { avviso('La pagina ' + (k + 1) + ' viene dal PDF: scegli "Tutto il documento" per cambiare i fogli di plico.', { durata: 6000 }); return; }
  await cambiaSfondo(k, r.spec, r.ambito === 'tutto');
}

// finestra "Aggiungi": pagine vuote, documenti della libreria, file del dispositivo, prima o dopo una pagina o alla fine
export function inserisci({ dopo = (D.v?.currentPageNumber || 1) - 1, scelta } = {}) {
  if (!D.doc || !D.scheda) return;
  const n = D.doc.numPages;
  let dove = dopo >= n - 1 ? 'fine' : 'dopo', f;
  const indice = () => (dove === 'fine' ? n - 1 : dove === 'prima' ? dopo - 1 : dopo);
  const voce = (ic, titolo, sotto, fai) => el('button.voce-inserisci', { type: 'button', onclick: fai }, icona(ic), el('span', null, el('b', { testo: titolo }), el('small', { testo: sotto })));
  const vuota = async () => {
    f.chiudi();
    const k = indice(), r = await scegliSfondo({ titolo: 'Pagine vuote', sotto: k < 0 ? 'In testa al documento' : 'Dopo la pagina ' + (k + 1), attuale: sfondoProposto(Math.max(0, k)), formato: await formatoDi(k), ok: 'Aggiungi', conQuante: true });
    if (r) await aggiungiDopo(k, r.spec, r.quante || 1);
  };
  const dallaLibreria = () => { f.chiudi(); sceltaLibreria(indice()); };
  const dalDispositivo = () => { f.chiudi(); daDispositivo(indice()); };
  if (scelta === 'vuota') { f = { chiudi() {} }; vuota(); return; }
  const posti = [['prima', 'Prima di pag. ' + (dopo + 1)], ['dopo', 'Dopo pag. ' + (dopo + 1)], ['fine', 'Alla fine']].filter(([v]) => !(v === 'dopo' && dopo === n - 1));
  const corpo = el('div.inserisci',
    null,
    el('div.fila-sfondo', null, el('span.etichetta-sfondo', { testo: 'Dove' }), segmenti(posti, dove, 'Dove inserire', v => { dove = v; })),
    voce('vuoto', 'Pagine vuote', 'Con lo sfondo e il modello che scegli', vuota),
    voce('libro', 'Un documento della libreria', 'Tutte le pagine o solo alcune, con i loro segni', dallaLibreria),
    voce('importa', 'File dal dispositivo', 'PDF, ePub, fumetti CBZ, immagini, testi: anche più di uno', dalDispositivo));
  f = foglio({ titolo: 'Aggiungi pagine o documenti', contenuto: corpo, classe: 'foglio-inserisci', azioni: [{ testo: 'Annulla', fai: c => c() }] });
}
function sceltaLibreria(k) {
  const s = D.scheda;
  const docs = [...L.docs.values()].filter(d => d.id !== s.id && !d.cestino).sort((a, b) => (b.aperto || b.creato || 0) - (a.aperto || a.creato || 0));
  if (!docs.length) { avviso('Nella libreria non ci sono altri documenti.'); return; }
  let filtro = '', scelto = null, f;
  const campoPagine = el('input.campo.intervallo', { type: 'text', placeholder: 'Tutte', 'aria-label': 'Pagine da inserire, per esempio 1-3, 5', title: 'Pagine da inserire, per esempio 1-3, 5' });
  const lista = el('div.lista-libreria', { role: 'listbox', 'aria-label': 'Documenti' });
  const disegna = () => lista.replaceChildren(...docs.filter(d => !filtro || d.nome.toLowerCase().includes(filtro)).slice(0, 200).map(d =>
    el('button.riga-libreria', { type: 'button', role: 'option', 'aria-selected': String(scelto === d), onclick: () => { scelto = d; disegna(); } },
      icona('documenti'), el('span', null, el('b', { testo: d.nome }), el('small', { testo: d.pagine === 1 ? '1 pagina' : (d.pagine || '?') + ' pagine' })))));
  disegna();
  const corpo = el('div.sceglie-libreria', null,
    el('input.campo', { type: 'search', placeholder: 'Cerca', 'aria-label': 'Cerca un documento', oninput: e => { filtro = e.target.value.trim().toLowerCase(); disegna(); } }),
    lista,
    el('label.fila-sfondo', null, el('span.etichetta-sfondo', { testo: 'Pagine' }), campoPagine));
  f = foglio({ titolo: 'Inserisci un documento', sotto: k < 0 ? 'In testa al documento' : 'Dopo la pagina ' + (k + 1), contenuto: corpo, classe: 'foglio-libreria', azioni: [
    { testo: 'Annulla', fai: c => c() },
    { testo: 'Inserisci', primario: true, fai: async c => {
      if (!scelto) { avviso('Scegli un documento.'); return; }
      const tenute = leggiIntervallo(campoPagine.value, scelto.pagine || 9999);
      if (tenute === undefined) { avviso('Pagine: scrivi per esempio 1-3, 5.'); return; }
      c();
      await inserisciDocumenti(k, [{ nome: scelto.nome, base: await leggi('basi', scelto.id), segni: await segniDi(scelto.id), sfondi: sfondiDi(scelto), tenute }]);
    } }] });
}
async function daDispositivo(k) {
  const files = await new Promise(r => scegliFile({ dopo: r }));
  if (!files?.length) return;
  const attesa = avviso(files.length === 1 ? 'Preparo "' + files[0].name + '"' : 'Preparo ' + files.length + ' file', { durata: 120000 });
  const parti = [];
  try {
    for (const file of files) {
      const r = await comePdf(file); if (!r) continue;
      let base = r.pdf, segni = [];
      if (r.formato === 'pdf') try { const sc = await scomponiBlob(r.pdf); base = sc.base.type === 'application/pdf' ? sc.base : new Blob([sc.base], { type: 'application/pdf' }); segni = sc.segni || []; } catch {}
      parti.push({ nome: r.nome, base, segni, sfondi: null, tenute: null });
    }
  } finally { attesa?.remove?.(); }
  if (!parti.length) return;
  let ordinate = parti;
  if (parti.length > 1) {
    const voci = [];
    for (const p of parti) { let pagine = 0; try { const a = await apriDocumento(p.base); pagine = a.doc.numPages; a.compito.destroy().catch(() => {}); } catch {} voci.push({ ...p, pagine, sotto: pagine === 1 ? '1 pagina' : pagine + ' pagine' }); }
    const r = await ordinaElementi(voci, { titolo: 'Inserisci ' + voci.length + ' file', soloUnisci: true, ok: 'Inserisci', senzaNome: true });
    if (!r) return;
    ordinate = r.voci.map(v => ({ ...v, tenute: v.tenute }));
  }
  await inserisciDocumenti(k, ordinate);
}

// miniature delle pagine, disegnate solo quando entrano in vista
async function disegnaMiniatura(cv, i) {
  try {
    const pg = await D.doc.getPage(i + 1), v1 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: 110 / v1.width });
    const d = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(vp.width * d); cv.height = Math.round(vp.height * d);
    cv.style.aspectRatio = vp.width + ' / ' + vp.height;
    const ctx = cv.getContext('2d', { alpha: false }); ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, cv.width, cv.height);
    await pg.render({ canvasContext: ctx, canvas: cv, viewport: vp, transform: [d, 0, 0, d, 0, 0] }).promise;
    const segni = D.segni.filter(s => s.pagina === i && !s.eliminato);
    await precaricaImmagini(segni);
    disegnaSegni(ctx, segni, vp, d, d, { miscela: true });
  } catch (e) { /* il documento è stato chiuso */ }
}
export function apriPannello() {
  if (!D.aperto || !D.doc) return;
  const n = D.doc.numPages, attuale = (D.v?.currentPageNumber || 1) - 1, sfondi = sfondiDi(D.scheda);
  let f;
  const fai = azione => async () => { f.chiudi(); if (await azione()) {} if (D.aperto) setTimeout(apriPannello, 60); };
  const osserva = new IntersectionObserver(voci => { for (const v of voci) if (v.isIntersecting) { osserva.unobserve(v.target); disegnaMiniatura(v.target, Number(v.target.dataset.i)); } }, { rootMargin: '200px' });
  const griglia = el('div.griglia-pagine', { role: 'list' });
  // punto di inserimento: un "+" fra una miniatura e l'altra
  const fessura = k => el('button.fessura', { type: 'button', 'aria-label': 'Aggiungi dopo la pagina ' + (k + 1), title: 'Aggiungi qui', onclick: () => { f.chiudi(); inserisci({ dopo: k }); } }, icona('piu'));
  for (let i = 0; i < n; i++) {
    const cv = el('canvas.mini-pagina', { 'data-i': String(i), 'aria-hidden': 'true' });
    const apriQui = el('button.vai-pagina', { type: 'button', 'aria-label': 'Vai alla pagina ' + (i + 1), 'aria-current': i === attuale ? 'page' : null, onclick: () => { f.chiudi(); D.v.currentPageNumber = i + 1; } }, cv);
    const azioni = el('div.azioni-pagina', null,
      bottoneIcona('indietro', 'Sposta prima', fai(() => sposta(i, i - 1)), 'bi'),
      el('span.mono', { testo: String(i + 1) }),
      bottoneIcona('avanti', 'Sposta dopo', fai(() => sposta(i, i + 1)), 'bi'),
      bottoneIcona('puntini', 'Azioni per la pagina ' + (i + 1), e => menu(e.currentTarget, [
        { testo: 'Aggiungi pagina vuota dopo', icona: 'piu', fai: fai(() => aggiungiDopo(i)) },
        { testo: 'Aggiungi pagine o documenti', icona: 'inserisci', fai: () => { f.chiudi(); inserisci({ dopo: i }); } },
        { testo: sfondi[i] ? 'Sfondo del foglio' : 'Sfondo (pagina del PDF)', icona: 'sfondo', fai: () => { f.chiudi(); sceltaSfondo(i); } },
        { separatore: true },
        { testo: 'Elimina la pagina', icona: 'cestino', pericolo: true, fai: fai(() => elimina(i)) }], { titolo: 'Pagina ' + (i + 1) }), 'bi'));
    if (i === 0) azioni.firstChild.disabled = true;
    if (i === n - 1) azioni.children[2].disabled = true;
    griglia.append(el('div.tessera-pagina', { role: 'listitem' }, apriQui, azioni, fessura(i)));
    osserva.observe(cv);
  }
  f = foglio({ titolo: 'Pagine', sotto: (n === 1 ? '1 pagina' : n + ' pagine') + '. Tocca + per aggiungere pagine o documenti in quel punto.', contenuto: griglia, classe: 'foglio-pagine', alChiudere: () => osserva.disconnect(),
    azioni: [{ testo: 'Aggiungi', fai: () => { f.chiudi(); inserisci({ dopo: n - 1 }); } }, { testo: 'Chiudi', primario: true, fai: c => c() }] });
  setTimeout(() => griglia.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'center' }), 50);
}
ascolta('azione:pagine', apriPannello);
ascolta('azione:inserisci', d => inserisci(d || {}));
ascolta('azione:sfondo', () => sceltaSfondo());
