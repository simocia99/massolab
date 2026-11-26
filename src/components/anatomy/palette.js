// Palette della Mappa del corpo (agente Design). Formato: TIPI = { tipo: { colore, etichetta } }.
// Colori scelti per distinguersi sul corpo grigio semitrasparente anche con daltonismo:
// variano tinta E luminosità (chiaro: ocra, lilla · medio: rame, rosa, blu · scuro: bordeaux, inchiostro).
export const TIPI = {
  dolore_muscolare: { colore: '#E2662A', etichetta: 'Dolore muscolare' },   // rame acceso
  dolore_articolare: { colore: '#F0BE3A', etichetta: 'Dolore articolare' }, // ocra chiaro
  frattura: { colore: '#8A1C30', etichetta: 'Frattura' },                   // bordeaux scuro
  intervento: { colore: '#2C5B8F', etichetta: 'Intervento chirurgico' },    // blu inchiostro
  protesi: { colore: '#A98BD6', etichetta: 'Protesi / placca' },            // lilla chiaro
  lesione_nervo: { colore: '#D8508C', etichetta: 'Lesione del nervo' },     // rosa lampone
  altro: { colore: '#4B4238', etichetta: 'Altro' },                         // inchiostro caldo
};

// Muscoli innervati dal nervo collegato: stessa tinta del nervo, molto più tenue.
export const COLORE_MUSCOLI_INNERVATI = '#EBB3CC';
export const COLORE_NERVO = TIPI.lesione_nervo.colore;

const BASE = [216, 210, 200]; // grigio caldo del corpo

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
export const mescola = (a, b, t) => {
  const x = rgb(a), y = Array.isArray(b) ? b : rgb(b);
  return hex(x.map((v, i) => v + (y[i] - v) * t));
};

// Colore di un tipo; per i dolori (muscolare/articolare/nervo) l'intensità 0–10 rende
// il colore più acceso: tinta invariata, da tenue (0) a pieno (10). Senza intensità: pieno.
export function coloreTipo(tipo, intensita) {
  const base = (TIPI[tipo] || TIPI.altro).colore;
  const dolore = tipo === 'dolore_muscolare' || tipo === 'dolore_articolare' || tipo === 'lesione_nervo';
  const n = Number(intensita);
  if (!dolore || intensita == null || intensita === '' || Number.isNaN(n)) return base;
  const t = 0.35 + 0.65 * Math.min(10, Math.max(0, n)) / 10;
  return mescola(hex(BASE), base, t);
}
