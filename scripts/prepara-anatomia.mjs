// Converte i dati anatomici di Archealth (BodyParts3D, CC BY 4.0) in file leggeri per il sito.
// Uso: node scripts/prepara-anatomia.mjs [cartella-data-archealth]
// Output: public/anatomy/ (ossa, muscoli, pelle in binari gzip + JSON di nomi, muscoli, regioni, nervi).
// Si esegue una sola volta (i file generati sono nel repo); non fa parte della build.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const QUI = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(QUI, '..', 'public', 'anatomy');
const SRC = process.argv[2] || '/Users/simoneciacchi/Desktop/Archealth.app/Contents/Resources/web/data';
const SRC_ROOT = path.join(SRC, '..');

// Estrae il JSON da "Archealth.xxx(<json>)" / "Archealth.setData("n", <json>)"
function leggiJs(file, inizio = '{') {
  const s = fs.readFileSync(path.join(SRC, file), 'utf8');
  return JSON.parse(s.slice(s.indexOf(inizio), s.lastIndexOf(')')));
}
// Estrae il binario (gzip in base64) da "Archealth.dataChunk("sistema","<base64>")"
function leggiChunk(file) {
  const s = fs.readFileSync(path.join(SRC, file), 'utf8');
  const fine = s.lastIndexOf('"');
  const inizio = s.lastIndexOf('"', fine - 1) + 1;
  return zlib.gunzipSync(Buffer.from(s.slice(inizio, fine), 'base64'));
}
// "Left biceps" / "Right biceps" -> "{side} biceps" (stessa chiave di names-it / muscles)
const chiave = (n) => n.replace(/\b(left|right)\b/gi, '{side}');
const latoDi = (n) => (/\bleft\b/i.test(n) ? 'sx' : /\bright\b/i.test(n) ? 'dx' : 'c');

const manifest = leggiJs('manifest.js');
const nomiIt = leggiJs('names-it.js');
const muscoliDb = leggiJs('muscles.js');
const regioni = leggiJs('regioni.js', '{"regioni"');
const schematic = leggiJs('schematic.js', '{"nerves"');

fs.mkdirSync(OUT, { recursive: true });

const tutteChiavi = new Set();
const pesi = {};

// Semplificazione per "clustering": i vertici nella stessa cella (lato `cella` metri) diventano uno solo,
// i triangoli degenerati spariscono. Serve alla versione leggera per i pazienti.
function semplifica(buf, p, cella) {
  const { vc, ic, big, lo, ext, op, oi } = p;
  const u = new Uint16Array(buf.buffer, buf.byteOffset + op, vc * 3);
  const idx = big ? new Uint32Array(buf.buffer, buf.byteOffset + oi, ic) : new Uint16Array(buf.buffer, buf.byteOffset + oi, ic);
  const mappa = new Map();
  const nuovo = new Int32Array(vc);
  const somme = [];
  for (let i = 0; i < vc; i++) {
    const w = [0, 1, 2].map((k) => lo[k] + (u[i * 3 + k] / 65535) * ext[k]);
    const chiaveCella = w.map((x) => Math.floor(x / cella)).join(',');
    let n = mappa.get(chiaveCella);
    if (n === undefined) { n = somme.length; mappa.set(chiaveCella, n); somme.push([0, 0, 0, 0]); }
    const s = somme[n];
    s[0] += w[0]; s[1] += w[1]; s[2] += w[2]; s[3]++;
    nuovo[i] = n;
  }
  const tri = [];
  const visti = new Set();
  for (let t = 0; t < ic; t += 3) {
    const a = nuovo[idx[t]], b = nuovo[idx[t + 1]], c = nuovo[idx[t + 2]];
    if (a === b || b === c || a === c) continue;
    const k = [a, b, c].sort((x, y) => x - y).join(',');
    if (visti.has(k)) continue;
    visti.add(k);
    tri.push(a, b, c);
  }
  const pos = new Uint16Array(somme.length * 3);
  somme.forEach((s, n) => {
    for (let k = 0; k < 3; k++) pos[n * 3 + k] = Math.round((((s[k] / s[3]) - lo[k]) / ext[k]) * 65535);
  });
  const grande = somme.length > 65535;
  return { pos, idx: grande ? Uint32Array.from(tri) : Uint16Array.from(tri), vc: somme.length, ic: tri.length, big: grande };
}

// Riscrive ogni parte come: posizioni Uint16 normalizzate + indici (senza normali: si calcolano al caricamento).
function impacchetta(sistema, nomeFile, filtro, cella = 0) {
  const buf = leggiChunk(`sys-${sistema}.js`);
  const parti = manifest.parts.filter((p) => p[2] === sistema && filtro(p));
  const blocchi = [];
  let off = 0;
  const idx = [];
  for (const p of parti) {
    let [, en, , op, , oi, vc, ic, big, lo, ext] = p;
    let pos = buf.subarray(op, op + vc * 3 * 2);
    let ind = buf.subarray(oi, oi + ic * (big ? 4 : 2));
    if (cella) {
      const r = semplifica(buf, { vc, ic, big, lo, ext, op, oi }, cella);
      pos = Buffer.from(r.pos.buffer, r.pos.byteOffset, r.pos.byteLength);
      ind = Buffer.from(r.idx.buffer, r.idx.byteOffset, r.idx.byteLength);
      vc = r.vc; ic = r.ic; big = r.big ? 1 : 0;
    }
    const pad = (n) => (4 - (n % 4)) % 4;
    const oPos = off;
    blocchi.push(Buffer.from(pos), Buffer.alloc(pad(pos.length)));
    off += pos.length + pad(pos.length);
    const oInd = off;
    blocchi.push(Buffer.from(ind), Buffer.alloc(pad(ind.length)));
    off += ind.length + pad(ind.length);
    const k = chiave(en);
    tutteChiavi.add(k);
    idx.push({
      k, // chiave inglese col segnaposto {side}
      l: latoDi(en), // sx | dx | c
      vc, ic, big: big ? 1 : 0,
      lo, ext,
      op: oPos, oi: oInd,
    });
  }
  const bin = zlib.gzipSync(Buffer.concat(blocchi), { level: 9 });
  fs.writeFileSync(path.join(OUT, `${nomeFile}.bin.gz`), bin);
  fs.writeFileSync(path.join(OUT, `${nomeFile}.json`), JSON.stringify({ parti: idx }));
  pesi[nomeFile] = { parti: idx.length, grezzo: off, gzip: bin.length };
}

impacchetta('skeletal', 'ossa', () => true);
impacchetta('muscular', 'muscoli', () => true);
impacchetta('integumentary', 'pelle', (p) => p[1] === 'Skin');
// Versioni leggere (pazienti): stessi id delle parti, meno vertici
const CELLA = Number(process.env.CELLA_LEGGERO || 0.004);
impacchetta('skeletal', 'ossa-leggero', () => true, CELLA);
impacchetta('muscular', 'muscoli-leggero', () => true, CELLA);

// Nomi italiani: solo le chiavi usate
const nomi = {};
for (const k of tutteChiavi) if (nomiIt[k]) nomi[k] = nomiIt[k]; // [nome con {lato}, genere]
fs.writeFileSync(path.join(OUT, 'nomi-it.json'), JSON.stringify(nomi));

// Schede dei muscoli (solo i campi che servono alla scheda)
const campi = ['muscolo', 'parte', 'regione', 'origine', 'inserzione', 'innervazione', 'azione'];
const muscoli = {};
for (const [k, v] of Object.entries(muscoliDb)) {
  muscoli[k] = Object.fromEntries(campi.map((c) => [c, v[c] ?? null]));
}
fs.writeFileSync(path.join(OUT, 'muscoli-info.json'), JSON.stringify(muscoli));

fs.writeFileSync(path.join(OUT, 'regioni.json'), JSON.stringify(regioni));

// Nervi schematici: percorsi 3D (lato "pari" = punti del lato sinistro, il destro è lo specchio su x),
// radici e muscoli innervati (chiavi {side}).
const r4 = (n) => Math.round(n * 1e4) / 1e4;
const nervi = schematic.nerves.nervi.map((n) => ({
  id: n.id,
  nome: n.nome,
  radici: n.radici || null,
  lato: n.lato, // pari | mediano | destro | sinistro
  raggio: n.raggio,
  raggioFine: n.raggio_fine ?? n.raggio,
  padre: n.padre || null,
  punti: n.punti.map((p) => p.map(r4)),
  innervati: [...new Set(n.innervati || [])],
}));
fs.writeFileSync(path.join(OUT, 'nervi.json'), JSON.stringify({ nervi }));

// Attribuzione e licenze
fs.copyFileSync(path.join(SRC_ROOT, 'LICENSE-BodyParts3D.txt'), path.join(OUT, 'LICENSE-BodyParts3D.txt'));
fs.writeFileSync(
  path.join(OUT, 'ATTRIBUTION.md'),
  `# Attribuzione — modello anatomico

I modelli 3D di ossa, muscoli e pelle derivano da **BodyParts3D**, © The Database Center for Life Science,
licenza [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

- Licenza: <https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html>
- Dati: <https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html> (BodyParts3D 4.0)
- Pubblicazione: Mitsuhashi et al. (2009), BodyParts3D: 3D structure database for anatomical concepts. <https://doi.org/10.1093/nar/gkn613>

Il modello preparato proviene da [Human Atlas](https://github.com/vinaysingh-05/human-atlas) (CC BY 4.0):
assi e unità convertiti (metri, Y verso l'alto) e modello traslato con i piedi sull'origine.

Modifiche apportate per questo sito: conversione in binari compressi, senza normali (calcolate al caricamento);
nomi italiani, schede dei muscoli e percorsi schematici dei nervi dall'app Archealth dello stesso autore.
I percorsi dei nervi sono **schematici** (non rilievi anatomici) e il modello non è uno strumento diagnostico.

Visualizzazione 3D con [three.js](https://threejs.org) (MIT).
`
);

console.log('Pesi (byte):');
let tot = 0;
for (const [n, v] of Object.entries(pesi)) {
  tot += v.gzip;
  console.log(`  ${n}: ${v.parti} parti, ${(v.grezzo / 1e6).toFixed(2)} MB grezzo → ${(v.gzip / 1e6).toFixed(2)} MB gzip`);
}
for (const f of ['ossa', 'muscoli', 'ossa-leggero', 'muscoli-leggero', 'pelle', 'nomi-it', 'muscoli-info', 'regioni', 'nervi']) {
  const g = fs.statSync(path.join(OUT, `${f}.json`), { throwIfNoEntry: false });
  if (g) console.log(`  ${f}.json: ${(g.size / 1024).toFixed(0)} kB`);
}
console.log(`Totale binari gzip: ${(tot / 1e6).toFixed(2)} MB`);
