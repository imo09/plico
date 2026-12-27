// Sola lettura (2.7): PDF aperti senza importarli. In archivio resta solo una voce: nome, pagine, ultima pagina e, dove il
// browser lo dà, il riferimento al file per riaprirlo con un tocco. Il PDF non viene copiato dentro plico.
import { id as nuovoId } from './20-base.js';
import { tutti, scrivi, togli } from './30-archivio.js';

export const E = { lista: [], attuale: null };   // attuale: { voce, file } del documento aperto adesso
const QUANTE = 20;
const ordina = () => E.lista.sort((a, b) => (b.aperto || 0) - (a.aperto || 0));
export async function caricaEsterni() { try { E.lista = await tutti('esterni'); ordina(); } catch (e) { console.error(e); E.lista = []; } }
export async function salvaEsterno(v) {
  if (v.tolto) return;   // tolta mentre era aperta: chiudendo non deve tornare
  ordina();
  try { await scrivi('esterni', v); }
  catch (e) { console.error(e); delete v.handle; await scrivi('esterni', v); }   // un riferimento che l'archivio non sa conservare
}
export async function togliEsterno(idv) {
  for (const v of E.lista) if (v.id === idv) v.tolto = true;
  E.lista = E.lista.filter(v => v.id !== idv);
  if (E.attuale?.voce.id === idv) E.attuale = null;
  await togli('esterni', idv);
}
// prepara l'apertura: riusa la voce dello stesso file (stesso nome e peso), così si riprende dalla pagina lasciata
export async function preparaEsterno(file, handle = null) {
  let v = E.lista.find(x => x.file === file.name && x.peso === file.size);
  if (!v) { v = { id: nuovoId(), nome: (file.name || 'Documento').replace(/\.pdf$/i, ''), file: file.name, peso: file.size, pagine: null, pagina: 1, esterno: true }; E.lista.push(v); }
  if (handle) v.handle = handle;
  v.aperto = Date.now();
  await salvaEsterno(v);
  for (const x of E.lista.slice(QUANTE)) await togliEsterno(x.id);
  E.attuale = { voce: v, file };
  return v;
}
// il file di una voce: dal riferimento salvato, dopo il permesso; null se va scelto di nuovo
export async function fileEsterno(v) {
  const h = v.handle; if (!h) return null;
  try {
    if (h.queryPermission && (await h.queryPermission({ mode: 'read' })) !== 'granted' && (await h.requestPermission({ mode: 'read' })) !== 'granted') return null;
    return await h.getFile();
  } catch (e) { console.error(e); return null; }
}
