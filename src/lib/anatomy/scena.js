// Motore 3D del visualizzatore (three.js). Si importa SOLO in modo dinamico da BodyViewer,
// così three.js resta fuori dal resto del sito. Render "a richiesta": nessun ciclo continuo.
import {
  AmbientLight, Box3, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DirectionalLight,
  DoubleSide, Mesh, MeshLambertMaterial, PerspectiveCamera, Raycaster, Scene, TubeGeometry,
  Vector2, Vector3, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { COLORE_MUSCOLI_INNERVATI, COLORE_NERVO, coloreTipo } from '@/components/anatomy/palette';
import { caricaStrato } from './dati';

const FANTASMA = {
  ossa: { colore: '#D8D2C8', opacita: 0.3 },
  muscoli: { colore: '#CFC7BB', opacita: 0.14 },
  pelle: { colore: '#D8D2C8', opacita: 0.1 },
  nervi: { colore: '#B7A678', opacita: 0.55 },
};
const SEL = '#F2B705'; // struttura toccata
const REL = '#FFD97A'; // nervo/muscoli collegati alla struttura toccata
const CENTRO = new Vector3(0, 0.87, 0);
const RIDOTTO = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;


export async function creaScena(contenitore, { meta, onSelect, onCambio, leggero = false }) {
  let renderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch {
    throw new Error('webgl');
  }
  if (!renderer.getContext()) throw new Error('webgl');
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.setAttribute('aria-hidden', 'true');
  contenitore.appendChild(canvas);

  const scena = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.05, 30);
  camera.add(new DirectionalLight(0xffffff, 1.5)); // luce che segue chi guarda
  scena.add(camera);
  scena.add(new AmbientLight(0xffffff, 1.35));

  const controlli = new OrbitControls(camera, canvas);
  controlli.enableDamping = false;
  controlli.screenSpacePanning = true;
  controlli.minDistance = 0.35;
  controlli.maxDistance = 6;
  controlli.rotateSpeed = 0.8;

  // --- stato ---
  const oggetti = new Map(); // id -> { mesh, strato, tipo:'parte'|'nervo', chiave, l, box }
  const strati = { ossa: false, muscoli: false, nervi: false, pelle: false };
  let evid = { parti: new Map(), nervi: new Map() };
  let selId = null;
  let relSet = new Set();
  let nerviCostruiti = false;
  const materiali = new Map();
  let morto = false;

  const materiale = (colore, emissione, opacita) => {
    const k = `${colore}|${emissione.toFixed(2)}|${opacita}`;
    let m = materiali.get(k);
    if (!m) {
      m = new MeshLambertMaterial({
        color: new Color(colore),
        emissive: new Color(colore),
        emissiveIntensity: emissione,
        side: DoubleSide,
        transparent: opacita < 1,
        opacity: opacita,
        depthWrite: opacita >= 1,
      });
      materiali.set(k, m);
    }
    return m;
  };
  const schiarisci = (hex, f) => `#${new Color(hex).lerp(new Color('#ffffff'), f).getHexString()}`;

  // --- render a richiesta ---
  let richiesto = false;
  const disegna = () => {
    if (richiesto || morto) return;
    richiesto = true;
    requestAnimationFrame(() => {
      richiesto = false;
      if (!morto) renderer.render(scena, camera);
    });
  };
  controlli.addEventListener('change', disegna);

  const ridimensiona = () => {
    const w = contenitore.clientWidth || 300;
    const h = contenitore.clientHeight || 300;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    disegna();
  };
  const ro = new ResizeObserver(ridimensiona);
  ro.observe(contenitore);
  ridimensiona();

  // --- aspetto ---
  function stato(o, id) {
    if (id === selId) return 'sel';
    if (relSet.has(id)) return 'rel';
    const ev = (o.tipo === 'nervo' ? evid.nervi : evid.parti).get(id);
    return ev ? 'evid' : 'fantasma';
  }
  function aggiorna() {
    for (const [id, o] of oggetti) {
      const s = stato(o, id);
      if (s === 'fantasma') {
        const f = FANTASMA[o.strato];
        o.mesh.material = materiale(f.colore, 0.05, f.opacita);
        o.mesh.visible = strati[o.strato];
        o.mesh.renderOrder = 0;
      } else {
        let colore;
        let em;
        if (s === 'sel') [colore, em] = [SEL, 0.55];
        else if (s === 'rel') [colore, em] = [REL, 0.4];
        else {
          const ev = (o.tipo === 'nervo' ? evid.nervi : evid.parti).get(id);
          if (ev.tenue) colore = ev.tipo === 'lesione_nervo' ? COLORE_MUSCOLI_INNERVATI : schiarisci(coloreTipo(ev.tipo, ev.intensita), 0.5);
          else colore = o.tipo === 'nervo' ? COLORE_NERVO : coloreTipo(ev.tipo, ev.intensita);
          em = ev.tenue ? 0.2 : 0.3;
        }
        o.mesh.material = materiale(colore, em, 1);
        o.mesh.visible = true;
        o.mesh.renderOrder = 1;
      }
    }
    disegna();
  }

  // --- costruzione mesh ---
  const aggiungiStrato = async (nome) => {
    const dati = await caricaStrato(nome, leggero);
    if (morto) return;
    for (const p of dati.parti) {
      if (oggetti.has(p.id)) continue;
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Uint16Array(dati.buffer, p.op, p.vc * 3), 3, true));
      g.setIndex(new BufferAttribute(p.big ? new Uint32Array(dati.buffer, p.oi, p.ic) : new Uint16Array(dati.buffer, p.oi, p.ic), 1));
      g.computeVertexNormals();
      const mesh = new Mesh(g, materiale('#ccc', 0, 0.2));
      mesh.position.set(p.lo[0], p.lo[1], p.lo[2]);
      mesh.scale.set(p.ext[0], p.ext[1], p.ext[2]);
      mesh.updateMatrixWorld();
      mesh.matrixAutoUpdate = false;
      mesh.userData.id = p.id;
      scena.add(mesh);
      const box = new Box3(new Vector3(...p.lo), new Vector3(p.lo[0] + p.ext[0], p.lo[1] + p.ext[1], p.lo[2] + p.ext[2]));
      oggetti.set(p.id, { mesh, strato: nome, tipo: 'parte', chiave: p.k, l: p.l, box });
    }
  };

  const costruisciNervi = () => {
    if (nerviCostruiti) return;
    nerviCostruiti = true;
    for (const ist of meta.istanze.values()) {
      const n = ist.nervo;
      const pts = [];
      for (const [x, y, z] of n.punti) {
        const v = new Vector3(ist.l === 'dx' && n.lato === 'pari' ? -x : x, y, z);
        if (!pts.length || pts[pts.length - 1].distanceTo(v) > 1e-4) pts.push(v);
      }
      if (pts.length < 2) continue;
      const curva = new CatmullRomCurve3(pts, false, 'centripetal');
      const raggio = Math.min(0.011, Math.max(0.0022, (n.raggio || 0.002) * 2));
      const g = new TubeGeometry(curva, Math.min(pts.length * 3, 160), raggio, 5, false);
      const mesh = new Mesh(g, materiale('#aaa', 0, 0.5));
      mesh.matrixAutoUpdate = false;
      mesh.userData.id = ist.id;
      scena.add(mesh);
      g.computeBoundingBox();
      oggetti.set(ist.id, { mesh, strato: 'nervi', tipo: 'nervo', chiave: n.id, l: ist.l, box: g.boundingBox });
    }
  };

  // --- selezione ---
  function descrivi(id) {
    const o = oggetti.get(id);
    if (!o) return null;
    if (o.tipo === 'nervo') {
      const ist = meta.istanze.get(id);
      const muscoli = [...(meta.nervoMuscoli.get(id) || [])].map((m) => {
        const p = meta.parti.get(m);
        return meta.nomeParte(p.k, p.l);
      });
      return {
        tipo: 'nervo', id, chiave: o.chiave, lato: o.l,
        nome: meta.nomeNervo(id), radici: ist.nervo.radici, muscoli,
      };
    }
    const info = meta.muscoliInfo[o.chiave];
    const nervi = [...(meta.muscoloNervi.get(id) || [])].map((n) => {
      const ist = meta.istanze.get(n);
      return { id: n, nome: meta.nomeNervo(n), radici: ist.nervo.radici };
    });
    return {
      tipo: o.strato === 'muscoli' ? 'muscolo' : o.strato === 'ossa' ? 'osso' : 'pelle',
      id, chiave: o.chiave, lato: o.l, nome: meta.nomeParte(o.chiave, o.l),
      scheda: info ? { regione: info.regione, innervazione: info.innervazione, azione: info.azione } : null,
      nervi,
    };
  }
  function seleziona(id) {
    costruisciNervi();
    selId = id && oggetti.has(id) ? id : null;
    relSet = new Set();
    if (selId) {
      const o = oggetti.get(selId);
      if (o.tipo === 'parte' && o.strato === 'muscoli') {
        for (const n of meta.muscoloNervi.get(selId) || []) for (const c of meta.catenaNervo(n)) relSet.add(c);
      } else if (o.tipo === 'nervo') {
        for (const c of meta.catenaNervo(selId)) if (c !== selId) relSet.add(c);
        for (const m of meta.nervoMuscoli.get(selId) || []) relSet.add(m);
      }
    }
    aggiorna();
    onSelect?.(selId ? descrivi(selId) : null);
  }

  const raggio = new Raycaster();
  const puntatore = new Vector2();
  let giu = null;
  canvas.addEventListener('pointerdown', (e) => { giu = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointerup', (e) => {
    if (!giu || Math.hypot(e.clientX - giu.x, e.clientY - giu.y) > 6) return;
    giu = null;
    const r = canvas.getBoundingClientRect();
    puntatore.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raggio.setFromCamera(puntatore, camera);
    const visibili = [];
    for (const o of oggetti.values()) if (o.mesh.visible) visibili.push(o.mesh);
    const hit = raggio.intersectObjects(visibili, false)[0];
    const id = hit?.object.userData.id ?? null;
    seleziona(id && id !== selId ? id : null);
  });

  // --- vista ---
  let anim = 0;
  function vaiA(pos, target) {
    cancelAnimationFrame(anim);
    if (RIDOTTO) {
      controlli.target.copy(target);
      camera.position.copy(pos);
      controlli.update();
      return disegna();
    }
    const p0 = camera.position.clone();
    const t0 = controlli.target.clone();
    const inizio = performance.now();
    const passo = (ora) => {
      if (morto) return;
      const k = Math.min(1, (ora - inizio) / 600);
      const e = 1 - (1 - k) ** 3; // ease-out
      camera.position.lerpVectors(p0, pos, e);
      controlli.target.lerpVectors(t0, target, e);
      controlli.update();
      if (k < 1) anim = requestAnimationFrame(passo);
    };
    anim = requestAnimationFrame(passo);
  }
  function vista(dove) {
    const d = camera.position.distanceTo(controlli.target) || 3.2;
    const dir = dove === 'retro' ? -1 : 1;
    const t = dove === 'reset' ? CENTRO.clone() : controlli.target.clone();
    vaiA(new Vector3(t.x, t.y, t.z + dir * (dove === 'reset' ? 3.15 : d)), t);
  }
  function inquadra() {
    const box = new Box3();
    for (const [id, o] of oggetti) if (evid.parti.has(id) || evid.nervi.has(id)) box.union(o.box);
    if (box.isEmpty()) return vista('reset');
    const c = box.getCenter(new Vector3());
    const dim = box.getSize(new Vector3()).length();
    const dist = Math.max(0.9, (dim / 2 / Math.tan((camera.fov * Math.PI) / 360)) * 1.6);
    const dietro = c.z < -0.02 ? -1 : 1;
    vaiA(new Vector3(c.x, c.y, c.z + dietro * dist), c);
  }
  camera.position.set(CENTRO.x, CENTRO.y, 3.15);
  controlli.target.copy(CENTRO);
  controlli.update();

  return {
    /** Mostra/nasconde lo strato grigio (scarica il modello al primo uso). */
    async impostaStrato(nome, attivo) {
      if (attivo) {
        if (nome === 'nervi') costruisciNervi();
        else if (![...oggetti.values()].some((o) => o.strato === nome)) {
          onCambio?.({ caricamento: true });
          await aggiungiStrato(nome);
        }
      }
      strati[nome] = attivo;
      onCambio?.({ caricamento: false });
      aggiorna();
    },
    /** Garantisce che i modelli necessari alle evidenze siano caricati, poi le applica. */
    async impostaEvidenze(ev, strutturaNecessarie) {
      for (const nome of strutturaNecessarie) {
        if (nome === 'nervi') costruisciNervi();
        else if (![...oggetti.values()].some((o) => o.strato === nome)) {
          onCambio?.({ caricamento: true });
          await aggiungiStrato(nome);
        }
      }
      onCambio?.({ caricamento: false });
      if (morto) return;
      evid = ev;
      if (selId && !oggetti.has(selId)) selId = null;
      aggiorna();
    },
    // Anche se nessuno strato è acceso, i nervi servono quando si tocca un muscolo
    preparaNervi: costruisciNervi,
    inquadra, vista, seleziona,
    dispose() {
      morto = true;
      cancelAnimationFrame(anim);
      ro.disconnect();
      controlli.dispose();
      for (const o of oggetti.values()) o.mesh.geometry.dispose();
      for (const m of materiali.values()) m.dispose();
      renderer.dispose();
      renderer.forceContextLoss?.();
      canvas.remove();
    },
  };
}
