// Avvio: percorsi, service worker e aggiornamento, Condividi > plico, Apri con, trascinamento, pulizia.
import { el, ascolta, emetti } from './20-base.js';
import { avviso, gestisciPop, segnaRotta, chiudiTuttiLivelli, vai, striscia } from './25-interfaccia.js';
import { apri as apriArchivio, impostazione, imposta, proteggi } from './30-archivio.js';
import { E } from './48-esterni.js';
import { L, caricaLibreria, mostraVista, importa, puliziaAvvio, ridisegna, arrivoPdf } from './50-libreria.js';
import { D, apri, chiudi } from './60-documento.js';
import { mostraImpostazioni, mostraGuida, applicaTema } from './70-impostazioni.js';
import { avviaSync } from './80-sync.js';
import { mostraPenna } from './72-penna.js';

// ---------- percorsi: #libreria, #preferiti, #solalettura, #cartelle, #cartella-{id}, #cestino, #doc-{id}, #esterno, #impostazioni, #guida ----------
let rottaInCorso = Promise.resolve();
function rotta() {
  rottaInCorso = rottaInCorso.then(async () => {
    const h = location.hash || '#libreria';
    segnaRotta(h);
    let m;
    if ((m = /^#doc-([a-z0-9]{8})$/.exec(h))) { await apri(m[1]); return; }
    if (h === '#esterno') {   // 2.7: il file sta solo in memoria; ricaricando la pagina si torna all'elenco
      if (E.attuale) { await apri(E.attuale.voce.id); return; }
      history.replaceState(history.state, '', '#solalettura'); segnaRotta('#solalettura'); return mostraVista('esterni');
    }
    if (D.aperto) await chiudi();
    if (h === '#impostazioni') { await mostraImpostazioni(); return; }
    if (h === '#guida' || h === '#guida-domande') { mostraGuida(h === '#guida-domande' ? 'domande' : null); return; }
    if (h === '#penna') { mostraPenna(); return; }
    if ((m = /^#cartella-([a-z0-9]{8})$/.exec(h))) { await mostraVista('cartella', m[1]); return; }
    if (h === '#preferiti') return mostraVista('preferiti');
    if (h === '#solalettura') return mostraVista('esterni');
    if (h === '#cartelle') return mostraVista('cartelle');
    if (h === '#cestino') return mostraVista('cestino');
    return mostraVista('tutti');
  }).catch(e => { console.error(e); avviso('Qualcosa non è andato. Riprova.'); });
  return rottaInCorso;
}
addEventListener('popstate', () => { gestisciPop(); });
addEventListener('hashchange', () => { chiudiTuttiLivelli(); rotta(); });
ascolta('rotta', () => rotta());
ascolta('libreria:ridisegna', () => { if (!D.aperto) rotta(); });

// ---------- file in arrivo: Condividi > plico, Apri con, trascinamento ----------
// 2.7: un solo PDF può aprirsi in sola lettura, senza entrare in libreria; il resto si importa come prima
async function arrivati(file, handle = null, { cartella = null, apriDopo = true } = {}) {
  if (file.length === 1 && await arrivoPdf(file[0], handle)) return;
  const fatti = await importa(file, { cartella, chiedi: file.length > 1 });
  if (apriDopo && fatti?.length === 1) vai('#doc-' + fatti[0].id);
}
async function arrivi() {
  if (!('caches' in window)) return;
  try {
    const c = await caches.open('plico-arrivi'), chiavi = await c.keys();
    if (!chiavi.length) return;
    const file = [];
    for (const k of chiavi) {
      const r = await c.match(k);
      if (r) { const b = await r.blob(); file.push(new File([b], decodeURIComponent(r.headers.get('X-Nome') || 'Documento.pdf'), { type: b.type || r.headers.get('Content-Type') || '' })); }
      await c.delete(k);
    }
    await arrivati(file);
  } catch (e) { console.error(e); avviso('I file condivisi non sono arrivati. Riprova da Condividi.', { durata: 6000 }); }
}
function apriCon() {
  if (!('launchQueue' in window)) return;
  window.launchQueue.setConsumer(async p => {
    if (!p.files?.length) return;
    await arrivati(await Promise.all(p.files.map(h => h.getFile())), p.files[0]);
  });
}
function trascinamento() {
  let velo = null, conta = 0;
  const togli = () => { velo?.remove(); velo = null; conta = 0; };
  addEventListener('dragenter', e => {
    // 2.5: un documento o una cartella trascinati dentro plico (application/x-plico) non sono file da importare: niente velo
    if (D.aperto || !e.dataTransfer?.types?.includes('Files') || e.dataTransfer.types.includes('application/x-plico')) return;
    e.preventDefault(); conta++;
    if (!velo) { velo = el('div.trascina', { testo: 'Lascia qui i documenti' }); document.body.append(velo); }
  });
  addEventListener('dragover', e => { if (velo) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
  addEventListener('dragleave', () => { if (velo && --conta <= 0) togli(); });
  addEventListener('drop', e => {
    if (!velo) return;
    e.preventDefault(); togli();
    const f = Array.from(e.dataTransfer.files || []);
    if (f.length) arrivati(f, null, { cartella: L.vista === 'cartella' ? L.cartella : null, apriDopo: false });
  });
}

// ---------- service worker e aggiornamento (punti 93-94, 148) ----------
function servizio() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  let ricaricando = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!ricaricando && sessionStorage.getItem('plico-aggiorna') === '1') { ricaricando = true; sessionStorage.removeItem('plico-aggiorna'); location.reload(); } });
  navigator.serviceWorker.register('sw.js').then(reg => {
    const pronta = w => {
      if (!w || !navigator.serviceWorker.controller) return;
      avviso('Nuova versione pronta', { durata: 24 * 3600 * 1000, azione: { testo: 'Aggiorna', fai: async () => {
        if (D.aperto) await D.strumenti?.salvaOra();
        sessionStorage.setItem('plico-aggiorna', '1'); w.postMessage('aggiorna');
      } } });
    };
    if (reg.waiting) pronta(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') pronta(w); }); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(e => console.error('Service worker', e));
}

// ---------- avvio ----------
async function avvia() {
  try { await apriArchivio(); }
  catch (e) {
    console.error(e);
    striscia('plico non riesce ad aprire il suo archivio su questo dispositivo. Può succedere in una finestra anonima o se lo spazio è finito.', [{ testo: 'Riprova', fai: () => location.reload() }]);
    return;
  }
  await caricaLibreria();
  applicaTema();
  try { localStorage.setItem('plico-splash', L.imp.splash === false ? 'no' : 'si'); } catch {}
  await puliziaAvvio().catch(e => console.error(e));
  if (!(await impostazione('protezioneChiesta'))) { await proteggi(); await imposta('protezioneChiesta', true); }
  matchMedia('(min-width: 720px)').addEventListener('change', () => { if (!D.aperto) rotta(); });
  trascinamento(); apriCon(); servizio();
  await rotta();
  await arrivi();
  avviaSync().catch(e => console.error(e));
  emetti('avvio');
}
avvia();
