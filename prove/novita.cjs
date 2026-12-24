// Prove della 2.6 in Chromium: gomma puntuale, gesti con più dita, firma da PNG, fogli in fondo, editor del foglio, icone.
// Uso: node build.mjs && node prove/novita.cjs [cartella per le schermate]. Porta 8184: può girare insieme a prove/app.cjs.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const RADICE = path.resolve(__dirname, '..'), URL0 = 'http://localhost:8184/', FOTO = process.argv[2];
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
  await new Promise(r => server.listen(8184, r));
  const browser = await chromium.launch();
  const apri = async (opz = {}) => {
    const c = await browser.newContext({ viewport: { width: 1100, height: 800 }, locale: 'it-IT', acceptDownloads: true, ...opz }), p = await c.newPage(); p.setDefaultTimeout(8000); p.errori = [];
    p.on('console', m => { if (m.type() === 'error' || /Content Security/i.test(m.text())) p.errori.push(m.text()); }); p.on('pageerror', e => p.errori.push(e.message));
    await p.goto(URL0); await p.waitForSelector('.libreria'); return p;
  };
  const foto = (p, nome) => (FOTO ? p.screenshot({ path: path.join(FOTO, nome + '.png') }) : null);
  const pronto = async p => { await p.waitForFunction(() => document.querySelector('.visore .page canvas') && !document.querySelector('.copertura')); await p.waitForTimeout(350); };
  const scrivi = async p => { if (!(await p.isVisible('.barra-strumenti'))) await p.click('.scrivi'); await p.waitForSelector('.barra-strumenti:not([hidden])'); };
  const vuoto = async (p, modello = 'Righe') => {
    await p.goto(URL0 + '#libreria'); await p.waitForSelector('.libreria'); await p.locator('.tondo[aria-label="Aggiungi"], .tondo[aria-label="Add"]').locator('visible=true').first().click(); await p.getByRole('menuitem', { name: /Nuovo documento vuoto|New blank/ }).click();
    await p.waitForSelector('.foglio-sfondo'); await p.click('.tessera-modello[title="' + modello + '"]'); await p.click('.foglio-azioni .btn.primario'); await pronto(p); await scrivi(p);
  };
  const db = (p, nome) => p.evaluate(nome => new Promise(ok => { const r = indexedDB.open('plico'); r.onsuccess = () => { const o = r.result.transaction(nome).objectStore(nome), t = o.getAll(), k = o.getAllKeys(); k.onsuccess = () => { ok(t.result.map((v, i) => (nome === 'impostazioni' ? [k.result[i], v] : v?.punti ? { ...v, punti: Array.from(v.punti) } : v))); r.result.close(); }; }; }), nome);
  const segni = async p => { await p.waitForTimeout(500); const id = await p.evaluate(() => location.hash.slice(5)); return (await db(p, 'segni')).filter(s => s.doc === id && !s.eliminato); };
  const scheda = async p => { const id = await p.evaluate(() => location.hash.slice(5)); return (await db(p, 'documenti')).find(d => d.id === id); };
  // dita: [[ [x,y], [x,y], ... ], ...] percorsi in pixel, uno per dito; tipo touch o pen
  const dita = (p, percorsi, { tipo = 'touch', lascia = true } = {}) => p.evaluate(async ({ percorsi, tipo, lascia }) => {
    const c = document.querySelector('.visore'), ev = (n, i, [x, y]) => c.dispatchEvent(new PointerEvent(n, { pointerId: 40 + i, pointerType: tipo, isPrimary: !i, pressure: 0.5, button: n === 'pointermove' ? -1 : 0, buttons: n === 'pointerup' ? 0 : 1, clientX: x, clientY: y, bubbles: true, cancelable: true }));
    percorsi.forEach((q, i) => ev('pointerdown', i, q[0]));
    for (let k = 1; k < percorsi[0].length; k++) { percorsi.forEach((q, i) => ev('pointermove', i, q[k])); await new Promise(r => requestAnimationFrame(r)); }
    window.__su = () => percorsi.forEach((q, i) => ev('pointerup', i, q[q.length - 1])); if (lascia) window.__su();
  }, { percorsi, tipo, lascia });
  const via = (x0, y0, x1, y1, n = 12) => Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]);
  const stato = p => p.evaluate(() => { const c = document.querySelector('.visore'); return { top: c.scrollTop, w: document.querySelector('.page').offsetWidth, n: document.querySelectorAll('.page').length }; });
  const p = await apri({ hasTouch: true });

  await prova('gomma: solo dove passi divide il tratto, Annulla lo riunisce; segno intero lo toglie tutto', async () => {
    await vuoto(p);
    await dita(p, [via(300, 300, 700, 300)]);
    let s = await segni(p); vero(s.length === 1, 'tratto: ' + s.length); const prima = s[0];
    await p.keyboard.press('g'); await p.click('.barra-strumenti [aria-label="Gomma"]'); await p.waitForSelector('.tavolozza'); await foto(p, 'gomma');
    await p.click('.tavolozza [role=radio]:text-is("Solo dove passi")'); await p.click('.tavolozza [aria-label="Chiudi la tavolozza"]');
    await dita(p, [via(500, 260, 500, 340)], { lascia: false }); await foto(p, 'gomma-puntuale'); await p.evaluate(() => window.__su());
    s = await segni(p); vero(s.length === 2, 'pezzi: ' + s.length);
    await dita(p, [via(400, 260, 420, 340)]); s = await segni(p); vero(s.length === 3, 'pezzi dopo il secondo taglio: ' + s.length);
    await p.keyboard.press('Control+z'); await p.keyboard.press('Control+z');
    s = await segni(p); vero(s.length === 1 && s[0].id === prima.id, 'annulla: ' + s.length);
    await p.keyboard.press('Control+Shift+z'); s = await segni(p); vero(s.length === 2, 'ripeti: ' + s.length);
    await p.keyboard.press('Control+z');
    await p.click('.barra-strumenti [aria-label="Gomma"]'); await p.click('.tavolozza [role=radio]:text-is("Segno intero")'); await p.click('.tavolozza [aria-label="Chiudi la tavolozza"]');
    await dita(p, [via(500, 260, 500, 340)]); s = await segni(p); vero(s.length === 0, 'segno intero: ' + s.length);
    await p.keyboard.press('Control+z'); await p.keyboard.press('p');
  });
  await prova('dito che scrive: due dita scorrono senza ingrandire, tre dita ingrandiscono, nessun segno in più', async () => {
    const a = await stato(p), n = (await segni(p)).length;
    await dita(p, [via(400, 600, 300, 400), via(500, 600, 700, 400)]); await p.waitForTimeout(700);
    const b = await stato(p); vero(b.w === a.w && b.top > a.top + 100, 'due dita: ' + JSON.stringify([a, b]));
    await dita(p, [via(500, 400, 380, 330), via(600, 400, 720, 330), via(550, 480, 550, 620)]); await p.waitForTimeout(700);
    const c = await stato(p); vero(c.w > b.w * 1.4, 'tre dita: ' + JSON.stringify([b, c]));
    vero((await segni(p)).length === n, 'segni cambiati dai gesti');
    await p.keyboard.press('g'); await dita(p, [via(450, 420, 450, 300), via(550, 420, 550, 300)]); vero((await segni(p)).length === n, 'la gomma ha cancellato durante lo scorrimento'); await p.keyboard.press('p');
  });
  await prova('in fondo al documento: trascinando ancora si aggiunge un foglio uguale, insistendo di più; poco non basta', async () => {
    await vuoto(p, 'Appunti Cornell');
    await p.evaluate(() => { const c = document.querySelector('.visore'); c.scrollTop = c.scrollHeight; }); await p.waitForTimeout(200);
    await dita(p, [via(400, 600, 400, 540), via(500, 600, 500, 540)]); await p.waitForTimeout(500); vero((await stato(p)).n === 1, 'aggiunto troppo presto');
    await dita(p, [via(400, 650, 400, 510), via(500, 650, 500, 510)], { lascia: false }); await p.waitForTimeout(300); vero(await p.isVisible('.tira-fogli.pronto'), 'indicatore'); await foto(p, 'tira');
    await p.evaluate(() => window.__su()); await p.waitForFunction(() => document.querySelectorAll('.page').length === 2); await pronto(p);
    let s = await scheda(p); vero(s.pagine === 2 && JSON.stringify(s.sfondi[0]) === JSON.stringify(s.sfondi[1]) && s.sfondi[1].cornell, 'sfondo: ' + JSON.stringify(s.sfondi));
    vero(await p.isVisible('.barra-strumenti'), 'uscito da Scrittura'); vero((await p.textContent('.testa-doc .indicatore')).startsWith('2'), 'non va al foglio nuovo');
    const m = await p.evaluate(() => [...document.querySelectorAll('.page')].map(x => x.offsetWidth + 'x' + x.offsetHeight)); vero(m[0] === m[1], 'formato: ' + m);
    await p.evaluate(() => { const c = document.querySelector('.visore'); c.scrollTop = c.scrollHeight; }); await p.waitForTimeout(200);
    await dita(p, [via(400, 700, 400, 410), via(500, 700, 500, 410)]); await p.waitForFunction(() => document.querySelectorAll('.page').length === 5); await pronto(p);
    await p.click('.avviso-azione'); await p.waitForFunction(() => document.querySelectorAll('.page').length === 2); await pronto(p);
  });
  await prova('in Lettura lo stesso gesto col dito vero aggiunge un foglio, anche in coda a un PDF importato', async () => {
    const cdp = await p.context().newCDPSession(p), tocco = async (y0, y1) => {   // a sinistra: al centro in basso ci sono gli avvisi
      await p.evaluate(() => { const c = document.querySelector('.visore'); c.scrollTop = c.scrollHeight; }); await p.waitForTimeout(300);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 150, y: y0 }] });
      for (let k = 1; k <= 20; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 150, y: y0 + (y1 - y0) * k / 20 }] }); await p.waitForTimeout(20); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(900);
    };
    await p.click('.barra-strumenti [aria-label="Leggi"]'); await tocco(700, 540); await pronto(p); vero((await stato(p)).n === 3, 'pagine: ' + (await stato(p)).n);
    vero(!(await p.isVisible('.barra-strumenti')), 'passato a Scrittura');
    await p.goto(URL0 + '#libreria'); await p.waitForSelector('.libreria'); const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('.testata .importa')]); await fc.setFiles(path.join(RADICE, 'esempi/prova.pdf'));
    await p.click('.scheda >> text=prova'); await pronto(p); if (await p.isVisible('.barra-strumenti')) await p.click('.barra-strumenti [aria-label="Leggi"]');
    await tocco(700, 640); vero((await stato(p)).n === 4, 'poco non basta: ' + (await stato(p)).n);
    await tocco(700, 540); await pronto(p); vero((await stato(p)).n === 5, 'PDF in lettura: ' + (await stato(p)).n);
    vero(!(await p.isVisible('.barra-strumenti')), 'PDF: passato a Scrittura'); await foto(p, 'pdf-coda');
    await p.getByRole('button', { name: 'Annulla' }).click(); await p.waitForTimeout(900); await pronto(p); vero((await stato(p)).n === 4, 'Annulla: ' + (await stato(p)).n);
  });
  await prova('firma da PNG: fondo bianco tolto, salvata, ritrovata dopo la ricarica, inserita ed esportata', async () => {
    await scrivi(p);
    const png = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 600; c.height = 300; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 600, 300); x.strokeStyle = '#123a8c'; x.lineWidth = 6; x.beginPath(); x.moveTo(100, 150); x.bezierCurveTo(200, 20, 300, 280, 500, 120); x.stroke(); return c.toDataURL().split(',')[1]; });
    const menu = async () => { await p.click('[aria-label="Inserisci un\'immagine o la firma"]'); await p.getByRole('menuitem', { name: 'Firma' }).click(); };
    await menu(); const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.getByRole('button', { name: 'Importa PNG' }).click()]);
    await fc.setFiles({ name: 'firma.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
    await p.waitForSelector('.voce-firma'); await p.waitForTimeout(300); await foto(p, 'firme');
    const f = Object.fromEntries(await db(p, 'impostazioni')).firme; vero(f.length === 1 && f[0].w > 380 && f[0].w < 430 && f[0].h < 200, 'ritaglio: ' + f[0]?.w + 'x' + f[0]?.h);
    const alfa = await p.evaluate(async u => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let z = 0, o = 0; for (let k = 3; k < d.length; k += 4) d[k] < 10 ? z++ : d[k] > 240 ? o++ : 0; return [z / (d.length / 4), o]; }, f[0].img);
    vero(alfa[0] > 0.7 && alfa[1] > 500, 'trasparenza: ' + alfa);
    await p.reload(); await pronto(p); await scrivi(p); await menu(); await p.waitForSelector('.voce-firma img');
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('.voce-firma [aria-label="Esporta in PNG"]')]); vero(d.suggestedFilename() === 'firma-1.png', d.suggestedFilename());
    await p.click('.usa-firma'); await p.waitForSelector('.sel-box'); const s = await segni(p); vero(s.length === 1 && s[0].tipo === 'immagine', 'inserita: ' + JSON.stringify(s.map(x => x.tipo))); await foto(p, 'firma-inserita');
    await p.keyboard.press('Escape');
  });
  await prova('editor del foglio: linea scelta, trascinata, cambiata, eliminata; elementi nuovi; il PDF li riporta', async () => {
    await vuoto(p, 'Due colonne'); await p.click('.testa-doc [aria-label="Altre azioni"]'); await p.getByRole('menuitem', { name: 'Sfondo del foglio' }).click();
    await p.getByRole('button', { name: 'Modifica linee e scritte' }).click(); await p.waitForSelector('.ed-tela'); await p.waitForTimeout(250); await foto(p, 'editor');
    const tira = async (sel, dx, dy) => { const b = await p.locator(sel).boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.move(b.x + b.width / 2 + dx, b.y + b.height / 2 + dy, { steps: 6 }); await p.mouse.up(); };
    await tira('.ed-el[data-id="colonna0"]', -80, 0); vero(await p.getAttribute('.ed-el[data-id="colonna0"]', 'aria-pressed') === 'true', 'non selezionata');
    const x = +(await p.inputValue('[aria-label="Distanza da sinistra"]')).replace(',', '.'); vero(x > 40 && x < 90, 'posizione: ' + x);
    await p.click('.ed-pannello [role=radio]:text-is("Tratteggiata")'); await p.click('.ed-pannello [aria-label="Ruggine"]'); await foto(p, 'editor-linea');
    await p.click('.ed-barra >> text=Orizzontale'); await tira('.ed-el[data-id="e1"]', 0, 60); await tira('.ed-capo:last-of-type', -90, 0);
    await p.click('.ed-barra >> text=Scritta'); await p.fill('.ed-pannello [aria-label="Testo"]', 'Obiettivi');
    await p.click('.ed-barra >> text=Riquadro'); await p.focus('.ed-el[data-id="e3"]'); await p.keyboard.press('ArrowDown'); await foto(p, 'editor-elementi');
    await p.keyboard.press('Delete'); vero(await p.locator('.ed-el[data-id="e3"]').count() === 0, 'riquadro non eliminato');
    await p.click('.ed-barra [aria-label="Annulla l\'ultima modifica"]'); vero(await p.locator('.ed-el[data-id="e3"]').count() === 1, 'annulla');
    await p.click('.ed-el[data-id="testata"]'); await p.click('.ed-pannello [aria-label="Elimina"]'); vero(await p.locator('.ed-el[data-id="testata"]').count() === 0, 'testata');
    await p.click('.foglio-editor .btn.primario'); await p.waitForSelector('.foglio-editor', { state: 'detached' }); await p.click('.foglio-sfondo .btn.primario'); await p.waitForTimeout(900); await pronto(p); await foto(p, 'editor-applicato');
    const s = (await scheda(p)).sfondi[0]; vero(s.testata === 0 && s.stili.colonna0.tratto === 'tratteggio' && s.stili.colonna0.colore === '#B4544A' && s.liberi.length === 3 && s.liberi[0].b < 0.85, JSON.stringify(s));
    await p.waitForFunction(() => /Obiettivi/.test(document.querySelector('.textLayer')?.textContent || ''), null, { timeout: 5000 });
  });
  await prova('modello personale: Modifica dalle Impostazioni apre l\'editor e salva', async () => {
    await p.click('.testa-doc [aria-label="Altre azioni"]'); await p.getByRole('menuitem', { name: 'Sfondo del foglio' }).click();
    await p.getByRole('button', { name: 'Salva come modello' }).click(); await p.fill('.foglio-piccolo input.campo', 'Mio'); await p.click('.foglio-piccolo .btn.primario'); await p.waitForTimeout(300);
    await p.goto(URL0 + '#impostazioni'); await p.waitForSelector('.impostazioni'); if (!(await p.isVisible('text=Modello personale'))) await p.click('text=Fogli e modelli');
    await p.locator('.riga-imp', { hasText: 'Mio' }).getByRole('button', { name: 'Modifica' }).click(); await p.waitForSelector('.ed-tela');
    await p.click('.ed-el[data-id="e2"]'); await p.keyboard.press('Delete'); await p.click('.foglio-editor .btn.primario'); await p.waitForTimeout(400);
    const m = Object.fromEntries(await db(p, 'impostazioni')).modelli[0]; vero(m.nome === 'Mio' && m.liberi.length === 2, JSON.stringify(m));
  });
  await prova('icone: a colori, diverse fra loro, ferme; animate una volta dopo la scelta', async () => {
    await vuoto(p); await p.waitForTimeout(900);
    const anim = () => p.evaluate(() => document.querySelector('.barra-strumenti').getAnimations({ subtree: true }).length);
    vero(await anim() === 0, 'si muovono da ferme'); await foto(p, 'barra');
    for (const n of ['Evidenziatore', 'Gomma', 'Forme', 'Testo', 'Seleziona', 'Penna']) { await p.click('.barra-strumenti [aria-label="' + n + '"]'); await p.waitForTimeout(120); const a = await anim(); vero(a > 0, n + ' non si anima'); }
    await p.waitForTimeout(900); vero(await anim() === 0, 'continuano a muoversi');
  });
  await prova('telefono: editor e barra in basso', async () => {
    const q = await apri({ viewport: { width: 390, height: 844 }, hasTouch: true, colorScheme: 'dark' }); await vuoto(q, 'Appunti Cornell'); await foto(q, 'telefono-barra');
    await q.click('.testa-doc [aria-label="Altre azioni"]'); await q.getByRole('menuitem', { name: 'Sfondo del foglio' }).click(); await q.getByRole('button', { name: 'Modifica linee e scritte' }).click(); await q.waitForTimeout(300);
    await q.click('.ed-el[data-id="cornellX"]'); await foto(q, 'telefono-editor');
    vero(await q.evaluate(() => document.querySelector('.foglio-editor').scrollWidth <= innerWidth), 'esce dallo schermo');
    await q.evaluate(() => { const f = document.querySelector('.foglio-editor'); f.scrollTop = f.scrollHeight; }); await foto(q, 'telefono-editor-fondo');
    vero(await q.evaluate(() => document.querySelector('.ed-pannello').getBoundingClientRect().bottom <= document.querySelector('.foglio-editor .foglio-azioni').getBoundingClientRect().top + 1), 'i pulsanti coprono i comandi'); vero(!q.errori.length, q.errori.join(' / '));
  });
  await prova('inglese: editor, gomma e firme tradotti', async () => {
    const q = await apri({ locale: 'en-GB' }); await vuoto(q, 'Cornell notes').catch(async () => { throw new Error('modello: ' + await q.locator('.tessera-modello').evaluateAll(x => x.map(y => y.title).join())); });
    const resti = () => q.evaluate(() => { const re = /\b(linea|foglio|tratto|dove|passi|colore|distanza|riga|colonna|firma|tocca|gomma|testata|scritt[ae]|annulla|spessore|riquadro)\b/i, o = []; for (const e of document.querySelectorAll('.foglio *, .tavolozza *')) for (const v of [e.childElementCount ? '' : e.textContent, e.title, e.getAttribute('aria-label')]) if (v && typeof v === 'string' && re.test(v)) o.push(v); return o; });
    await q.keyboard.press('g'); await q.click('.barra-strumenti [aria-label="Eraser"]'); let r = await resti(); vero(!r.length, 'gomma: ' + r); await q.keyboard.press('Escape');
    await q.click('.testa-doc [aria-label="More actions"]'); await q.getByRole('menuitem', { name: 'Page background' }).click(); await q.getByRole('button', { name: 'Edit lines and labels' }).click(); await q.waitForTimeout(200);
    r = await resti(); vero(!r.length, 'editor: ' + r); for (const i of ['testata', 'cornellX', 'cornellY']) { await q.click('.ed-el[data-id="' + i + '"]'); r = await resti(); vero(!r.length, i + ': ' + r); }
  });
  await prova('nessun errore', async () => vero(!p.errori.length, p.errori.join(' / ')));
  await browser.close(); server.close(); console.log(falliti ? falliti + ' prove fallite' : 'Tutte le prove passano'); process.exit(falliti ? 1 : 0);
})();
