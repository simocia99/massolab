// Dati anatomici (nessuna dipendenza da three.js): caricamento da public/anatomy/,
// nomi italiani, mappa nervo <-> muscoli ricavata dall'innervazione, risoluzione delle voci.
// Convenzioni: coordinate in metri, Y in alto, x>0 = lato SINISTRO, z>0 = davanti.
// Id di una parte: "<chiave inglese con {side}>|<sx|dx|c>"  (c = centrale / senza lato)
// Id di un nervo (istanza): "<id nervo>|<sx|dx|c>"

const BASE = `${import.meta.env.BASE_URL || '/'}anatomy/`;

export const STRATI = {
  ossa: { etichetta: 'Ossa', file: 'ossa' },
  muscoli: { etichetta: 'Muscoli', file: 'muscoli' },
  nervi: { etichetta: 'Nervi', file: null },
  pelle: { etichetta: 'Pelle', file: 'pelle' },
};

const cache = {};
const una = (chiave, fn) => (cache[chiave] ||= fn().catch((e) => { delete cache[chiave]; throw e; }));

const json = async (nome) => {
  const r = await fetch(`${BASE}${nome}`);
  if (!r.ok) throw new Error(`Dati anatomici non disponibili (${nome})`);
  return r.json();
};

async function gunzip(buffer) {
  // Some servers (the Vite dev server, some CDNs) send .gz with Content-Encoding: gzip,
  // so the browser has already unpacked it: decompress only if the gzip header is still there.
  const testa = new Uint8Array(buffer, 0, 2);
  if (testa[0] !== 0x1f || testa[1] !== 0x8b) return buffer;
  if (typeof DecompressionStream !== 'undefined') {
    const flusso = new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(flusso).arrayBuffer();
  }
  const { gunzipSync } = await import('fflate'); // Safari < 16.4
  const u = gunzipSync(new Uint8Array(buffer));
  return u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength);
}

/** Carica indice parti + binario di uno strato (ossa | muscoli | pelle). */
export const caricaStrato = (strato, leggero = false) =>
  una(`strato:${strato}:${leggero ? 'l' : 'p'}`, async () => {
    const file = STRATI[strato].file + (leggero && strato !== 'pelle' ? '-leggero' : '');
    const [meta, gz] = await Promise.all([
      json(`${file}.json`),
      fetch(`${BASE}${file}.bin.gz`).then((r) => {
        if (!r.ok) throw new Error('Modello 3D non disponibile');
        return r.arrayBuffer();
      }),
    ]);
    const buffer = await gunzip(gz);
    return { strato, parti: meta.parti.map((p) => ({ ...p, id: `${p.k}|${p.l}`, strato })), buffer };
  });

/** Indici leggeri (solo JSON, pochi kB): servono a risolvere le voci prima di scaricare i modelli. */
const caricaIndici = () =>
  una('indici', async () => {
    const [ossa, muscoli] = await Promise.all([json('ossa.json'), json('muscoli.json')]);
    const parti = new Map();
    for (const [strato, d] of [['ossa', ossa], ['muscoli', muscoli]]) {
      for (const p of d.parti) parti.set(`${p.k}|${p.l}`, { id: `${p.k}|${p.l}`, k: p.k, l: p.l, strato });
    }
    return parti;
  });

export const caricaMeta = () =>
  una('meta', async () => {
    const [nomi, muscoliInfo, nerviDati, parti] = await Promise.all([
      json('nomi-it.json'),
      json('muscoli-info.json'),
      json('nervi.json'),
      caricaIndici(),
    ]);
    return costruisciMeta({ nomi, muscoliInfo, nervi: nerviDati.nervi, parti });
  });

const sideWord = (l) => (l === 'sx' ? 'Left' : l === 'dx' ? 'Right' : '');

function costruisciMeta({ nomi, muscoliInfo, nervi, parti }) {
  const nerviPerId = new Map(nervi.map((n) => [n.id, n]));
  // Istanze dei nervi (uno per lato, o uno solo se mediano)
  const istanze = new Map(); // id istanza -> { id, nervo, l }
  for (const n of nervi) {
    const lati = n.lato === 'pari' ? ['sx', 'dx'] : n.lato === 'destro' ? ['dx'] : n.lato === 'sinistro' ? ['sx'] : ['c'];
    for (const l of lati) istanze.set(`${n.id}|${l}`, { id: `${n.id}|${l}`, nervo: n, l });
  }
  // Indice per chiave (minuscola) delle parti muscolari, per le chiavi senza {side}
  const muscoliPerChiave = new Map();
  for (const p of parti.values()) {
    if (p.strato !== 'muscoli') continue;
    const k = p.k.toLowerCase();
    if (!muscoliPerChiave.has(k)) muscoliPerChiave.set(k, []);
    muscoliPerChiave.get(k).push(p.id);
  }

  const nervoMuscoli = new Map(); // id istanza nervo -> Set(id parte muscolo)
  const muscoloNervi = new Map(); // id parte muscolo -> Set(id istanza nervo)
  const lega = (nerv, muscolo) => {
    if (!nervoMuscoli.has(nerv)) nervoMuscoli.set(nerv, new Set());
    nervoMuscoli.get(nerv).add(muscolo);
    if (!muscoloNervi.has(muscolo)) muscoloNervi.set(muscolo, new Set());
    muscoloNervi.get(muscolo).add(nerv);
  };
  for (const ist of istanze.values()) {
    for (const chiave of ist.nervo.innervati) {
      if (chiave.includes('{side}')) {
        const lati = ist.l === 'c' ? ['sx', 'dx'] : [ist.l];
        for (const l of lati) {
          const id = `${chiave}|${l}`;
          if (parti.has(id)) lega(ist.id, id);
        }
      } else {
        for (const id of muscoliPerChiave.get(chiave.toLowerCase()) || []) lega(ist.id, id);
      }
    }
  }

  const meta = {
    nomi,
    muscoliInfo,
    nervi,
    nerviPerId,
    istanze,
    parti,
    nervoMuscoli,
    muscoloNervi,
    /** Nome italiano di una parte (osso o muscolo) */
    nomeParte(chiave, l) {
      const v = nomi[chiave];
      if (!v) return chiave.replace('{side}', sideWord(l)).trim();
      const [it, genere] = v;
      const parola = genere === 'f' ? (l === 'dx' ? 'destra' : 'sinistra') : l === 'dx' ? 'destro' : 'sinistro';
      let s = it;
      if (l === 'sx' || l === 'dx') s = it.includes('{lato}') ? it.replace('{lato}', parola) : `${it} (${l})`;
      return s.replace(/\s*\{lato\}/g, '').replace(/\s+/g, ' ').trim();
    },
    nomeNervo(idIstanza) {
      const ist = istanze.get(idIstanza);
      if (!ist) return idIstanza;
      return ist.l === 'c' ? ist.nervo.nome : `${ist.nervo.nome} (${ist.l})`;
    },
    /** Nervo + antenati fino alla radice (stesso lato), come lista di id istanza */
    catenaNervo(idIstanza) {
      const catena = [];
      let ist = istanze.get(idIstanza);
      while (ist) {
        catena.push(ist.id);
        const p = ist.nervo.padre && nerviPerId.get(ist.nervo.padre);
        if (!p) break;
        const l = p.lato === 'pari' ? ist.l : p.lato === 'destro' ? 'dx' : p.lato === 'sinistro' ? 'sx' : 'c';
        ist = istanze.get(`${p.id}|${l}`);
      }
      return catena;
    },
  };
  return meta;
}

/** Lati da usare per una voce, data la chiave */
const latiDi = (lato) => (lato === 'sx' ? ['sx'] : lato === 'dx' ? ['dx'] : ['sx', 'dx']);

/**
 * Trasforma le voci (dolori, fratture...) in "evidenze": per ogni parte da illuminare
 * { tipo, intensita, tenue }. `tenue` = muscoli innervati da un nervo segnato (tinta più leggera).
 * Le strutture di una voce sono chiavi inglesi (con {side}), id di parti ("chiave|sx") o id di nervi.
 */
export function calcolaEvidenze(voci, meta) {
  const parti = new Map(); // id parte -> evidenza
  const nervi = new Map(); // id istanza nervo -> evidenza
  const metti = (mappa, id, ev) => {
    const att = mappa.get(id);
    if (!att || (att.tenue && !ev.tenue) || (!ev.tenue && (ev.intensita ?? 0) > (att.intensita ?? 0))) mappa.set(id, ev);
  };
  for (const voce of voci || []) {
    const base = { tipo: voce.tipo, intensita: voce.intensita ?? null, voce: voce.id };
    for (const s of voce.strutture || []) {
      if (meta.nerviPerId.has(s) || meta.istanze.has(s)) {
        const idIst = meta.istanze.has(s)
          ? [s]
          : (() => {
              const n = meta.nerviPerId.get(s);
              const lati = n.lato === 'pari' ? latiDi(voce.lato) : [n.lato === 'destro' ? 'dx' : n.lato === 'sinistro' ? 'sx' : 'c'];
              return lati.map((l) => `${s}|${l}`);
            })();
        for (const id of idIst) {
          if (!meta.istanze.has(id)) continue;
          metti(nervi, id, base);
          for (const m of meta.nervoMuscoli.get(id) || []) metti(parti, m, { ...base, tenue: true });
        }
        continue;
      }
      const ids = s.includes('|') ? [s] : s.includes('{side}') ? latiDi(voce.lato).map((l) => `${s}|${l}`) : [`${s}|c`];
      for (const id of ids) if (meta.parti.has(id)) metti(parti, id, base);
    }
  }
  return { parti, nervi };
}

/** Strati necessari per mostrare le evidenze */
export function stratiNecessari(evid, meta) {
  const s = new Set();
  for (const id of evid.parti.keys()) s.add(meta.parti.get(id).strato);
  if (evid.nervi.size) s.add('nervi');
  return s;
}

/** Elenco testuale delle strutture (fallback senza WebGL e accessibilità) */
export function elencoTestuale(voci, meta) {
  return (voci || []).map((v) => {
    const nomi = [];
    for (const s of v.strutture || []) {
      if (meta.nerviPerId.has(s)) nomi.push(meta.nerviPerId.get(s).nome);
      else if (s.includes('|')) nomi.push(meta.nomeParte(s.split('|')[0], s.split('|')[1]));
      else if (s.includes('{side}')) nomi.push(...latiDi(v.lato).map((l) => meta.nomeParte(s, l)));
      else nomi.push(meta.nomeParte(s, 'c'));
    }
    return { voce: v, strutture: [...new Set(nomi)] };
  });
}
