// Prove dell'app costruita, in Chromium con Playwright. Uso: node build.mjs && node prove/app.cjs [--schermate]
// Serve la cartella del progetto su http://localhost:8181, prova le storie principali e, con --schermate, salva le schermate in prove/schermate/.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const RADICE = path.resolve(__dirname, '..'), PORTA = 8181, URL0 = 'http://localhost:' + PORTA + '/';
const TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.pdf': 'application/pdf', '.wasm': 'application/wasm', '.bcmap': 'application/octet-stream', '.pfb': 'application/octet-stream', '.ttf': 'font/ttf' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, URL0).pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(RADICE, p);
  if (!f.startsWith(RADICE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TIPI[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const esiti = []; let falliti = 0;
async function prova(nome, f) {
  const t0 = Date.now();
  try { await f(); esiti.push('ok   ' + nome + ' (' + ((Date.now() - t0) / 1000).toFixed(2) + ' s)'); }
  catch (e) { falliti++; esiti.push('NO   ' + nome + ': ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' | ')); }
}
const vero = (c, msg) => { if (!c) throw new Error(msg); };

async function nuovaPagina(browser, opz = {}) {
  const c = await browser.newContext({ viewport: { width: 1333, height: 800 }, acceptDownloads: true, locale: 'it-IT', ...opz });
  const p = await c.newPage();
  p.errori = [];
  p.on('console', m => { const t = m.text(); if (m.type() === 'error' || /Content Security Policy/i.test(t)) p.errori.push(t); });
  p.on('pageerror', e => p.errori.push('pagina: ' + e.message));
  return { c, p };
}
const segniInArchivio = (p, doc) => p.evaluate(doc => new Promise((ok, ko) => {
  const r = indexedDB.open('plico'); r.onerror = () => ko(r.error);
  r.onsuccess = () => { const t = r.result.transaction('segni').objectStore('segni').index('doc').getAll(doc); t.onsuccess = () => { ok(t.result.map(s => ({ id: s.id, tipo: s.tipo, eliminato: s.eliminato, strumento: s.strumento, pagina: s.pagina, n: s.punti?.length, testo: s.testo, gruppo: s.gruppo, punti: s.punti ? Array.from(s.punti.slice(0, 2)) : null }))); r.result.close(); }; };
}), doc);
const docAperto = p => p.evaluate(() => (/^#doc-([a-z0-9]{8})$/.exec(location.hash) || [])[1]);
async function attendiDocumento(p) { await p.waitForFunction(() => /^#doc-/.test(location.hash) && document.querySelector('.canvasWrapper canvas.tela-penna') || document.querySelector('.visore .page[data-loaded]'), null, { timeout: 15000 }); await p.waitForTimeout(400); }
// tratto con eventi sintetici di penna (punto 147)
async function tratto(p, punti, { tipo = 'pen', pagina = 1, bottoni = 1, id = 7 } = {}) {
  await p.evaluate(({ punti, tipo, pagina, bottoni, id }) => {
    const c = document.querySelector('.visore'), w = c.querySelector('.page[data-page-number="' + pagina + '"] .canvasWrapper');
    let pg = w.getBoundingClientRect(), cr = c.getBoundingClientRect();
    const ys = punti.map(q => pg.top + q[1] * pg.height);   // porta in vista la zona del tratto, come farebbe chi scrive
    if (Math.min(...ys) < cr.top + 20 || Math.max(...ys) > cr.bottom - 80) { c.scrollTop += Math.min(...ys) - cr.top - 120; pg = w.getBoundingClientRect(); }
    const ev = (n, [x, y], b) => c.dispatchEvent(new PointerEvent(n, { pointerId: id, pointerType: tipo, isPrimary: true, pressure: b ? 0.6 : 0, buttons: b, button: n === 'pointermove' ? -1 : 0, clientX: pg.left + x * pg.width, clientY: pg.top + y * pg.height, bubbles: true, cancelable: true }));
    ev('pointerdown', punti[0], bottoni);
    for (const q of punti.slice(1)) ev('pointermove', q, bottoni);
    ev('pointerup', punti[punti.length - 1], 0);
  }, { punti, tipo, pagina, bottoni, id });
}
const zigzag = (x0, y0, n = 20) => Array.from({ length: n }, (_, i) => [x0 + i * 0.01, y0 + (i % 2 ? 0.01 : 0)]);

(async () => {
  await new Promise(r => server.listen(PORTA, r));
  const browser = await chromium.launch();
  const schermate = process.argv.includes('--schermate');
  let docProva = null, fileEsportato = null, zipCopia = null;
  const { c, p } = await nuovaPagina(browser);

  await prova('costruzione: index.html sotto 0,60 MB, senza indirizzi esterni', async () => {
    const t = fs.readFileSync(path.join(RADICE, 'index.html'), 'utf8');
    vero(Buffer.byteLength(t) < 0.6 * 1048576, 'index.html pesa ' + Buffer.byteLength(t));
    const esterni = (t.match(/https?:\/\/[a-z0-9.-]+/gi) || []).filter(u => !/www\.w3\.org|dropbox(api)?\.com/.test(u));
    vero(!esterni.length, 'indirizzi esterni: ' + esterni.join(', '));
  });
  await prova('avvio: libreria vuota, nessun errore', async () => {
    await p.goto(URL0); await p.waitForSelector('text=Qui arriveranno i tuoi PDF');
    vero(!p.errori.length, p.errori.join(' / '));
  });
  await prova('documento di prova: 4 pagine, miniatura salvata', async () => {
    await p.getByRole('button', { name: 'Apri il documento di prova' }).click();
    await attendiDocumento(p);
    docProva = await docAperto(p);
    vero((await p.textContent('.indicatore')).trim() === '1 / 4', 'indicatore ' + await p.textContent('.indicatore'));
    const mini = await p.evaluate(id => new Promise(ok => { const r = indexedDB.open('plico'); r.onsuccess = () => { const g = r.result.transaction('miniature').objectStore('miniature').get(id); g.onsuccess = () => ok(g.result ? g.result.size : 0); }; }), docProva);
    vero(mini > 1000, 'miniatura ' + mini);
  });
  await prova('ricerca nel testo: "Compenso" trovato', async () => {
    await p.keyboard.press('Control+f'); await p.keyboard.type('Compenso');
    await p.waitForFunction(() => /di \d+/.test(document.querySelector('.barra-cerca .esito')?.textContent || ''), null, { timeout: 8000 });
    await p.keyboard.press('Escape');
  });
  await prova('scrittura: penna con pressione, salvata e ritrovata dopo la ricarica (S2)', async () => {
    await p.getByRole('button', { name: 'Scrivi', exact: true }).click();
    await p.waitForSelector('.barra-strumenti:not([hidden])');
    await tratto(p, zigzag(0.2, 0.15));
    await tratto(p, zigzag(0.2, 0.25));
    await p.waitForTimeout(700);
    let s = await segniInArchivio(p, docProva);
    vero(s.filter(x => !x.eliminato).length === 2, 'segni salvati: ' + JSON.stringify(s));
    vero((await p.textContent('.salvataggio')).includes('Salvato'), 'stato ' + await p.textContent('.salvataggio'));
    await p.reload(); await attendiDocumento(p);
    s = await segniInArchivio(p, docProva);
    vero(s.filter(x => !x.eliminato).length === 2, 'dopo ricarica: ' + s.length);
    const pixel = await p.evaluate(() => { const c = document.querySelector('.page[data-page-number="1"] canvas.tela-penna'); if (!c) return -1; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; });
    vero(pixel > 50, 'tela vuota dopo la ricarica: ' + pixel);
  });
  await prova('dopo la penna si apre in Scrittura; tasto della S Pen cancella; Annulla ripristina', async () => {
    vero(await p.isVisible('.barra-strumenti'), 'non è in Scrittura');
    await tratto(p, [[0.15, 0.155], [0.45, 0.155]], { bottoni: 33 });   // buttons & 32: tasto laterale
    await p.waitForTimeout(600);
    let s = await segniInArchivio(p, docProva);
    vero(s.filter(x => x.eliminato).length === 1, 'gomma: ' + JSON.stringify(s));
    await p.keyboard.press('Control+z'); await p.waitForTimeout(600);
    s = await segniInArchivio(p, docProva);
    vero(s.filter(x => !x.eliminato).length === 2, 'annulla: ' + JSON.stringify(s));
  });
  await prova('evidenziatore: a mano libera con linea dritta, agganciato al testo, palmo ignorato', async () => {
    await p.keyboard.press('e');
    await tratto(p, [[0.01, 0.50], [0.03, 0.502], [0.06, 0.499], [0.085, 0.501]]);   // nel margine: a mano libera
    await tratto(p, [[0.33, 0.201], [0.5, 0.202], [0.62, 0.201]]);                       // sopra una riga di testo: agganciato
    await tratto(p, zigzag(0.6, 0.6), { tipo: 'touch', id: 9 });   // un dito subito dopo la penna: palmo
    await p.waitForTimeout(600);
    const s = await segniInArchivio(p, docProva);
    vero(s.filter(x => x.strumento === 'evidenziatore').length === 1, 'evidenziatore a mano: ' + JSON.stringify(s));
    vero(s.filter(x => x.tipo === 'evidenzia').length === 1, 'evidenziatore sul testo: ' + JSON.stringify(s));
    vero(s.length === 4, 'il palmo ha scritto: ' + s.length);
    await p.keyboard.press('p');
  });
  await prova('testo con accenti ed euro, forma, Seleziona e sposta, tocco con due dita annulla', async () => {
    await p.keyboard.press('t');
    await tratto(p, [[0.1, 0.9], [0.1, 0.9]], { tipo: 'mouse', id: 1 });
    await p.waitForSelector('.editor-testo textarea');
    await p.keyboard.type('Prezzo 20 € già');
    await tratto(p, [[0.5, 0.5], [0.5, 0.5]], { tipo: 'mouse', id: 1 });   // tocco fuori: conferma
    await p.waitForTimeout(500);
    let s = await segniInArchivio(p, docProva);
    vero(s.some(x => x.tipo === 'testo' && x.testo === 'Prezzo 20 € già' && !x.eliminato), 'testo: ' + JSON.stringify(s.filter(x => x.tipo === 'testo')));
    await p.keyboard.press('f');
    await tratto(p, [[0.6, 0.62], [0.7, 0.66], [0.8, 0.7]]);
    await p.waitForTimeout(400);
    s = await segniInArchivio(p, docProva);
    const forma = s.find(x => x.strumento === 'forma' && !x.eliminato);
    vero(forma, 'forma: ' + JSON.stringify(s));
    await p.keyboard.press('s');
    await tratto(p, [[0.6, 0.62], [0.6, 0.62]]);
    await p.waitForSelector('.sel-box');
    await tratto(p, [[0.7, 0.62], [0.72, 0.6], [0.75, 0.58]]);
    await p.waitForTimeout(500);
    s = await segniInArchivio(p, docProva);
    const forme = s.filter(x => x.strumento === 'forma');
    vero(forme.length === 2 && forme.filter(x => !x.eliminato).length === 1 && forme.find(x => !x.eliminato).punti[0] > forma.punti[0], 'spostamento: ' + JSON.stringify(forme));
    await p.waitForTimeout(800);   // lontano dall'ultimo segnale della penna, il dito conta
    await p.evaluate(() => {
      const c = document.querySelector('.visore'), r = c.getBoundingClientRect();
      const ev = (n, id, x) => c.dispatchEvent(new PointerEvent(n, { pointerId: id, pointerType: 'touch', isPrimary: id === 21, clientX: r.left + x, clientY: r.top + 300, buttons: n === 'pointerup' ? 0 : 1, bubbles: true, cancelable: true }));
      ev('pointerdown', 21, 300); ev('pointerdown', 22, 400); ev('pointerup', 21, 300); ev('pointerup', 22, 400);
    });
    await p.waitForTimeout(600);
    s = await segniInArchivio(p, docProva);
    const vive = s.filter(x => x.strumento === 'forma' && !x.eliminato);
    vero(vive.length === 1 && vive[0].id === forma.id, 'annulla con due dita: ' + JSON.stringify(s.filter(x => x.strumento === 'forma')));
    await p.keyboard.press('p');
  });
  await prova('immagine e firma inserite', async () => {
    await p.click('[aria-label="Inserisci un\'immagine o la firma"]');
    const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.getByRole('menuitem', { name: 'Immagine' }).click()]);
    await fc.setFiles(path.join(RADICE, 'icone/icona-192.png'));
    await p.waitForSelector('text=Immagine inserita');
    await p.click('[aria-label="Inserisci un\'immagine o la firma"]'); await p.getByRole('menuitem', { name: 'Firma' }).click();
    await p.waitForSelector('.blocco-firma');
    await p.evaluate(() => { const c = document.querySelector('.blocco-firma'), r = c.getBoundingClientRect();
      const ev = (n, x, y) => c.dispatchEvent(new PointerEvent(n, { pointerId: 4, pointerType: 'pen', pressure: 0.5, buttons: n === 'pointerup' ? 0 : 1, clientX: r.left + x, clientY: r.top + y, bubbles: true }));
      for (const y0 of [60, 100]) { ev('pointerdown', 30, y0); for (let i = 1; i < 20; i++) ev('pointermove', 30 + i * 10, y0 + (i % 3) * 8); ev('pointerup', 230, y0); } });
    await p.getByRole('button', { name: 'Inserisci', exact: true }).click();
    await p.waitForSelector('text=Firma inserita'); await p.waitForTimeout(500);
    vero(/^#doc-/.test(await p.evaluate(() => location.hash)) && await p.isVisible('.documento'), 'dopo la firma non sono più nel documento: ' + await p.evaluate(() => location.hash));
    const s = await segniInArchivio(p, docProva);
    vero(s.some(x => x.tipo === 'immagine'), 'immagine mancante');
    const g = s.filter(x => x.gruppo && !x.eliminato); vero(g.length === 2 && g[0].gruppo === g[1].gruppo, 'firma: ' + JSON.stringify(g));
    await p.keyboard.press('p');
  });
  await prova('Salva una copia: PDF con blocco plico e annotazioni con autore plico (S4)', async () => {
    const [d] = await Promise.all([p.waitForEvent('download'), (async () => { await p.click('.testa-doc [aria-label="Altre azioni"]'); await p.getByRole('menuitem', { name: 'Salva una copia' }).click(); })()]);
    fileEsportato = path.join(require('os').tmpdir(), 'plico-copia.pdf'); await d.saveAs(fileEsportato);
    const b = fs.readFileSync(fileEsportato), t = b.toString('latin1');
    vero(t.includes('%plico1 '), 'manca il blocco plico');
    vero(b.length > fs.statSync(path.join(RADICE, 'esempi/prova.pdf')).size, 'il file non è cresciuto');
    const autori = await p.evaluate(async b64 => {
      const pdfjs = await import('./lib/pdfjs/pdf.min.mjs');
      const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
      const doc = await pdfjs.getDocument({ data: bytes, isEvalSupported: false }).promise;
      const a = await (await doc.getPage(1)).getAnnotations();
      return a.map(x => x.titleObj?.str || x.title || '');
    }, b.toString('base64'));
    vero(autori.length >= 2 && autori.every(a => a === 'plico'), 'annotazioni: ' + JSON.stringify(autori));
    const tipi = await p.evaluate(async b64 => {
      const pdfjs = await import('./lib/pdfjs/pdf.min.mjs');
      const doc = await pdfjs.getDocument({ data: Uint8Array.from(atob(b64), c => c.charCodeAt(0)), isEvalSupported: false }).promise;
      return (await (await doc.getPage(1)).getAnnotations()).map(a => a.subtype + ':' + (a.contentsObj?.str || ''));
    }, b.toString('base64'));
    vero(tipi.some(x => x.startsWith('FreeText:Prezzo 20 € già')) && tipi.some(x => x.startsWith('Highlight')) && tipi.filter(x => x.startsWith('Stamp')).length >= 2, 'tipi: ' + JSON.stringify(tipi));
  });
  await prova('importare il PDF esportato: segni di nuovo modificabili (S8)', async () => {
    await p.click('.testa-doc [aria-label="Torna alla libreria"]');
    await p.waitForSelector('.libreria');
    const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('.testata .importa')]);
    await fc.setFiles(fileEsportato);
    await p.waitForSelector('text=Importato: plico-copia');
    const id = await p.evaluate(() => new Promise(ok => { const r = indexedDB.open('plico'); r.onsuccess = () => { const g = r.result.transaction('documenti').objectStore('documenti').getAll(); g.onsuccess = () => ok(g.result.find(d => d.nome === 'plico-copia').id); }; }));
    const s = await segniInArchivio(p, id);
    vero(s.filter(x => !x.eliminato).length === 9, 'segni importati: ' + JSON.stringify(s));
  });
  await prova('Cestino con Annulla (S5)', async () => {
    const scheda = p.locator('.scheda', { hasText: 'plico-copia' });
    await scheda.locator('.puntini').click();
    await p.getByRole('menuitem', { name: 'Sposta nel cestino' }).click();
    await p.waitForSelector('.avviso >> text=Annulla');
    vero(!(await p.isVisible('.scheda >> text=plico-copia')), 'ancora visibile');
    await p.click('.avviso-azione');
    await p.waitForSelector('.scheda >> text=plico-copia');
  });
  await prova('selezione multipla: due documenti spostati in una cartella nuova con l\'explorer', async () => {
    await p.click('.testata .entra-sel');
    const schede = p.locator('.scheda .apri'); await schede.nth(0).click(); await schede.nth(1).click();
    await p.waitForSelector('text=2 selezionati');
    await p.click('.azione-sel[aria-label="Sposta"]');
    await p.getByRole('button', { name: 'Nuova cartella qui' }).click();
    await p.fill('.foglio-piccolo input', 'Archivio'); await p.getByRole('button', { name: 'Crea' }).click();
    await p.waitForSelector('.esplora-percorso >> text=Tutti i documenti / Archivio');
    await p.getByRole('button', { name: 'Sposta qui' }).click();
    await p.waitForSelector('text=Spostati 2 elementi in Archivio');
    const n = await p.evaluate(() => new Promise(ok => { const r = indexedDB.open('plico'); r.onsuccess = () => { const t = r.result.transaction(['documenti', 'cartelle']); const d = t.objectStore('documenti').getAll(), c = t.objectStore('cartelle').getAll(); t.oncomplete = () => { const a = c.result.find(x => x.nome === 'Archivio'); ok(d.result.filter(x => x.cartella === a?.id).length); }; }; }));
    vero(n === 2, 'documenti nella cartella: ' + n);
  });
  await prova('pannello Pagine: elimina una pagina, Annulla la rimette', async () => {
    await p.goto(URL0 + '#doc-' + docProva); await attendiDocumento(p);
    await p.click('.testa-doc [aria-label="Altre azioni"]'); await p.getByRole('menuitem', { name: 'Pagine', exact: true }).click();
    await p.waitForSelector('.griglia-pagine');
    await p.click('[aria-label="Azioni per la pagina 2"]'); await p.getByRole('menuitem', { name: 'Elimina la pagina' }).click();
    await p.waitForFunction(() => document.querySelector('.indicatore')?.textContent.includes('/ 3'), null, { timeout: 15000 });
    await p.waitForSelector('.foglio-pagine');   // il pannello si riapre da solo dopo ogni cambio
    await p.click('.foglio-pagine >> text=Chiudi');
    await p.click('.avviso-azione');
    await p.waitForFunction(() => document.querySelector('.indicatore')?.textContent.includes('/ 4'), null, { timeout: 15000 });
    const s = await segniInArchivio(p, docProva);
    vero(s.filter(x => !x.eliminato).length >= 8, 'segni dopo Annulla: ' + s.filter(x => !x.eliminato).length);
  });
  await prova('doppio tocco in Lettura ingrandisce', async () => {
    if (await p.isVisible('.barra-strumenti')) await p.click('[aria-label="Leggi"]');
    const prima = await p.evaluate(() => document.querySelector('.page').getBoundingClientRect().width);
    await p.evaluate(() => { const c = document.querySelector('.visore'), r = c.getBoundingClientRect();
      const ev = (n) => c.dispatchEvent(new PointerEvent(n, { pointerId: 31, pointerType: 'touch', isPrimary: true, clientX: r.left + 400, clientY: r.top + 300, bubbles: true }));
      ev('pointerdown'); ev('pointerup'); ev('pointerdown'); ev('pointerup'); });
    await p.waitForTimeout(800);
    const dopo = await p.evaluate(() => document.querySelector('.page').getBoundingClientRect().width);
    vero(dopo > prima * 1.5, 'larghezza ' + prima + ' -> ' + dopo);
  });
  await prova('tele solo per le pagine in vista: al massimo 6, sotto 8 milioni di pixel (50 pagine)', async () => {
    const { pdfVuoto } = await import(path.join(RADICE, 'src/41-vuoto.js'));
    const f = path.join(require('os').tmpdir(), 'cinquanta.pdf'); fs.writeFileSync(f, pdfVuoto(50, 'righe'));
    await p.goto(URL0 + '#libreria'); await p.waitForSelector('.libreria');
    const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('.testata .importa')]); await fc.setFiles(f);
    await p.waitForSelector('text=Importato: cinquanta');
    await p.click('.scheda >> text=cinquanta'); await attendiDocumento(p);
    if (!(await p.isVisible('.barra-strumenti'))) await p.getByRole('button', { name: 'Scrivi', exact: true }).click();
    let massimo = 0, pixel = 0;
    for (let i = 0; i < 40; i++) {
      await p.evaluate(() => { const c = document.querySelector('.visore'); c.scrollTop += c.clientHeight * 1.2; });
      await p.waitForTimeout(120);
      const m = await p.evaluate(() => { const t = [...document.querySelectorAll('canvas.tela-penna')].filter(c => c.width > 0); return [t.length, Math.max(0, ...t.map(c => c.width * c.height))]; });
      massimo = Math.max(massimo, m[0]); pixel = Math.max(pixel, m[1]);
    }
    vero(massimo <= 6 && massimo >= 1, 'tele contemporanee: ' + massimo);
    vero(pixel <= 8388608, 'pixel per tela: ' + pixel);
  });
  await prova('prova della penna: legge tipo e pressione', async () => {
    await p.goto(URL0 + '#penna'); await p.waitForSelector('text=Prova la penna');
    await p.evaluate(() => { const c = document.querySelector('.blocco-prova'), r = c.getBoundingClientRect();
      const ev = (n, x) => c.dispatchEvent(new PointerEvent(n, { pointerId: 5, pointerType: 'pen', pressure: 0.42, buttons: n === 'pointerup' ? 0 : 1, clientX: r.left + x, clientY: r.top + 50, bubbles: true }));
      ev('pointerdown', 20); ev('pointermove', 60); ev('pointermove', 90); });
    const v = await p.textContent('.lettura-penna');
    vero(v.includes('Penna') && v.includes('0,42'), 'lettura: ' + v);
  });
  await prova('documento vuoto a righe, Aggiungi pagina, si apre in Scrittura', async () => {
    await p.goto(URL0 + '#libreria'); await p.waitForSelector('.libreria');
    await p.click('.tondo.piu'); await p.getByRole('menuitem', { name: 'Nuovo documento vuoto' }).click();
    await p.waitForSelector('.foglio-sfondo'); await p.click('.tessera-modello[title="Righe"]'); await p.getByRole('button', { name: 'Crea', exact: true }).click();
    await attendiDocumento(p);
    vero(await p.isVisible('.barra-strumenti'), 'non in Scrittura');
    await p.keyboard.press('p');
    await tratto(p, zigzag(0.2, 0.2)); await p.waitForTimeout(500);
    await p.click('.testa-doc [aria-label="Altre azioni"]'); await p.getByRole('menuitem', { name: 'Aggiungi pagine o documenti' }).click();
    await p.click('.voce-inserisci >> text=Pagine vuote'); await p.waitForSelector('.foglio-sfondo'); await p.getByRole('button', { name: 'Aggiungi', exact: true }).click();
    await p.waitForFunction(() => document.querySelector('.indicatore')?.textContent.includes('/ 2'), null, { timeout: 10000 });
    const s = await segniInArchivio(p, await docAperto(p));
    vero(s.length === 1, 'segni dopo Aggiungi pagina: ' + s.length);
  });
  await prova('copia di sicurezza: Esporta, poi Importa con Unisci in un archivio vuoto', async () => {
    await p.goto(URL0 + '#impostazioni'); await p.waitForSelector('.impostazioni');
    const [d] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Esporta', exact: true }).click()]);
    zipCopia = path.join(require('os').tmpdir(), 'plico-copia.zip'); await d.saveAs(zipCopia);
    const { c: c2, p: p2 } = await nuovaPagina(browser);
    await p2.goto(URL0 + '#impostazioni'); await p2.waitForSelector('.impostazioni');
    const [fc] = await Promise.all([p2.waitForEvent('filechooser'), p2.getByRole('button', { name: 'Scegli' }).click()]);
    await fc.setFiles(zipCopia);
    await p2.getByRole('button', { name: /Unisci/ }).click();
    await p2.waitForSelector('text=documenti importati', { timeout: 20000 });
    const conta = await p2.evaluate(() => new Promise(ok => { const r = indexedDB.open('plico'); r.onsuccess = () => { const t = r.result.transaction(['documenti', 'segni']); const a = t.objectStore('documenti').getAll(), b = t.objectStore('segni').getAll(); t.oncomplete = () => ok({ d: a.result.length, s: b.result.length }); }; }));
    const qui = await p.evaluate(() => new Promise(ok => { const r = indexedDB.open('plico'); r.onsuccess = () => { const t = r.result.transaction(['documenti', 'segni']); const a = t.objectStore('documenti').getAll(), b = t.objectStore('segni').getAll(); t.oncomplete = () => ok({ d: a.result.length, s: b.result.length }); }; }));
    vero(conta.d === qui.d && conta.s === qui.s, 'copia ' + JSON.stringify(conta) + ' originale ' + JSON.stringify(qui));
    vero(!p2.errori.length, p2.errori.join(' / '));
    await c2.close();
  });
  await prova('senza rete alla seconda apertura (S6)', async () => {
    await p.goto(URL0); await p.waitForSelector('.libreria');
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.waitForTimeout(800);
    await c.setOffline(true);
    await p.reload(); await p.waitForSelector('.libreria', { timeout: 10000 });
    await p.click('.scheda >> text=Documento di prova'); await attendiDocumento(p);
    await c.setOffline(false);
  });
  // ---------- 2.3 ----------
  const tutteLeSchede = p => p.evaluate(() => new Promise(ok => { const r = indexedDB.open('plico'); r.onsuccess = () => { const t = r.result.transaction('documenti').objectStore('documenti').getAll(); t.onsuccess = () => { ok(t.result); r.result.close(); }; }; }));
  const tuttiISegni = (p, doc) => p.evaluate(doc => new Promise(ok => { const r = indexedDB.open('plico'); r.onsuccess = () => { const t = r.result.transaction('segni').objectStore('segni').index('doc').getAll(doc); t.onsuccess = () => { ok(t.result.map(x => ({ id: x.id, colore: x.colore, strumento: x.strumento, eliminato: x.eliminato }))); r.result.close(); }; }; }), doc);
  const menuDoc = async (p, voce) => { await p.click('.testa-doc [aria-label="Altre azioni"]'); await p.getByRole('menuitem', { name: voce, exact: true }).click(); };
  const cartellaProve = fs.mkdtempSync(path.join(require('os').tmpdir(), 'plico-23-'));
  const { creaZip } = await import(path.join(RADICE, 'src/42-zip.js'));
  const testo = t => new TextEncoder().encode(t);
  const epub = await creaZip([
    { nome: 'mimetype', dati: testo('application/epub+zip') },
    { nome: 'META-INF/container.xml', dati: testo('<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>') },
    { nome: 'OEBPS/content.opf', dati: testo('<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Libro di prova</dc:title></metadata><manifest><item id="c1" href="cap1.xhtml" media-type="application/xhtml+xml"/><item id="c2" href="cap2.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c1"/><itemref idref="c2"/></spine></package>') },
    { nome: 'OEBPS/cap1.xhtml', dati: testo('<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml"><body><h1>Capitolo primo</h1>' + '<p>Perché la città è così bella? Un paragrafo con <i>corsivo</i> e <b>grassetto</b>, lungo abbastanza da andare a capo più volte nella pagina.</p>'.repeat(12) + '</body></html>') },
    { nome: 'OEBPS/cap2.xhtml', dati: testo('<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml"><body><h1>Capitolo secondo</h1><ul><li>uno</li><li>due</li></ul><blockquote>Una citazione.</blockquote></body></html>') }]);
  const fEpub = path.join(cartellaProve, 'libro.epub'); fs.writeFileSync(fEpub, Buffer.from(await epub.arrayBuffer()));
  const fMd = path.join(cartellaProve, 'note.md'); fs.writeFileSync(fMd, '# Note di riunione\n\n- primo punto\n- secondo punto\n\nTesto **importante** con un € e una *parola*.\n');
  const cbz = await creaZip([{ nome: '01.png', dati: fs.readFileSync(path.join(RADICE, 'icone/icona-512.png')) }, { nome: '02.png', dati: fs.readFileSync(path.join(RADICE, 'icone/icona-192.png')) }]);
  const fCbz = path.join(cartellaProve, 'fumetto.cbz'); fs.writeFileSync(fCbz, Buffer.from(await cbz.arrayBuffer()));

  await prova('ePub convertito in PDF: si apre e il testo si cerca', async () => {
    await p.goto(URL0 + '#libreria'); await p.waitForSelector('.libreria');
    const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('.testata .importa')]); await fc.setFiles(fEpub);
    await p.waitForSelector('text=Importato: libro', { timeout: 20000 });
    await p.click('.scheda >> text=libro'); await attendiDocumento(p);
    const s = (await tutteLeSchede(p)).find(x => x.nome === 'libro');
    vero(s && s.formato === 'epub' && s.pagine >= 2, 'scheda: ' + JSON.stringify(s && { formato: s.formato, pagine: s.pagine }));
    if (await p.isVisible('.barra-strumenti')) await p.click('[aria-label="Leggi"]');
    await p.keyboard.press('Control+f'); await p.keyboard.type('città');
    await p.waitForFunction(() => /di \d+/.test(document.querySelector('.barra-cerca .esito')?.textContent || ''), null, { timeout: 8000 });
    await p.keyboard.press('Escape');
  });
  await prova('più file insieme: ordine scelto e un solo documento (ePub, fumetto, Markdown)', async () => {
    await p.goto(URL0 + '#libreria'); await p.waitForSelector('.libreria');
    const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('.testata .importa')]); await fc.setFiles([fEpub, fMd, fCbz]);
    await p.waitForSelector('.foglio-ordina');
    await p.getByRole('radio', { name: 'Un solo documento' }).click();
    await p.click('.riga-ordina:nth-child(3) [aria-label="Sposta su"]');   // fumetto prima delle note
    await p.fill('.foglio-ordina input[aria-label="Nome del documento unito"]', 'Raccolta');
    await p.click('.foglio-ordina .btn.primario');
    await attendiDocumento(p);
    const s = (await tutteLeSchede(p)).find(x => x.nome === 'Raccolta');
    const libro = (await tutteLeSchede(p)).find(x => x.nome === 'libro');
    vero(s && s.origine === 'unito' && s.pagine === libro.pagine + 2 + 1, 'unito: ' + JSON.stringify(s && { origine: s.origine, pagine: s.pagine }) + ' libro ' + libro.pagine);
  });
  await prova('schermo intero in lettura e in scrittura', async () => {
    await p.goto(URL0 + '#doc-' + docProva); await attendiDocumento(p);
    if (await p.isVisible('.barra-strumenti')) await p.click('[aria-label="Leggi"]');
    await p.keyboard.press('f'); await p.waitForSelector('.documento.intero');
    vero(!(await p.isVisible('.testa-doc')), 'la testata si vede ancora');
    await p.keyboard.press('Escape'); await p.waitForSelector('.documento:not(.intero)');
    await p.getByRole('button', { name: 'Scrivi', exact: true }).click(); await p.waitForSelector('.barra-strumenti:not([hidden])');
    await menuDoc(p, 'Schermo intero'); await p.waitForSelector('.documento.intero');
    vero(await p.isVisible('.barra-strumenti'), 'in scrittura la barra deve restare');
    await p.click('.esci-intero'); await p.waitForSelector('.documento:not(.intero)');
  });
  await prova('tavolozza: sparisce appena scelgo colore o spessore, e il tratto usa le scelte nuove', async () => {
    await p.keyboard.press('p');
    await p.click('.barra-strumenti button[aria-label^="Tavolozza"]'); await p.waitForSelector('.tavolozza');
    await p.click('.tavolozza .tinta[aria-label="Ruggine"]');
    await p.waitForSelector('.tavolozza', { state: 'detached', timeout: 2000 });
    await p.click('.barra-strumenti button[aria-label^="Tavolozza"]'); await p.waitForSelector('.tavolozza');
    await p.click('.tavolozza [aria-label="Spessore 4 di 5"]');
    await p.waitForSelector('.tavolozza', { state: 'detached', timeout: 2000 });
    const prima = (await tuttiISegni(p, docProva)).map(x => x.id);
    await tratto(p, zigzag(0.3, 0.45)); await p.waitForTimeout(600);
    const nuovo = (await tuttiISegni(p, docProva)).find(x => !prima.includes(x.id));
    vero(nuovo && nuovo.colore === '#B4544A', 'segno nuovo: ' + JSON.stringify(nuovo));
  });
  await prova('tasto della penna premuto sopra lo schermo: il tratto successivo cancella', async () => {
    const vivi = async () => (await tuttiISegni(p, docProva)).filter(x => !x.eliminato).length;
    const n0 = await vivi();
    await p.evaluate(() => { const c = document.querySelector('.visore'), r = c.getBoundingClientRect();
      c.dispatchEvent(new PointerEvent('pointermove', { pointerId: 7, pointerType: 'pen', pressure: 0, buttons: 2, button: -1, clientX: r.left + 300, clientY: r.top + 300, bubbles: true })); });
    await tratto(p, [[0.25, 0.42], [0.3, 0.45], [0.35, 0.48], [0.4, 0.5]]);
    await p.evaluate(() => { const c = document.querySelector('.visore'), r = c.getBoundingClientRect();
      c.dispatchEvent(new PointerEvent('pointermove', { pointerId: 7, pointerType: 'pen', pressure: 0, buttons: 0, button: -1, clientX: r.left + 300, clientY: r.top + 300, bubbles: true })); });
    await p.waitForTimeout(600);
    vero(await vivi() < n0, 'nessun segno cancellato: ' + n0 + ' -> ' + await vivi());
  });
  await prova('Indietro subito dopo la penna non esce dal documento', async () => {
    await tratto(p, zigzag(0.2, 0.7));
    await p.evaluate(() => history.back()); await p.waitForTimeout(600);
    vero(/^#doc-/.test(await p.evaluate(() => location.hash)) && await p.isVisible('.barra-strumenti'), 'uscito: ' + await p.evaluate(() => location.hash));
    await p.waitForTimeout(1600);
    await p.evaluate(() => history.back()); await p.waitForTimeout(600);
    vero(/^#doc-/.test(await p.evaluate(() => location.hash)) && !(await p.isVisible('.barra-strumenti')), 'Indietro in Scrittura deve tornare in Lettura');
    await p.evaluate(() => history.back());
    await p.waitForFunction(id => location.hash !== '#doc-' + id, docProva, { timeout: 8000 });
  });
  await prova('sfondo quadretti su tutto il documento, poi 2 pagine inserite dalla libreria', async () => {
    await p.goto(URL0 + '#libreria'); await p.waitForSelector('.libreria');
    await p.click('.tondo.piu'); await p.getByRole('menuitem', { name: 'Nuovo documento vuoto' }).click();
    await p.waitForSelector('.foglio-sfondo'); await p.click('.tessera-modello[title="Puntini"]'); await p.getByRole('button', { name: 'Crea', exact: true }).click();
    await attendiDocumento(p);
    const id = await docAperto(p);
    await menuDoc(p, 'Sfondo del foglio'); await p.waitForSelector('.foglio-sfondo');
    await p.click('.tessera-modello[title="Quadretti"]'); await p.getByRole('radio', { name: 'Tutto il documento' }).click();
    await p.getByRole('button', { name: 'Applica', exact: true }).click();
    await p.waitForSelector('text=Sfondo cambiato', { timeout: 10000 });
    let s = (await tutteLeSchede(p)).find(x => x.id === id);
    vero(s.sfondi?.[0]?.motivo === 'quadretti', 'sfondo: ' + JSON.stringify(s.sfondi));
    await menuDoc(p, 'Aggiungi pagine o documenti');
    await p.click('.voce-inserisci >> text=Un documento della libreria');
    await p.fill('.sceglie-libreria input[type="search"]', 'prova');
    await p.click('.riga-libreria >> text=prova'); await p.fill('.sceglie-libreria .intervallo', '1-2');
    await p.getByRole('button', { name: 'Inserisci', exact: true }).click();
    await p.waitForFunction(() => document.querySelector('.indicatore')?.textContent.includes('/ 3'), null, { timeout: 15000 });
    s = (await tutteLeSchede(p)).find(x => x.id === id);
    vero(s.pagine === 3 && s.sfondi[0]?.motivo === 'quadretti' && !s.sfondi[1] && !s.sfondi[2], 'dopo inserimento: ' + JSON.stringify({ pagine: s.pagine, sfondi: s.sfondi }));
  });
  await prova('cartella con icona scelta', async () => {
    await p.goto(URL0 + '#libreria'); await p.waitForSelector('.libreria');
    await p.click('.tondo.piu'); await p.getByRole('menuitem', { name: 'Nuova cartella' }).click();
    await p.waitForSelector('.foglio input.campo'); await p.fill('.foglio input.campo', 'Studio'); await p.click('[aria-label="Icona scuola"]'); await p.getByRole('button', { name: 'Crea', exact: true }).click();
    await p.waitForTimeout(400);
    const c = await p.evaluate(() => new Promise(ok => { const r = indexedDB.open('plico'); r.onsuccess = () => { const t = r.result.transaction('cartelle').objectStore('cartelle').getAll(); t.onsuccess = () => { ok(t.result.find(x => x.nome === 'Studio')); r.result.close(); }; }; }));
    vero(c?.icona === 'c-scuola', 'cartella: ' + JSON.stringify(c));
  });
  await prova('Guida in una pagina a parte, con le domande frequenti', async () => {
    await p.goto(URL0 + '#impostazioni'); await p.waitForSelector('.impostazioni');
    await p.click('#sezione-guida .btn >> text=Apri'); await p.waitForSelector('.pagina-guida');
    vero(await p.isVisible('text=Se cancello il file originale'), 'domanda sulle copie mancante');
    await p.click('[aria-label="Torna indietro"]'); await p.waitForSelector('.impostazioni:not(.pagina-guida)');
  });
  await prova('tablet: pressione lunga sceglie (senza annullarsi), tocco aggiunge, trascino sulla cartella', async () => {
    const { c: ct, p: pt } = await nuovaPagina(browser, { viewport: { width: 900, height: 1200 }, hasTouch: true });
    await pt.goto(URL0 + '#libreria'); await pt.waitForSelector('.libreria');
    const [fc] = await Promise.all([pt.waitForEvent('filechooser'), pt.click('.testata .importa')]); await fc.setFiles([path.join(RADICE, 'esempi/prova.pdf'), fMd]);
    await pt.waitForSelector('.foglio-ordina'); await pt.click('.foglio-ordina .btn.primario');
    await pt.waitForFunction(() => document.querySelectorAll('.scheda').length === 2, null, { timeout: 15000 });
    await pt.click('.tondo.piu'); await pt.getByRole('menuitem', { name: 'Nuova cartella' }).click();
    await pt.waitForSelector('.foglio input.campo'); await pt.fill('.foglio input.campo', 'Archivio'); await pt.getByRole('button', { name: 'Crea', exact: true }).click();
    await pt.waitForSelector('.pannello [data-dove]:not([data-dove=""])');
    const premi = (sel, i) => pt.evaluate(({ sel, i }) => { const n = document.querySelectorAll(sel)[i], r = n.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 3;
      n.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 21, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, bubbles: true, cancelable: true })); return [x, y]; }, { sel, i });
    const evento = (tipo, x, y, nodo) => pt.evaluate(({ tipo, x, y, nodo }) => { const t = nodo ? document.querySelectorAll(nodo.sel)[nodo.i] : document.elementFromPoint(x, y);
      const E = tipo === 'contextmenu' || tipo === 'click' ? PointerEvent : PointerEvent; t.dispatchEvent(new E(tipo, { pointerId: 21, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, bubbles: true, cancelable: true })); }, { tipo, x, y, nodo });
    // pressione lunga, poi il contextmenu tardivo di Android, poi il dito si alza e arriva il clic
    let [x, y] = await premi('.scheda .apri, .scheda > button', 0);
    await pt.waitForTimeout(650);
    await evento('contextmenu', x, y); await evento('pointerup', x, y); await evento('click', x, y);
    await pt.waitForTimeout(300);
    vero(await pt.evaluate(() => document.querySelectorAll('.scelto').length) === 1, 'dopo la pressione lunga: ' + await pt.evaluate(() => document.querySelectorAll('.scelto').length));
    await pt.waitForTimeout(800);
    await pt.locator('.scheda').nth(1).tap(); await pt.waitForTimeout(300);
    vero(await pt.evaluate(() => document.querySelectorAll('.scelto').length) === 2, 'il tocco non aggiunge: ' + await pt.evaluate(() => document.querySelectorAll('.scelto').length));
    // trascino tutti e due sulla cartella del pannello
    [x, y] = await premi('.scheda .apri, .scheda > button', 0);
    await pt.waitForTimeout(650);
    const dest = await pt.evaluate(() => { const r = document.querySelector('.pannello [data-dove]:not([data-dove=""])').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    for (let k = 1; k <= 8; k++) await evento('pointermove', x + (dest[0] - x) * k / 8, y + (dest[1] - y) * k / 8, null);
    await evento('pointerup', dest[0], dest[1], null);
    await pt.waitForTimeout(600);
    const schede = await tutteLeSchede(pt), cart = await pt.evaluate(() => new Promise(ok => { const r = indexedDB.open('plico'); r.onsuccess = () => { const t = r.result.transaction('cartelle').objectStore('cartelle').getAll(); t.onsuccess = () => { ok(t.result[0]); r.result.close(); }; }; }));
    vero(schede.length === 2 && schede.every(d => d.cartella === cart.id), 'cartelle: ' + JSON.stringify(schede.map(d => d.cartella)) + ' attesa ' + cart.id);
    vero(!pt.errori.length, pt.errori.join(' / '));
    await ct.close();
  });
  await prova('barra degli strumenti: tenuta premuta si trascina e si aggancia in alto (orizzontale), poi a sinistra (verticale)', async () => {
    await p.goto(URL0 + '#doc-' + docProva); await attendiDocumento(p);
    if (!(await p.isVisible('.barra-strumenti'))) await p.getByRole('button', { name: 'Scrivi', exact: true }).click();
    await p.waitForSelector('.barra-strumenti:not([hidden])');
    const trascina = async (x, y) => {
      const b = await p.locator('.barra-strumenti').boundingBox();
      await p.mouse.move(b.x + b.width / 2, b.y + 6); await p.mouse.down();
      await p.waitForTimeout(650);
      vero(await p.isVisible('.barra-strumenti.in-volo'), 'la barra non si è staccata');
      await p.mouse.move(x, y, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(300);
    };
    const z = await p.locator('.zona').boundingBox();
    await trascina(z.x + z.width / 2, z.y + 30);
    let c = await p.getAttribute('.barra-strumenti', 'class');
    vero(/\balto\b/.test(c) && /orizzontale/.test(c) && !/in-volo/.test(c), 'classi dopo il trascinamento in alto: ' + c);
    let r = await p.locator('.barra-strumenti').boundingBox();
    vero(r.width > r.height * 3 && r.y - z.y < 40, 'non orizzontale in alto: ' + JSON.stringify(r));
    await p.waitForTimeout(300);
    await trascina(z.x + 20, z.y + z.height / 2);
    c = await p.getAttribute('.barra-strumenti', 'class');
    r = await p.locator('.barra-strumenti').boundingBox();
    vero(/sinistra/.test(c) && !/orizzontale/.test(c) && r.height > r.width * 3 && r.x - z.x < 40, 'non verticale a sinistra: ' + c + ' ' + JSON.stringify(r));
    await p.reload(); await attendiDocumento(p);
    if (!(await p.isVisible('.barra-strumenti'))) await p.getByRole('button', { name: 'Scrivi', exact: true }).click();
    vero(/sinistra/.test(await p.getAttribute('.barra-strumenti', 'class')), 'il lato non è stato salvato');
    await p.click('.barra-strumenti [aria-label="Penna"]');
    vero(!(await p.isVisible('.barra-strumenti.in-volo')), 'un tocco breve non deve staccare la barra');
    await p.evaluate(() => new Promise(ok => { const r = indexedDB.open('plico'); r.onsuccess = () => { const t = r.result.transaction('impostazioni', 'readwrite'); t.objectStore('impostazioni').put('destra', 'latoBarra'); t.oncomplete = () => { r.result.close(); ok(); }; }; }));
  });
  await prova('barra delle pagine: il numero la apre, trascinando si va all\'ultima pagina, un tocco sulla pagina la chiude', async () => {
    await p.reload(); await attendiDocumento(p);
    if (await p.isVisible('.barra-strumenti')) await p.click('[aria-label="Leggi"]');
    await p.evaluate(() => { document.querySelector('.visore').scrollTop = 0; }); await p.waitForTimeout(300);
    await p.click('.testa-doc .indicatore'); await p.waitForSelector('.barra-scorri');
    vero((await p.locator('.barra-scorri .tacca').count()) === 4, 'tacche: ' + await p.locator('.barra-scorri .tacca').count());
    const b = await p.locator('.binario').boundingBox();
    await p.mouse.move(b.x + 4, b.y + b.height / 2); await p.mouse.down();
    await p.mouse.move(b.x + b.width - 2, b.y + b.height / 2, { steps: 10 });
    vero(await p.isVisible('.bolla-pagina'), 'manca l\'anteprima durante il trascinamento');
    await p.mouse.up();
    await p.waitForFunction(() => document.querySelector('.testa-doc .indicatore').textContent.trim() === '4 / 4', null, { timeout: 4000 });
    const z = await p.locator('.visore').boundingBox();
    await p.mouse.click(z.x + z.width / 2, z.y + z.height - 60);
    await p.waitForSelector('.barra-scorri', { state: 'detached', timeout: 2000 });
  });
  await prova('documento vuoto in A3 orizzontale e con misure personalizzate', async () => {
    const misuraPagina = () => p.evaluate(() => { const pg = document.querySelector('.visore .page'); return pg.offsetWidth / pg.offsetHeight; });
    const crea = async scegli => {
      await p.goto(URL0 + '#libreria'); await p.waitForSelector('.libreria');
      await p.click('.tondo.piu'); await p.getByRole('menuitem', { name: 'Nuovo documento vuoto' }).click();
      await p.waitForSelector('.foglio-sfondo'); await scegli();
      await p.getByRole('button', { name: 'Crea', exact: true }).click(); await attendiDocumento(p);
    };
    await crea(async () => { await p.click('.foglio-sfondo [role=radio]:text-is("A3")'); await p.click('.foglio-sfondo [role=radio]:text-is("Orizzontale")'); });
    let r = await misuraPagina(); vero(Math.abs(r - 1190.55 / 841.89) < 0.02, 'A3 orizzontale: ' + r);
    await crea(async () => {
      await p.click('.foglio-sfondo [role=radio]:text-is("Personalizzato")');
      await p.fill('[aria-label="Larghezza in millimetri"]', '100'); await p.fill('[aria-label="Altezza in millimetri"]', '250');
    });
    r = await misuraPagina(); vero(Math.abs(r - 100 / 250) < 0.02, 'personalizzato 100 x 250: ' + r);
  });
  await prova('lingua inglese: interfaccia tradotta, nomi dei documenti intatti', async () => {
    const { c: c2, p: q } = await nuovaPagina(browser);
    await q.goto(URL0); await q.evaluate(() => { localStorage.setItem('plico-lingua', 'en'); location.hash = '#impostazioni'; });
    await q.reload(); await q.waitForSelector('.impostazioni');
    await q.waitForSelector('text=Settings'); await q.waitForSelector('text=Language');
    const resti = await q.evaluate(() => {
      const parole = /\b(il|della|delle|questo|questa|sono|documenti|pagine|tocca|scegli|cartella|impostazioni|salva|nessun[ao]?|apri|chiudi|elimina)\b/i, out = [];
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
      while ((n = w.nextNode())) { const t = n.nodeValue.trim(); if (t && parole.test(t) && !n.parentElement.closest('[translate="no"], script, style')) out.push(t); }
      for (const e of document.querySelectorAll('[aria-label],[title]')) for (const a of ['aria-label', 'title']) { const t = e.getAttribute(a); if (t && parole.test(t)) out.push(a + ': ' + t); }
      return out;
    });
    vero(!resti.length, 'testi non tradotti nelle impostazioni: ' + resti.slice(0, 8).join(' | '));
    await q.goto(URL0 + '#libreria'); await q.waitForSelector('.libreria');
    await q.waitForSelector('text=All documents');
    const [fc] = await Promise.all([q.waitForEvent('filechooser'), q.click('.testata .importa')]); await fc.setFiles(path.join(RADICE, 'esempi/prova.pdf'));
    await q.waitForSelector('text=Imported: prova');
    await q.click('.scheda >> text=prova'); await attendiDocumento(q);
    vero(/Page 1 of 4/.test(await q.getAttribute('.testa-doc .indicatore', 'aria-label')), 'indicatore: ' + await q.getAttribute('.testa-doc .indicatore', 'aria-label'));
    vero((await q.getAttribute('.testa-doc [aria-label="More actions"]', 'title')) === 'More actions', 'menu non tradotto');
    vero(!q.errori.length, q.errori.join(' / '));
    await c2.close();
  });
  // ---- 2.5 ----
  const ultimo = (p, doc, filtro = {}) => p.evaluate(({ doc, filtro }) => new Promise(ok => { const r = indexedDB.open('plico'); r.onsuccess = () => { const t = r.result.transaction('segni').objectStore('segni').index('doc').getAll(doc);
    t.onsuccess = () => { const v = t.result.filter(s => !s.eliminato && Object.keys(filtro).every(k => s[k] === filtro[k])).sort((a, b) => a.modificato - b.modificato).pop(); ok(v ? { ...v, punti: v.punti ? Array.from(v.punti) : null } : null); r.result.close(); }; }; }), { doc, filtro });
  async function trattoTenuto(p, punti, attesa = 800) {   // come tratto(), ma la penna resta giù ferma prima di alzarsi
    await p.evaluate(punti => {
      const c = document.querySelector('.visore'), w = c.querySelector('.page[data-page-number="1"] .canvasWrapper'), pg = w.getBoundingClientRect();
      const ev = (n, [x, y], b) => c.dispatchEvent(new PointerEvent(n, { pointerId: 9, pointerType: 'pen', isPrimary: true, pressure: b ? 0.6 : 0, buttons: b, button: n === 'pointermove' ? -1 : 0, clientX: pg.left + x * pg.width, clientY: pg.top + y * pg.height, bubbles: true, cancelable: true }));
      ev('pointerdown', punti[0], 1); for (const q of punti.slice(1)) ev('pointermove', q, 1);
      window.__alza = () => ev('pointerup', punti[punti.length - 1], 0);
    }, punti);
    await p.waitForTimeout(attesa);
    await p.evaluate(() => window.__alza());
  }
  const cerchio = (cx, cy, r) => Array.from({ length: 49 }, (_, i) => { const t = -Math.PI / 2 + i / 48 * Math.PI * 2.04; return [cx + r * Math.cos(t), cy + r * 0.75 * Math.sin(t)]; });
  await prova('forme a mano: un cerchio tenuto premuto diventa un\'ellisse regolare, con l\'opzione spenta resta a mano', async () => {
    await p.goto(URL0 + '#doc-' + docProva); await attendiDocumento(p);
    if (!(await p.isVisible('.barra-strumenti'))) await p.getByRole('button', { name: 'Scrivi', exact: true }).click();
    await p.keyboard.press('p');
    await p.evaluate(() => document.querySelector('.visore').scrollTop = 0); await p.waitForTimeout(300);
    await trattoTenuto(p, cerchio(0.5, 0.25, 0.1)); await p.waitForTimeout(500);
    let s = await ultimo(p, docProva, { tipo: 'tratto', strumento: 'penna' });
    const xs = s.punti.filter((_, i) => i % 3 === 0), ys = s.punti.filter((_, i) => i % 3 === 1);
    vero(Math.abs(s.punti[0] - Math.max(...xs)) < 0.5 && Math.abs(s.punti[1] - (Math.max(...ys) + Math.min(...ys)) / 2) < 0.5, 'non è un\'ellisse regolare: parte da ' + s.punti.slice(0, 2));
    await p.evaluate(() => document.querySelector('.barra-strumenti [aria-pressed="true"][aria-label="Penna"]').click());
    await p.waitForSelector('.tavolozza'); await p.click('.tavolozza [aria-label="Forme regolari tenendo premuto"]'); await p.click('.tavolozza [aria-label="Chiudi la tavolozza"]');
    await trattoTenuto(p, cerchio(0.5, 0.55, 0.1)); await p.waitForTimeout(500);
    s = await ultimo(p, docProva, { tipo: 'tratto', strumento: 'penna' });
    const ys2 = s.punti.filter((_, i) => i % 3 === 1);
    vero(Math.abs(s.punti[1] - Math.max(...ys2)) < 1 || Math.abs(s.punti[1] - Math.min(...ys2)) < 1, 'con l\'opzione spenta il tratto doveva restare a mano');
    await p.evaluate(() => document.querySelector('.barra-strumenti [aria-pressed="true"][aria-label="Penna"]').click());
    await p.waitForSelector('.tavolozza'); await p.click('.tavolozza [aria-label="Forme regolari tenendo premuto"]'); await p.click('.tavolozza [aria-label="Chiudi la tavolozza"]');
  });
  await prova('testo in un riquadro: trascinando si fissa la larghezza e il testo va a capo verso il basso', async () => {
    await p.keyboard.press('t');
    await tratto(p, [[0.12, 0.72], [0.2, 0.73], [0.42, 0.75]], { tipo: 'mouse', id: 1 });
    await p.waitForSelector('.editor-testo textarea');
    await p.keyboard.type('Una frase abbastanza lunga da andare a capo più volte dentro il riquadro');
    await tratto(p, [[0.8, 0.9], [0.8, 0.9]], { tipo: 'mouse', id: 1 }); await p.waitForTimeout(500);
    const s = await ultimo(p, docProva, { tipo: 'testo' });
    vero(s?.largh > 40 && Math.abs((s.rett[2] - s.rett[0]) - s.largh) < 0.5 && (s.rett[3] - s.rett[1]) / (1.35 * s.corpo) >= 2.5, 'testo: ' + JSON.stringify(s));
  });
  await prova('rotazione: maniglia in alto e due dita ruotano la selezione', async () => {
    await p.keyboard.press('s');
    await tratto(p, [[0.15, 0.735], [0.15, 0.735]], { tipo: 'mouse', id: 1 });
    await p.waitForSelector('.sel-ruota');
    const r = await p.evaluate(() => { const a = document.querySelector('.sel-ruota').getBoundingClientRect(), b = document.querySelector('.sel-box').getBoundingClientRect(); return { x: a.left + a.width / 2, y: a.top + a.height / 2, cx: b.left + b.width / 2, cy: b.top + b.height / 2 }; });
    await p.mouse.move(r.x, r.y); await p.mouse.down(); await p.mouse.move(r.cx + 60, r.cy - 40, { steps: 5 }); await p.mouse.move(r.cx + 160, r.cy, { steps: 5 }); await p.mouse.up();
    await p.waitForTimeout(500);
    let s = await ultimo(p, docProva, { tipo: 'testo' });
    vero(Math.abs(Math.abs(s.rot) - Math.PI / 2) < 0.01, 'rotazione con la maniglia: ' + s.rot);
    await p.waitForTimeout(800);   // lontano dalla penna, il dito conta
    await p.evaluate(() => {
      const c = document.querySelector('.visore'), b = document.querySelector('.sel-box').getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
      const ev = (n, id, px, py) => c.dispatchEvent(new PointerEvent(n, { pointerId: id, pointerType: 'touch', isPrimary: id === 31, clientX: px, clientY: py, buttons: n === 'pointerup' ? 0 : 1, bubbles: true, cancelable: true }));
      ev('pointerdown', 31, x - 40, y); ev('pointerdown', 32, x + 40, y);
      for (let k = 1; k <= 6; k++) { const a = k / 6 * Math.PI / 2; ev('pointermove', 31, x - 40 * Math.cos(a), y - 40 * Math.sin(a)); ev('pointermove', 32, x + 40 * Math.cos(a), y + 40 * Math.sin(a)); }
      ev('pointerup', 31, x, y - 40); ev('pointerup', 32, x, y + 40);
    });
    await p.waitForTimeout(500);
    const s2 = await ultimo(p, docProva, { tipo: 'testo' });
    vero(Math.abs(Math.abs(Math.sin((s2.rot || 0) - s.rot)) - 1) < 0.02, 'rotazione con due dita: ' + s.rot + ' -> ' + s2.rot);
    await p.keyboard.press('Escape');
  });
  await prova('firme: due firme salvate, esportata in PNG, una eliminata; il PDF si esporta con testo e firma ruotati', async () => {
    await p.click('[aria-label="Inserisci un\'immagine o la firma"]'); await p.getByRole('menuitem', { name: 'Firma' }).click();
    await p.waitForSelector('.voce-firma');
    vero(await p.locator('.voce-firma').count() === 1, 'la firma della 2.4 non c\'è');
    await p.getByRole('button', { name: 'Disegnane una nuova' }).click();
    await p.waitForSelector('.blocco-firma');
    await p.evaluate(() => { const c = document.querySelector('.blocco-firma'), r = c.getBoundingClientRect();
      const ev = (n, x, y) => c.dispatchEvent(new PointerEvent(n, { pointerId: 4, pointerType: 'pen', pressure: 0.5, buttons: n === 'pointerup' ? 0 : 1, clientX: r.left + x, clientY: r.top + y, bubbles: true }));
      ev('pointerdown', 40, 80); for (let i = 1; i < 24; i++) ev('pointermove', 40 + i * 9, 80 + Math.sin(i) * 20); ev('pointerup', 250, 80); });
    await p.getByRole('button', { name: 'Inserisci', exact: true }).click();
    await p.waitForSelector('text=Firma inserita'); await p.waitForTimeout(400);
    await p.keyboard.press('Escape');
    await p.click('[aria-label="Inserisci un\'immagine o la firma"]'); await p.getByRole('menuitem', { name: 'Firma' }).click();
    await p.waitForSelector('.voce-firma');
    vero(await p.locator('.voce-firma').count() === 2, 'firme: ' + await p.locator('.voce-firma').count());
    const [d] = await Promise.all([p.waitForEvent('download'), p.locator('.voce-firma').nth(1).getByRole('button', { name: 'Esporta in PNG' }).click()]);
    const png = fs.readFileSync(await d.path());
    vero(d.suggestedFilename() === 'firma-2.png' && png.slice(1, 4).toString() === 'PNG', 'PNG: ' + d.suggestedFilename());
    await p.locator('.voce-firma').nth(0).getByRole('button', { name: 'Elimina la firma' }).click(); await p.waitForTimeout(300);
    vero(await p.locator('.voce-firma').count() === 1, 'dopo l\'eliminazione: ' + await p.locator('.voce-firma').count());
    await p.mouse.click(8, 400); await p.waitForTimeout(300);   // tocco sul velo: la finestra si chiude
    const [e] = await Promise.all([p.waitForEvent('download'), (async () => { await p.click('.testa-doc [aria-label="Altre azioni"]'); await p.getByRole('menuitem', { name: 'Salva una copia' }).click(); })()]);
    const b = fs.readFileSync(await e.path());
    const tipi = await p.evaluate(async b64 => {
      const pdfjs = await import('./lib/pdfjs/pdf.min.mjs');
      const doc = await pdfjs.getDocument({ data: Uint8Array.from(atob(b64), c => c.charCodeAt(0)), isEvalSupported: false }).promise;
      return (await (await doc.getPage(1)).getAnnotations()).map(a => a.subtype);
    }, b.toString('base64'));
    vero(tipi.filter(x => x === 'Stamp').length >= 3, 'tipi: ' + JSON.stringify(tipi));
  });
  await prova('tasto della S Pen come Indietro: in Scrittura accende e spegne la gomma', async () => {
    await p.keyboard.press('p');
    await tratto(p, zigzag(0.2, 0.92));
    await p.evaluate(() => history.back()); await p.waitForTimeout(600);
    vero(await p.isVisible('.barra-strumenti .gomma-tasto'), 'la gomma non si è accesa');
    await tratto(p, zigzag(0.3, 0.92));
    await p.evaluate(() => history.back()); await p.waitForTimeout(600);
    vero(!(await p.isVisible('.barra-strumenti .gomma-tasto')) && /^#doc-/.test(await p.evaluate(() => location.hash)), 'la gomma non si è spenta');
  });
  await prova('libreria: cartelle chiuse con la freccia, cartella trascinata in un\'altra, niente velo trascinando un documento', async () => {
    await p.goto(URL0 + '#libreria'); await p.waitForSelector('.libreria');
    for (const nome of ['Alfa', 'Beta']) {
      await p.click('.tondo.piu'); await p.getByRole('menuitem', { name: 'Nuova cartella' }).click();
      await p.waitForSelector('.foglio input.campo'); await p.fill('.foglio input.campo', nome); await p.getByRole('button', { name: 'Crea', exact: true }).click(); await p.waitForTimeout(300);
    }
    const voce = n => '.pannello .voce:has(.etichetta:text-is("' + n + '"))';
    await p.evaluate(([a, b]) => {   // trascinamento con il mouse: Beta dentro Alfa
      const da = [...document.querySelectorAll('.pannello .voce')].find(x => x.textContent.includes(a)), su = [...document.querySelectorAll('.pannello .voce')].find(x => x.textContent.includes(b));
      const dt = new DataTransfer();
      da.dispatchEvent(new DragEvent('dragstart', { dataTransfer: dt, bubbles: true }));
      su.dispatchEvent(new DragEvent('dragenter', { dataTransfer: dt, bubbles: true })); su.dispatchEvent(new DragEvent('dragover', { dataTransfer: dt, bubbles: true, cancelable: true }));
      su.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
    }, ['Beta', 'Alfa']);
    await p.waitForTimeout(500);
    const cart = await p.evaluate(() => new Promise(ok => { const r = indexedDB.open('plico'); r.onsuccess = () => { const t = r.result.transaction('cartelle').objectStore('cartelle').getAll(); t.onsuccess = () => { ok(t.result); r.result.close(); }; }; }));
    const alfa = cart.find(c => c.nome === 'Alfa'), beta = cart.find(c => c.nome === 'Beta');
    vero(beta.genitore === alfa.id, 'Beta non è dentro Alfa: ' + JSON.stringify(beta));
    vero(await p.isVisible(voce('Beta')), 'Beta non si vede sotto Alfa');
    await p.click(voce('Alfa') + ' .freccia'); await p.waitForTimeout(300);
    vero(!(await p.isVisible(voce('Beta'))) && /#libreria/.test(await p.evaluate(() => location.hash)), 'Alfa non si è chiusa');
    await p.click(voce('Alfa') + ' .freccia'); await p.waitForTimeout(300);
    vero(await p.isVisible(voce('Beta')), 'Alfa non si è riaperta');
    const velo = await p.evaluate(() => {   // documento trascinato: il browser aggiunge "Files" per la miniatura, ma non è un file da importare
      const dt = new DataTransfer(); dt.setData('application/x-plico', '["d:x"]'); dt.items.add(new File(['x'], 'mini.png', { type: 'image/png' }));
      document.querySelector('.scheda').dispatchEvent(new DragEvent('dragenter', { dataTransfer: dt, bubbles: true, cancelable: true }));
      const c = !!document.querySelector('.trascina'); document.dispatchEvent(new DragEvent('dragleave', { dataTransfer: dt, bubbles: true })); return c;
    });
    vero(!velo, 'compare il velo "Lascia qui i documenti"');
  });
  await prova('nessun errore e nessuna violazione della regola di sicurezza', async () => { vero(!p.errori.length, p.errori.join(' / ')); });

  if (schermate) {
    const dir = path.join(RADICE, 'prove/schermate'); fs.mkdirSync(dir, { recursive: true });
    for (const [w, h] of [[360, 640], [390, 844], [800, 1280], [1333, 800], [1440, 900]]) for (const tema of ['chiaro', 'scuro']) {
      const { c: cc, p: pp } = await nuovaPagina(browser, { viewport: { width: w, height: h }, colorScheme: tema === 'scuro' ? 'dark' : 'light', deviceScaleFactor: 1 });
      await pp.addInitScript(() => { try { sessionStorage.setItem('plico-visto', '1'); } catch {} });
      await pp.goto(URL0); await pp.waitForSelector('.libreria');
      await pp.getByRole('button', { name: 'Apri il documento di prova' }).click(); await attendiDocumento(pp);
      await pp.getByRole('button', { name: 'Scrivi', exact: true }).click();
      await tratto(pp, zigzag(0.15, 0.2, 30)); await pp.waitForTimeout(300);
      await pp.screenshot({ path: path.join(dir, `documento-${w}x${h}-${tema}.png`) });
      await pp.click('.testa-doc [aria-label="Torna alla libreria"]'); await pp.waitForSelector('.libreria'); await pp.waitForTimeout(400);
      await pp.screenshot({ path: path.join(dir, `libreria-${w}x${h}-${tema}.png`) });
      await pp.goto(URL0 + '#impostazioni'); await pp.waitForSelector('.impostazioni');
      await pp.screenshot({ path: path.join(dir, `impostazioni-${w}x${h}-${tema}.png`) });
      if (pp.errori.length) esiti.push('NO   schermate ' + w + 'x' + h + ' ' + tema + ': ' + pp.errori.join(' / ')), falliti++;
      await cc.close();
    }
    esiti.push('ok   schermate in prove/schermate/');
  }
  await browser.close(); server.close();
  console.log(esiti.join('\n'));
  console.log(falliti ? falliti + ' prove fallite' : 'Tutte le prove passano');
  process.exit(falliti ? 1 : 0);
})();
