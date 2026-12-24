// Prove dei moduli puri: node --test prove/
import test from 'node:test';
import assert from 'node:assert/strict';
import { impacchetta, spacchetta, poligonoDi, semplifica, tocca, linea, arrotonda, pulito } from '../src/36-segni.js';
import { unisciSegni, unisciSchede, unisciRecord, potaLapidi, pubblica } from '../src/37-unione.js';
import { pdfVuoto } from '../src/41-vuoto.js';
import { creaZip, leggiZip } from '../src/42-zip.js';
import { getStroke } from '../src/35-freehand.js';

const segno = (id, mod, extra = {}) => ({ id, doc: 'aaaaaaaa', chiave: 'aaaaaaaa:' + id, tipo: 'tratto', pagina: 0, modificato: mod, eliminato: false,
  strumento: 'penna', colore: '#2E5E9E', spessore: 1.8, scala: 1.6, punti: new Float32Array([10, 10, 0.5, 20.25, 12.5, 0.6, 30, 15, 0.7]), ...extra });

test('impacchetta e spacchetta: andata e ritorno', () => {
  const s = [segno('m1', 1), segno('m2', 2, { eliminato: true })];
  const r = spacchetta(JSON.parse(JSON.stringify(impacchetta(s))));
  assert.equal(r.length, 2);
  assert.deepEqual(Array.from(r[0].punti), Array.from(s[0].punti));
  assert.equal(r[1].eliminato, true);
});
test('poligono e semplificazione', () => {
  const p = poligonoDi(segno('m1', 1), getStroke);
  assert.ok(p.length > 10);
  assert.ok(semplifica(p, 0.03).length <= p.length);
});
test('tocca: vicino sì, lontano no, eliminato no', () => {
  const s = segno('m1', 1);
  assert.equal(tocca(s, 20, 12.5, 1), true);
  assert.equal(tocca(s, 200, 200, 1), false);
  assert.equal(tocca({ ...s, eliminato: true }, 20, 12.5, 1), false);
});
test('linea, arrotonda, pulito', () => {
  const l = linea([0, 0], [10, 0], 0.5, 2);
  assert.equal(l[l.length - 3], 10);
  assert.equal(arrotonda(new Float32Array([1.234567]))[0].toFixed(2), '1.23');
  assert.equal('_poligono' in pulito({ a: 1, _poligono: 2 }), false);
});
test('unione dei segni: vince il più recente, le lapidi contano', () => {
  const qui = [segno('m1', 5), segno('m2', 1)], la = [segno('m1', 3, { eliminato: true }), segno('m2', 9, { eliminato: true }), segno('m3', 2)];
  const u = unisciSegni(qui, la);
  const per = Object.fromEntries(u.tutti.map(s => [s.id, s]));
  assert.equal(per.m1.eliminato, false);
  assert.equal(per.m2.eliminato, true);
  assert.ok(per.m3);
  assert.deepEqual(u.perLocale.map(s => s.id).sort(), ['m2', 'm3']);
  assert.equal(u.perRemoto, true);
});
test('unione dei segni identici: nulla da scrivere', () => {
  const u = unisciSegni([segno('m1', 5)], [segno('m1', 5)]);
  assert.equal(u.perLocale.length, 0); assert.equal(u.perRemoto, false);
});
test('unione delle schede: campi del dispositivo restano', () => {
  const qui = [{ id: 'd1', nome: 'A', modificato: 1, aperto: 99, pagina: 7, segniModificato: 50 }], la = [{ id: 'd1', nome: 'B', modificato: 2 }];
  const u = unisciSchede(qui, la);
  assert.equal(u.tutti[0].nome, 'B'); assert.equal(u.tutti[0].pagina, 7); assert.equal(u.tutti[0].aperto, 99);
  assert.equal(pubblica(u.tutti[0]).pagina, undefined);
});
test('parità di modificato: tutti scelgono lo stesso', () => {
  const a = { id: 'x', nome: 'A', modificato: 5 }, b = { id: 'x', nome: 'B', modificato: 5 };
  assert.equal(unisciRecord([a], [b]).tutti[0].nome, unisciRecord([b], [a]).tutti[0].nome);
});
test('lapidi vecchie via', () => {
  const ora = Date.now(), giorno = 86400000;
  const l = potaLapidi([segno('a', ora - 100 * giorno, { eliminato: true }), segno('b', ora - 10 * giorno, { eliminato: true }), segno('c', ora - 100 * giorno)], ora);
  assert.deepEqual(l.map(s => s.id), ['b', 'c']);
});
test('pdf vuoto: struttura valida', () => {
  for (const st of ['bianco', 'righe', 'quadretti']) {
    const b = pdfVuoto(3, st), t = new TextDecoder('latin1').decode(b);
    assert.ok(t.startsWith('%PDF-1.7')); assert.ok(t.trimEnd().endsWith('%%EOF')); assert.match(t, /\/Count 3/);
    const x = Number(/startxref\n(\d+)/.exec(t)[1]); assert.equal(t.slice(x, x + 4), 'xref');
  }
});
test('zip: andata e ritorno, nomi con accenti', async () => {
  const z = await creaZip([{ nome: 'libreria.json', dati: new TextEncoder().encode('{"a":1}') }, { nome: 'Documenti/Perché è così - abcdefgh.pdf', dati: new Blob([new Uint8Array([1, 2, 3])]) }]);
  const v = await leggiZip(z);
  assert.deepEqual(v.map(x => x.nome), ['libreria.json', 'Documenti/Perché è così - abcdefgh.pdf']);
  assert.deepEqual(Array.from(await v[1].leggi()), [1, 2, 3]);
});

import { forma, trasforma, rettDiTutti, intersecano, rettDi } from '../src/36-segni.js';
test('forme: rettangolo chiuso, ellisse, freccia con la punta', () => {
  const r = forma('rettangolo', [0, 0], [10, 20]);
  assert.equal(r[0], 0); assert.equal(r[1], 0); assert.equal(r[r.length - 3], 0); assert.equal(r[r.length - 2], 0);
  const e = forma('ellisse', [0, 0], [20, 10]); assert.ok(e.length / 3 >= 24);
  const f = forma('freccia', [0, 0], [30, 0]); assert.ok(f.length > forma('linea', [0, 0], [30, 0]).length);
});
test('trasforma: sposta e ridimensiona punti, spessore, testo e riquadri', () => {
  const s = segno('m1', 1);
  const t = trasforma(s, { dx: 5, dy: -5 });
  assert.equal(t.punti[0], 15); assert.equal(t.punti[1], 5); assert.equal(t.id, 'm1'); assert.equal(s.punti[0], 10);
  const k = trasforma(s, { k: 2, ax: 10, ay: 10 }); assert.equal(k.punti[3], 30.5); assert.equal(k.spessore, 3.6);
  const tx = trasforma({ tipo: 'testo', corpo: 12, rett: [0, 0, 10, 10] }, { k: 1.5 }); assert.equal(tx.corpo, 18); assert.deepEqual(tx.rett, [0, 0, 15, 15]);
  assert.deepEqual(trasforma({ tipo: 'evidenzia', riquadri: [[0, 0, 1, 1]] }, { dx: 1 }).riquadri, [[1, 0, 2, 1]]);
});
test('riquadri dei segni', () => {
  const r = rettDiTutti([{ rett: [0, 0, 1, 1] }, { rett: [5, 5, 6, 7] }]);
  assert.deepEqual(r, [0, 0, 6, 7]);
  assert.equal(intersecano([0, 0, 1, 1], [2, 2, 3, 3]), false);
  assert.equal(intersecano(rettDi({ rett: [0, 0, 2, 2] }), [1, 1, 3, 3]), true);
});

// ---------- 2.3: sfondi, modelli, conversioni ----------
import { sfondoDi, forme, flusso, MODELLI, FORMATI, testoPdf } from '../src/38-sfondi.js';
import { riconosci, senzaEstensione, convertiInPdf, _prova } from '../src/45-converti.js';
test('sfondi: le stringhe della 2.2 restano valide, ogni modello disegna qualcosa', () => {
  assert.equal(sfondoDi('quadretti').motivo, 'quadretti');
  assert.equal(sfondoDi('bianco').motivo, 'bianco');
  assert.equal(sfondoDi({ motivo: 'righe', passo: 7 }).passo, 7);
  const [L, A] = FORMATI.A4;
  for (const m of MODELLI) {
    const f = forme(sfondoDi(m), L, A);
    if (m.id !== 'vuoto') assert.ok(f.linee.length + f.punti.length + f.rett.length > 0, m.id);
    assert.match(flusso(sfondoDi(m), L, A).flusso, /^q?|re f/);
  }
  assert.equal(testoPdf('(a)\\'), '\\(a\\)\\\\');
});
test('pdfVuoto: più pagine con sfondi diversi e testata con testo', () => {
  const b = pdfVuoto(3, [sfondoDi('puntini'), { ...sfondoDi('righe'), testata: 20, titolo: 'Città €', data: true }, 'bianco'], FORMATI.A5);
  const t = new TextDecoder('latin1').decode(b);
  assert.match(t, /^%PDF-1\./);
  assert.equal((t.match(/\/Type \/Page\b/g) || []).length, 3);
  assert.match(t, /\/F1 \d+ 0 R/);
  assert.match(t, /%%EOF\s*$/);
});
test('riconosci i formati dai byte e dal nome', () => {
  const b = s => new TextEncoder().encode(s);
  assert.equal(riconosci('a.pdf', b('%PDF-1.7')), 'pdf');
  assert.equal(riconosci('x.bin', b('%PDF-1.4')), 'pdf');
  assert.equal(riconosci('libro.epub', new Uint8Array([0x50, 0x4b, 3, 4])), 'epub');
  assert.equal(riconosci('f.cbz', new Uint8Array([0x50, 0x4b, 3, 4])), 'cbz');
  assert.equal(riconosci('n.md', b('# Titolo')), 'markdown');
  assert.equal(riconosci('t.txt', b('ciao')), 'testo');
  assert.equal(riconosci('i.png', new Uint8Array([0x89, 0x50, 0x4e, 0x47])), 'immagine');
  assert.equal(riconosci('a.docx', new Uint8Array([0x50, 0x4b, 3, 4])), null);
  assert.equal(senzaEstensione('Romanzo.epub'), 'Romanzo');
});
test('Markdown e testo diventano un PDF valido', async () => {
  const md = new Blob(['# Titolo\n\nUn paragrafo con **grassetto**, *corsivo* e un €.\n\n- uno\n- due\n\n> citazione\n\n```\ncodice\n```\n']);
  md.name = 'note.md';
  const pdf = await convertiInPdf(md, 'markdown');
  const t = new TextDecoder('latin1').decode(new Uint8Array(await pdf.arrayBuffer()));
  assert.match(t, /^%PDF-1\./); assert.match(t, /\/Type \/Page\b/); assert.match(t, /%%EOF\s*$/);
  const lungo = new Blob([('Riga di testo abbastanza lunga da andare a capo. ').repeat(800)]);
  const p2 = await convertiInPdf(lungo, 'testo');
  const t2 = new TextDecoder('latin1').decode(new Uint8Array(await p2.arrayBuffer()));
  assert.ok((t2.match(/\/Type \/Page\b/g) || []).length > 3);
  assert.ok(_prova.blocchiMarkdown('# A\n\ntesto').length >= 2);
});

// ---- 2.5 ----
import { riconosci as riconosciForma, angoliDi } from '../src/36-segni.js';
test('riconosci: cerchio e rettangolo a mano sì, arco e scarabocchio no', () => {
  const c = [], r = [], arco = [], sc = [];
  for (let i = 0; i <= 60; i++) { const t = i / 60 * Math.PI * 2.06; c.push(100 + 40 * Math.cos(t) + Math.sin(i), 100 + 30 * Math.sin(t), 0.5); }
  const v = [[0, 0], [80, 0], [80, 50], [0, 50], [2, 3]];
  for (let k = 0; k < 4; k++) for (let i = 0; i < 15; i++) { const a = v[k], b = v[k + 1], t = i / 15; r.push(a[0] + (b[0] - a[0]) * t + Math.sin(i), a[1] + (b[1] - a[1]) * t + Math.cos(i), 0.5); }
  for (let i = 0; i <= 30; i++) { const t = i / 30 * Math.PI; arco.push(40 * Math.cos(t), 40 * Math.sin(t), 0.5); }
  for (let i = 0; i <= 40; i++) sc.push(Math.sin(i * 1.7) * 30, Math.cos(i * 2.3) * 30, 0.5);
  assert.equal(riconosciForma(c)?.tipo, 'ellisse');
  assert.equal(riconosciForma(r)?.tipo, 'rettangolo');
  assert.equal(riconosciForma(arco), null);
  assert.equal(riconosciForma(sc), null);
  assert.equal(riconosciForma(forma('rettangolo', [0, 0], [60, 40]))?.tipo, 'rettangolo');
});
test('trasforma con rotazione: tratti, immagini e testi', () => {
  const s = segno('m1', 1, { punti: new Float32Array([10, 0, 0.5, 20, 0, 0.5]) });
  const t = trasforma(s, { r: Math.PI / 2, ax: 0, ay: 0 });
  assert.deepEqual(Array.from(t.punti).map(v => Math.round(v)), [0, 10, 1, 0, 20, 1]);
  const img = { tipo: 'immagine', rett: [0, 0, 100, 50] }, i2 = trasforma(img, { r: Math.PI / 2, ax: 50, ay: 25 });
  assert.deepEqual(i2.rett, [0, 0, 100, 50]);
  assert.equal(i2.rot, 1.5708);
  assert.deepEqual(rettDi(i2).map(Math.round), [25, -25, 75, 75]);
  assert.equal(angoliDi(i2).length, 4);
  assert.equal(tocca(i2, 50, 70, 1), true);
  assert.equal(tocca(i2, 95, 25, 1), false);
  const tx = trasforma({ tipo: 'testo', rett: [0, 0, 100, 20], corpo: 12, largh: 100 }, { k: 2, r: -Math.PI / 2, ax: 50, ay: 10 });
  assert.equal(tx.largh, 200); assert.equal(tx.corpo, 24); assert.equal(tx.rot, -1.5708);
  assert.equal(trasforma(i2, { r: -Math.PI / 2, ax: 50, ay: 25 }).rot, undefined);
});
test('modelli dei fogli: scritte stampate in inglese', () => {
  const testi = id => forme(id, 595.28, 841.89).testi.map(t => t[3]);
  assert.ok(testi('cornell').includes('Topic') && testi('cornell').includes('Keywords') && testi('cornell').includes('Summary') && testi('cornell').includes('Date'));
  assert.ok(testi('attivita').includes('To do'));
  assert.ok(testi('settimana').includes('Monday') && testi('settimana').includes('Week of'));
  assert.ok(testi('riunione').includes('Meeting') && testi('riunione').includes('Participants'));
  assert.ok(forme({ testata: 20, titolo: 'Argomento' }, 595, 842).testi.some(t => t[3] === 'Topic'));
});

// ---- 2.6 ----
import { ritaglia } from '../src/36-segni.js';
import { elementiDi, spostaElemento, allungaElemento, cambiaElemento, aggiungiElemento, eliminaElemento, misuraFormato, MM } from '../src/38-sfondi.js';
test('gomma puntuale: divide il tratto al bordo della gomma, anche con punti lontani', () => {
  const s = segno('g1', 1, { spessore: 2, gruppo: 'q', punti: new Float32Array([0, 0, 0.5, 100, 0, 0.5]) });
  const r = ritaglia(s, 50, 0, 50, 0, 9);
  assert.equal(r.length, 2);
  assert.ok(Math.abs(r[0].punti[3] - 40) < 0.1 && Math.abs(r[1].punti[0] - 60) < 0.1, JSON.stringify(r.map(x => Array.from(x.punti))));
  assert.equal(r[0].gruppo, 'q'); assert.equal('id' in r[0], false);
  assert.equal(ritaglia(s, 50, 40, 60, 40, 9), null);
  assert.equal(ritaglia(s, 0, 0, 100, 0, 9).length, 0);
  assert.equal(ritaglia(s, 0, 0, 0, 0, 9).length, 1);
  assert.equal(ritaglia({ tipo: 'testo', rett: [0, 0, 10, 10] }, 5, 5, 5, 5, 9), null);
});
test('gomma puntuale: evidenziazione del testo divisa in orizzontale', () => {
  const r = ritaglia({ tipo: 'evidenzia', riquadri: [[0, 0, 100, 10], [0, 20, 100, 30]] }, 50, 5, 50, 5, 4);
  assert.deepEqual(r[0].riquadri, [[0, 0, 46, 10], [54, 0, 100, 10], [0, 20, 100, 30]]);
});
test('editor del foglio: separatori spostati, tolti e cambiati; le righe li seguono', () => {
  const [L, A] = misuraFormato('A4'), righe = s => forme(s, L, A).linee.filter(l => l[1] === l[3] && l[5] === '#C9D1D3');
  let s = spostaElemento('cornell', 'cornellX', L / 2, 0, L, A);
  assert.ok(Math.abs(righe(s)[1][0] - (L / 2 + 6)) < 0.1);
  s = spostaElemento(s, 'testata', 0, 50 * MM, L, A); assert.equal(s.testata, 50);
  s = eliminaElemento(s, 'cornellY', L, A); assert.ok(!elementiDi(s, L, A).some(e => e.id === 'cornellY'));
  s = eliminaElemento(s, 'cornellX', L, A); assert.equal(s.cornell, false);
  let c = { motivo: 'righe', colonne: 3 };
  c = spostaElemento(c, 'colonna0', 9999, 0, L, A);   // si ferma prima del separatore vicino
  const [a, b] = elementiDi(c, L, A); assert.ok(a.x0 < b.x0 - 19);
  c = cambiaElemento(c, 'colonna1', { colore: '#B4544A', tratto: 'tratteggio' });
  c = eliminaElemento(c, 'colonna0', L, A);
  assert.equal(c.colonne, 2); assert.equal(elementiDi(c, L, A)[0].colore, '#B4544A');
  assert.match(flusso(c, L, A).flusso, /\] 0 d/);
});
test('editor del foglio: linee, riquadri e scritte aggiunti', () => {
  const [L, A] = misuraFormato('A5');
  let [s, id] = aggiungiElemento('puntini', { t: 'o', p: 0.5, a: 0.1, b: 0.9 }), id2;
  s = allungaElemento(spostaElemento(s, id, 0, A / 4, L, A), id, 'b', L / 2, 0, L, A);
  const e = elementiDi(s, L, A).find(x => x.id === id);
  assert.ok(Math.abs(e.y0 - A / 4) < 0.1 && Math.abs(e.x1 - L / 2) < 0.1);
  [s, id2] = aggiungiElemento(s, { t: 'testo', x: 0.1, y: 0.2, corpo: 12, testo: 'Perché (sì)' }); assert.notEqual(id, id2);
  assert.match(flusso(s, L, A).flusso, /Perch\\351 \\\(s\\354\\\)/);
  assert.equal(eliminaElemento(s, id, L, A).liberi.length, 1);
});
