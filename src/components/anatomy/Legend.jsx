import React, { useState } from 'react';
import { TIPI } from './palette';
import { UI } from '@/data/anatomy/lessico';

// Legenda piccola e richiudibile. `tipi`: elenco dei tipi presenti. Va dentro un contenitore `relative`.
export default function Legend({ tipi = [], aperta = true, className = '' }) {
  const [open, setOpen] = useState(aperta);
  const lista = Object.keys(TIPI).filter((t) => tipi.includes(t));
  if (!lista.length) return null;
  return (
    <div className={`absolute bottom-3 left-3 z-10 max-w-[70%] text-xs text-[#3b3128] ${className}`}>
      <div className="rounded-2xl border border-white/70 bg-white/70 shadow-sm backdrop-blur-md transition-all duration-300">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={open ? UI.legendaChiudi : UI.legendaApri}
          className="flex min-h-[32px] w-full items-center justify-between gap-3 px-3 py-1.5 font-medium"
        >
          <span>{UI.legendaTitolo}</span>
          <span aria-hidden className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`}>⌃</span>
        </button>
        {open && (
          <ul className="space-y-1 px-3 pb-2.5">
            {lista.map((t) => (
              <li key={t} className="flex items-center gap-2">
                <span className="h-3 w-3 shrink-0 rounded-full ring-1 ring-black/10" style={{ background: TIPI[t].colore }} />
                <span>{UI.tipi[t] || TIPI[t].etichetta}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
