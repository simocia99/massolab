// Motore dei suggerimenti: dal testo del paziente alle zone possibili del corpo.
// Tutto nel browser, con il lessico locale (nessun servizio esterno, nessuna AI).
// Non è una diagnosi: restituisce solo "zone possibili"; la scelta è di chi scrive.
import { LATI, TIPI_PAROLE, VOCI } from '@/data/anatomy/lessico';

/**
 * Minuscolo, senza accenti, apostrofi -> spazio, solo lettere/numeri/-/ .
 * Con `separatori` la punteggiatura (. , ; ! ? : a capo) diventa il segno "." per poter
 * dividere il testo in frasi.
 */
export const normalizza = (t, separatori = false) =>
  ` ${(t || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/['’`´]/g, ' ')
    .replace(/[.,;!?:\n]+/g, separatori ? ' . ' : ' ')
    .replace(/[^a-z0-9/\- .]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()} `;

const SCHIENA_GENERICA = new Set(['mal di schiena', 'dolore alla schiena', 'schiena', 'male alla schiena']);
const TIPI_SPECIFICI = ['frattura', 'intervento', 'protesi', 'lesione_nervo']; // quelli che possono cambiare il tipo
const TIPI_ATTENZIONE = new Set(TIPI_SPECIFICI);

// Indici (costruiti una volta): frase normalizzata → voce / tipo / lato
const frasi = [];
VOCI.forEach((voce, i) => {
  for (const p of voce.parole || []) {
    const n = normalizza(p).trim();
    if (n.length >= 2) frasi.push({ n, voce: i });
  }
});
const frasiTipo = [];
for (const tipo of TIPI_SPECIFICI) for (const p of TIPI_PAROLE[tipo] || []) frasiTipo.push({ n: normalizza(p).trim(), tipo });
const frasiLato = [];
for (const [lato, lista] of Object.entries(LATI)) for (const p of lista) frasiLato.push({ n: normalizza(p).trim(), lato });

/** Tutte le occorrenze di una frase come parola intera: [{inizio, fine}] */
function trova(testo, frase) {
  const out = [];
  const cerca = ` ${frase} `;
  let da = 0;
  for (;;) {
    const i = testo.indexOf(cerca, da);
    if (i < 0) return out;
    out.push({ inizio: i + 1, fine: i + 1 + frase.length });
    da = i + 1;
  }
}

// Il lato/tipo si cerca nella "frase" che contiene la zona (fino alla punteggiatura;
// per il tipo anche fino a " e ", " ed ", " ma ": "mal di schiena e formicolio alla mano").
const SEP = [' . '];
const CONG = [' . ', ' e ', ' ed ', ' ma ', ' poi '];
function limitiFrase(testo, inizio, fine, congiunzioni = false) {
  const lista = congiunzioni ? CONG : SEP;
  let a = 0;
  for (const s of lista) a = Math.max(a, testo.lastIndexOf(s, inizio - 1) + (testo.lastIndexOf(s, inizio - 1) >= 0 ? s.length - 1 : 0));
  let b = testo.length;
  for (const s of lista) {
    const i = testo.indexOf(s, fine - 1);
    if (i >= 0) b = Math.min(b, i + 1);
  }
  return [a, b];
}

function piuVicino(candidati, inizio, fine) {
  let migliore = null;
  let dist = Infinity;
  for (const c of candidati) {
    const d = c.fine <= inizio ? inizio - c.fine : c.inizio >= fine ? c.inizio - fine : 0;
    if (d < dist) { dist = d; migliore = c; }
  }
  return migliore;
}

const senzaNervi = (l) => l.filter((s) => !s.startsWith('nerve:'));

function struttureDi(voce, tipo) {
  const base = voce.strutture || [];
  let l;
  if (tipo === voce.tipo) l = base;
  else if (tipo === 'lesione_nervo') l = voce.nervi?.length ? voce.nervi : base;
  else if (tipo === 'dolore_muscolare') l = voce.muscoli?.length ? voce.muscoli : base;
  else l = voce.ossa?.length ? voce.ossa : senzaNervi(base);
  return l.map((s) => (s.startsWith('nerve:') ? s.slice(6) : s));
}

/**
 * Analizza il testo e restituisce le zone suggerite:
 * [{ id, etichetta, tipo, strutture, lato: 'sx'|'dx'|'entrambi'|'centrale'|null, attenzione, parola }]
 * lato null = non detto: la chip lo chiede.
 */
export function suggerisci(testoGrezzo) {
  const testo = normalizza(testoGrezzo, true);
  if (testo.trim().length < 3) return [];

  // 1. tutte le corrispondenze con le voci, frasi lunghe per prime
  const trovate = [];
  for (const f of frasi) for (const o of trova(testo, f.n)) trovate.push({ ...o, voce: f.voce, len: f.n.length });
  trovate.sort((a, b) => b.len - a.len || a.inizio - b.inizio);

  // 2. si tengono le più lunghe, senza sovrapposizioni con zone già prese
  const occupato = [];
  const accettate = [];
  for (const m of trovate) {
    if (occupato.some((o) => m.inizio < o.fine && m.fine > o.inizio)) continue;
    occupato.push(m);
    accettate.push(m);
  }
  accettate.sort((a, b) => a.inizio - b.inizio);

  // "mal di schiena" generico: si propongono sia la zona lombare sia quella dorsale
  const lombare = VOCI.findIndex((v) => v.etichetta === 'Zona lombare');
  const zone = [];
  for (const m of accettate) {
    zone.push(m);
    if (lombare >= 0 && m.voce !== lombare && SCHIENA_GENERICA.has(testo.slice(m.inizio, m.fine))) zone.push({ ...m, voce: lombare });
  }

  // 3. tipo, lato e strutture per ogni zona
  const visti = new Set();
  const out = [];
  for (const m of zone) {
    const voce = VOCI[m.voce];
    const [a, b] = limitiFrase(testo, m.inizio, m.fine, true);
    const [la, lb] = limitiFrase(testo, m.inizio, m.fine, false);
    // tipo: parola specifica nella stessa frase, fuori dalla frase che ha attivato la zona
    const fuori = (c) => c.fine <= m.inizio || c.inizio >= m.fine;
    const cand = [];
    for (const f of frasiTipo) for (const o of trova(testo, f.n)) if (o.inizio >= a && o.fine <= b && fuori(o)) cand.push({ ...o, tipo: f.tipo });
    const t = piuVicino(cand, m.inizio, m.fine);
    const tipo = t ? t.tipo : voce.tipo;
    // lato
    // (il lato può stare prima o dopo la parola, nello stesso segmento: fino a punto, virgola o "e")
    const strutture = struttureDi(voce, tipo);
    const pari = strutture.some((x) => x.includes('{side}')) || (tipo === 'lesione_nervo' && (voce.strutture || []).some((x) => x.startsWith('nerve:')));
    const lc = [];
    for (const f of frasiLato) {
      for (const o of trova(testo, f.n)) {
        if (o.inizio < la || o.fine > lb || !fuori(o)) continue;
        const tra = o.fine <= m.inizio ? testo.slice(o.fine, m.inizio) : testo.slice(m.fine, o.inizio);
        if (/ (e|ed|ma|poi) /.test(` ${tra} `)) continue; // un'altra zona, un altro segmento
        lc.push({ ...o, lato: f.lato });
      }
    }
    let lato = piuVicino(lc, m.inizio, m.fine)?.lato || null;
    if (!pari) lato = 'centrale'; // solo strutture mediane (vertebre, dischi...)
    else if (lato === 'centrale') lato = null;
    const id = `${m.voce}|${tipo}`;
    if (visti.has(id)) continue;
    visti.add(id);
    out.push({
      id,
      etichetta: voce.etichetta,
      tipo,
      strutture,
      lato,
      attenzione: !!voce.attenzione || TIPI_ATTENZIONE.has(tipo),
      parola: testo.slice(m.inizio, m.fine),
    });
  }
  return out;
}

/** Area della domanda "Area del corpo interessata" che corrisponde alle zone scelte (o null). */
export function areaDaZone(voci) {
  const regole = [
    [/cervical|atlas|axis|sternocleido|scalenus|splenius|occipit/i, 'Collo / Cervicale'],
    [/lumbar|sacrum|coccyx|quadratus lumborum|iliocostalis lumborum|spinale_[lls]|sciatic/i, 'Schiena (lombare)'],
    [/thoracic|rib\b|rhomboid|latissimus|trapezius|sternum|manubrium/i, 'Schiena (dorsale)'],
    [/scapula|clavicle|deltoid|supraspinatus|infraspinatus|glenoid|subscapularis/i, 'Spalle'],
    [/carpal|wrist|metacarpal|phalanx of .*finger|scaphoid|lunate|hamate|capitate|radius|ulna|hand|mediano|ulnare|radiale/i, 'Mani / Polsi'],
    [/humerus|biceps|triceps|brachi|elbow|anconeus/i, 'Braccia / Gomiti'],
    [/patella|meniscus|cruciate|collateral ligament|popliteus/i, 'Ginocchia'],
    [/talus|calcan|metatarsal|tarsal|navicular|cuboid|foot|toe|fibularis|achilles|plantar/i, 'Caviglie / Piedi'],
    [/femur|hip bone|gluteus|quadriceps|rectus femoris|vastus|adductor|hamstring|semitendinosus|semimembranosus|biceps femoris|tibia|fibula|gastrocnemius|soleus|psoas|piriformis/i, 'Gambe'],
  ];
  for (const v of voci || []) {
    const testo = (v.strutture || []).join(' ');
    for (const [re, area] of regole) if (re.test(testo)) return area;
  }
  return null;
}
