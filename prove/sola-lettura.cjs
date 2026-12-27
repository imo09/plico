// Prove della 2.7 in Chromium: PDF aperti in sola lettura senza importarli, elenco dei recenti, scelta all'arrivo, splash.
// Uso: node build.mjs && node prove/sola-lettura.cjs [cartella per le schermate]. Porta 8185.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const RADICE = path.resolve(__dirname, '..'), URL0 = 'http://localhost:8185/', FOTO = process.argv[2], PDF = path.join(RADICE, 'esempi', 'prova.pdf');
const TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.pdf': 'application/pdf', '.wasm': 'application/wasm' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, URL0).pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(RADICE, p);
  if (!f.startsWith(RADICE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TIPI[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const vero = (c, msg) => { if (!c) throw new Error(msg); };
let falliti = 0;
async function prova(nome, f) { try { await f(); console.log('ok   ' + nome); } catch (e) { falliti++; console.log('NO   ' + nome + ': ' + String(e.stack || e).split('\n').slice(0, 3).join(' | ')); } }

(async () => {
  await new Promise(r => server.listen(8185, r));
  const browser = await chromium.launch();
  const apri = async (opz = {}) => {
    const c = await browser.newContext({ viewport: { width: 1100, height: 800 }, locale: 'it-IT', ...opz }), p = await c.newPage(); p.setDefaultTimeout(8000); p.errori = [];
    await p.addInitScript(() => { delete window.showOpenFilePicker; });   // il selettore del sistema non si guida da qui: si usa quello classico
    p.on('console', m => { if (m.type() === 'error' || /Content Security/i.test(m.text())) p.errori.push(m.text()); }); p.on('pageerror', e => p.errori.push(e.message));
    await p.goto(URL0); await p.waitForSelector('.libreria'); return p;
  };
  const foto = (p, nome) => (FOTO ? p.screenshot({ path: path.join(FOTO, nome + '.png') }) : null);
  const pronto = async p => { await p.waitForFunction(() => document.querySelector('.visore .page canvas') && !document.querySelector('.copertura')); await p.waitForTimeout(350); };
  const db = (p, nome) => p.evaluate(nome => new Promise(ok => { const r = indexedDB.open('plico'); r.onsuccess = () => { const t = r.result.transaction(nome).objectStore(nome).getAll(); t.onsuccess = () => ok(t.result); }; }), nome);
  const scegliendo = async (p, azione) => { const [sc] = await Promise.all([p.waitForEvent('filechooser'), azione()]); await sc.setFiles(PDF); };
  const senzaImportare = p => scegliendo(p, async () => { await p.locator('.tondo[aria-label="Aggiungi"]').locator('visible=true').first().click(); await p.getByRole('menuitem', { name: 'Apri senza importare' }).click(); });
  const lascia = (p, nomi) => p.evaluate(async nomi => {   // trascina dentro uno o più file
    const b = await (await fetch('esempi/prova.pdf')).blob(), dt = new DataTransfer();
    for (const n of nomi) dt.items.add(new File([b], n, { type: 'application/pdf' }));
    for (const t of ['dragenter', 'dragover', 'drop']) window.dispatchEvent(new DragEvent(t, { dataTransfer: dt, bubbles: true, cancelable: true }));
  }, nomi);

  const p = await apri();
  await prova('splash: nome, banda ed evidenziatore, poi sparisce', async () => {
    const q = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
    await q.goto(URL0); vero(await q.locator('#avvio .avvio-nome').count() === 1 && await q.locator('#avvio .avvio-ev').count() === 1 && await q.locator('#avvio .avvio-banda').count() === 1, 'manca un pezzo della splash');
    await q.waitForTimeout(900); await foto(q, 'splash');
    await q.waitForFunction(() => !document.getElementById('avvio')); await q.context().close();
  });
  await prova('apri senza importare: visore in sola lettura, niente in libreria', async () => {
    await senzaImportare(p); await pronto(p);
    vero(await p.evaluate(() => location.hash) === '#esterno', 'indirizzo ' + await p.evaluate(() => location.hash));
    vero(await p.isVisible('.testa-doc .pillola-sola') && await p.isVisible('.aggiungi-libreria'), 'mancano etichetta o tasto');
    vero(!(await p.isVisible('.scrivi')), 'il tasto Scrivi si vede');
    vero((await db(p, 'documenti')).length === 0 && (await db(p, 'basi')).length === 0, 'il PDF è finito in libreria');
    const e = await db(p, 'esterni'); vero(e.length === 1 && e[0].nome === 'prova' && e[0].pagine === 4, 'voce dei recenti: ' + JSON.stringify(e));
    await foto(p, 'sola-lettura');
  });
  await prova('la penna non porta in Scrittura', async () => {
    await p.evaluate(() => document.querySelector('.visore').dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'pen', isPrimary: true, clientX: 500, clientY: 400, bubbles: true })));
    await p.waitForTimeout(300); vero(await p.evaluate(() => document.querySelector('.visore').classList.contains('lettura')), 'è passato a Scrittura');
  });
  await prova('la pagina resta nei recenti: striscia in libreria e voce nel pannello', async () => {
    await p.evaluate(() => { document.querySelector('.visore').scrollTop = 1e6; }); await p.waitForTimeout(1200);
    await p.click('.testa-doc .bi[aria-label="Torna alla libreria"]'); await p.waitForSelector('.libreria');
    const t = await p.textContent('.riprendi.sola'); vero(/prova - pagina 4 di 4/.test(t), 'striscia: ' + t);
    vero(/Sola lettura\s*1/.test(await p.textContent('.pannello')), 'pannello senza conteggio');
    await foto(p, 'libreria');
  });
  await prova('elenco Sola lettura: senza riferimento chiede di scegliere di nuovo e riprende dalla pagina', async () => {
    await p.goto(URL0 + '#solalettura'); await p.waitForSelector('.riga-doc .pillola-sola'); await foto(p, 'elenco');
    await scegliendo(p, () => p.click('.riga-doc .apri')); await pronto(p);
    vero(await p.evaluate(() => document.querySelector('.indicatore').textContent) === '4 / 4', 'non riprende dalla pagina 4');
    vero((await db(p, 'esterni')).length === 1, 'voce doppia');
  });
  await prova('ricaricando, il file non c\'è più: si torna all\'elenco', async () => {
    await p.reload(); await p.waitForSelector('.libreria'); vero(await p.evaluate(() => location.hash) === '#solalettura', 'indirizzo ' + await p.evaluate(() => location.hash));
  });
  await prova('aggiungi alla libreria: diventa un documento alla stessa pagina e la voce sparisce', async () => {
    await scegliendo(p, () => p.click('.riga-doc .apri')); await pronto(p);
    await p.click('.aggiungi-libreria'); await p.waitForFunction(() => /^#doc-/.test(location.hash)); await pronto(p);
    const d = await db(p, 'documenti'); vero(d.length === 1 && d[0].pagina === 4, 'documento: ' + JSON.stringify(d.map(x => [x.nome, x.pagina])));
    vero((await db(p, 'esterni')).length === 0, 'la voce è rimasta'); vero(!(await p.isVisible('.pillola-sola')), 'etichetta ancora visibile');
    vero(await p.evaluate(() => document.querySelector('.indicatore').textContent) === '4 / 4', 'pagina persa');
  });
  await prova('un PDF trascinato dentro: plico chiede, "Solo leggere" non importa', async () => {
    await p.goto(URL0 + '#libreria'); await p.waitForSelector('.libreria');
    await lascia(p, ['Manuale.pdf']); await p.waitForSelector('.scelta'); await foto(p, 'scelta');
    await p.getByRole('button', { name: /Solo leggere/ }).click(); await pronto(p);
    vero(await p.evaluate(() => location.hash) === '#esterno' && (await db(p, 'documenti')).length === 1, 'importato lo stesso');
  });
  await prova('"Importa in libreria" importa; più file insieme non chiedono', async () => {
    await p.goto(URL0 + '#libreria'); await p.waitForSelector('.libreria');
    await lascia(p, ['Secondo.pdf']); await p.getByRole('button', { name: /Importa in libreria/ }).click();
    await p.waitForFunction(() => document.querySelectorAll('.scheda, .riga-doc').length === 2);
    vero((await db(p, 'documenti')).length === 2, 'non importato');
  });
  await prova('impostazione "Solo lettura": apre senza chiedere; "Importa": importa senza chiedere', async () => {
    await p.goto(URL0 + '#impostazioni'); await p.waitForSelector('.impostazioni'); await p.getByText('Archivio', { exact: true }).first().click();
    await p.getByRole('radio', { name: 'Solo lettura' }).click(); await p.waitForTimeout(200);
    await p.goto(URL0 + '#libreria'); await p.waitForSelector('.libreria'); await lascia(p, ['Terzo.pdf']); await pronto(p);
    vero(await p.evaluate(() => location.hash) === '#esterno', 'non aperto in sola lettura');
    await p.goto(URL0 + '#impostazioni'); await p.waitForSelector('.impostazioni'); await p.getByText('Archivio', { exact: true }).first().click();
    await p.getByRole('radio', { name: 'Importa' }).click(); await p.waitForTimeout(200);
    await p.goto(URL0 + '#libreria'); await p.waitForSelector('.libreria'); await lascia(p, ['Quarto.pdf']);
    await p.waitForFunction(() => document.querySelectorAll('.scheda, .riga-doc').length === 3);
  });
  await prova('togli dall\'elenco', async () => {
    await p.goto(URL0 + '#solalettura'); await p.waitForSelector('.riga-doc'); const n = (await db(p, 'esterni')).length;
    await p.locator('.riga-doc .bi').first().click(); await p.getByRole('menuitem', { name: 'Togli dall\'elenco' }).click(); await p.waitForTimeout(300);
    vero((await db(p, 'esterni')).length === n - 1, 'voce non tolta');
  });
  await prova('tema scuro e inglese', async () => {
    const q = await apri({ colorScheme: 'dark', locale: 'en-US' });
    vero(await q.evaluate(() => getComputedStyle(document.body).backgroundColor) === 'rgb(12, 15, 20)', 'fondo scuro: ' + await q.evaluate(() => getComputedStyle(document.body).backgroundColor));
    vero(/Read only/.test(await q.textContent('.pannello')), 'voce non tradotta'); await foto(q, 'scuro'); await q.context().close();
  });
  await prova('nessun errore in pagina', async () => { vero(!p.errori.length, p.errori.join(' | ')); });
  await browser.close(); server.close();
  console.log(falliti ? falliti + ' prove fallite' : 'tutte passate'); process.exit(falliti ? 1 : 0);
})();
