// Sfondi e modelli dei fogli (2.3): scelta con anteprima, personalizzazione (motivo, passo, colore, spessore, carta, impaginazione),
// modelli personali riutilizzabili, nuovo documento vuoto. Il disegno vero sta in 38-sfondi.js; qui solo l'interfaccia.
import { el, emetti, ascolta, numero, id as nuovoId } from './20-base.js';
import { icona, foglio, avviso, segmenti, interruttore, chiedi, conferma } from './25-interfaccia.js';
import { MODELLI, MOTIVI, COLORI_SFONDO, CARTE, TAGLIE, MISURA_MIN, MISURA_MAX, leggiFormato, componiFormato, misuraFormato, sfondoDi, disegna, nomeSfondo } from './38-sfondi.js';
import { L, impostaL, nuovoVuoto } from './50-libreria.js';

export const modelliUtente = () => (L.imp.modelli || []).filter(m => m && m.id);
export const tuttiModelli = () => [...MODELLI, ...modelliUtente()];
export const nomeDi = s => (s && typeof s === 'object' && s.modello && tuttiModelli().find(m => m.id === s.modello)?.nome) || nomeSfondo(s);
const pulisci = s => { const o = sfondoDi(s); delete o.predefinito; return o; };

// piccola tela con l'anteprima del foglio
export function anteprima(spec, larghezza = 72, formato = 'A4', classe = 'anteprima-foglio') {
  const [L_, A_] = misuraFormato(formato), d = Math.min(2, devicePixelRatio || 1), k = larghezza / L_;
  const c = el('canvas.' + classe, { 'aria-hidden': 'true', width: Math.round(larghezza * d), height: Math.round(A_ * k * d), style: { width: larghezza + 'px', height: Math.round(A_ * k) + 'px' } });
  disegna(c.getContext('2d'), spec, L_, A_, k * d);
  return c;
}

// scelta dello sfondo. Risolve con { spec, formato, ambito } oppure null.
// ambito: 'pagina' | 'tutto' (solo con conAmbito). formato solo con conFormato.
export function scegliSfondo({ titolo = 'Sfondo del foglio', sotto, attuale, formato: formato0 = L.imp.formatoNuovo || 'A4', conFormato = false, conAmbito = false, conQuante = false, ok = 'Applica', soloModello = false } = {}) {
  return new Promise(risolvi => {
    let spec = pulisci(attuale || 'righe'), formato = formato0, ambito = 'pagina', quante = 1, esito = null, aperta = soloModello;
    const corpo = el('div.sceglie-sfondo');
    const grande = el('div.anteprima-grande');
    const ridisegnaAnteprima = () => grande.replaceChildren(anteprima(spec, 132, formato), el('span.nome-sfondo', { testo: nomeDi(spec) }));
    const tessere = el('div.tessere-modelli', { role: 'radiogroup', 'aria-label': 'Modelli' });
    const disegnaTessere = () => {
      tessere.replaceChildren(...tuttiModelli().map(m => {
        const scelto = (spec.modello || spec.id) === m.id;
        return el('button.tessera-modello', { type: 'button', role: 'radio', 'aria-checked': String(scelto), title: m.nome, onclick: () => { spec = { ...pulisci(m), modello: m.id }; delete spec.id; delete spec.nome; aggiorna(); } },
          anteprima(m, 54, 'A4'), el('span', { testo: m.nome }));
      }));
    };
    const controlli = el('div.controlli-sfondo');
    const fila = (testo, destra) => el('div.fila-sfondo', null, el('span.etichetta-sfondo', { testo }), destra);
    const tinte = (lista, valore, cambia) => el('div.tinte-sfondo', null, ...lista.map(([h, n]) => el('button.tinta-sfondo', { type: 'button', 'aria-label': n, title: n, 'aria-pressed': String(h.toUpperCase() === String(valore).toUpperCase()), onclick: () => cambia(h) }, el('span', { style: { background: h } }))),
      el('label.tinta-sfondo.libera', { title: 'Altro colore' }, el('input', { type: 'color', value: valore, 'aria-label': 'Altro colore', oninput: e => cambia(e.target.value) }), icona('tavolozza')));
    const cursore = (min, max, passo, valore, formato_, cambia) => {
      const v = el('span.valore-cursore', { testo: formato_(valore) });
      const r = el('input.cursore', { type: 'range', min, max, step: passo, value: valore, oninput: e => { v.textContent = formato_(+e.target.value); cambia(+e.target.value); } });
      return el('span.con-cursore', null, r, v);
    };
    const cambia = (k, v) => { spec = { ...spec, [k]: v }; delete spec.modello; ridisegnaAnteprima(); disegnaTessere(); };
    const disegnaControlli = () => {
      if (!aperta) { controlli.replaceChildren(); return; }
      controlli.replaceChildren(
        fila('Motivo', segmenti(MOTIVI, spec.motivo, 'Motivo', v => { cambia('motivo', v); disegnaControlli(); })),
        spec.motivo !== 'bianco' ? fila(spec.motivo === 'pentagramma' ? 'Distanza fra le righe' : 'Passo', cursore(spec.motivo === 'pentagramma' ? 1.5 : 3, spec.motivo === 'pentagramma' ? 4 : 15, 0.5, spec.passo, v => numero(v) + ' mm', v => cambia('passo', v))) : null,
        spec.motivo !== 'bianco' ? fila('Spessore', cursore(0.2, 1.6, 0.1, spec.spessore, v => numero(v) + ' pt', v => cambia('spessore', v))) : null,
        fila('Colore delle linee', tinte(COLORI_SFONDO, spec.colore, h => { cambia('colore', h); disegnaControlli(); })),
        fila('Carta', tinte(CARTE, spec.carta, h => { cambia('carta', h); disegnaControlli(); })),
        fila('Colonne', segmenti([[1, '1'], [2, '2'], [3, '3'], [4, '4']], spec.colonne || 1, 'Colonne', v => cambia('colonne', v))),
        fila('Testata con titolo', interruttore(spec.testata > 0, 'Testata con titolo', v => { cambia('testata', v ? 20 : 0); disegnaControlli(); })),
        spec.testata > 0 ? fila('Titolo', el('input.campo.piccolo', { type: 'text', value: spec.titolo || '', placeholder: 'Nessuno', maxlength: 30, 'aria-label': 'Titolo della testata', oninput: e => cambia('titolo', e.target.value) })) : null,
        spec.testata > 0 ? fila('Campo data', interruttore(!!spec.data, 'Campo data', v => cambia('data', v))) : null,
        fila('Margine a sinistra', interruttore(!!spec.margine, 'Margine a sinistra', v => cambia('margine', v))),
        spec.motivo === 'righe' ? fila('Caselle da spuntare', interruttore(!!spec.caselle, 'Caselle da spuntare', v => cambia('caselle', v))) : null,
        fila('Colonna Cornell', interruttore(!!spec.cornell, 'Colonna Cornell', v => cambia('cornell', v))));
    };
    const aggiorna = () => { ridisegnaAnteprima(); disegnaTessere(); disegnaControlli(); };
    // 2.4: formato in tre parti: taglia (A5, A4, A3, Lettera, Quadrato, Personalizzato), orientamento, misure in millimetri
    function sceltaFormato() {
      const f = leggiFormato(formato), stato = { taglia: f.taglia, verso: f.verso, w: Math.round(f.w), h: Math.round(f.h) };
      const scatola = el('div.scelta-formato');
      const componi = () => { formato = componiFormato(stato.taglia, stato.verso, stato.w, stato.h); ridisegnaAnteprima(); };
      const misura = (chiave, etichetta) => el('input.campo', { type: 'number', inputmode: 'numeric', min: MISURA_MIN, max: MISURA_MAX, step: 1, value: stato[chiave], 'aria-label': etichetta,
        oninput: e => { const v = +e.target.value; if (v >= MISURA_MIN && v <= MISURA_MAX) { stato[chiave] = v; componi(); } } });
      const disegnaF = () => scatola.replaceChildren(...[
        fila('Formato', segmenti(TAGLIE, stato.taglia, 'Formato', v => { stato.taglia = v; componi(); disegnaF(); })),
        stato.taglia === 'Quadrato' || stato.taglia === 'mm' ? null : fila('Orientamento', segmenti([['v', 'Verticale'], ['o', 'Orizzontale']], stato.verso, 'Orientamento', v => { stato.verso = v; componi(); })),
        stato.taglia === 'mm' ? fila('Misure da 50 a 1000 mm', el('span.misure-formato', null, misura('w', 'Larghezza in millimetri'), el('span', { testo: 'x' }), misura('h', 'Altezza in millimetri'), el('small', { testo: 'mm' }))) : null].filter(Boolean));
      disegnaF();
      return scatola;
    }
    const apri = el('button.btn.piccolo.personalizza', { type: 'button', onclick: () => { aperta = !aperta; apri.setAttribute('aria-expanded', String(aperta)); disegnaControlli(); } }, icona('ingranaggio'), 'Personalizza');
    apri.setAttribute('aria-expanded', String(aperta));
    const extra = el('div.extra-sfondo', null,
      conFormato ? sceltaFormato() : null,
      conQuante ? fila('Quante pagine', segmenti([[1, '1'], [2, '2'], [3, '3'], [5, '5'], [10, '10']], quante, 'Quante pagine', v => { quante = v; })) : null,
      conAmbito ? fila('Applica a', segmenti([['pagina', 'Questa pagina'], ['tutto', 'Tutto il documento']], ambito, 'Applica a', v => { ambito = v; })) : null);
    corpo.append(el('div.testa-sfondo', null, grande, el('div.lato-sfondo', null, extra, soloModello ? null : apri)), soloModello ? null : tessere, controlli);
    aggiorna();
    foglio({ titolo, sotto, contenuto: corpo, classe: 'foglio-sfondo', alChiudere: () => risolvi(esito), azioni: [
      soloModello ? null : { testo: 'Salva come modello', fai: async () => { const m = await salvaModello(spec); if (m) { spec = { ...pulisci(m), modello: m.id }; delete spec.id; delete spec.nome; aggiorna(); } } },
      { testo: 'Annulla', fai: c => c() },
      { testo: ok, primario: true, fai: c => { esito = { spec: pulisci(spec), formato, ambito, quante }; c(); } }].filter(Boolean) });
  });
}

export async function salvaModello(spec, { id, nome: nome0 } = {}) {
  const nome = await chiedi(id ? 'Rinomina il modello' : 'Salva come modello', { valore: nome0 || '', etichetta: 'Nome del modello', ok: 'Salva', sotto: id ? null : 'Lo ritrovi fra i modelli, per i fogli nuovi e per le pagine che aggiungi.' });
  if (!nome) return null;
  const lista = modelliUtente().filter(m => m.id !== id);
  const m = { ...pulisci(spec), id: id || 'u' + nuovoId(), nome };
  delete m.modello;
  lista.push(m);
  await impostaL('modelli', lista);
  avviso('Modello salvato: ' + nome);
  return m;
}
export async function modificaModello(m) {
  const r = await scegliSfondo({ titolo: 'Modifica il modello', attuale: m, ok: 'Salva', soloModello: true });
  if (!r) return false;
  const lista = modelliUtente().map(x => (x.id === m.id ? { ...r.spec, id: m.id, nome: m.nome } : x));
  await impostaL('modelli', lista); avviso('Modello salvato: ' + m.nome); return true;
}
export async function eliminaModello(m) {
  if (!(await conferma('Eliminare il modello "' + m.nome + '"? I fogli già fatti restano come sono.', { ok: 'Elimina' }))) return false;
  await impostaL('modelli', modelliUtente().filter(x => x.id !== m.id));
  for (const k of ['sfondoNuovo', 'sfondoPagina']) if (L.imp[k]?.modello === m.id) { const v = { ...L.imp[k] }; delete v.modello; await impostaL(k, v); }
  return true;
}
export async function nuovoModello() {
  const r = await scegliSfondo({ titolo: 'Nuovo modello', attuale: 'righe', ok: 'Avanti', soloModello: false });
  if (r) await salvaModello(r.spec);
}

ascolta('azione:nuovoVuoto', async () => {
  const r = await scegliSfondo({ titolo: 'Nuovo documento vuoto', sotto: 'Scegli lo sfondo dei fogli. Lo cambi quando vuoi, pagina per pagina.', attuale: L.imp.sfondoNuovo || 'righe', conFormato: true, ok: 'Crea' });
  if (r) nuovoVuoto(r.spec, r.formato);
});
export const apriNuovoVuoto = () => emetti('azione:nuovoVuoto');
