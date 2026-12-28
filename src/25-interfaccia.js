// Componenti: icone, livelli (tasto Indietro), foglio dal basso, menu, avviso, conferma, domande.
import { el, $, stretta, emetti, ascolta } from './20-base.js';

const ICONE = {
  documenti: 'M6.5 3.5h7l4 4v13h-11z M13.5 3.5v4h4 M9 12h6 M9 15.5h6',
  stella: 'M12 3.8l2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z',
  cestino: 'M5 7h14 M10 7V4.5h4V7 M7 7l1 13h8l1-13',
  cartella: 'M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z',
  nuovaCartella: 'M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z M12 10.5v5 M9.5 13h5',
  ingranaggio: 'M4 7h9 M17 7h3 M4 17h3 M11 17h9 M13 7a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M7 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',
  occhio: 'M2.5 12s3.6-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.6 6.5-9.5 6.5S2.5 12 2.5 12z M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0 -6',
  lente: 'M4.5 11a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0 -13 0 M20 20l-4.4-4.4',
  importa: 'M6.5 3.5h7l4 4v13h-11z M13.5 3.5v4h4 M12 11v6 M9 14h6',
  elenco: 'M8.5 6.5h11 M8.5 12h11 M8.5 17.5h11 M4.5 6.5h.01 M4.5 12h.01 M4.5 17.5h.01',
  griglia: 'M4.5 4.5h6v6h-6z M13.5 4.5h6v6h-6z M4.5 13.5h6v6h-6z M13.5 13.5h6v6h-6z',
  libro: 'M12 6.5c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5z M12 6.5v13',
  penna: 'M4.5 19.5l4-1 10.3-10.3a2.1 2.1 0 0 0-3-3L5.5 15.5z M14.3 6.7l3 3',
  dito: 'M9 11.5V5.8a1.5 1.5 0 0 1 3 0v5.2 M12 10.2a1.5 1.5 0 0 1 3 0v1.3 M15 11a1.5 1.5 0 0 1 3 0v3.5a6 6 0 0 1-6 6h-.7a5.6 5.6 0 0 1-4.5-2.3L4.4 15a1.5 1.5 0 0 1 2.3-1.9L9 15.3',
  condividi: 'M15.7 5.5a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0 -4.6 0 M3.7 12a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0 -4.6 0 M15.7 18.5a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0 -4.6 0 M8.1 10.9l7.8-4.3 M8.1 13.1l7.8 4.3',
  vai: 'M5 12h14 M13 6l6 6-6 6',
  rinomina: 'M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17z M13.5 8.5l3 3',
  copia: 'M12 3.5v11 M7.5 10.5l4.5 4.5 4.5-4.5 M5 20.5h14',
  duplica: 'M8.5 8.5h11v11h-11z M5 15.5h-.5a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v.5',
  dettagli: 'M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0 M12 11v5 M12 7.8h.01',
  info: 'M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0 M12 11v5 M12 7.8h.01',
  fatto: 'M5 12.5l4.5 4.5L19 7.5',
  attesa: 'M12 7v5l3 2 M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0',
  indietro: 'M15 5l-7 7 7 7',
  avanti: 'M9 5l7 7-7 7',
  giu: 'M7 10l5 5 5-5',
  ruota: 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3 M19.5 4v4h-4',
  scarica: 'M12 4v11 M7.5 10.5L12 15l4.5-4.5 M5 19.5h14',
  su: 'M7 14l5-5 5 5',
  piu: 'M12 5v14 M5 12h14',
  chiudi: 'M6 6l12 12 M18 6L6 18',
  puntini: 'M5.5 12h.01 M12 12h.01 M18.5 12h.01',
  annulla: 'M9 14L4 9l5-5 M4 9h10.5a5.5 5.5 0 0 1 0 11H11',
  ripeti: 'M15 14l5-5-5-5 M20 9H9.5a5.5 5.5 0 0 0 0 11H13',
  ripristina: 'M4.5 12a7.5 7.5 0 1 0 2.4-5.5 M4.5 4v4h4',
  vuoto: 'M6 3.5h11a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H6z M9 3.5v17 M12 8.5h4 M12 12h4',
  righe: 'M6.5 3.5h11v17h-11z M9 8h6 M9 11.5h6 M9 15h6',
  quadretti: 'M6.5 3.5h11v17h-11z M6.5 9h11 M6.5 14.5h11 M10.2 3.5v17 M13.8 3.5v17',
  bianco: 'M6.5 3.5h11v17h-11z',
  nuvola: 'M7 18.5h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.6-1.3A4.7 4.7 0 0 0 7 18.5z',
  scudo: 'M12 3.5l7 3v5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9v-5z M9 12l2 2 4-4',
  aspetto: 'M12 3.5a8.5 8.5 0 1 0 0 17z M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0',
  archivio: 'M4.5 7.5h15v12h-15z M3.5 4.5h17v3h-17z M10 11.5h4',
  guida: 'M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0 M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .9-1 1.5v.6 M12 16.8h.01',
  lucchetto: 'M6.5 10.5h11v9h-11z M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5',
  testo: 'M5.5 7V5h13v2 M12 5v14 M9.5 19h5',
  seleziona: 'M4.5 9V4.5H9 M15 4.5h4.5V9 M4.5 15v4.5H9 M12.5 12.5l7 2.8-2.9 1.3-1.3 2.9z',
  forme: 'M4 10.5h7v7H4z M16.5 13.5a3.5 3.5 0 1 0 0-7a3.5 3.5 0 1 0 0 7',
  immagine: 'M4 5h16v14H4z M7.5 10a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0 M5 17l4.5-4 3 2.5L15.5 12 19 15.5',
  firma: 'M3.5 16c2-3.2 3.8-8 5.6-8 1.9 0-1.1 8 1 8 1.6 0 2-3.5 3.7-3.5 1.4 0 .9 3 2.6 3 1.2 0 2-1 3.1-2 M3.5 20.5h17',
  altri: 'M4.5 4.5h6v6h-6z M13.5 4.5h6v6h-6z M4.5 13.5h6v6h-6z M16.5 13.5v6 M13.5 16.5h6',
  'forma-linea': 'M5 19L19 5',
  'forma-freccia': 'M5 19L19 5 M11 5h8v8',
  'forma-rettangolo': 'M4.5 6.5h15v11h-15z',
  'forma-ellisse': 'M3.5 12a8.5 6 0 1 0 17 0a8.5 6 0 1 0 -17 0',
  'linea-o': 'M3.5 12h17 M12 5v3 M12 16v3',
  'linea-v': 'M12 3.5v17 M5 12h3 M16 12h3',
  sposta: 'M12 3v18 M3 12h18 M9 6l3-3 3 3 M9 18l3 3 3-3 M6 9l-3 3 3 3 M18 9l3 3-3 3',
  colore: 'M12 3.5c3 4 6 7 6 10.5a6 6 0 1 1-12 0c0-3.5 3-6.5 6-10.5z',
  pagine: 'M7.5 3.5h9v14h-9z M5 6.5v14h9',
  spunta: 'M4.5 4.5h15v15h-15z M8 12.5l3 3 5-6',
  schermo: 'M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5',
  finestra: 'M9 4v5H4 M15 4v5h5 M15 20v-5h5 M9 20v-5H4',
  unisci: 'M6.5 3.5h7l3 3v7 M9.5 7.5h7l3 3v10h-10z M14.5 13v5 M12 15.5h5',
  sfondo: 'M5 4.5h14v15H5z M8 8.5h.01 M12 8.5h.01 M16 8.5h.01 M8 12h.01 M12 12h.01 M16 12h.01 M8 15.5h.01 M12 15.5h.01 M16 15.5h.01',
  modello: 'M5 4.5h14v15H5z M5 9h14 M9.5 9v10.5',
  inserisci: 'M7.5 3.5h9v6h-9z M7.5 14.5h9v6h-9z M12 10.5v3 M4 12h3 M17 12h3',
  presa: 'M9 6h.01 M15 6h.01 M9 12h.01 M15 12h.01 M9 18h.01 M15 18h.01',
  tavolozza: 'M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.8-.8 1.8-1.7 0-1.2-1-1.6-1-2.6 0-1 .8-1.7 1.8-1.7h2.1a3.8 3.8 0 0 0 3.8-3.8C20.5 6.8 16.7 3.5 12 3.5z M7.5 11h.01 M9.5 7.5h.01 M14 7h.01 M17 10h.01',
  // icone delle cartelle (2.3)
  'c-libro': 'M5 4.5h11.5a1.5 1.5 0 0 1 1.5 1.5v14H6.5A1.5 1.5 0 0 1 5 18.5z M5 18.5A1.5 1.5 0 0 1 6.5 17H18 M9 8.5h5',
  'c-lavoro': 'M4 8h16v11H4z M9 8V5.5h6V8 M4 13h16',
  'c-casa': 'M4.5 11L12 4.5l7.5 6.5 M6.5 9.5V19.5h11V9.5 M10 19.5v-5h4v5',
  'c-scuola': 'M3 9.5l9-4.5 9 4.5-9 4.5z M7 11.5v4c3 2 7 2 10 0v-4 M21 9.5v5',
  'c-soldi': 'M16.5 7.5a5.5 5.5 0 1 0 0 9 M5.5 10.5h8 M5.5 13.5h7',
  'c-cuore': 'M12 19.5s-7.5-4.4-7.5-9.6A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.5 2.3c0 5.2-7.5 9.6-7.5 9.6z',
  'c-viaggio': 'M10.5 13.5L4 11l1.5-1.5 7 1 4-4c1-1 2.6-1.3 3 -.9.4.4.1 2-.9 3l-4 4 1 7L14 21l-2.5-6.5-3 3v2.5l-1.5 1-1-3.5-3.5-1 1-1.5H6z',
  'c-salute': 'M9.5 4.5h5v5h5v5h-5v5h-5v-5h-5v-5h5z',
  'c-musica': 'M9 17.5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0z M19 15.5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0z M9 17.5V6l10-2v11.5',
  'c-foto': 'M4 7.5h3.5l1.5-2h6l1.5 2H20v11H4z M9 13a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',
  'c-auto': 'M4 16.5v-4l2-5h12l2 5v4z M4 12.5h16 M7 19.5v-3 M17 19.5v-3 M7.5 14.5h.01 M16.5 14.5h.01',
  'c-idea': 'M9 17.5h6 M10 20.5h4 M12 3.5a5.5 5.5 0 0 0-3.2 10c.6.5 1.2 1.4 1.2 2.3V17.5h4v-1.7c0-.9.6-1.8 1.2-2.3A5.5 5.5 0 0 0 12 3.5z',
  'c-contratto': 'M6.5 3.5h7l4 4v13h-11z M13.5 3.5v4h4 M8.5 17c1.5-2 2.5-4 3.5-4s-.5 3 1 3 1.5-1.5 2.5-1.5',
  'c-persone': 'M9 11a3 3 0 1 0 0-6a3 3 0 1 0 0 6z M3.5 19.5c.5-3 2.7-5 5.5-5s5 2 5.5 5 M16 11a2.5 2.5 0 1 0 0-5 M17 14.5c2 .4 3.3 2.2 3.5 5'
};
export const ICONE_CARTELLA = ['cartella', 'c-libro', 'c-lavoro', 'c-casa', 'c-scuola', 'c-soldi', 'c-contratto', 'c-persone', 'c-cuore', 'c-salute', 'c-viaggio', 'c-auto', 'c-musica', 'c-foto', 'c-idea', 'stella'];
// 2.6: icone a colori della barra di scrittura. Ferme; dopo la scelta si muovono una volta (classe "anima", in 10-stile.css).
// var(--tinta) è il colore scelto per quello strumento.
const COLORATE = {
  penna: '<path class="i-segno" d="M9.5 21c2.4-2.6 3.6-2.6 4.4-1.3s2 1.3 6.6-.9" stroke="var(--tinta)" stroke-width="1.9"/><g class="i-corpo"><g transform="rotate(42 12 10)"><path d="M9.3 15.5L12 21.5l2.7-6z" fill="var(--tinta)"/><path d="M9.3 1.5a1.2 1.2 0 0 1 1.2-1.2h3a1.2 1.2 0 0 1 1.2 1.2v14H9.3z" fill="#5B93D3"/><path d="M9.3 4.5h5.4M9.3 12.8h5.4"/></g></g>',
  evidenziatore: '<path class="i-segno" d="M3 20.8h18" stroke="var(--tinta)" stroke-width="4" stroke-linecap="butt"/><g class="i-corpo"><path d="M9.7 13.5h4.6v2.2l-4.6 2.4z" fill="var(--tinta)"/><path d="M7.3 9.5h9.4l-1.6 4H8.9z" fill="#E9EDEC"/><path d="M7.3 2.7a1.2 1.2 0 0 1 1.2-1.2h7a1.2 1.2 0 0 1 1.2 1.2v6.8H7.3z" fill="#3FA294"/></g>',
  gomma: '<path d="M3 21h18" stroke="#93A1AB"/><g class="i-corpo"><g transform="rotate(-38 12 12)"><path d="M3.5 8.7a1.7 1.7 0 0 1 1.7-1.7H10v9.5H5.2a1.7 1.7 0 0 1-1.7-1.7z" fill="#F29A9A"/><path d="M10 7h8.8a1.7 1.7 0 0 1 1.7 1.7v6.1a1.7 1.7 0 0 1-1.7 1.7H10z" fill="#5B93D3"/><path d="M13.3 7v9.5" stroke="#FFFFFF" stroke-width="1.6"/></g></g><path class="i-briciole" d="M13.5 18.6h.01M16.5 17.6h.01M18.5 19.2h.01" stroke="#E07C7C" stroke-width="2"/>',
  forme: '<path class="i-uno" d="M3.5 10h10.5v10.5H3.5z" fill="#5B93D3"/><circle class="i-due" cx="15.5" cy="8.5" r="5.5" fill="#E2B466"/>',
  testo: '<path class="i-corpo" d="M3.5 4.5h12.5v4h-1.9l-.5-1.5h-2.3v11l1.9.6v1.9H6.3v-1.9l1.9-.6V7H5.9l-.5 1.5H3.5z" fill="#8E7CC3"/><path class="i-segno" d="M20 5v15M18.3 4.2L20 5l1.7-.8M18.3 20.8L20 20l1.7.8" stroke="#D08A2E" stroke-width="1.7"/>',
  seleziona: '<path class="i-segno" d="M3.5 3.5h14v13h-14z" stroke="#3FA294" stroke-width="1.8" stroke-dasharray="3 2.6"/><path class="i-corpo" d="M10.5 9.5l11 4.4-4.7 1.9-1.9 4.7z" fill="#E2B466"/>',
  immagine: '<path d="M3 4.5h18v15H3z" fill="#CFE4F5"/><circle class="i-corpo" cx="8" cy="9" r="2" fill="#F2C14E" stroke-width="1.1"/><path d="M3 17l5-4.5 3.5 2.7 4.5-4.7 5 4.7v4.3H3z" fill="#3FA294"/>',
  altri: '<path class="i-uno" d="M4 4h6.5v6.5H4z" fill="#5B93D3"/><path d="M13.5 4H20v6.5h-6.5z" fill="#E2B466"/><path d="M4 13.5h6.5V20H4z" fill="#3FA294"/><path class="i-due" d="M16.7 13.5V20M13.5 16.7H20" stroke="#D0665B" stroke-width="2"/>',
  dito: '<path class="i-corpo" d="M9 15.3V5.3a1.5 1.5 0 0 1 3 0v5a1.5 1.5 0 0 1 3 .3 1.5 1.5 0 0 1 3 .6v3.3a6 6 0 0 1-6 6h-.7a5.6 5.6 0 0 1-4.5-2.3L4.4 15a1.5 1.5 0 0 1 2.3-1.9z" fill="#F3C9A5"/>',
  libro: '<g class="i-corpo"><path d="M12 6.5c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5z" fill="#F4EBD6"/><path d="M12 6.5c2-1.5 5-2 8-1.5v13c-3-.5-6 0-8 1.5z" fill="#D0665B"/></g>'
};
export function iconaColore(nome, tinta) {
  const t = document.createElement('template');
  t.innerHTML = `<svg viewBox="0 0 24 24" class="ic ic-colore i-${nome}" aria-hidden="true">${COLORATE[nome]}</svg>`;
  if (tinta) t.content.firstChild.style.setProperty('--tinta', tinta);
  return t.content.firstChild;
}
export function icona(nome, classe = 'ic') {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', classe); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(ns, 'path'); p.setAttribute('d', ICONE[nome] || ICONE.documenti); s.append(p);
  return s;
}
export function marchio(px = 28) {   // 2.7: l'evidenziatore inclinato, al centro di un riquadro blu notte che si stacca dal tema chiaro
  const t = document.createElement('template');
  t.innerHTML = `<svg viewBox="0 0 64 64" width="${px}" height="${px}" aria-hidden="true" class="marchio"><rect width="64" height="64" fill="#1B2559"/><g transform="translate(32 32) rotate(38)"><path fill="#FFE27A" d="M-4 23 4 20 5.5 13h-11z"/><rect fill="#C9D3FF" x="-6.5" y="9" width="13" height="4.5"/><rect fill="#F6F7FD" x="-8" y="-23" width="16" height="32" rx="4"/><rect fill="#4A66D9" x="-8" y="-3" width="16" height="5"/></g></svg>`;
  return t.content.firstChild;
}
export function bottoneIcona(nome, etichetta, azione, classe = 'bi') {
  return el('button.' + classe, { type: 'button', 'aria-label': etichetta, title: etichetta, onclick: azione }, icona(nome));
}

// ---------- icona della sincronizzazione (2.8): due frecce in cerchio e un bollo con il segno dello stato, mai solo il colore ----------
// spenta (+), giro (gira, tre punti), ok (spunta), attesa (anello vuoto), rete (trattino), errore (punto esclamativo). Sta in alto a destra
// in ogni schermata e si aggiorna da sola con 'sync:stato'; un tocco manda 'sync:tocco' (80-sync.js). Senza chiave Dropbox non compare.
const SEGNI_CICLO = { spenta: 'M18.5 16.3v4.4M16.3 18.5h4.4', giro: 'M16.4 18.5v.01M18.5 18.5v.01M20.6 18.5v.01', ok: 'M16.4 18.7l1.5 1.5l2.7-3.2', attesa: '', rete: 'M16.4 18.5h4.2', errore: 'M18.5 15.9v3M18.5 21v.01' };
let ciclo = null;
function vestiCiclo(b) {
  b.hidden = !ciclo;
  if (!ciclo) return;
  if (b.firstElementChild?.dataset.ciclo !== ciclo.stato) b.innerHTML = `<svg class="ic ciclo" viewBox="0 0 24 24" aria-hidden="true" data-ciclo="${ciclo.stato}"><path class="ciclo-giro" d="M4.5 9.3A8 8 0 0 1 18.9 8M19 3.8V8h-4.2M19.5 14.7A8 8 0 0 1 5.1 16M5 20.2V16h4.2"/><circle class="ciclo-bollo" cx="18.5" cy="18.5" r="5.2"/><path class="ciclo-segno" d="${SEGNI_CICLO[ciclo.stato]}"/></svg>`;
  b.setAttribute('aria-label', ciclo.frase); b.title = ciclo.frase;
}
export function bottoneCiclo() {
  const b = el('button.bi.sincro', { type: 'button', onclick: () => emetti('sync:tocco') });
  vestiCiclo(b); return b;
}
ascolta('sync:stato', s => { ciclo = s.ciclo ? { stato: s.ciclo, frase: s.frase } : null; document.querySelectorAll('.bi.sincro').forEach(vestiCiclo); });

// ---------- livelli: il tasto Indietro chiude un livello alla volta (regola 66) ----------
// 2.3: una sola voce in più nella cronologia ("guardia") finché c'è almeno un livello aperto. Chiudere un livello dal codice
// non tocca subito la cronologia: la guardia si ritira 60 ms dopo, solo se nel frattempo non si è aperto un altro livello.
// Così un menu che si chiude e una finestra che si apre subito dopo (Firma, Immagine) non si contendono il tasto Indietro.
// I livelli "di fondo" (documento aperto, selezione) non contano in livelliAperti(): servono solo a intercettare Indietro.
const pila = [];
let guardia = false, ritiro = 0, indietroInCorso = 0, serveGuardia = false, attesaFermo = [], indirizzoGuardia = '';
function metti() { history.pushState({ plicoLivello: 1 }, ''); guardia = true; indirizzoGuardia = location.hash; }
function armaGuardia() {
  if (ritiro) { clearTimeout(ritiro); ritiro = 0; return; }   // la guardia c'è ancora: la riusa
  if (guardia) return;
  if (indietroInCorso) { serveGuardia = true; return; }        // la rimette appena la cronologia ha finito
  metti();
}
function fermo() { if (!ritiro && !indietroInCorso) { const a = attesaFermo; attesaFermo = []; a.forEach(r => r()); } }
function ritiraGuardia() {
  if (!guardia || ritiro) return;
  ritiro = setTimeout(() => { ritiro = 0; if (pila.length || !guardia) { fermo(); return; } guardia = false; indietroInCorso++; history.back(); }, 60);
}
export function apriLivello(chiudi, { fondo = false } = {}) {
  const voce = { chiudi, attivo: true, fondo };
  pila.push(voce); armaGuardia();
  return () => {
    if (!voce.attivo) return;
    voce.attivo = false;
    const i = pila.indexOf(voce); if (i >= 0) pila.splice(i, 1);
    voce.chiudi('codice');
    if (!pila.length) ritiraGuardia();
  };
}
export function livelliAperti() { return pila.filter(v => !v.fondo).length; }
export function chiudiTuttiLivelli() {   // l'indirizzo è già cambiato: niente history.back()
  clearTimeout(ritiro); ritiro = 0; guardia = false; serveGuardia = false;
  while (pila.length) { const v = pila.pop(); v.attivo = false; v.chiudi('tutti'); }
  fermo();
}
// chiude tutti i livelli e toglie la guardia dalla cronologia: da usare prima di cambiare pagina
export async function ritiraTutto() {
  clearTimeout(ritiro); ritiro = 0;
  while (pila.length) { const v = pila.pop(); v.attivo = false; v.chiudi('codice'); }
  if (guardia) { guardia = false; serveGuardia = false; indietroInCorso++; history.back(); }
  await quandoFermo();
}
export function quandoFermo() { return ritiro || indietroInCorso ? new Promise(r => attesaFermo.push(r)) : Promise.resolve(); }
export function gestisciPop() {   // true se il popstate era di un livello
  if (indietroInCorso) {
    indietroInCorso--;
    if (!indietroInCorso && serveGuardia) { serveGuardia = false; if (pila.length) metti(); }
    fermo(); return true;
  }
  if (!guardia) {
    if (history.state?.plicoLivello && !pila.length) { indietroInCorso++; history.back(); return true; }   // guardia rimasta da una navigazione: si salta
    return false;
  }
  if (location.hash !== indirizzoGuardia) { chiudiTuttiLivelli(); return false; }   // un altro indirizzo, non Indietro: decide il router
  guardia = false;                                        // Indietro dell'utente: chiude il livello in cima
  const v = pila.pop();
  if (v) { v.attivo = false; v.chiudi('indietro'); }
  if (pila.length && !guardia) metti();
  return true;
}
export function chiudiUltimo() {
  const v = [...pila].reverse().find(x => !x.fondo); if (!v) return false;
  v.attivo = false; pila.splice(pila.indexOf(v), 1); v.chiudi('codice');
  if (!pila.length) ritiraGuardia();
  return true;
}

// ---------- foglio: dal basso sulla disposizione stretta, finestra al centro sulla larga ----------
export function foglio({ titolo, sotto, contenuto, azioni, classe = '', chiudibile = true, alChiudere } = {}) {
  const corpo = el('div.foglio' + (classe ? '.' + classe : ''), { role: 'dialog', 'aria-modal': 'true', 'aria-label': titolo || 'Finestra' });
  const velo = el('div.velo', null, corpo);
  if (titolo) corpo.append(el('h2.foglio-titolo', { testo: titolo }));
  if (sotto) corpo.append(el('p.foglio-sotto', { testo: sotto }));
  if (contenuto) corpo.append(contenuto);
  const barra = el('div.foglio-azioni');
  let chiudi;
  for (const a of azioni || []) barra.append(el('button.btn' + (a.primario ? '.primario' : '') + (a.pericolo ? '.pericolo' : ''), { type: 'button', testo: a.testo, onclick: () => a.fai(chiudi) }));
  if (azioni?.length) corpo.append(barra);
  document.body.append(velo);
  requestAnimationFrame(() => velo.classList.add('su'));
  let chiuso = false;
  const chiusura = () => { if (chiuso) return; chiuso = true; velo.remove(); alChiudere?.(); };
  chiudi = apriLivello(chiusura);
  if (chiudibile) velo.addEventListener('pointerdown', e => { if (e.target === velo) { e.preventDefault(); chiudi(); } });
  setTimeout(() => { const f = corpo.querySelector('input, [autofocus]') || corpo.querySelector('button'); f?.focus({ preventScroll: true }); }, 30);
  return { corpo, chiudi };
}

// ---------- menu: a comparsa accanto all'ancora (larga), foglio dal basso (stretta) ----------
export function menu(ancora, voci, { titolo } = {}) {
  const lista = el('div.menu-lista', { role: 'menu' });
  let chiudi = () => {};
  for (const v of voci) {
    if (!v) continue;
    if (v.separatore) { lista.append(el('div.menu-sep', { role: 'separator' })); continue; }
    lista.append(el('button.menu-voce' + (v.pericolo ? '.pericolo' : ''), {
      type: 'button', role: 'menuitem',
      onclick: () => { chiudi(); setTimeout(() => v.fai(), 0); }
    }, v.icona ? (v.icona instanceof Node ? v.icona : icona(v.icona)) : null, el('span.menu-testo', { testo: v.testo }), v.valore ? el('span.menu-valore', { testo: v.valore }) : null));
  }
  if (stretta() || !ancora) {
    const f = foglio({ titolo, contenuto: lista, classe: 'foglio-menu' });
    chiudi = f.chiudi; return f;
  }
  const pop = el('div.menu', { role: 'presentation' }, lista);
  const velo = el('div.velo-trasparente', null, pop);
  document.body.append(velo);
  const r = ancora.getBoundingClientRect(), W = innerWidth, H = innerHeight;
  const w = Math.min(300, W - 16);
  pop.style.width = w + 'px';
  let x = r.right - w; if (x < 8) x = Math.min(r.left, W - w - 8);
  pop.style.left = Math.max(8, x) + 'px';
  const h = pop.offsetHeight;
  let y = r.bottom + 6; if (y + h > H - 8) y = Math.max(8, r.top - h - 6);
  pop.style.top = y + 'px';
  let chiuso = false;
  chiudi = apriLivello(() => { if (chiuso) return; chiuso = true; velo.remove(); ancora.focus?.({ preventScroll: true }); });
  velo.addEventListener('pointerdown', e => { if (e.target === velo) { e.preventDefault(); chiudi(); } });
  velo.addEventListener('contextmenu', e => e.preventDefault());
  pop.querySelector('button')?.focus({ preventScroll: true });
  pop.addEventListener('keydown', e => {
    const b = Array.from(pop.querySelectorAll('button')), i = b.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); b[(i + 1) % b.length].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); b[(i - 1 + b.length) % b.length].focus(); }
  });
  return { corpo: pop, chiudi };
}

// ---------- avviso in basso: 3 s, 6 s con Annulla ----------
let avvisoAttuale = null;
export function avviso(testo, { azione, durata } = {}) {
  avvisoAttuale?.remove();
  const n = el('div.avviso', { role: 'status', 'aria-live': 'polite' }, el('span', { testo }));
  if (azione) n.append(el('button.avviso-azione', { type: 'button', testo: azione.testo, onclick: () => { n.remove(); azione.fai(); } }));
  (document.querySelector('.area-avvisi') || document.body).append(n);
  avvisoAttuale = n;
  const t = setTimeout(() => n.remove(), durata ?? (azione ? 6000 : 3000));
  n.addEventListener('pointerenter', () => clearTimeout(t), { once: true });
  n.addEventListener('pointerleave', () => setTimeout(() => n.remove(), 2000), { once: true });
  return n;
}

// ---------- striscia fissa in alto: errori che non spariscono da soli ----------
export function striscia(testo, azioni = []) {
  $('.striscia')?.remove();
  const s = el('div.striscia', { role: 'alert' }, el('span', { testo }));
  const togli = () => s.remove();
  for (const a of azioni) s.append(el('button.btn.piccolo', { type: 'button', testo: a.testo, onclick: () => a.fai(togli) }));
  document.body.append(s);
  return togli;
}

export function conferma(testo, { ok = 'Elimina', annulla = 'Annulla', pericolo = true, titolo } = {}) {
  return new Promise(risolvi => {
    let esito = false;
    foglio({ titolo: titolo || testo, sotto: titolo ? testo : null, classe: 'foglio-piccolo', alChiudere: () => risolvi(esito), azioni: [
      { testo: annulla, fai: c => c() },
      { testo: ok, primario: !pericolo, pericolo, fai: c => { esito = true; c(); } }
    ] });
  });
}

// chiedi un testo o un numero: risolve con il valore o null
export function chiedi(titolo, { valore = '', etichetta = '', tipo = 'text', ok = 'Fatto', sotto, controlla, min, max, extra } = {}) {
  return new Promise(risolvi => {
    let esito = null;
    const errore = el('p.campo-errore', { role: 'alert' });
    const campo = el('input.campo', { type: tipo, value: String(valore), 'aria-label': etichetta || titolo, autocomplete: tipo === 'password' ? 'current-password' : 'off', min, max, inputmode: tipo === 'number' ? 'numeric' : null, enterkeyhint: 'done' });
    const corpo = el('form.campo-gruppo', { novalidate: true }, etichetta ? el('label.campo-etichetta', { testo: etichetta }) : null, campo, errore, extra || null);
    let f;
    const invia = () => {
      const v = campo.value.trim();
      const msg = controlla ? controlla(v) : (!v ? 'Scrivi qualcosa.' : '');
      if (msg) { errore.textContent = msg; campo.focus(); return; }
      esito = tipo === 'password' ? campo.value : v; f.chiudi();
    };
    corpo.addEventListener('submit', e => { e.preventDefault(); invia(); });
    f = foglio({ titolo, sotto, contenuto: corpo, classe: 'foglio-piccolo', alChiudere: () => risolvi(esito), azioni: [
      { testo: 'Annulla', fai: c => c() }, { testo: ok, primario: true, fai: invia }
    ] });
    setTimeout(() => { campo.focus(); if (tipo === 'text') campo.select(); }, 40);
  });
}

// scelta fra opzioni: risolve con l'id scelto o null
export function scegli(titolo, opzioni, { sotto } = {}) {
  return new Promise(risolvi => {
    let esito = null, f;
    const lista = el('div.scelte', null, opzioni.map(o => el('button.scelta', { type: 'button', onclick: () => { esito = o.id; f.chiudi(); } },
      o.icona ? el('span.scelta-icona', null, icona(o.icona)) : null,
      el('span.scelta-testo', null, el('b', { testo: o.testo }), o.sotto ? el('small', { testo: o.sotto }) : null))));
    f = foglio({ titolo, sotto, contenuto: lista, alChiudere: () => risolvi(esito) });
  });
}

export function interruttore(acceso, etichetta, cambia) {
  const b = el('button.interruttore', { type: 'button', role: 'switch', 'aria-checked': String(!!acceso), 'aria-label': etichetta });
  b.addEventListener('click', () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(v)); cambia(v); });
  return b;
}
export function segmenti(opzioni, attuale, etichetta, cambia) {
  const g = el('div.segmenti', { role: 'radiogroup', 'aria-label': etichetta });
  for (const [v, t] of opzioni) { const b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(v === attuale), testo: t, onclick: () => {
    for (const x of g.children) x.setAttribute('aria-checked', String(x === b));   // 2.4: confronto sul pulsante, non sul testo (che in inglese cambia)
    cambia(v);
  } }); g.append(b); }
  return g;
}
export function errorePerUtente(e) {
  emetti('errore', e);
  console.error(e);
}

// navigazione con l'indirizzo: aspetta che i livelli chiusi abbiano finito con la cronologia
export async function vai(hash, { sostituisci = false } = {}) {
  await ritiraTutto();
  if (location.hash === hash) { emetti('rotta', hash); return; }
  if (sostituisci) { history.replaceState(history.state, '', hash); emetti('rotta', hash); }
  else location.hash = hash;
}
// pressione lunga (e tasto destro) su un elemento.
// 2.3: un solo scatto per gesto. Su tablet Android il contextmenu della pressione lunga arriva dopo il nostro tempo, spesso su un
// nodo già ridisegnato: prima scattava due volte e la selezione si annullava da sola. Ora il contextmenu che segue uno scatto
// si ignora, e anche il clic che chiude il gesto.
let ultimoScatto = -1e9;
export const scattoRecente = (ms = 900) => performance.now() - ultimoScatto < ms;
addEventListener('click', e => { if (scattoRecente(700) && e.pointerType !== 'mouse') { e.preventDefault(); e.stopImmediatePropagation(); ultimoScatto = -1e9; } }, true);
export function pressioneLunga(nodo, f, { ms = 480 } = {}) {
  let t = 0, x = 0, y = 0;
  nodo.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    x = e.clientX; y = e.clientY;
    clearTimeout(t); t = setTimeout(() => { if (scattoRecente(400)) return; ultimoScatto = performance.now(); navigator.vibrate?.(12); f(e); }, ms);
  });
  const ferma = () => clearTimeout(t);
  nodo.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x, e.clientY - y) > 10) ferma(); });
  nodo.addEventListener('pointerup', ferma); nodo.addEventListener('pointercancel', ferma);
  nodo.addEventListener('contextmenu', e => {
    e.preventDefault(); clearTimeout(t);
    if (scattoRecente()) return;                           // il contextmenu di Android dopo il nostro scatto
    if (e.pointerType && e.pointerType !== 'mouse') { ultimoScatto = performance.now(); }
    f(e);
  });
}

// indietro "dentro l'app": torna alla rotta precedente se c'è, altrimenti alla libreria
let rottaPrecedente = null, rottaAttuale = null;
export function segnaRotta(h) { if (h !== rottaAttuale) { rottaPrecedente = rottaAttuale; rottaAttuale = h; } }
export async function indietro(predefinita = '#libreria') {
  await ritiraTutto();
  if (rottaPrecedente && rottaPrecedente !== rottaAttuale && history.length > 1) history.back();
  else vai(predefinita, { sostituisci: true });
}
