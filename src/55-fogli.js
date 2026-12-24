// Sfondi e modelli dei fogli (2.3): scelta con anteprima, personalizzazione (motivo, passo, colore, spessore, carta, impaginazione),
// modelli personali riutilizzabili, nuovo documento vuoto. Il disegno vero sta in 38-sfondi.js; qui solo l'interfaccia.
import { el, emetti, ascolta, numero, id as nuovoId } from './20-base.js';
import { icona, bottoneIcona, foglio, avviso, segmenti, interruttore, chiedi, conferma } from './25-interfaccia.js';
import { MODELLI, MOTIVI, COLORI_SFONDO, CARTE, TAGLIE, MISURA_MIN, MISURA_MAX, leggiFormato, componiFormato, misuraFormato, sfondoDi, disegna, nomeSfondo,
  MM, TRATTI, elementiDi, spostaElemento, allungaElemento, cambiaElemento, aggiungiElemento, eliminaElemento } from './38-sfondi.js';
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

// ---------- righe di comandi, comuni alla scelta dello sfondo e all'editor ----------
const fila = (testo, destra) => el('div.fila-sfondo', null, el('span.etichetta-sfondo', { testo }), destra);
const tinte = (lista, valore, cambia) => el('div.tinte-sfondo', null, ...lista.map(([h, n]) => el('button.tinta-sfondo', { type: 'button', 'aria-label': n, title: n, 'aria-pressed': String(h.toUpperCase() === String(valore).toUpperCase()), onclick: () => cambia(h) }, el('span', { style: { background: h } }))),
  el('label.tinta-sfondo.libera', { title: 'Altro colore' }, el('input', { type: 'color', value: valore, 'aria-label': 'Altro colore', oninput: e => cambia(e.target.value) }), icona('tavolozza')));
const cursore = (min, max, passo, valore, formato_, cambia) => {
  const v = el('span.valore-cursore', { testo: formato_(valore) });
  const r = el('input.cursore', { type: 'range', min, max, step: passo, value: valore, oninput: e => { v.textContent = formato_(+e.target.value); cambia(+e.target.value); } });
  return el('span.con-cursore', null, r, v);
};
// comandi generali del foglio. cambia(campi) aggiorna lo spec; rifai() ridisegna i comandi quando uno ne mostra o nasconde altri
function controlliFoglio(spec, cambia, rifai) {
  const penta = spec.motivo === 'pentagramma', si = (testo, chiave, altri) => fila(testo, interruttore(!!spec[chiave], testo, v => cambia({ [chiave]: v, ...altri })));
  return [
    fila('Motivo', segmenti(MOTIVI, spec.motivo, 'Motivo', v => { cambia({ motivo: v }); rifai(); })),
    spec.motivo !== 'bianco' ? fila(penta ? 'Distanza fra le righe' : 'Passo', cursore(penta ? 1.5 : 3, penta ? 4 : 15, 0.5, spec.passo, v => numero(v) + ' mm', v => cambia({ passo: v }))) : null,
    spec.motivo !== 'bianco' ? fila('Spessore', cursore(0.2, 1.6, 0.1, spec.spessore, v => numero(v) + ' pt', v => cambia({ spessore: v }))) : null,
    fila('Colore delle linee', tinte(COLORI_SFONDO, spec.colore, h => { cambia({ colore: h }); rifai(); })),
    fila('Carta', tinte(CARTE, spec.carta, h => { cambia({ carta: h }); rifai(); })),
    fila('Colonne', segmenti([[1, '1'], [2, '2'], [3, '3'], [4, '4']], spec.colonne || 1, 'Colonne', v => cambia({ colonne: v, colonneX: null }))),
    fila('Testata con titolo', interruttore(spec.testata > 0, 'Testata con titolo', v => { cambia({ testata: v ? 20 : 0 }); rifai(); })),
    spec.testata > 0 ? fila('Titolo', el('input.campo.piccolo', { type: 'text', value: spec.titolo || '', placeholder: 'Nessuno', maxlength: 30, 'aria-label': 'Titolo della testata', oninput: e => cambia({ titolo: e.target.value }) })) : null,
    spec.testata > 0 ? si('Campo data', 'data') : null,
    si('Margine a sinistra', 'margine', { margineX: null }),
    spec.motivo === 'righe' ? si('Caselle da spuntare', 'caselle') : null,
    si('Colonna Cornell', 'cornell', { cornellX: null, cornellY: null })].filter(Boolean);
}

// ---------- 2.6: editor del foglio ----------
// Il foglio in grande: le linee di separazione (testata, margine, colonne, Cornell, ore) e gli elementi aggiunti si toccano per
// sceglierli, si trascinano, si cambiano dal pannello e si eliminano. Le righe dello sfondo seguono i separatori.
// Risolve con lo spec nuovo oppure null.
const COLORI_LINEE = [['#8A9AA6', 'Grigio'], ['#0E1D2A', 'Inchiostro'], ['#2E5E9E', 'Blu'], ['#2F9184', 'Verderame'], ['#B4544A', 'Ruggine'], ['#C99A4E', 'Ottone']];
export function editorFoglio({ titolo = 'Linee e scritte del foglio', spec: spec0, formato = L.imp.formatoNuovo || 'A4', ok = 'Fatto' } = {}) {
  return new Promise(risolvi => {
    const [W, H] = misuraFormato(formato), largo = innerWidth >= 720, k = Math.min((largo ? 440 : innerWidth - 64) / W, innerHeight * (largo ? 0.62 : 0.4) / H);
    let spec = pulisci(spec0 || 'righe'), scelto = null, esito = null;
    const storia = [JSON.stringify(spec)], nodi = new Map(), d = Math.min(2, devicePixelRatio || 1);
    const cv = el('canvas', { width: Math.round(W * k * d), height: Math.round(H * k * d), 'aria-hidden': 'true' });
    const tela = el('div.ed-tela', { style: { width: W * k + 'px', height: H * k + 'px' } }, cv), pannello = el('div.ed-pannello');
    const attuale = () => elementiDi(spec, W, H).find(e => e.id === scelto);
    const px = v => v * k + 'px';
    const togli = bottoneIcona('annulla', 'Annulla l\'ultima modifica', () => { if (storia.length < 2) return; storia.pop(); spec = JSON.parse(storia.at(-1)); if (!attuale()) scelto = null; disegnaF(); disegnaPannello(); fissa(); });
    const prova = s => { spec = s; delete spec.modello; disegnaF(); };
    const fissa = () => { const j = JSON.stringify(spec); if (j !== storia.at(-1)) { storia.push(j); if (storia.length > 100) storia.shift(); } togli.disabled = storia.length < 2; };
    const scegli = id => { if (scelto === id) return; scelto = id; disegnaF(); disegnaPannello(); };
    const elimina = () => { if (!scelto) return; prova(eliminaElemento(spec, scelto, W, H)); fissa(); scegli(null); };
    const mm = v => Math.round(v / MM) * MM;   // il trascinamento va di millimetro in millimetro, e si ferma al centro
    const aggancia = (v, meta) => (Math.abs(v - meta) < 1.2 * MM ? meta : mm(v));
    function trascina(nodo, inizio, muovi) {
      nodo.addEventListener('pointerdown', e => {
        if (e.button > 0) return;
        e.preventDefault(); e.stopPropagation(); nodo.focus({ preventScroll: true });
        inizio(); const e0 = attuale(), x0 = e.clientX, y0 = e.clientY; let mosso = false;
        try { nodo.setPointerCapture(e.pointerId); } catch {}
        const m = ev => { if (ev.pointerId !== e.pointerId) return; if (!mosso && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return; mosso = true; muovi(e0, (ev.clientX - x0) / k, (ev.clientY - y0) / k); aggiornaMisure(); };
        const f = ev => { if (ev.pointerId !== e.pointerId) return; for (const n of ['pointermove', 'pointerup', 'pointercancel']) nodo.removeEventListener(n, n === 'pointermove' ? m : f); if (mosso) fissa(); };
        nodo.addEventListener('pointermove', m); nodo.addEventListener('pointerup', f); nodo.addEventListener('pointercancel', f);
      });
    }
    const verso = (e, x, y) => { prova(spostaElemento(spec, e.id, x, y, W, H)); };
    function nodoDi(e) {
      const n = el('button.ed-el.' + e.t, { type: 'button', 'data-id': e.id, onclick: () => scegli(e.id) });
      trascina(n, () => scegli(e.id), (e0, dx, dy) => verso(e0, e0.t === 'o' ? e0.x0 : aggancia(e0.x0 + dx, e0.t === 'v' ? W / 2 : (W - e0.x1 + e0.x0) / 2), e0.t === 'v' ? e0.y0 : aggancia(e0.y0 + dy, e0.t === 'o' ? H / 2 : -99)));
      n.addEventListener('focus', () => scegli(e.id));
      n.addEventListener('keydown', ev => {
        const p = { ArrowUp: [0, -MM], ArrowDown: [0, MM], ArrowLeft: [-MM, 0], ArrowRight: [MM, 0] }[ev.key], a = attuale(); if (!a) return;
        if (p) { ev.preventDefault(); verso(a, a.x0 + p[0], a.y0 + p[1]); fissa(); aggiornaMisure(); }
        if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); elimina(); }
      });
      return n;
    }
    const capi = ['a', 'b'].map(c => { const n = el('span.ed-capo', { 'aria-hidden': 'true' }); trascina(n, () => {}, (e0, dx, dy) => prova(allungaElemento(spec, e0.id, c, mm((c === 'a' ? e0.x0 : e0.x1) + dx), mm((c === 'a' ? e0.y0 : e0.y1) + dy), W, H))); return n; });
    function disegnaF() {
      const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); disegna(c, spec, W, H, k * d);
      const lista = elementiDi(spec, W, H), vivi = new Set(lista.map(e => e.id));
      for (const [id, n] of nodi) if (!vivi.has(id)) { n.remove(); nodi.delete(id); }
      for (const e of lista) {
        let n = nodi.get(e.id); if (!n) { nodi.set(e.id, n = nodoDi(e)); tela.append(n); }
        const s = e.id === scelto, oriz = e.t === 'o', vert = e.t === 'v';
        n.setAttribute('aria-pressed', String(s)); n.setAttribute('aria-label', e.nome); n.title = e.nome;
        Object.assign(n.style, { left: vert ? `calc(${px(e.x0)} - 13px)` : px(e.x0), top: oriz ? `calc(${px(e.y0)} - 13px)` : px(e.y0), width: vert ? '26px' : px(e.x1 - e.x0), height: oriz ? '26px' : px(e.y1 - e.y0) });
      }
      const e = attuale();
      capi.forEach((n, i) => { const si = e?.libero && e.t !== 'testo' && (i || e.t !== 'riquadro'); if (!si) { n.remove(); return; } if (!n.isConnected) tela.append(n); Object.assign(n.style, { left: px(i ? e.x1 : e.x0), top: px(i ? e.y1 : e.y0) }); });
    }
    let aggiornaMisure = () => {};
    function disegnaPannello() {
      const e = attuale(); aggiornaMisure = () => {};
      if (!e) { pannello.replaceChildren(el('p.nota-tav', { testo: 'Tocca una linea per sceglierla, trascinala per spostarla.' }), ...controlliFoglio(spec, campi => prova({ ...spec, ...campi }), disegnaPannello)); return; }
      const cambia = campi => prova(cambiaElemento(spec, e.id, campi)), campi = [];
      const misura = (testo, asse) => {
        const v = () => numero(attuale()[asse] / MM);
        const i = el('input.campo.piccolo.ed-misura', { type: 'text', inputmode: 'decimal', value: v(), 'aria-label': testo, onchange: () => { const a = attuale(), n = parseFloat(i.value.replace(',', '.')) * MM; if (n >= 0) verso(a, asse === 'x0' ? n : a.x0, asse === 'y0' ? n : a.y0); fissa(); aggiornaMisure(); } });
        campi.push(() => { i.value = v(); });
        return fila(testo, el('span.con-cursore', null, i, el('small', { testo: 'mm' })));
      };
      const doppio = () => {
        const [s, id] = aggiungiElemento(spec, { t: e.t, colore: e.colore, spessore: e.spessore, tratto: e.tratto, ...(e.t === 'o' ? { p: e.y0 / H, a: e.x0 / W, b: e.x1 / W } : e.t === 'v' ? { p: e.x0 / W, a: e.y0 / H, b: e.y1 / H }
          : e.t === 'riquadro' ? { x: e.x, y: e.y, w: e.w, h: e.h } : { x: e.x, y: e.y, testo: e.testo, corpo: e.corpo }) });
        const n = elementiDi(s, W, H).find(x => x.id === id); prova(spostaElemento(s, id, n.x0 + 8 * MM, n.y0 + 8 * MM, W, H)); fissa(); scegli(id);
      };
      pannello.replaceChildren(...[
        el('div.testa-tav', null, el('h3', { testo: e.nome }), el('span', null, bottoneIcona('duplica', 'Duplica', doppio), bottoneIcona('cestino', 'Elimina', elimina), bottoneIcona('chiudi', 'Torna al foglio', () => scegli(null)))),
        e.t === 'testo' ? fila('Testo', el('input.campo.piccolo', { type: 'text', value: e.testo, maxlength: 60, 'aria-label': 'Testo', oninput: ev => cambia({ testo: ev.target.value || ' ' }) })) : null,
        e.t === 'testo' ? fila('Dimensione', cursore(6, 36, 1, e.corpo, v => numero(v) + ' pt', v => cambia({ corpo: v }))) : null,
        e.t !== 'v' ? misura('Distanza dall\'alto', 'y0') : null, e.t !== 'o' ? misura('Distanza da sinistra', 'x0') : null,
        fila('Colore', tinte(COLORI_LINEE, e.colore, h => { cambia({ colore: h }); disegnaPannello(); })),
        e.t !== 'testo' ? fila('Spessore', cursore(0.2, 4, 0.1, Math.round(e.spessore * 10) / 10, v => numero(v) + ' pt', v => cambia({ spessore: v }))) : null,
        e.t !== 'testo' ? fila('Tratto', segmenti(TRATTI, e.tratto, 'Tratto', v => cambia({ tratto: v }))) : null].filter(Boolean));
      aggiornaMisure = () => campi.forEach(f => f());
    }
    pannello.addEventListener('change', fissa); pannello.addEventListener('click', () => setTimeout(fissa, 0));
    tela.addEventListener('pointerdown', () => scegli(null));
    const nuovo = (ic, testo, e) => el('button.btn.piccolo', { type: 'button', onclick: () => { const [s, id] = aggiungiElemento(spec, e); prova(s); fissa(); scegli(id); } }, icona(ic), testo);
    const barra = el('div.ed-barra', { role: 'group', 'aria-label': 'Aggiungi' }, nuovo('linea-o', 'Orizzontale', { t: 'o', p: 0.5, a: 0.06, b: 0.94 }), nuovo('linea-v', 'Verticale', { t: 'v', p: 0.5, a: 0.06, b: 0.94 }),
      nuovo('forma-rettangolo', 'Riquadro', { t: 'riquadro', x: 0.3, y: 0.4, w: 0.4, h: 0.15 }), nuovo('testo', 'Scritta', { t: 'testo', x: 0.1, y: 0.3, corpo: 11, testo: 'Notes' }), togli);
    disegnaF(); disegnaPannello(); fissa();
    foglio({ titolo, contenuto: el('div.editor-foglio', null, el('div.ed-sfondo', null, tela), el('div.ed-lato', null, barra, pannello)), classe: 'foglio-editor', chiudibile: false, alChiudere: () => risolvi(esito), azioni: [
      { testo: 'Annulla', fai: c => c() }, { testo: ok, primario: true, fai: c => { esito = pulisci(spec); c(); } }] });
  });
}

// scelta dello sfondo. Risolve con { spec, formato, ambito } oppure null.
// ambito: 'pagina' | 'tutto' (solo con conAmbito). formato solo con conFormato.
export function scegliSfondo({ titolo = 'Sfondo del foglio', sotto, attuale, formato: formato0 = L.imp.formatoNuovo || 'A4', conFormato = false, conAmbito = false, conQuante = false, ok = 'Applica' } = {}) {
  return new Promise(risolvi => {
    let spec = pulisci(attuale || 'righe'), formato = formato0, ambito = 'pagina', quante = 1, esito = null, aperta = false;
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
    const cambia = campi => { spec = { ...spec, ...campi }; delete spec.modello; ridisegnaAnteprima(); disegnaTessere(); };
    const disegnaControlli = () => {
      if (!aperta) { controlli.replaceChildren(); return; }
      controlli.replaceChildren(...controlliFoglio(spec, cambia, disegnaControlli));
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
    const linee = async () => { const s = await editorFoglio({ spec, formato }); if (s) { spec = s; aggiorna(); } };
    grande.addEventListener('click', linee);
    const extra = el('div.extra-sfondo', null,
      conFormato ? sceltaFormato() : null,
      conQuante ? fila('Quante pagine', segmenti([[1, '1'], [2, '2'], [3, '3'], [5, '5'], [10, '10']], quante, 'Quante pagine', v => { quante = v; })) : null,
      conAmbito ? fila('Applica a', segmenti([['pagina', 'Questa pagina'], ['tutto', 'Tutto il documento']], ambito, 'Applica a', v => { ambito = v; })) : null);
    corpo.append(el('div.testa-sfondo', null, grande, el('div.lato-sfondo', null, extra, el('div.fila-bottoni', null, apri, el('button.btn.piccolo', { type: 'button', onclick: linee }, icona('modello'), 'Modifica linee e scritte')))), tessere, controlli);
    aggiorna();
    foglio({ titolo, sotto, contenuto: corpo, classe: 'foglio-sfondo', alChiudere: () => risolvi(esito), azioni: [
      { testo: 'Salva come modello', fai: async () => { const m = await salvaModello(spec); if (m) { spec = { ...pulisci(m), modello: m.id }; delete spec.id; delete spec.nome; aggiorna(); } } },
      { testo: 'Annulla', fai: c => c() },
      { testo: ok, primario: true, fai: c => { esito = { spec: pulisci(spec), formato, ambito, quante }; c(); } }] });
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
  const r = await editorFoglio({ titolo: 'Modifica il modello', spec: m, ok: 'Salva' });
  if (!r) return false;
  const lista = modelliUtente().map(x => (x.id === m.id ? { ...r, id: m.id, nome: m.nome } : x));
  await impostaL('modelli', lista); avviso('Modello salvato: ' + m.nome); return true;
}
export async function eliminaModello(m) {
  if (!(await conferma('Eliminare il modello "' + m.nome + '"? I fogli già fatti restano come sono.', { ok: 'Elimina' }))) return false;
  await impostaL('modelli', modelliUtente().filter(x => x.id !== m.id));
  for (const k of ['sfondoNuovo', 'sfondoPagina']) if (L.imp[k]?.modello === m.id) { const v = { ...L.imp[k] }; delete v.modello; await impostaL(k, v); }
  return true;
}
export async function nuovoModello() {
  const r = await scegliSfondo({ titolo: 'Nuovo modello', attuale: 'righe', ok: 'Avanti' });
  if (r) await salvaModello(r.spec);
}

ascolta('azione:nuovoVuoto', async () => {
  const r = await scegliSfondo({ titolo: 'Nuovo documento vuoto', sotto: 'Scegli lo sfondo dei fogli. Lo cambi quando vuoi, pagina per pagina.', attuale: L.imp.sfondoNuovo || 'righe', conFormato: true, ok: 'Crea' });
  if (r) nuovoVuoto(r.spec, r.formato);
});
export const apriNuovoVuoto = () => emetti('azione:nuovoVuoto');
