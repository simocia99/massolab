// Corpo 3D (ossa / muscoli / nervi) con strutture illuminate per tipo.
// Va importato con React.lazy: three.js e i modelli si caricano solo dove serve.
// Modello: BodyParts3D © DBCLS, CC BY 4.0.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, RotateCcw } from 'lucide-react';
import { TIPI } from './palette';
import Legend from './Legend';
import { STRATI, caricaMeta, calcolaEvidenze, elencoTestuale, stratiNecessari } from '@/lib/anatomy/dati';

/**
 * voci: [{ id, tipo, strutture:[chiavi|id], lato:'sx'|'dx'|'entrambi'|'centrale', etichetta, intensita }]
 * strati: strati grigi accesi all'inizio; mostraStrati: pulsanti per cambiarli (terapista).
 * onSelect(info|null): info = { tipo, id, chiave, lato, nome, scheda?, nervi?, muscoli? }
 */
export default function BodyViewer({
  voci = [],
  strati = ['ossa'],
  stratiDisponibili = ['ossa', 'muscoli', 'nervi', 'pelle'],
  mostraStrati = true,
  leggero = false,
  altezza = 'clamp(420px, 62vh, 620px)',
  onSelect,
  className = '',
}) {
  const box = useRef(null);
  const scena = useRef(null);
  const [meta, setMeta] = useState(null);
  const [errore, setErrore] = useState(null); // 'webgl' | 'dati'
  const [attivi, setAttivi] = useState(() => new Set(strati));
  const [carica, setCarica] = useState(true);
  const [sel, setSel] = useState(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    let vivo = true;
    caricaMeta().then((m) => vivo && setMeta(m)).catch(() => vivo && setErrore('dati'));
    return () => { vivo = false; };
  }, []);

  // Crea la scena (una volta, quando i metadati sono pronti)
  useEffect(() => {
    if (!meta || !box.current) return undefined;
    let vivo = true;
    let istanza = null;
    import('@/lib/anatomy/scena')
      .then(({ creaScena }) =>
        creaScena(box.current, {
          meta,
          leggero,
          onSelect: (info) => { setSel(info); onSelectRef.current?.(info); },
          onCambio: (s) => vivo && setCarica(!!s.caricamento),
        })
      )
      .then(async (s) => {
        if (!vivo) return s.dispose();
        istanza = s;
        scena.current = s;
        for (const nome of strati) if (stratiDisponibili.includes(nome)) await s.impostaStrato(nome, true);
        setCarica(false);
        return undefined;
      })
      .catch((e) => vivo && setErrore(e?.message === 'webgl' ? 'webgl' : 'dati'));
    return () => {
      vivo = false;
      scena.current = null;
      istanza?.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta]);

  const evidenze = useMemo(() => (meta ? calcolaEvidenze(voci, meta) : null), [voci, meta]);
  const firma = useMemo(() => JSON.stringify(voci.map((v) => [v.id, v.tipo, v.strutture, v.lato, v.intensita])), [voci]);

  // Applica le voci illuminate (carica i modelli che servono)
  useEffect(() => {
    if (!meta || !evidenze) return;
    const t = setInterval(() => {
      if (!scena.current) return;
      clearInterval(t);
      const necessari = stratiNecessari(evidenze, meta);
      scena.current.impostaEvidenze(evidenze, necessari).then(() => scena.current?.inquadra());
    }, 120);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta, firma, errore]);

  const cambiaStrato = (nome) => {
    const on = !attivi.has(nome);
    const nuovo = new Set(attivi);
    if (on) nuovo.add(nome); else nuovo.delete(nome);
    setAttivi(nuovo);
    scena.current?.impostaStrato(nome, on);
  };

  const tipiPresenti = [...new Set(voci.map((v) => v.tipo))].filter((t) => TIPI[t]);

  if (errore) {
    const elenco = meta ? elencoTestuale(voci, meta) : voci.map((v) => ({ voce: v, strutture: v.strutture || [] }));
    return (
      <div className={`rounded-2xl border border-gray-200 bg-gray-50 p-4 ${className}`} role="status">
        <p className="text-sm text-gray-600 mb-2">
          {errore === 'webgl'
            ? 'Il corpo 3D non è disponibile su questo dispositivo. Ecco le zone segnate:'
            : 'Non riesco a caricare il corpo 3D. Ecco le zone segnate:'}
        </p>
        {elenco.length === 0 && <p className="text-sm text-gray-500">Nessuna zona segnata.</p>}
        <ul className="space-y-1.5">
          {elenco.map(({ voce, strutture }) => (
            <li key={voce.id} className="text-sm text-gray-800">
              <span className="font-semibold">{voce.etichetta || TIPI[voce.tipo]?.etichetta || 'Zona'}</span>
              {strutture.length > 0 && <span className="text-gray-600"> — {strutture.slice(0, 6).join(', ')}</span>}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className={className}>
      {mostraStrati && (
        <div className="flex flex-wrap gap-1.5 mb-2" role="group" aria-label="Strati del corpo">
          {stratiDisponibili.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => cambiaStrato(n)}
              aria-pressed={attivi.has(n)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors ${attivi.has(n) ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-600 border-gray-200'}`}
            >
              {STRATI[n].etichetta}
            </button>
          ))}
        </div>
      )}

      <div className="relative rounded-2xl bg-[#F4EFE8] overflow-hidden" style={{ height: altezza }}>
        <div ref={box} className="absolute inset-0 touch-none" role="img" aria-label="Modello 3D del corpo: trascina per ruotare, pizzica per ingrandire" />
        {carica && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#F4EFE8]/70 pointer-events-none" role="status">
            <span className="flex items-center gap-2 text-sm text-gray-600">
              <Loader2 className="w-4 h-4 animate-spin" /> Carico il corpo 3D…
            </span>
          </div>
        )}
        <Legend tipi={tipiPresenti} aperta={typeof window === 'undefined' || window.innerWidth >= 480} />
        <div className="absolute top-2 right-2 flex gap-1.5">
          {['fronte', 'retro'].map((v) => (
            <button key={v} type="button" onClick={() => scena.current?.vista(v)} className="text-xs font-semibold px-2.5 py-1.5 rounded-full bg-white/90 text-gray-700 border border-gray-200">
              {v === 'fronte' ? 'Fronte' : 'Retro'}
            </button>
          ))}
          <button type="button" onClick={() => scena.current?.inquadra()} aria-label="Inquadra le zone segnate" title="Inquadra" className="p-1.5 rounded-full bg-white/90 text-gray-700 border border-gray-200">
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {sel && (
        <div className="mt-2 rounded-xl border border-gray-200 bg-white p-3 text-sm" aria-live="polite">
          <p className="font-semibold text-gray-900">{sel.nome}</p>
          {sel.scheda?.regione && <p className="text-xs text-gray-500">{sel.scheda.regione}</p>}
          {sel.tipo === 'muscolo' && (
            <>
              {sel.scheda?.azione && <p className="text-xs text-gray-600 mt-1">Azione: {sel.scheda.azione}</p>}
              {sel.nervi?.length > 0 ? (
                <p className="text-xs text-gray-600 mt-1">
                  Nervo: {sel.nervi.map((n) => `${n.nome}${n.radici ? ` (${n.radici})` : ''}`).join(' · ')}
                </p>
              ) : (
                sel.scheda?.innervazione && <p className="text-xs text-gray-600 mt-1">Innervazione: {sel.scheda.innervazione}</p>
              )}
            </>
          )}
          {sel.tipo === 'nervo' && (
            <p className="text-xs text-gray-600 mt-1">
              {sel.radici ? `Radici: ${sel.radici}. ` : ''}
              {sel.muscoli?.length > 0 ? `Muscoli innervati: ${sel.muscoli.slice(0, 8).join(', ')}${sel.muscoli.length > 8 ? '…' : ''}` : ''}
            </p>
          )}
        </div>
      )}

      <p className="mt-2 text-[11px] text-gray-500">
        Modello 3D:{' '}
        <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html" target="_blank" rel="noopener noreferrer" className="underline">
          BodyParts3D © DBCLS, CC BY 4.0
        </a>
        . Percorsi dei nervi schematici, a scopo illustrativo.
      </p>
    </div>
  );
}
