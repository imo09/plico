// Genera un PDF di pagine vuote senza librerie. 2.3: lo sfondo è uno "spec" di 38-sfondi.js (o il nome di uno stile della 2.2),
// anche diverso per ogni pagina (stile come elenco).
import { flusso, sfondoDi } from './38-sfondi.js';

export function pdfVuoto(pagine = 1, stile = 'bianco', misura = [595.28, 841.89]) {
  const [L, A] = misura, n2 = v => (Math.round(v * 100) / 100).toFixed(2);
  const specs = Array.from({ length: pagine }, (_, i) => sfondoDi(Array.isArray(stile) ? stile[i] ?? stile[stile.length - 1] : stile));
  const ogg = [];
  ogg[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  ogg[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  const flussi = new Map(), kids = [];   // pagine con lo stesso sfondo condividono il flusso
  for (let i = 0; i < pagine; i++) {
    const chiave = JSON.stringify(specs[i]);
    if (!flussi.has(chiave)) { const f = flusso(specs[i], L, A); const n = ogg.length; ogg[n] = `<< /Length ${f.flusso.length} >>\nstream\n${f.flusso}endstream`; flussi.set(chiave, { n, testi: f.testi }); }
    const f = flussi.get(chiave), p = ogg.length;
    ogg[p] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n2(L)} ${n2(A)}] /Resources << ${f.testi ? '/Font << /F1 3 0 R >> ' : ''}>> /Contents ${f.n} 0 R >>`;
    kids.push(p + ' 0 R');
  }
  ogg[2] = `<< /Type /Pages /Count ${pagine} /Kids [${kids.join(' ')}] >>`;
  const d = new Date(), z = v => String(v).padStart(2, '0');
  const info = ogg.length;
  ogg[info] = `<< /Producer (plico) /CreationDate (D:${d.getUTCFullYear()}${z(d.getUTCMonth() + 1)}${z(d.getUTCDate())}${z(d.getUTCHours())}${z(d.getUTCMinutes())}${z(d.getUTCSeconds())}Z) >>`;
  let out = '%PDF-1.7\n%\xE2\xE3\xCF\xD3\n'; const pos = [];
  for (let i = 1; i < ogg.length; i++) { pos[i] = out.length; out += `${i} 0 obj\n${ogg[i]}\nendobj\n`; }
  const xref = out.length;
  out += `xref\n0 ${ogg.length}\n0000000000 65535 f \n`;
  for (let i = 1; i < ogg.length; i++) out += String(pos[i]).padStart(10, '0') + ' 00000 n \n';
  out += `trailer\n<< /Size ${ogg.length} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  const b = new Uint8Array(out.length); for (let i = 0; i < out.length; i++) b[i] = out.charCodeAt(i) & 255;   // solo caratteri a un byte
  return b;
}
