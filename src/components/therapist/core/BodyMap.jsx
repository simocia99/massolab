// Mappa del corpo del cliente: riquadro "Attenzione" + scheda con corpo 3D, voci e aggiornamento per seduta.
// Dati: entità BodyFinding (una riga per voce). Dati sanitari: restano nel database, nessun servizio esterno.
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, History, Plus, Search, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/api/client';
import { IS_DEMO } from '@/api/config';
import { formatDateIT, toISODate } from '@/lib/utils';
import { caricaMeta } from '@/lib/anatomy/dati';
import { TIPI } from '@/components/anatomy/palette';

const BodyViewer = lazy(() => import('@/components/anatomy/BodyViewer'));

export const STATI = [
  { value: 'migliora', label: 'Migliora', color: 'bg-green-100 text-green-700' },
  { value: 'stabile', label: 'Stabile', color: 'bg-gray-100 text-gray-600' },
  { value: 'peggiora', label: 'Peggiora', color: 'bg-danger-soft text-danger' },
  { value: 'risolto', label: 'Risolto', color: 'bg-blue-100 text-blue-700' },
];
const LATI = [
  { value: 'sx', label: 'Sinistro' },
  { value: 'dx', label: 'Destro' },
  { value: 'entrambi', label: 'Entrambi' },
  { value: 'centrale', label: 'Centrale' },
];
const TIPI_DOLORE = ['dolore_muscolare', 'dolore_articolare'];
const TIPI_ATTENZIONE = ['intervento', 'protesi', 'frattura', 'lesione_nervo'];
const dataEvento = (d) => (!d ? '' : /^\d{4}$/.test(String(d).trim()) ? String(d).trim() : /^\d{4}-\d{2}-\d{2}$/.test(d) ? formatDateIT(d, { month: 'long', year: 'numeric' }) : String(d));
const statoInfo = (v) => STATI.find((s) => s.value === v) || STATI[1];
const latoLabel = (v) => LATI.find((l) => l.value === v)?.label || '';
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const ESEMPI = [
  { tipo: 'dolore_muscolare', strutture: ['{side} erector spinae', '{side} quadratus lumborum'], lato: 'entrambi', etichetta: 'Mal di schiena (lombare)', intensita: 6, attenzione: false },
  { tipo: 'frattura', strutture: ['{side} radius'], lato: 'dx', etichetta: 'Frattura del radio', intensita: null, data_evento: '2021-05-01', attenzione: true },
  { tipo: 'protesi', strutture: ['{side} femur'], lato: 'sx', etichetta: 'Protesi d\'anca', intensita: null, data_evento: '2019-03-01', attenzione: true },
];

/** Carica le voci del cliente e offre le operazioni di modifica. */
export function useBodyFindings(email) {
  const [voci, setVoci] = useState([]);
  const [importate, setImportate] = useState(() => new Set()); // voci della Scheda salute già confermate o scartate
  const [caricato, setCaricato] = useState(false);
  const ricarica = useCallback(async () => {
    try {
      const righe = await db.entities.BodyFinding.filter({ client_email: email });
      righe.sort((a, b) => new Date(a.created_date) - new Date(b.created_date));
      setImportate(new Set(righe.map((r) => r.da_scheda).filter(Boolean)));
      setVoci(righe.filter((r) => !r.scartata));
    } catch {
      setVoci([]);
    } finally {
      setCaricato(true);
    }
  }, [email]);
  useEffect(() => {
    setCaricato(false);
    ricarica();
  }, [ricarica]);
  return { voci, importate, caricato, ricarica };
}

/** Voci scritte dal cliente nella Scheda salute (body_map) non ancora confermate né scartate. */
// SICUREZZA: body_map arriva da un modulo pubblico (anche scrivibile via API da chiunque): si
// accettano solo tipi/forme attese e testi corti, così dati manipolati non rompono la scheda.
const LATI_OK = ['sx', 'dx', 'entrambi', 'centrale'];
const testoCorto = (s, n) => (typeof s === 'string' ? s.slice(0, n) : '');
function pulisciVoce(v) {
  if (!v || typeof v !== 'object' || typeof v.id !== 'string' || !v.id || v.id.length > 64) return null;
  if (!TIPI[v.tipo]) return null;
  const int = Number(v.intensita);
  return {
    id: v.id,
    tipo: v.tipo,
    strutture: (Array.isArray(v.strutture) ? v.strutture : []).filter((s) => typeof s === 'string').map((s) => s.slice(0, 80)).slice(0, 60),
    lato: LATI_OK.includes(v.lato) ? v.lato : 'centrale',
    etichetta: testoCorto(v.etichetta, 120),
    testo_originale: testoCorto(v.testo_originale, 200) || null,
    intensita: v.intensita == null || !Number.isFinite(int) ? null : Math.min(10, Math.max(0, Math.round(int))),
    data_evento: testoCorto(v.data_evento, 30) || null,
    attenzione: v.attenzione === true,
  };
}

export function vociDaConfermare(schede, importate) {
  const out = [];
  for (const f of schede || []) {
    for (const raw of (Array.isArray(f.body_map) ? f.body_map : []).slice(0, 50)) {
      const v = pulisciVoce(raw);
      if (v && !importate.has(`${f.id}:${v.id}`)) out.push({ chiave: `${f.id}:${v.id}`, voce: v, scheda: f });
    }
  }
  return out;
}

/** Riquadro in cima alla scheda: interventi, protesi, fratture, lesioni dei nervi. */
export function AttenzioneBox({ voci, inAttesa = [] }) {
  const lista = voci.filter((v) => v.attenzione);
  const attesa = inAttesa.filter((x) => x.voce.attenzione);
  if (!lista.length && !attesa.length) return null;
  return (
    <div className="rounded-xl border border-ocra bg-ocra-soft p-4" role="region" aria-label="Attenzione">
      <p className="text-xs font-bold text-ocra-text uppercase tracking-wider mb-2 flex items-center gap-1">
        <AlertTriangle className="w-3.5 h-3.5" /> Attenzione
      </p>
      <ul className="space-y-1">
        {lista.map((v) => (
          <li key={v.id} className="text-sm text-gray-900">
            <span className="font-semibold">{v.etichetta || TIPI[v.tipo]?.etichetta}</span>
            <span className="text-gray-600">
              {' '}
              — {TIPI[v.tipo]?.etichetta}
              {v.lato && v.lato !== 'centrale' ? `, ${latoLabel(v.lato).toLowerCase()}` : ''}
              {v.data_evento ? `, ${dataEvento(v.data_evento)}` : ''}
            </span>
            {v.nota && <span className="block text-xs text-gray-600">{v.nota}</span>}
          </li>
        ))}
        {attesa.map(({ chiave, voce: v }) => (
          <li key={chiave} className="text-sm text-gray-900">
            <span className="font-semibold">{v.etichetta}</span>
            <span className="text-gray-600"> — {TIPI[v.tipo]?.etichetta}{v.lato && v.lato !== 'centrale' ? `, ${latoLabel(v.lato).toLowerCase()}` : ''}{v.data_evento ? `, ${dataEvento(v.data_evento)}` : ''}</span>
            <span className="ml-1 text-xs font-semibold text-ocra-text">(segnalato dal cliente, da confermare)</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CercaStruttura({ meta, onScegli }) {
  const [q, setQ] = useState('');
  const elenco = useMemo(() => {
    if (!meta) return [];
    const parti = new Map();
    for (const p of meta.parti.values()) if (!parti.has(p.k)) parti.set(p.k, { k: p.k, nome: meta.nomeParte(p.k, 'c'), tipo: p.strato === 'ossa' ? 'osso' : 'muscolo' });
    for (const n of meta.nervi) parti.set(n.id, { k: n.id, nome: n.nome, tipo: 'nervo' });
    return [...parti.values()].map((x) => ({ ...x, n: norm(x.nome) }));
  }, [meta]);
  const risultati = useMemo(() => {
    const parole = norm(q).split(/\s+/).filter(Boolean);
    if (!parole.length) return [];
    return elenco.filter((x) => parole.every((p) => x.n.includes(p))).slice(0, 8);
  }, [q, elenco]);
  return (
    <div>
      <div className="relative">
        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cerca un osso, muscolo o nervo (es. trapezio)"
          aria-label="Cerca una struttura"
          className="w-full border border-gray-200 rounded-xl pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-red-400"
        />
      </div>
      {risultati.length > 0 && (
        <ul className="mt-1 border border-gray-200 rounded-xl divide-y divide-gray-100 bg-white">
          {risultati.map((r) => (
            <li key={r.k}>
              <button type="button" className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 flex justify-between gap-2" onClick={() => { onScegli(r); setQ(''); }}>
                <span>{r.nome}</span>
                <span className="text-xs text-gray-500">{r.tipo}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const vuota = { tipo: 'dolore_muscolare', strutture: [], lato: 'entrambi', etichetta: '', intensita: 5, data_evento: '', nota: '', attenzione: false };

function iniziali(v) {
  if (!v) return vuota;
  const isoOk = /^\d{4}-\d{2}-\d{2}$/.test(v.data_evento || '');
  return {
    ...vuota,
    tipo: v.tipo, strutture: v.strutture || [], lato: v.lato || 'entrambi', etichetta: v.etichetta || '',
    intensita: v.intensita ?? 5, attenzione: !!v.attenzione,
    data_evento: isoOk ? v.data_evento : '',
    nota: !isoOk && v.data_evento ? `Quando: ${v.data_evento}` : '',
  };
}

function ModuloVoce({ client, meta, scelta, iniziale, daScheda, onSalvata, onAnnulla }) {
  const [f, setF] = useState(() => iniziali(iniziale));
  const [salvo, setSalvo] = useState(false);
  const nomiStrutture = (f.strutture || []).map((s) => (meta?.nerviPerId.has(s) ? meta.nerviPerId.get(s).nome : meta?.nomeParte(s, 'c') || s));

  // Struttura toccata sul corpo 3D
  useEffect(() => {
    if (!scelta) return;
    setF((p) => {
      if (p.strutture.includes(scelta.chiave)) return p;
      const lato = scelta.lato === 'sx' || scelta.lato === 'dx' ? (p.strutture.length === 0 ? scelta.lato : p.lato) : p.lato;
      return { ...p, strutture: [...p.strutture, scelta.chiave], lato };
    });
  }, [scelta]);

  const aggiungi = (r) => setF((p) => (p.strutture.includes(r.k) ? p : { ...p, strutture: [...p.strutture, r.k] }));
  const imposta = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const cambiaTipo = (tipo) => setF((p) => ({ ...p, tipo, attenzione: TIPI_ATTENZIONE.includes(tipo) }));

  const salva = async () => {
    if (!f.strutture.length && !f.etichetta.trim()) return toast.error('Scegli almeno una struttura o scrivi un nome');
    setSalvo(true);
    try {
      const dolore = TIPI_DOLORE.includes(f.tipo);
      const oggi = toISODate();
      await db.entities.BodyFinding.create({
        client_email: client.email,
        tipo: f.tipo,
        strutture: f.strutture,
        lato: f.lato,
        etichetta: f.etichetta.trim() || nomiStrutture[0] || TIPI[f.tipo]?.etichetta,
        intensita: dolore ? Number(f.intensita) : null,
        data_evento: f.data_evento || null,
        nota: f.nota.trim() || null,
        fonte: daScheda ? 'paziente' : 'terapista',
        ...(daScheda ? { da_scheda: daScheda } : {}),
        attenzione: !!f.attenzione,
        stato: 'stabile',
        storico: [{ data: oggi, intensita: dolore ? Number(f.intensita) : null, stato: 'stabile', nota: f.nota.trim() || 'Voce aggiunta' }],
      });
      toast.success('Voce aggiunta');
      onSalvata();
    } catch (e) {
      toast.error(e.message || 'Salvataggio non riuscito');
    } finally {
      setSalvo(false);
    }
  };

  return (
    <div className="rounded-xl border border-gray-200 p-4 space-y-3 bg-white">
      <p className="text-sm font-bold text-gray-900">{daScheda ? 'Correggi e conferma' : 'Nuova voce'}</p>
      <div>
        <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Tipo</label>
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(TIPI).map(([k, t]) => (
            <button key={k} type="button" onClick={() => cambiaTipo(k)} aria-pressed={f.tipo === k}
              className={`text-xs font-semibold px-3 py-1.5 rounded-full border-2 ${f.tipo === k ? 'text-white' : 'bg-white text-gray-600 border-gray-200'}`}
              style={f.tipo === k ? { background: t.colore, borderColor: t.colore } : undefined}>
              {t.etichetta}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Strutture</label>
        <p className="text-xs text-gray-500 mb-1.5">Tocca una struttura sul corpo qui sopra, oppure cercala.</p>
        <div className="flex flex-wrap gap-1.5 mb-2">
          {f.strutture.map((s, i) => (
            <span key={s} className="inline-flex items-center gap-1 text-xs bg-gray-100 text-gray-800 rounded-full pl-2.5 pr-1 py-1">
              {nomiStrutture[i]}
              <button type="button" aria-label={`Togli ${nomiStrutture[i]}`} onClick={() => imposta('strutture', f.strutture.filter((x) => x !== s))} className="p-0.5 rounded-full hover:bg-gray-200">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
        <CercaStruttura meta={meta} onScegli={aggiungi} />
      </div>

      <div>
        <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Lato</label>
        <div className="flex flex-wrap gap-1.5">
          {LATI.map((l) => (
            <button key={l.value} type="button" onClick={() => imposta('lato', l.value)} aria-pressed={f.lato === l.value}
              className={`text-xs font-semibold px-3 py-1.5 rounded-full border ${f.lato === l.value ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-600 border-gray-200'}`}>
              {l.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="bf-etichetta" className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Nome (facoltativo)</label>
          <input id="bf-etichetta" value={f.etichetta} onChange={(e) => imposta('etichetta', e.target.value)} placeholder="es. Cervicale, frattura del polso"
            className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-red-400" />
        </div>
        <div>
          <label htmlFor="bf-data" className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Data dell'evento (facoltativa)</label>
          <input id="bf-data" type="date" value={f.data_evento} onChange={(e) => imposta('data_evento', e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-red-400" />
        </div>
      </div>

      {TIPI_DOLORE.includes(f.tipo) && (
        <div>
          <label htmlFor="bf-int" className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Intensità: {f.intensita}/10</label>
          <input id="bf-int" type="range" min="0" max="10" value={f.intensita} onChange={(e) => imposta('intensita', e.target.value)} className="w-full" />
        </div>
      )}

      <div>
        <label htmlFor="bf-nota" className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Nota</label>
        <textarea id="bf-nota" rows={2} value={f.nota} onChange={(e) => imposta('nota', e.target.value)}
          className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-red-400 resize-none" />
      </div>

      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input type="checkbox" checked={f.attenzione} onChange={(e) => imposta('attenzione', e.target.checked)} />
        Mostra nel riquadro «Attenzione»
      </label>

      <div className="flex gap-2">
        <button type="button" onClick={salva} disabled={salvo} className="flex-1 bg-gray-900 hover:bg-gray-800 text-white rounded-xl py-2.5 text-sm font-bold disabled:opacity-50">
          {salvo ? 'Salvataggio...' : 'Salva voce'}
        </button>
        <button type="button" onClick={onAnnulla} className="px-4 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600">Annulla</button>
      </div>
    </div>
  );
}

function RigaVoce({ v, onCambiata, onElimina }) {
  const dolore = TIPI_DOLORE.includes(v.tipo);
  const [aggiorna, setAggiorna] = useState(false);
  const [storico, setStorico] = useState(false);
  const [int, setInt] = useState(v.intensita ?? 5);
  const [stato, setStato] = useState(v.stato || 'stabile');
  const [nota, setNota] = useState('');
  const [salvo, setSalvo] = useState(false);
  const info = statoInfo(v.stato);
  const cron = [...(v.storico || [])].reverse();

  const salva = async () => {
    setSalvo(true);
    try {
      const riga = { data: toISODate(), intensita: dolore ? Number(int) : null, stato, nota: nota.trim() || null };
      await db.entities.BodyFinding.update(v.id, {
        stato,
        intensita: dolore ? Number(int) : v.intensita ?? null,
        storico: [...(v.storico || []), riga],
      });
      toast.success('Seduta registrata');
      setAggiorna(false);
      setNota('');
      onCambiata();
    } catch (e) {
      toast.error(e.message || 'Aggiornamento non riuscito');
    } finally {
      setSalvo(false);
    }
  };

  return (
    <li className="rounded-xl border border-gray-200 bg-white p-3">
      <div className="flex items-start gap-2">
        <span className="w-2.5 h-2.5 rounded-full mt-1.5 flex-shrink-0" style={{ background: TIPI[v.tipo]?.colore }} aria-hidden="true" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900">{v.etichetta}</p>
          <p className="text-xs text-gray-500">
            {TIPI[v.tipo]?.etichetta}
            {v.lato && v.lato !== 'centrale' ? ` · ${latoLabel(v.lato).toLowerCase()}` : ''}
            {dolore && v.intensita != null ? ` · intensità ${v.intensita}/10` : ''}
            {v.data_evento ? ` · ${dataEvento(v.data_evento)}` : ''}
            {v.fonte === 'paziente' ? ' · segnalata dal cliente' : ''}
          </p>
          {v.nota && <p className="text-xs text-gray-600 mt-0.5">{v.nota}</p>}
        </div>
        <span className={`text-xs font-semibold px-2 py-1 rounded-full flex-shrink-0 ${info.color}`}>{info.label}</span>
      </div>

      <div className="flex gap-3 mt-2 text-xs font-semibold">
        <button type="button" onClick={() => setAggiorna((o) => !o)} className="text-red-700">Aggiorna seduta</button>
        {cron.length > 0 && (
          <button type="button" onClick={() => setStorico((o) => !o)} className="text-gray-600 inline-flex items-center gap-1">
            <History className="w-3 h-3" /> Cronologia ({cron.length})
          </button>
        )}
        <button type="button" onClick={onElimina} className="text-gray-500 ml-auto inline-flex items-center gap-1" aria-label={`Elimina ${v.etichetta}`}>
          <Trash2 className="w-3 h-3" /> Elimina
        </button>
      </div>

      {aggiorna && (
        <div className="mt-3 space-y-2 border-t border-gray-100 pt-3">
          {dolore && (
            <div>
              <label htmlFor={`int-${v.id}`} className="block text-xs font-bold text-gray-500 mb-1">Intensità oggi: {int}/10</label>
              <input id={`int-${v.id}`} type="range" min="0" max="10" value={int} onChange={(e) => setInt(e.target.value)} className="w-full" />
            </div>
          )}
          <div className="flex flex-wrap gap-1.5">
            {STATI.map((s) => (
              <button key={s.value} type="button" onClick={() => setStato(s.value)} aria-pressed={stato === s.value}
                className={`text-xs font-semibold px-3 py-1.5 rounded-full border-2 ${stato === s.value ? 'border-gray-900 ' + s.color : 'border-transparent ' + s.color + ' opacity-60'}`}>
                {s.label}
              </button>
            ))}
          </div>
          <input value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Nota della seduta (facoltativa)" aria-label="Nota della seduta"
            className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-red-400" />
          <button type="button" onClick={salva} disabled={salvo} className="w-full bg-gray-900 text-white rounded-xl py-2 text-sm font-bold disabled:opacity-50">
            {salvo ? 'Salvataggio...' : 'Registra'}
          </button>
        </div>
      )}

      {storico && (
        <ul className="mt-3 border-t border-gray-100 pt-2 space-y-1">
          {cron.map((r, i) => (
            <li key={i} className="text-xs text-gray-600 flex gap-2">
              <span className="font-semibold text-gray-800 w-20 flex-shrink-0">{formatDateIT(r.data, { day: 'numeric', month: 'short', year: '2-digit' })}</span>
              <span>
                {statoInfo(r.stato).label}
                {r.intensita != null ? ` · ${r.intensita}/10` : ''}
                {r.nota ? ` — ${r.nota}` : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

/** Sezione "Mappa del corpo" (richiudibile: il modello 3D si scarica solo quando la si apre). */
export default function BodyMap({ client, voci, caricato, ricarica, inAttesa = [] }) {
  const [aperta, setAperta] = useState(false);
  const [meta, setMeta] = useState(null);
  const [nuova, setNuova] = useState(false);
  const [scelta, setScelta] = useState(null);
  const [correggi, setCorreggi] = useState(null); // voce della scheda in correzione

  useEffect(() => {
    if (aperta && !meta) caricaMeta().then(setMeta).catch(() => {});
  }, [aperta, meta]);

  const evidenziate = useMemo(
    () => voci.filter((v) => v.stato !== 'risolto').map((v) => ({ id: v.id, tipo: v.tipo, strutture: v.strutture || [], lato: v.lato, etichetta: v.etichetta, intensita: v.intensita })),
    [voci]
  );

  const elimina = async (v) => {
    if (!window.confirm(`Eliminare «${v.etichetta}»? L'operazione non si può annullare.`)) return;
    try {
      await db.entities.BodyFinding.delete(v.id);
      ricarica();
    } catch (e) {
      toast.error(e.message || 'Eliminazione non riuscita');
    }
  };

  const conferma = async ({ chiave, voce: v }, scarta = false) => {
    try {
      const dolore = TIPI_DOLORE.includes(v.tipo);
      await db.entities.BodyFinding.create({
        client_email: client.email, da_scheda: chiave,
        ...(scarta
          ? { scartata: true, tipo: v.tipo, etichetta: v.etichetta, strutture: [], stato: 'stabile' }
          : {
              tipo: v.tipo, strutture: v.strutture || [], lato: v.lato, etichetta: v.etichetta,
              testo_originale: v.testo_originale || null, intensita: dolore ? v.intensita ?? null : null,
              data_evento: v.data_evento || null, fonte: 'paziente', attenzione: !!v.attenzione, stato: 'stabile',
              storico: [{ data: toISODate(), intensita: dolore ? v.intensita ?? null : null, stato: 'stabile', nota: 'Dalla Scheda salute del cliente' }],
            }),
      });
      toast.success(scarta ? 'Voce scartata' : 'Voce confermata');
      ricarica();
    } catch (e) {
      toast.error(e.message || 'Non riuscito');
    }
  };

  const caricaEsempio = async () => {
    try {
      for (const e of ESEMPI) {
        await db.entities.BodyFinding.create({
          ...e, client_email: client.email, fonte: 'terapista', stato: 'stabile',
          storico: [{ data: toISODate(), intensita: e.intensita, stato: 'stabile', nota: 'Esempio demo' }],
        });
      }
      ricarica();
    } catch (e) {
      toast.error(e.message || 'Non riuscito');
    }
  };

  return (
    <div>
      <button type="button" className="flex items-center justify-between w-full mb-3" onClick={() => setAperta((o) => !o)} aria-expanded={aperta}>
        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Mappa del corpo ({voci.length})</span>
        {aperta ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
      </button>

      {aperta && (
        <div className="space-y-3">
          <Suspense fallback={<p className="text-sm text-gray-500 py-6 text-center">Carico il corpo 3D…</p>}>
            <BodyViewer voci={evidenziate} strati={['ossa']} onSelect={(info) => setScelta(info && info.tipo !== 'pelle' ? info : null)} />
          </Suspense>

          {inAttesa.length > 0 && !correggi && (
            <div className="rounded-xl border border-ocra bg-ocra-soft p-3" role="region" aria-label="Da confermare">
              <p className="text-xs font-bold text-ocra-text uppercase tracking-wider mb-2">Da confermare ({inAttesa.length}) — segnalate dal cliente</p>
              <ul className="space-y-2">
                {inAttesa.map((x) => (
                  <li key={x.chiave} className="rounded-lg bg-white p-2.5">
                    <p className="text-sm font-semibold text-gray-900">{x.voce.etichetta}</p>
                    <p className="text-xs text-gray-500">
                      {TIPI[x.voce.tipo]?.etichetta}
                      {x.voce.lato && x.voce.lato !== 'centrale' ? ` · ${latoLabel(x.voce.lato).toLowerCase()}` : ''}
                      {x.voce.intensita != null && TIPI_DOLORE.includes(x.voce.tipo) ? ` · intensità ${x.voce.intensita}/10` : ''}
                      {x.voce.data_evento ? ` · ${dataEvento(x.voce.data_evento)}` : ''}
                    </p>
                    <div className="flex gap-3 mt-1.5 text-xs font-semibold">
                      <button type="button" onClick={() => conferma(x)} className="text-green-700 min-h-[44px]">Conferma</button>
                      <button type="button" onClick={() => setCorreggi(x)} className="text-red-700 min-h-[44px]">Correggi</button>
                      <button type="button" onClick={() => conferma(x, true)} className="text-gray-500 ml-auto min-h-[44px]">Scarta</button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {correggi && (
            <ModuloVoce client={client} meta={meta} scelta={scelta} iniziale={correggi.voce} daScheda={correggi.chiave}
              onAnnulla={() => setCorreggi(null)} onSalvata={() => { setCorreggi(null); ricarica(); }} />
          )}

          {!nuova && !correggi && (
            <button type="button" onClick={() => setNuova(true)} className="w-full flex items-center justify-center gap-2 border border-gray-300 rounded-xl py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">
              <Plus className="w-4 h-4" /> Aggiungi voce
            </button>
          )}
          {nuova && (
            <ModuloVoce client={client} meta={meta} scelta={scelta} onAnnulla={() => setNuova(false)} onSalvata={() => { setNuova(false); ricarica(); }} />
          )}

          {caricato && voci.length === 0 && (
            <div className="text-center py-3">
              <p className="text-sm text-gray-500">Nessuna voce sul corpo di questo cliente.</p>
              {IS_DEMO && <button type="button" onClick={caricaEsempio} className="mt-2 text-xs font-semibold text-red-700 underline">Carica un esempio (demo)</button>}
            </div>
          )}
          <ul className="space-y-2">
            {voci.map((v) => (
              <RigaVoce key={`${v.id}-${(v.storico || []).length}`} v={v} onCambiata={ricarica} onElimina={() => elimina(v)} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
