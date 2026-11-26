// Campo "Dolori, interventi e lesioni" della Scheda salute: mentre il paziente scrive compaiono
// le zone suggerite (chip); solo quelle scelte vanno sul corpo. Può anche toccare il corpo 3D.
// Tutto avviene nel browser (nessun servizio esterno). Le zone scelte sono `value` (-> body_map).
import { lazy, Suspense, useDeferredValue, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { UI } from '@/data/anatomy/lessico';
import { suggerisci } from '@/lib/anatomy/suggerimenti';
import { TIPI } from './palette';

const BodyViewer = lazy(() => import('./BodyViewer'));

const LATI_SCELTA = [
  ['sx', 'Sinistro'],
  ['dx', 'Destro'],
  ['entrambi', 'Entrambi'],
];
const TIPI_TOCCO = ['dolore_muscolare', 'dolore_articolare', 'frattura', 'intervento', 'protesi', 'lesione_nervo'];
const DOLORI = ['dolore_muscolare', 'dolore_articolare'];
const EVENTI = ['frattura', 'intervento', 'protesi'];
const MAX_VOCI = 40; // limite ragionevole di zone per scheda
const nuovoId = () => `v${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const nomeTipo = (t) => UI.tipi[t] || TIPI[t]?.etichetta || t;
const campo = 'w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-red-400 resize-none';

function Punto({ tipo }) {
  return <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: TIPI[tipo]?.colore }} aria-hidden="true" />;
}

export default function ZoneCorpo({ testo, onTesto, altriTesti = '', value, onChange, intensitaBase = 5 }) {
  const diff = useDeferredValue(`${testo}. ${altriTesti}`);
  const [chiede, setChiede] = useState(null); // id della chip che aspetta il lato
  const [toccata, setToccata] = useState(null); // struttura toccata sul corpo

  const suggerite = useMemo(() => suggerisci(diff), [diff]);
  const scelteSugg = useMemo(() => new Set(value.map((v) => v.sugg).filter(Boolean)), [value]);
  const daMostrare = suggerite.filter((s) => !scelteSugg.has(s.id));

  const aggiungi = (s, lato) =>
    value.length < MAX_VOCI && onChange([
      ...value,
      {
        id: nuovoId(),
        sugg: s.id,
        tipo: s.tipo,
        strutture: s.strutture,
        lato,
        etichetta: s.etichetta,
        testo_originale: s.parola,
        intensita: DOLORI.includes(s.tipo) ? intensitaBase : null,
        data_evento: null,
        fonte: 'paziente',
        attenzione: s.attenzione,
      },
    ]);
  const tocca = (s) => {
    if (s.lato) aggiungi(s, s.lato);
    else setChiede(chiede === s.id ? null : s.id);
  };
  const modifica = (id, patch) => onChange(value.map((v) => (v.id === id ? { ...v, ...patch } : v)));
  const togli = (id) => onChange(value.filter((v) => v.id !== id));

  const daCorpo = (tipo) => {
    if (!toccata || value.length >= MAX_VOCI) return;
    const lato = toccata.lato === 'sx' || toccata.lato === 'dx' ? toccata.lato : 'centrale';
    onChange([
      ...value,
      {
        id: nuovoId(), sugg: null, tipo, strutture: [toccata.chiave], lato, etichetta: toccata.nome,
        testo_originale: null, intensita: DOLORI.includes(tipo) ? intensitaBase : null, data_evento: null,
        fonte: 'paziente', attenzione: ['frattura', 'intervento', 'protesi', 'lesione_nervo'].includes(tipo),
      },
    ]);
    setToccata(null);
  };

  const voci = useMemo(() => value.map((v) => ({ id: v.id, tipo: v.tipo, strutture: v.strutture, lato: v.lato, etichetta: v.etichetta, intensita: v.intensita })), [value]);

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor="body_text" className="block text-sm font-semibold text-gray-700 mb-1">{UI.campoTitolo}</label>
        <p className="text-xs text-gray-500 mb-1.5">{UI.campoAiuto}</p>
        <textarea id="body_text" rows={3} maxLength={1500} value={testo} onChange={(e) => onTesto(e.target.value)} placeholder={UI.campoPlaceholder} className={campo} />
      </div>

      {daMostrare.length > 0 ? (
        <div role="group" aria-label={UI.suggerimentiTitolo}>
          <p className="text-sm font-semibold text-gray-700">{UI.suggerimentiTitolo}</p>
          <p className="text-xs text-gray-500 mb-2">{UI.suggerimentiAiuto}</p>
          <div className="flex flex-wrap gap-2">
            {daMostrare.map((s) => (
              <div key={s.id} className="max-w-full">
                <button type="button" onClick={() => tocca(s)} aria-expanded={chiede === s.id}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-full border-2 border-gray-200 bg-white text-sm text-gray-800 hover:border-gray-400">
                  <Punto tipo={s.tipo} />
                  <span className="text-left">
                    {s.etichetta}
                    <span className="text-gray-500"> · {nomeTipo(s.tipo)}{s.lato && s.lato !== 'centrale' ? ` · ${UI.lato[s.lato]}` : ''}</span>
                  </span>
                </button>
                {chiede === s.id && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5" role="group" aria-label={UI.latoDomanda}>
                    <span className="text-xs text-gray-600">{UI.latoDomanda}</span>
                    {LATI_SCELTA.map(([l, nome]) => (
                      <button key={l} type="button" onClick={() => { aggiungi(s, l); setChiede(null); }}
                        className="min-h-[44px] px-4 rounded-full bg-gray-900 text-white text-xs font-semibold">{nome}</button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        testo.trim().length > 3 && value.length === 0 && <p className="text-xs text-gray-500">{UI.nessunSuggerimento}</p>
      )}
      <p className="text-xs text-gray-500">{UI.suggerimentoNota}</p>

      <div>
        <p className="text-sm font-semibold text-gray-700 mb-1">{UI.zoneScelte}</p>
        {value.length === 0 && <p className="text-xs text-gray-500">{UI.nessunaZona}</p>}
        <ul className="space-y-2">
          {value.map((v) => (
            <li key={v.id} className="rounded-2xl border border-gray-200 bg-white p-3">
              <div className="flex items-start gap-2">
                <span className="mt-1.5"><Punto tipo={v.tipo} /></span>
                <p className="flex-1 text-sm text-gray-900">
                  <span className="font-semibold">{v.etichetta}</span>
                  <span className="text-gray-500"> · {nomeTipo(v.tipo)}{v.lato && v.lato !== 'centrale' ? ` · ${UI.lato[v.lato]}` : ''}</span>
                </p>
                <button type="button" onClick={() => togli(v.id)} aria-label={`${UI.rimuovi} ${v.etichetta}`} className="min-w-[44px] min-h-[44px] -m-2 flex items-center justify-center text-gray-500">
                  <X className="w-4 h-4" />
                </button>
              </div>
              {DOLORI.includes(v.tipo) && (
                <div className="mt-2">
                  <label htmlFor={`int-${v.id}`} className="block text-xs text-gray-600 mb-1">{UI.intensitaDomanda} <strong>{v.intensita ?? 0}/10</strong></label>
                  <input id={`int-${v.id}`} type="range" min={0} max={10} value={v.intensita ?? 0} onChange={(e) => modifica(v.id, { intensita: Number(e.target.value) })} className="w-full accent-red-600" />
                </div>
              )}
              {EVENTI.includes(v.tipo) && (
                <div className="mt-2">
                  <label htmlFor={`data-${v.id}`} className="block text-xs text-gray-600 mb-1">{UI.dataEventoDomanda}</label>
                  <input id={`data-${v.id}`} value={v.data_evento || ''} maxLength={30} onChange={(e) => modifica(v.id, { data_evento: e.target.value })} placeholder="es. 2019"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-red-400" />
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className="text-xs text-gray-500 mb-2">{UI.tocca} {UI.ruota}</p>
        <Suspense fallback={<p className="text-sm text-gray-500 py-8 text-center">{UI.caricamento}</p>}>
          <BodyViewer voci={voci} strati={['ossa']} stratiDisponibili={['ossa', 'muscoli']} mostraStrati={false} leggero
            onSelect={(info) => setToccata(info && (info.tipo === 'osso' || info.tipo === 'muscolo') ? info : null)} />
        </Suspense>
        {toccata && (
          <div className="mt-2 rounded-2xl border border-gray-200 bg-white p-3" role="group" aria-label="Segna la zona toccata">
            <p className="text-sm text-gray-900 mb-2">Hai toccato: <strong>{toccata.nome}</strong>. Cosa vuoi segnare?</p>
            <div className="flex flex-wrap gap-1.5">
              {TIPI_TOCCO.map((t) => (
                <button key={t} type="button" onClick={() => daCorpo(t)} className="inline-flex items-center gap-2 min-h-[44px] px-3 rounded-full border border-gray-200 text-xs font-semibold text-gray-800">
                  <Punto tipo={t} /> {nomeTipo(t)}
                </button>
              ))}
              <button type="button" onClick={() => setToccata(null)} className="min-h-[44px] px-3 text-xs text-gray-500">Annulla</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
