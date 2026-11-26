// Lessico italiano → zone del modello 3D (BodyParts3D, dall'app Archealth).
// Tutto locale: nessun servizio esterno. I suggerimenti sono "zone possibili":
// la scelta finale è del paziente / del terapista. Nessuna affermazione medica.
//
// Convenzioni
// - `parole`: minuscole, senza accenti obbligatori (il motore normalizza il testo del paziente).
//   Più la frase è lunga/specifica, più pesa (il motore può preferire la corrispondenza più lunga).
// - `strutture`: chiavi INGLESI come in names-it.js / muscles.js, con `{side}` per le strutture pari
//   (sostituito con left/right dal lato scelto). Senza `{side}` = struttura unica/centrale.
// - Nervi: `nerve:<id>` dove <id> è il campo `id` di schematic.js (es. `nerve:sciatico`).
//   I nervi pari ("lato": "pari") usano il lato della voce.
// - `tipo`: tipo predefinito se il testo non ne indica altri (vedi TIPI_PAROLE).
// - `ossa` / `muscoli` (facoltativi): sottoinsiemi di `strutture` per le zone articolari.
//   Se il testo cambia il tipo (es. "frattura al polso" su una voce muscolare/articolare):
//     frattura | protesi | intervento | dolore_articolare → usa `ossa` (se c'è, altrimenti `strutture`)
//     dolore_muscolare → usa `muscoli` (se c'è, altrimenti `strutture`)
//     lesione_nervo → usa `nervi` (se c'è) oltre alla voce nervo già presente.

// ───────────────────────── Tipi di segnalazione ─────────────────────────
export const TIPI_PAROLE = {
  frattura: [
    'frattura', 'fratture', 'fratturato', 'fratturata', 'fratturarmi', 'mi sono rotto', 'mi sono rotta',
    'rotto', 'rotta', 'rottura ossea', 'incrinatura', 'incrinato', 'incrinata', 'crepa', 'cedimento osseo',
    'frattura da stress', 'schiacciamento vertebrale', 'microfrattura', 'microfratture', 'gesso', 'ingessato', 'ingessata',
  ],
  intervento: [
    'intervento', 'interventi', 'operato', 'operata', 'operazione', 'operarmi', 'chirurgico', 'chirurgica',
    'chirurgia', 'artroscopia', 'artroscopico', 'ricostruzione', 'ricostruito', 'ricostruita', 'asportazione',
    'asportato', 'asportata', 'rimosso', 'rimossa', 'sutura', 'suturato', 'suturata', 'tenotomia', 'decompressione',
    'discectomia', 'laminectomia', 'fusione vertebrale', 'stabilizzazione', 'meniscectomia', 'reinserzione', 'cicatrice',
  ],
  protesi: [
    'protesi', 'protesizzato', 'protesizzata', 'placca', 'placche', 'viti', 'vite', 'chiodo', 'chiodi', 'perno',
    'perni', 'mezzi di sintesi', 'mezzo di sintesi', 'fissatore', 'fili metallici', 'cerchiaggio', 'impianto',
    'impiantato', 'impiantata', 'pacemaker', 'stent', 'barra metallica', 'ferro', 'ferri',
  ],
  lesione_nervo: [
    'lesione del nervo', 'nervo leso', 'nervo schiacciato', 'nervo infiammato', 'nervo irritato', 'intrappolamento',
    'compressione del nervo', 'nevralgia', 'neuropatia', 'neurite', 'paralisi', 'paresi', 'formicolio', 'formicolii',
    'formicola', 'formicolano', 'intorpidimento', 'intorpidita', 'intorpidito', 'addormentata', 'addormentato',
    'si addormenta', 'si addormentano', 'scossa', 'scosse', 'scossa elettrica', 'bruciore', 'perdita di sensibilita',
    'non sento', 'parestesia', 'parestesie', 'braccio morto', 'gamba morta', 'piede cadente', 'perdita di forza',
  ],
  dolore_articolare: [
    'articolazione', 'articolare', 'artrosi', 'artrite', 'artropatia', 'infiammazione articolare', 'versamento',
    'gonfiore articolare', 'scrocchia', 'scrocchiano', 'cricchia', 'click', 'si blocca', 'blocco articolare',
    'cede', 'instabile', 'instabilita', 'lussazione', 'lussato', 'lussata', 'distorsione', 'distorto', 'distorta',
    'dolore al giunto', 'rigidita articolare', 'infiammazione', 'borsite',
  ],
  dolore_muscolare: [
    'dolore muscolare', 'muscolo', 'muscoli', 'contrattura', 'contratture', 'contratto', 'contratta', 'teso', 'tesa',
    'tensione', 'tensioni', 'rigido', 'rigida', 'rigidita', 'indolenzito', 'indolenzita', 'indolenzimento', 'stiramento',
    'strappo', 'strappato', 'strappata', 'crampo', 'crampi', 'trigger point', 'punto gatillo', 'fitta', 'fitte', 'tira',
    'mi tira', 'colpo della strega', 'dolore', 'dolori', 'male', 'fa male', 'mi fa male', 'dolente', 'tendinite', 'tendinopatia',
  ],
};

export const LATI = {
  sx: ['sinistro', 'sinistra', 'sx', 'sin', 'sin.', 'a sinistra', 'di sinistra', 'lato sinistro', 'left'],
  dx: ['destro', 'destra', 'dx', 'des', 'des.', 'a destra', 'di destra', 'lato destro', 'right'],
  entrambi: [
    'entrambi', 'entrambe', 'tutte e due', 'tutti e due', 'tutte e due le', 'bilaterale', 'bilateralmente',
    'da tutte e due le parti', 'da entrambi i lati', 'su tutti e due i lati', 'ambo i lati', 'due lati', 'tutti e due i lati',
  ],
};

// ───────────────────────── Testi d'interfaccia ─────────────────────────
export const UI = {
  legendaTitolo: 'Legenda dei colori',
  legendaApri: 'Mostra la legenda',
  legendaChiudi: 'Nascondi la legenda',
  tipi: {
    dolore_muscolare: 'Dolore muscolare',
    dolore_articolare: 'Dolore articolare',
    frattura: 'Frattura',
    intervento: 'Intervento chirurgico',
    protesi: 'Protesi, placca o chiodi',
    lesione_nervo: 'Nervo coinvolto',
    altro: 'Altro',
  },
  tipiNota: {
    dolore_muscolare: 'Si illumina il muscolo',
    dolore_articolare: 'Si illuminano le ossa dell’articolazione',
    frattura: 'Si illumina l’osso',
    intervento: 'Zona dell’intervento',
    protesi: 'Parte con protesi, placca o chiodi',
    lesione_nervo: 'Si illumina il nervo e, più tenui, i muscoli che comanda',
    altro: 'Zona segnalata',
  },
  intensitaNota: 'Più il colore è intenso, più forte è il dolore indicato.',
  // Campo di testo del paziente (Scheda salute)
  campoTitolo: 'Dolori, interventi e lesioni',
  campoAiuto: 'Scrivi con parole tue: per esempio “mi fa male la spalla destra”, “operato al ginocchio sinistro”, “mi sono rotto il polso”.',
  campoPlaceholder: 'Scrivi qui dolori, interventi, fratture o lesioni…',
  suggerimentiTitolo: 'Zone suggerite: tocca quelle giuste',
  suggerimentiAiuto: 'Sono solo zone possibili, in base alle parole che hai scritto. Scegli tu quelle corrette: il resto non viene segnato.',
  nessunSuggerimento: 'Non ho trovato zone per queste parole. Prova con altre parole, oppure tocca direttamente il corpo qui accanto.',
  tocca: 'Puoi anche toccare direttamente il corpo per scegliere una zona.',
  ruota: 'Trascina per girare il corpo, pizzica per ingrandire.',
  zoneScelte: 'Zone scelte',
  nessunaZona: 'Nessuna zona scelta',
  aggiungi: 'Aggiungi',
  rimuovi: 'Togli',
  lato: { sx: 'sinistro', dx: 'destro', entrambi: 'entrambi i lati', centrale: 'centrale' },
  latoDomanda: 'Da quale lato?',
  intensitaDomanda: 'Quanto è forte il dolore? (0 = nessuno, 10 = il massimo)',
  dataEventoDomanda: 'Quando è successo? (anche solo l’anno)',
  // Strati del visualizzatore (terapista)
  strati: { ossa: 'Ossa', muscoli: 'Muscoli', nervi: 'Nervi', pelle: 'Pelle' },
  // Stati della seduta (terapista)
  stati: { migliora: 'Migliora', stabile: 'Stabile', peggiora: 'Peggiora', risolto: 'Risolto' },
  statoDomanda: 'Com’è rispetto all’ultima volta?',
  cronologia: 'Cronologia',
  nuovaSeduta: 'Aggiorna per questa seduta',
  fonte: { paziente: 'Segnalato dal cliente', terapista: 'Aggiunto dal terapista' },
  confermaDalTerapista: 'Conferma',
  importaDallaScheda: 'Importa dalla Scheda salute',
  // Avvisi
  attenzioneTitolo: 'Attenzione',
  attenzioneAiuto: 'Interventi, protesi, fratture e lesioni dei nervi da tenere presenti prima del trattamento.',
  attenzioneVuoto: 'Nessun avviso segnalato.',
  // Informazioni di servizio
  suggerimentoNota: 'I suggerimenti non sono una diagnosi: indicano solo zone possibili. Scegli tu quelle giuste; il terapista le controllerà con te.',
  senzaWebgl: 'Il corpo 3D non è disponibile su questo dispositivo: ecco l’elenco delle zone segnate.',
  credito: 'Modello anatomico: BodyParts3D © DBCLS, licenza CC BY 4.0.',
  caricamento: 'Sto caricando il corpo…',
};

// ───────────────────────── Costruttori di strutture ─────────────────────────
const P = (...nomi) => nomi.map((n) => `{side} ${n}`); // struttura pari

const ORD = {
  1: 'first', 2: 'second', 3: 'third', 4: 'fourth', 5: 'fifth', 6: 'sixth',
  7: 'seventh', 8: 'eighth', 9: 'ninth', 10: 'tenth', 11: 'eleventh', 12: 'twelfth',
};
const cerv = (n) => (n === 1 ? 'Atlas' : n === 2 ? 'Axis' : `${ORD[n][0].toUpperCase()}${ORD[n].slice(1)} cervical vertebra`);
const tor = (n) => `${ORD[n][0].toUpperCase()}${ORD[n].slice(1)} thoracic vertebra`;
const lom = (n) => `${ORD[n][0].toUpperCase()}${ORD[n].slice(1)} lumbar vertebra`;
// Il disco "of <vertebra>" è quello sotto la vertebra indicata (C5 → disco C5-C6, L5 → L5-S1).
const discoDi = (vert) => `Intervertebral disk of ${vert[0].toLowerCase()}${vert.slice(1)}`;

const COSTOLE = Array.from({ length: 12 }, (_, i) => `{side} ${ORD[i + 1]} rib`);

// Gruppi di muscoli riutilizzati
const TRAP = ['Descending part of {side} trapezius', 'Transverse part of {side} trapezius', 'Ascending part of {side} trapezius'];
const DELTOIDE = ['Acromial part of {side} deltoid', 'Clavicular part of {side} deltoid', 'Spinal part of {side} deltoid'];
const CUFFIA = P('supraspinatus', 'infraspinatus muscle', 'teres minor', 'subscapularis');
const PETTORALE = ['Clavicular part of {side} pectoralis major', 'Sternocostal part of {side} pectoralis major', 'Abdominal part of {side} pectoralis major', '{side} pectoralis minor'];
const COLLO = P(
  'sternocleidomastoid', 'levator scapulae', 'scalenus anterior', 'scalenus medius', 'scalenus posterior',
  'splenius capitis', 'splenius cervicis', 'semispinalis capitis', 'semispinalis cervicis', 'longissimus capitis',
  'longissimus cervicis', 'iliocostalis cervicis',
);
const SOTTOOCCIPITALI = P('rectus capitis posterior major', 'rectus capitis posterior minor', 'obliquus capitis inferior', 'obliquus capitis superior');
const DORSO = [
  ...P('rhomboid major', 'rhomboid minor', 'latissimus dorsi', 'iliocostalis thoracis', 'longissimus thoracis', 'spinalis thoracis', 'semispinalis thoracis', 'serratus posterior superior', 'serratus posterior inferior', 'multifidus'),
  'Transverse part of {side} trapezius', 'Ascending part of {side} trapezius',
];
const LOMBARE = P('quadratus lumborum', 'multifidus', 'iliocostalis lumborum', 'longissimus thoracis', 'lumbar rotator');
const GLUTEI = P('gluteus maximus', 'gluteus medius', 'gluteus minimus', 'piriformis', 'gemellus superior', 'gemellus inferior', 'obturator internus', 'quadratus femoris');
const ILEOPSOAS = P('psoas major', 'iliacus');
const ADDUTTORI = P('adductor longus', 'adductor brevis', 'adductor magnus', 'adductor minimus', 'gracilis', 'pectineus');
const QUADRICIPITE = P('rectus femoris', 'vastus lateralis', 'vastus medialis', 'vastus intermedius');
const HAMSTRING = ['{side} semitendinosus', '{side} semimembranosus', 'Long head of {side} biceps femoris', 'Short head of {side} biceps femoris'];
const POLPACCIO = ['Lateral head of {side} gastrocnemius', 'Medial head of {side} gastrocnemius', '{side} soleus', '{side} plantaris'];
const STINCO = P('tibialis anterior', 'extensor digitorum longus', 'extensor hallucis longus', 'fibularis tertius');
const PERONEI = P('fibularis longus', 'fibularis brevis');
const FLESSORI_PIEDE = P('tibialis posterior', 'flexor digitorum longus', 'flexor hallucis longus');
const PIANTA = P('plantar aponeurosis', 'abductor hallucis', 'flexor digitorum brevis', 'flexor accessorius');
const BICIPITE = ['Long head of {side} biceps brachii', 'Short head of {side} biceps brachii', '{side} brachialis', '{side} coracobrachialis'];
const TRICIPITE = ['Long head of {side} triceps brachii', 'Lateral head of {side} triceps brachii', 'Medial head of {side} triceps brachii', '{side} anconeus'];
const ESTENSORI = P('extensor carpi radialis longus', 'extensor carpi radialis brevis', 'extensor digitorum', 'extensor carpi ulnaris', 'extensor digiti minimi', 'brachioradialis', 'supinator');
const FLESSORI = [
  '{side} flexor carpi radialis', '{side} palmaris longus', '{side} flexor digitorum superficialis',
  'Humeral head of {side} flexor carpi ulnaris', 'Ulnar head of {side} flexor carpi ulnaris',
  'Humeral head of {side} pronator teres', 'Ulnar head of {side} pronator teres',
];
const MANDIBOLA_MUSC = P('masseter', 'temporalis', 'medial pterygoid', 'lateral pterygoid', 'digastric');
const ADDOME = P('rectus abdominis', 'external oblique', 'internal oblique', 'transversus abdominis');
const CARPO = P('scaphoid', 'lunate', 'triquetral', 'pisiform', 'trapezium', 'capitate', 'hamate');
const METACARPI = P('first metacarpal bone', 'second metacarpal bone', 'third metacarpal bone', 'fourth metacarpal bone', 'fifth metacarpal bone');
const TARSO = P('talus', 'calcaneus', 'navicular bone of foot', 'cuboid bone', 'medial cuneiform bone', 'intermediate cuneiform bone', 'lateral cuneiform bone');
const METATARSI = P('first metatarsal bone', 'second metatarsal bone', 'third metatarsal bone', 'fourth metatarsal bone', 'fifth metatarsal bone');
// Correzione di "navicular bone of {side} foot" (la chiave del modello ha {side} in mezzo)
TARSO[2] = 'Navicular bone of {side} foot';

const tutti = (...liste) => liste.flat();

// Regione articolare/muscolare: `strutture` dipende dal tipo predefinito.
const reg = (parole, etichetta, ossa, muscoli, tipo = 'dolore_muscolare', extra = {}) => ({
  parole,
  etichetta,
  strutture: tipo === 'dolore_muscolare' ? muscoli : ossa,
  tipo,
  ossa,
  muscoli,
  ...extra,
});

// ───────────────────────── Voci ─────────────────────────
const VOCI_BASE = [
  // ── Testa e collo ──
  reg(['cervicale', 'cervicali', 'collo', 'mal di collo', 'dolore al collo', 'collo rigido', 'collo bloccato', 'torcicollo', 'cervicalgia', 'colpo di frusta', 'rigidita del collo', 'nuca'],
    'Collo (zona cervicale)', tutti([cerv(1), cerv(2), cerv(3), cerv(4), cerv(5), cerv(6), cerv(7)]), tutti(COLLO, TRAP.slice(0, 1)), 'dolore_muscolare', { lato: 'centrale' }),
  reg(['mal di testa', 'cefalea', 'cefalee', 'emicrania', 'testa', 'cefalea tensiva', 'dolore alla testa', 'base del cranio', 'sottoccipitali', 'occipitale'],
    'Muscoli alla base del cranio', ['Occipital bone', cerv(1), cerv(2)], tutti(SOTTOOCCIPITALI, P('splenius capitis', 'semispinalis capitis'), ['{side} occipitofrontalis']), 'dolore_muscolare'),
  reg(['mandibola', 'articolazione della mandibola', 'atm', 'articolazione temporomandibolare', 'bruxismo', 'digrigno i denti', 'digrignare i denti', 'serro i denti', 'mascella', 'masseteri', 'masticazione', 'mi si blocca la mandibola', 'mandibola che scrocchia'],
    'Mandibola e muscoli masticatori', ['Mandible', ...P('temporal bone')], tutti(MANDIBOLA_MUSC), 'dolore_muscolare'),
  reg(['tempia', 'tempie', 'muscolo temporale'], 'Tempia (muscolo temporale)', ['Mandible', ...P('temporal bone')], P('temporalis'), 'dolore_muscolare'),
  reg(['viso', 'faccia', 'zigomo', 'zigomi', 'guancia'], 'Viso', P('zygomatic bone', 'nasal bone'), P('masseter', 'zygomaticus major', 'buccinator', 'orbicularis oculi'), 'dolore_muscolare'),
  reg(['naso rotto', 'setto nasale', 'naso'], 'Naso', P('nasal bone'), P('nasalis'), 'dolore_muscolare'),
  reg(['trapezio', 'trapezi', 'tra collo e spalla', 'collo e spalle', 'spalle contratte', 'spalle alte'],
    'Trapezio', ['Axis', ...P('clavicle', 'scapula')], TRAP, 'dolore_muscolare'),

  // ── Spalla ──
  reg(['spalla', 'spalle', 'dolore alla spalla', 'mal di spalla', 'spalla congelata', 'periartrite', 'capsulite adesiva', 'spalla bloccata', 'non riesco ad alzare il braccio'],
    'Spalla', P('scapula', 'clavicle', 'humerus', 'glenoid labrum', 'glenohumeral ligaments'), tutti(DELTOIDE, CUFFIA), 'dolore_articolare'),
  reg(['cuffia dei rotatori', 'cuffia', 'sovraspinato', 'sottospinato', 'sottoscapolare', 'piccolo rotondo', 'lesione della cuffia', 'tendine della spalla', 'conflitto subacromiale'],
    'Cuffia dei rotatori', P('scapula', 'humerus', 'coracoacromial ligament'), CUFFIA, 'dolore_muscolare'),
  reg(['deltoide', 'deltoidi'], 'Deltoide', P('humerus', 'clavicle', 'scapula'), DELTOIDE, 'dolore_muscolare'),
  reg(['acromion', 'acromion clavicolare', 'articolazione acromioclavicolare', 'ac', 'lussazione acromioclavicolare'],
    'Articolazione acromion-clavicola', P('clavicle', 'scapula', 'acromioclavicular ligament', 'conoid ligament', 'trapezoid ligament'), DELTOIDE, 'dolore_articolare'),
  reg(['clavicola', 'clavicole', 'frattura della clavicola', 'clavicola rotta'], 'Clavicola', P('clavicle'), P('subclavius').concat(['Clavicular part of {side} deltoid', 'Clavicular part of {side} pectoralis major']), 'frattura'),
  reg(['scapola', 'scapole', 'dolore alla scapola', 'sotto la scapola', 'tra le scapole', 'tra le spalle', 'dorso alto', 'dorsale alto'],
    'Scapola', P('scapula'), P('rhomboid major', 'rhomboid minor', 'serratus anterior', 'levator scapulae', 'supraspinatus', 'infraspinatus muscle', 'teres major', 'teres minor'), 'dolore_muscolare'),
  reg(['labbro glenoideo', 'slap', 'lussazione della spalla', 'spalla lussata', 'spalla instabile', 'instabilita della spalla'],
    'Spalla (labbro e legamenti)', P('glenoid labrum', 'glenohumeral ligaments', 'scapula', 'humerus'), CUFFIA, 'dolore_articolare'),

  // ── Torace, dorso ──
  reg(['dorso', 'dorsale', 'dorsali', 'schiena alta', 'mal di schiena', 'mal di schiena alto', 'dolore alla schiena', 'schiena', 'dorsalgia', 'vertebre dorsali', 'colonna dorsale', 'tratto dorsale'],
    'Dorso (schiena alta e media)', [tor(1), tor(2), tor(3), tor(4), tor(5), tor(6), tor(7), tor(8), tor(9), tor(10), tor(11), tor(12)], DORSO, 'dolore_muscolare', { lato: 'centrale' }),
  reg(['dorsale basso', 'tra dorsale e lombare', 'giunzione dorso lombare'], 'Passaggio dorso-lombare', [tor(10), tor(11), tor(12), lom(1), lom(2)], tutti(P('iliocostalis lumborum', 'longissimus thoracis', 'multifidus', 'quadratus lumborum', 'latissimus dorsi')), 'dolore_muscolare'),
  reg(['costole', 'costola', 'torace', 'gabbia toracica', 'dolore alle costole', 'costola rotta', 'costole rotte', 'costola incrinata', 'intercostale', 'dolore intercostale', 'fianco'],
    'Costole e torace', COSTOLE, P('serratus anterior', 'external oblique').concat(['External intercostal muscle', 'Internal intercostal muscle']), 'frattura'),
  reg(['sterno', 'frattura dello sterno', 'osso del petto', 'dolore sterno', 'costocondrite', 'cartilagini costali'], 'Sterno', ['Manubrium', 'Body of sternum', 'Xiphoid process'], PETTORALE.slice(1, 2), 'dolore_articolare', { lato: 'centrale' }),
  reg(['petto', 'pettorale', 'pettorali', 'muscolo pettorale', 'dolore al petto muscolare', 'sotto l ascella', 'ascella'], 'Pettorali', P('clavicle', 'humerus'), PETTORALE, 'dolore_muscolare'),
  reg(['dentato', 'dentato anteriore', 'dentato anteriore del torace'], 'Dentato anteriore', COSTOLE.slice(0, 8).concat(P('scapula')), P('serratus anterior'), 'dolore_muscolare'),
  reg(['dorsale largo', 'gran dorsale', 'latissimo'], 'Gran dorsale', P('scapula', 'humerus', 'hip bone'), P('latissimus dorsi'), 'dolore_muscolare'),
  reg(['romboidi', 'romboide', 'tra le scapole'], 'Romboidi', P('scapula'), P('rhomboid major', 'rhomboid minor'), 'dolore_muscolare'),

  // ── Lombare, bacino ──
  reg(['lombare', 'lombari', 'zona lombare', 'lombalgia', 'mal di schiena basso', 'schiena bassa', 'bassa schiena', 'dolore lombare', 'colpo della strega', 'lombosciatalgia', 'reni', 'dolore ai reni', 'dolore sopra il sedere', 'mi si e bloccata la schiena', 'schiena bloccata'],
    'Zona lombare', [lom(1), lom(2), lom(3), lom(4), lom(5), 'Sacrum'], tutti(LOMBARE, P('psoas major')), 'dolore_muscolare', { lato: 'centrale' }),
  reg(['sacro', 'sacroiliaca', 'articolazione sacroiliaca', 'sacroiliaci', 'sacro iliaca', 'bacino', 'dolore al bacino', 'osso sacro', 'bacino storto', 'anche e bacino', 'cresta iliaca'],
    'Sacro e bacino', ['Sacrum', ...P('hip bone', 'sacrotuberous ligament', 'sacrospinous ligament', 'iliolumbar ligament')], tutti(GLUTEI.slice(0, 3), P('quadratus lumborum', 'piriformis')), 'dolore_articolare', { lato: 'centrale' }),
  reg(['coccige', 'coccigodinia', 'osso sacro e coccige', 'caduta sul sedere', 'botta al coccige'], 'Coccige', ['Coccyx', 'Sacrum'], P('coccygeus', 'gluteus maximus'), 'dolore_articolare', { lato: 'centrale' }),
  reg(['pavimento pelvico', 'perineo', 'muscoli pelvici', 'diaframma pelvico'], 'Pavimento pelvico', P('hip bone').concat(['Coccyx']), P('pubococcygeus', 'iliococcygeus', 'puborectalis', 'coccygeus'), 'dolore_muscolare'),
  reg(['addome', 'pancia', 'muscoli addominali', 'addominali', 'dolore addominale muscolare', 'ernia inguinale', 'ernia ombelicale', 'diastasi'],
    'Addome (muscoli)', COSTOLE.slice(6).concat(P('hip bone')), ADDOME, 'dolore_muscolare'),
  reg(['diaframma', 'fiato corto muscolare', 'respiro corto da tensione'], 'Diaframma', COSTOLE.slice(6), ['Diaphragm'], 'dolore_muscolare', { lato: 'centrale' }),

  // ── Anca, coscia ──
  reg(['anca', 'anche', 'dolore all anca', 'mal d anca', 'coxartrosi', 'artrosi all anca', 'conflitto femoro acetabolare', 'anca che scrocchia', 'anca che scatta', 'anca bloccata', 'labbro acetabolare'],
    'Anca', P('hip bone', 'femur', 'acetabular labrum', 'iliofemoral ligament', 'pubofemoral ligament', 'ischiofemoral ligament'), tutti(GLUTEI.slice(0, 3), ILEOPSOAS, P('tensor fasciae latae')), 'dolore_articolare'),
  reg(['gluteo', 'glutei', 'sedere', 'natica', 'natiche', 'dolore al gluteo', 'gluteo medio'], 'Glutei', P('hip bone', 'femur'), GLUTEI.slice(0, 3), 'dolore_muscolare'),
  reg(['piriforme', 'sindrome del piriforme', 'dolore profondo al gluteo', 'rotatori dell anca'], 'Piriforme e rotatori dell’anca', P('hip bone', 'femur'), tutti(P('piriformis', 'gemellus superior', 'gemellus inferior', 'obturator internus', 'obturator externus', 'quadratus femoris')), 'dolore_muscolare'),
  reg(['psoas', 'ileopsoas', 'flessori dell anca', 'inguine', 'dolore all inguine', 'pubalgia', 'pube'], 'Psoas e zona inguinale', P('hip bone', 'femur').concat([lom(1), lom(2), lom(3), lom(4), lom(5)]), tutti(ILEOPSOAS, P('pectineus', 'adductor longus', 'rectus femoris')), 'dolore_muscolare'),
  reg(['adduttori', 'interno coscia', 'dolore interno coscia', 'strappo agli adduttori', 'gracile'], 'Adduttori (interno coscia)', P('hip bone', 'femur'), ADDUTTORI, 'dolore_muscolare'),
  reg(['coscia', 'cosce', 'dolore alla coscia', 'quadricipite', 'quadricipiti', 'davanti alla coscia', 'strappo al quadricipite', 'retto femorale', 'muscolo della coscia'], 'Quadricipite (davanti alla coscia)', P('femur', 'patella'), QUADRICIPITE, 'dolore_muscolare'),
  reg(['bicipite femorale', 'ischiocrurali', 'femorali', 'hamstring', 'hamstrings', 'dietro la coscia', 'dietro coscia', 'retro coscia', 'strappo ai femorali', 'strappo posteriore della coscia', 'muscoli posteriori della coscia', 'semitendinoso', 'semimembranoso'], 'Muscoli dietro la coscia', P('hip bone', 'femur', 'tibia', 'fibula'), HAMSTRING, 'dolore_muscolare'),
  reg(['bandelletta', 'bandelletta ileotibiale', 'it band', 'fascia lata', 'fascia lata della coscia', 'fianco coscia', 'esterno coscia', 'sindrome della bandelletta', 'tensore della fascia lata'], 'Bandelletta ileotibiale', P('hip bone', 'femur', 'tibia', 'iliotibial tract'), P('tensor fasciae latae', 'iliotibial tract', 'gluteus maximus'), 'dolore_muscolare'),
  reg(['femore', 'frattura del femore', 'femore rotto', 'collo del femore', 'frattura del collo del femore', 'osso della coscia'], 'Femore', P('femur'), tutti(QUADRICIPITE, HAMSTRING), 'frattura'),

  // ── Ginocchio ──
  reg(['ginocchio', 'ginocchia', 'dolore al ginocchio', 'mal di ginocchio', 'artrosi al ginocchio', 'gonartrosi', 'ginocchio gonfio', 'ginocchio che cede', 'ginocchio che scrocchia', 'ginocchio bloccato', 'ginocchio dolorante'],
    'Ginocchio', P('femur', 'tibia', 'fibula', 'patella', 'medial meniscus', 'lateral meniscus', 'anterior cruciate ligament', 'posterior cruciate ligament', 'tibial collateral ligament', 'fibular collateral ligament', 'patellar ligament'), tutti(QUADRICIPITE, HAMSTRING, P('popliteus')), 'dolore_articolare'),
  reg(['menisco', 'menischi', 'menisco mediale', 'menisco laterale', 'lesione del menisco', 'meniscopatia', 'menisco rotto', 'menisco operato', 'meniscectomia'],
    'Menisco del ginocchio', P('medial meniscus', 'lateral meniscus', 'femur', 'tibia'), P('popliteus', 'semimembranosus', 'vastus medialis'), 'dolore_articolare'),
  reg(['crociato', 'legamento crociato', 'crociato anteriore', 'lca', 'lcp', 'crociato posteriore', 'rottura del crociato', 'lesione del crociato', 'crociato rotto', 'crociato operato', 'ricostruzione del crociato'],
    'Legamenti crociati del ginocchio', P('anterior cruciate ligament', 'posterior cruciate ligament', 'femur', 'tibia'), tutti(QUADRICIPITE.slice(0, 1), HAMSTRING.slice(0, 2)), 'dolore_articolare'),
  reg(['collaterale', 'legamento collaterale', 'collaterale mediale', 'collaterale laterale', 'lcm', 'lcl', 'distorsione del ginocchio'],
    'Legamenti collaterali del ginocchio', P('tibial collateral ligament', 'fibular collateral ligament', 'femur', 'tibia', 'fibula'), P('vastus medialis', 'sartorius', 'gracilis'), 'dolore_articolare'),
  reg(['rotula', 'rotule', 'patella', 'condropatia', 'condromalacia', 'ginocchio del saltatore', 'tendine rotuleo', 'rotuleo', 'tendinite rotulea', 'dolore davanti al ginocchio', 'dolore sotto la rotula', 'lussazione della rotula'],
    'Rotula e tendine rotuleo', P('patella', 'patellar ligament', 'femur', 'tibia', 'quadriceps tendon'), QUADRICIPITE, 'dolore_articolare'),
  reg(['cavo popliteo', 'dietro il ginocchio', 'cisti di baker', 'popliteo'], 'Dietro il ginocchio', P('femur', 'tibia'), P('popliteus', 'semimembranosus', 'semitendinosus', 'plantaris').concat(['Lateral head of {side} gastrocnemius', 'Medial head of {side} gastrocnemius']), 'dolore_muscolare'),
  reg(['zampa d oca', 'borsite della zampa d oca', 'pes anserinus', 'interno del ginocchio'], 'Zampa d’oca', P('tibia', 'femur'), P('sartorius', 'gracilis', 'semitendinosus'), 'dolore_muscolare'),

  // ── Gamba, caviglia, piede ──
  reg(['gamba', 'gambe', 'dolore alla gamba', 'stinco', 'stinchi', 'tibia', 'periostite', 'shin splints', 'infiammazione dello stinco', 'frattura della tibia', 'frattura tibia perone', 'tibia e perone'],
    'Gamba (tibia e perone)', P('tibia', 'fibula'), tutti(STINCO, PERONEI), 'frattura'),
  reg(['polpaccio', 'polpacci', 'crampi al polpaccio', 'gemelli', 'soleo', 'strappo al polpaccio', 'tricipite della sura', 'dolore al polpaccio', 'polpaccio duro'],
    'Polpaccio', P('tibia', 'fibula', 'calcaneus', 'femur'), POLPACCIO, 'dolore_muscolare'),
  reg(['caviglia', 'caviglie', 'distorsione alla caviglia', 'distorsione della caviglia', 'caviglia gonfia', 'caviglia che cede', 'caviglia storta', 'caviglia instabile', 'dolore alla caviglia', 'legamenti della caviglia', 'malleolo', 'malleoli', 'frattura del malleolo', 'frattura alla caviglia'],
    'Caviglia', P('tibia', 'fibula', 'talus', 'calcaneus', 'anterior talofibular ligament', 'posterior talofibular ligament', 'calcaneofibular ligament', 'deltoid ligament'), tutti(PERONEI, FLESSORI_PIEDE.slice(0, 1), STINCO.slice(0, 1)), 'dolore_articolare'),
  reg(['achille', 'tendine d achille', 'tendine di achille', 'tallone d achille', 'tendinite achillea', 'rottura del tendine d achille', 'tendine d achille rotto'],
    'Tendine d’Achille', P('calcaneal tendon', 'calcaneus'), POLPACCIO, 'dolore_muscolare'),
  reg(['piede', 'piedi', 'dolore al piede', 'dolore ai piedi', 'collo del piede', 'dorso del piede', 'frattura del piede', 'piede rotto', 'piede piatto', 'piede cavo', 'fascite', 'dolore alla pianta del piede', 'pianta del piede', 'pianta', 'arco plantare'],
    'Piede', tutti(TARSO, METATARSI), tutti(PIANTA, STINCO.slice(0, 2), FLESSORI_PIEDE), 'dolore_articolare'),
  reg(['tallone', 'talloni', 'fascite plantare', 'sperone calcaneare', 'dolore al tallone', 'fascia plantare', 'sperone', 'tallonite'],
    'Tallone e fascia plantare', P('calcaneus', 'plantar aponeurosis'), PIANTA, 'dolore_muscolare'),
  reg(['alluce', 'alluce valgo', 'dolore all alluce', 'alluce rigido', 'borsite all alluce', 'primo metatarso'], 'Alluce', [...P('first metatarsal bone', 'medial cuneiform bone'), 'Sesamoid bone of {side} foot'], P('abductor hallucis', 'extensor hallucis longus', 'flexor hallucis longus'), 'dolore_articolare'),
  reg(['metatarso', 'metatarsalgia', 'neuroma di morton', 'dolore avampiede', 'avampiede', 'dita del piede', 'dito del piede', 'dita dei piedi', 'dito del piede rotto', 'mignolo del piede'], 'Avampiede e dita del piede', METATARSI, P('flexor digitorum longus', 'extensor digitorum longus', 'flexor digitorum brevis'), 'dolore_articolare'),

  // ── Braccio, gomito, avambraccio ──
  reg(['braccio', 'braccia', 'dolore al braccio', 'bicipite', 'bicipiti', 'tendine del bicipite', 'strappo al bicipite', 'avanti del braccio', 'muscolo del braccio', 'braccio rotto', 'frattura dell omero', 'omero', 'omero rotto'],
    'Braccio (bicipite e omero)', P('humerus'), BICIPITE, 'dolore_muscolare'),
  reg(['tricipite', 'tricipiti', 'dietro il braccio', 'retro braccio', 'dolore al tricipite', 'tendine del tricipite'], 'Tricipite (dietro il braccio)', P('humerus', 'ulna'), TRICIPITE, 'dolore_muscolare'),
  reg(['gomito', 'gomiti', 'dolore al gomito', 'gomito del tennista', 'epicondilite', 'epicondilite laterale', 'epicondilite mediale', 'gomito del golfista', 'epitrocleite', 'gomito gonfio', 'gomito bloccato', 'frattura del gomito', 'olecrano', 'borsite del gomito', 'gomito rotto', 'frattura del radio', 'testa del radio'],
    'Gomito', P('humerus', 'radius', 'ulna', 'ulnar collateral ligament', 'radial collateral ligament', 'annular ligament of radius'), tutti(ESTENSORI.slice(0, 5), FLESSORI.slice(0, 3), P('supinator'), P('brachialis'), P('anconeus')), 'dolore_articolare'),
  reg(['epicondilite laterale', 'gomito del tennista', 'tennis elbow', 'esterno del gomito', 'dolore esterno gomito'], 'Gomito: parte esterna (epicondilite)', P('humerus', 'radius'), P('extensor carpi radialis brevis', 'extensor carpi radialis longus', 'extensor digitorum', 'supinator', 'brachioradialis'), 'dolore_muscolare'),
  reg(['epicondilite mediale', 'epitrocleite', 'gomito del golfista', 'golfer elbow', 'interno del gomito', 'dolore interno gomito'], 'Gomito: parte interna (epitrocleite)', P('humerus', 'ulna'), FLESSORI, 'dolore_muscolare'),
  reg(['avambraccio', 'avambracci', 'dolore all avambraccio', 'estensori', 'flessori', 'muscoli dell avambraccio', 'avambraccio rotto', 'frattura dell avambraccio', 'radio e ulna', 'frattura radio ulna'],
    'Avambraccio', P('radius', 'ulna'), tutti(ESTENSORI, FLESSORI), 'dolore_muscolare'),

  // ── Polso e mano ──
  reg(['polso', 'polsi', 'dolore al polso', 'polso gonfio', 'polso rotto', 'frattura del polso', 'frattura polso', 'frattura di colles', 'polso del tennista', 'artrosi al polso', 'distorsione al polso', 'polso bloccato', 'scafoide', 'frattura dello scafoide', 'ganglio al polso', 'cisti al polso', 'polso fratturato', 'lesione del polso'],
    'Polso', tutti(P('radius', 'ulna'), CARPO), tutti(P('extensor carpi ulnaris', 'extensor carpi radialis brevis', 'flexor carpi radialis', 'abductor pollicis longus', 'extensor pollicis brevis')), 'dolore_articolare'),
  reg(['mano', 'mani', 'dolore alla mano', 'dolore alle mani', 'mano gonfia', 'mano rotta', 'frattura della mano', 'artrosi alle mani', 'artrite alle mani', 'dita', 'dolore alle dita', 'dita rigide', 'dita gonfie', 'metacarpo', 'metacarpi', 'osso della mano', 'frattura del metacarpo', 'frattura del boxer', 'nocca', 'nocche'],
    'Mano', tutti(CARPO, METACARPI), tutti(P('abductor pollicis brevis', 'opponens pollicis', 'flexor pollicis brevis', 'palmaris longus'), ['Set of dorsal interossei of {side} hand', 'Set of palmar interossei of {side} hand', 'Set of lumbricals of {side} hand']), 'dolore_articolare'),
  reg(['pollice', 'pollici', 'dolore al pollice', 'rizoartrosi', 'artrosi del pollice', 'pollice da smartphone', 'tendinite del pollice', 'de quervain', 'dequervain', 'pollice rotto', 'pollice a scatto', 'pollice bloccato', 'frattura del pollice', 'base del pollice', 'pollice del cacciatore', 'pollice dello sciatore'],
    'Pollice', P('first metacarpal bone', 'trapezium', 'scaphoid'), P('abductor pollicis longus', 'extensor pollicis brevis', 'extensor pollicis longus', 'abductor pollicis brevis', 'opponens pollicis', 'flexor pollicis brevis', 'flexor pollicis longus'), 'dolore_muscolare'),
  reg(['dito a scatto', 'dita a scatto', 'dito che si blocca', 'tenosinovite stenosante', 'dita che si bloccano', 'tendini flessori della mano', 'morbo di dupuytren', 'dupuytren', 'palmo della mano'],
    'Palmo e tendini flessori della mano', tutti(METACARPI), P('flexor digitorum superficialis', 'flexor digitorum profundus', 'palmaris longus'), 'dolore_muscolare'),
  reg(['tunnel carpale', 'sindrome del tunnel carpale', 'tunnel carpale operato', 'operato al tunnel carpale', 'formicolio alla mano', 'formicolio alle dita', 'mano addormentata', 'mani addormentate', 'mi si addormentano le mani', 'dita addormentate', 'intorpidimento alla mano', 'mano che formicola', 'mani che formicolano', 'formicolio al pollice', 'formicolio indice e medio', 'dita che formicolano'],
    'Nervo mediano al polso (tunnel carpale)', CARPO.concat(P('radius', 'ulna')), P('flexor digitorum superficialis', 'flexor carpi radialis', 'palmaris longus', 'abductor pollicis brevis', 'opponens pollicis'), 'lesione_nervo',
    { strutture: ['nerve:mediano', 'nerve:digitali_palmari_mediano', 'nerve:ramo_ricorrente_mediano', 'Flexor retinaculum of {side} wrist'], nervi: ['nerve:mediano', 'nerve:digitali_palmari_mediano', 'nerve:ramo_ricorrente_mediano'] }),
  reg(['canale di guyon', 'guyon', 'mignolo e anulare addormentati', 'formicolio al mignolo', 'formicolio al mignolo e all anulare', 'dita addormentate mignolo', 'mignolo addormentato', 'anulare addormentato', 'mignolo che formicola'],
    'Nervo ulnare (mignolo e anulare)', P('ulna', 'hamate', 'pisiform'), ['Humeral head of {side} flexor carpi ulnaris', 'Ulnar head of {side} flexor carpi ulnaris', '{side} flexor digitorum profundus', 'Abductor digiti minimi of {side} hand'], 'lesione_nervo',
    { strutture: ['nerve:ulnare', 'nerve:ulnare_profondo', 'nerve:ulnare_superficiale', 'nerve:digitali_palmari_ulnare'], nervi: ['nerve:ulnare', 'nerve:ulnare_profondo', 'nerve:ulnare_superficiale', 'nerve:digitali_palmari_ulnare'] }),

  // ── Nervi (nomi e sintomi) ──
  { parole: ['sciatica', 'sciatalgia', 'nervo sciatico', 'dolore che scende lungo la gamba', 'dolore alla gamba che scende', 'dolore dal gluteo al piede', 'lombosciatalgia', 'scossa lungo la gamba', 'sciatico infiammato', 'nervo sciatico infiammato', 'gamba che formicola', 'dolore che parte dalla schiena e scende nella gamba'],
    etichetta: 'Nervo sciatico', strutture: ['nerve:sciatico', 'nerve:tibiale', 'nerve:peroniero_comune', 'nerve:cutaneo_femorale_posteriore'], nervi: ['nerve:sciatico', 'nerve:tibiale', 'nerve:peroniero_comune'], tipo: 'lesione_nervo' },
  { parole: ['peroneo', 'nervo peroneo', 'piede cadente', 'piede che cade', 'non riesco ad alzare la punta del piede', 'sciatico popliteo esterno', 'spe', 'dorso del piede addormentato', 'stinco che formicola', 'formicolio sul dorso del piede'],
    etichetta: 'Nervo peroneo', strutture: ['nerve:peroniero_comune', 'nerve:peroniero_profondo', 'nerve:peroniero_superficiale'], nervi: ['nerve:peroniero_comune', 'nerve:peroniero_profondo', 'nerve:peroniero_superficiale'], tipo: 'lesione_nervo' },
  { parole: ['nervo tibiale', 'tibiale posteriore nervo', 'tunnel tarsale', 'sindrome del tunnel tarsale', 'formicolio alla pianta del piede', 'bruciore sotto il piede', 'pianta del piede che brucia', 'sciatico popliteo interno'],
    etichetta: 'Nervo tibiale', strutture: ['nerve:tibiale', 'nerve:plantare_mediale', 'nerve:plantare_laterale', 'nerve:digitali_plantari_mediale', 'nerve:digitali_plantari_laterale'], nervi: ['nerve:tibiale', 'nerve:plantare_mediale', 'nerve:plantare_laterale'], tipo: 'lesione_nervo' },
  { parole: ['nervo surale', 'surale', 'nervo sural'], etichetta: 'Nervo surale', strutture: ['nerve:surale', 'nerve:cutaneo_surale_mediale', 'nerve:cutaneo_surale_laterale'], nervi: ['nerve:surale'], tipo: 'lesione_nervo' },
  { parole: ['femorale', 'nervo femorale', 'cruralgia', 'crurale', 'dolore davanti alla coscia che scende', 'nervo crurale', 'sciatica anteriore', 'cruralgia lombare', 'formicolio davanti alla coscia'],
    etichetta: 'Nervo femorale', strutture: ['nerve:femorale', 'nerve:safeno'], nervi: ['nerve:femorale', 'nerve:safeno'], tipo: 'lesione_nervo' },
  { parole: ['meralgia', 'meralgia parestesica', 'formicolio alla coscia', 'esterno coscia formicola', 'coscia addormentata', 'cutaneo femorale laterale', 'bruciore alla coscia', 'bruciore esterno coscia'],
    etichetta: 'Nervo cutaneo laterale della coscia', strutture: ['nerve:cutaneo_femorale_laterale'], nervi: ['nerve:cutaneo_femorale_laterale'], tipo: 'lesione_nervo' },
  { parole: ['nervo otturatorio', 'otturatorio', 'dolore interno coscia che irradia', 'dolore irradiato interno coscia'], etichetta: 'Nervo otturatorio', strutture: ['nerve:otturatorio'], nervi: ['nerve:otturatorio'], tipo: 'lesione_nervo' },
  { parole: ['nervo safeno', 'safeno', 'formicolio all interno della gamba', 'formicolio interno ginocchio'], etichetta: 'Nervo safeno', strutture: ['nerve:safeno'], nervi: ['nerve:safeno'], tipo: 'lesione_nervo' },
  { parole: ['pudendo', 'nervo pudendo', 'nevralgia del pudendo', 'dolore perineale', 'dolore pelvico cronico', 'dolore pelvico nervo', 'dolore al perineo che brucia'], etichetta: 'Nervo pudendo', strutture: ['nerve:pudendo', 'nerve:perineale', 'nerve:rettali_inferiori'], nervi: ['nerve:pudendo'], tipo: 'lesione_nervo' },
  { parole: ['nervo mediano', 'mediano', 'lesione del mediano', 'mano benedicente', 'mano della scimmia', 'perdita di forza del pollice', 'sindrome del pronatore'],
    etichetta: 'Nervo mediano', strutture: ['nerve:mediano', 'nerve:interosseo_anteriore', 'nerve:ramo_ricorrente_mediano', 'nerve:digitali_palmari_mediano', 'nerve:radice_mediale_mediano'], nervi: ['nerve:mediano', 'nerve:interosseo_anteriore'], tipo: 'lesione_nervo' },
  { parole: ['nervo ulnare', 'ulnare', 'nervo del gomito', 'nervo della botta al gomito', 'osso matto', 'ossicino del gomito', 'formicolio al gomito', 'solco ulnare', 'sindrome del tunnel cubitale', 'tunnel cubitale', 'mano ad artiglio'],
    etichetta: 'Nervo ulnare', strutture: ['nerve:ulnare', 'nerve:ulnare_profondo', 'nerve:ulnare_superficiale', 'nerve:ramo_dorsale_ulnare', 'nerve:digitali_palmari_ulnare'], nervi: ['nerve:ulnare'], tipo: 'lesione_nervo' },
  { parole: ['nervo radiale', 'radiale', 'mano cadente', 'polso cadente', 'paralisi del radiale', 'paralisi del sabato sera', 'paralisi del sabato sera', 'non riesco ad aprire la mano', 'non riesco ad alzare il polso', 'dorso della mano addormentato', 'formicolio sul dorso della mano', 'nervo interosseo posteriore', 'sindrome del supinatore'],
    etichetta: 'Nervo radiale', strutture: ['nerve:radiale', 'nerve:radiale_superficiale', 'nerve:interosseo_posteriore', 'nerve:digitali_dorsali_radiale'], nervi: ['nerve:radiale', 'nerve:radiale_superficiale', 'nerve:interosseo_posteriore'], tipo: 'lesione_nervo' },
  { parole: ['nervo ascellare', 'ascellare', 'lesione dell ascellare', 'dopo la lussazione della spalla formicolio', 'spalla che non si alza dopo lussazione'], etichetta: 'Nervo ascellare', strutture: ['nerve:ascellare'], nervi: ['nerve:ascellare'], tipo: 'lesione_nervo' },
  { parole: ['nervo muscolocutaneo', 'muscolocutaneo', 'formicolio all esterno dell avambraccio', 'bicipite non risponde'], etichetta: 'Nervo muscolocutaneo', strutture: ['nerve:muscolocutaneo', 'nerve:cutaneo_laterale_avambraccio'], nervi: ['nerve:muscolocutaneo'], tipo: 'lesione_nervo' },
  { parole: ['nervo soprascapolare', 'soprascapolare', 'sindrome del soprascapolare', 'dolore profondo alla spalla dietro'], etichetta: 'Nervo soprascapolare', strutture: ['nerve:soprascapolare'], nervi: ['nerve:soprascapolare'], tipo: 'lesione_nervo' },
  { parole: ['dentato lungo', 'nervo toracico lungo', 'scapola alata', 'scapola che sporge', 'scapola sporgente', 'scapola a farfalla'], etichetta: 'Nervo toracico lungo (scapola alata)', strutture: ['nerve:toracico_lungo'], nervi: ['nerve:toracico_lungo'], tipo: 'lesione_nervo' },
  { parole: ['plesso brachiale', 'plesso brachiale lesione', 'sindrome dello stretto toracico', 'stretto toracico', 'sindrome dello scaleno', 'scaleni', 'braccio che formicola', 'braccio che si addormenta', 'braccio addormentato', 'formicolio al braccio', 'formicolio al braccio e alla mano', 'cervicobrachialgia', 'brachialgia', 'nevralgia cervico brachiale', 'dolore che dal collo scende al braccio', 'dolore dal collo al braccio', 'costa cervicale', 'dolore al braccio che parte dal collo'],
    etichetta: 'Plesso brachiale (dal collo al braccio)', strutture: ['nerve:tronco_superiore', 'nerve:tronco_medio', 'nerve:tronco_inferiore', 'nerve:corda_laterale', 'nerve:corda_posteriore', 'nerve:corda_mediale', 'nerve:radice_T1_plesso'], nervi: ['nerve:tronco_superiore', 'nerve:tronco_medio', 'nerve:tronco_inferiore'], tipo: 'lesione_nervo' },
  { parole: ['nevralgia occipitale', 'nervo occipitale', 'nevralgia di arnold', 'occipitale grande', 'dolore dietro la testa che brucia', 'cefalea occipitale', 'dolore alla nuca che sale'],
    etichetta: 'Nervi occipitali', strutture: ['nerve:grande_occipitale', 'nerve:piccolo_occipitale', 'nerve:sottoccipitale'], nervi: ['nerve:grande_occipitale', 'nerve:piccolo_occipitale'], tipo: 'lesione_nervo' },
  { parole: ['nevralgia del trigemino', 'trigemino', 'nervo trigemino', 'dolore al viso a scossa', 'dolore a scossa al viso', 'scossa al viso', 'dolore alla faccia a scossa', 'dolore al nervo del viso', 'nervo mascellare', 'nervo mandibolare'],
    etichetta: 'Nervo trigemino (viso)', strutture: ['nerve:trigemino', 'nerve:mascellare', 'nerve:mandibolare', 'nerve:infraorbitario', 'nerve:mentale', 'nerve:alveolare_inferiore'], nervi: ['nerve:trigemino', 'nerve:mascellare', 'nerve:mandibolare'], tipo: 'lesione_nervo' },
  { parole: ['paralisi facciale', 'nervo facciale', 'faciale', 'bocca storta', 'paralisi di bell', 'viso asimmetrico', 'faccia che non si muove', 'metà viso paralizzata'],
    etichetta: 'Nervo facciale', strutture: ['nerve:faciale', 'nerve:faciale_cervicale', 'nerve:faciale_temporale', 'nerve:faciale_marginale', 'nerve:faciale_zigomatico', 'nerve:faciale_buccale'], nervi: ['nerve:faciale'], tipo: 'lesione_nervo' },
  { parole: ['nervo accessorio', 'accessorio', 'spalla cadente dopo intervento al collo', 'trapezio non funziona'], etichetta: 'Nervo accessorio', strutture: ['nerve:accessorio'], nervi: ['nerve:accessorio'], tipo: 'lesione_nervo' },
  { parole: ['nevralgia intercostale', 'nervi intercostali', 'herpes zoster', 'fuoco di sant antonio', 'dolore a cintura', 'dolore a fascia al torace', 'dolore tra le costole', 'dolore intercostale che brucia', 'nevralgia post erpetica'],
    etichetta: 'Nervi intercostali (dolore a cintura)', strutture: Array.from({ length: 11 }, (_, i) => `nerve:intercostale_T${i + 1}`), nervi: Array.from({ length: 11 }, (_, i) => `nerve:intercostale_T${i + 1}`), tipo: 'lesione_nervo' },
  { parole: ['nervo frenico', 'frenico', 'singhiozzo', 'dolore alla spalla da diaframma'], etichetta: 'Nervo frenico', strutture: ['nerve:frenico', 'nerve:plesso_cervicale'], nervi: ['nerve:frenico'], tipo: 'lesione_nervo' },
  { parole: ['cauda equina', 'coda di cavallo', 'sindrome della cauda equina', 'sindrome della coda di cavallo', 'midollo spinale', 'lesione midollare', 'midollo', 'lesione del midollo', 'paraplegia', 'tetraplegia'],
    etichetta: 'Midollo spinale e cauda equina', strutture: ['nerve:midollo_spinale', 'nerve:cono_midollare', 'nerve:cauda_equina'], nervi: ['nerve:midollo_spinale', 'nerve:cauda_equina'], tipo: 'lesione_nervo', lato: 'centrale' },
  { parole: ['nervo vago', 'vago', 'nervo laringeo', 'nervo ricorrente'], etichetta: 'Nervo vago', strutture: ['nerve:vago'], nervi: ['nerve:vago'], tipo: 'lesione_nervo' },
  { parole: ['nervo ileoinguinale', 'ileoinguinale', 'dolore inguine dopo intervento', 'dolore dopo ernia inguinale', 'nervo ileoipogastrico', 'ileoipogastrico', 'nervo genitofemorale', 'genitofemorale'], etichetta: 'Nervi della zona inguinale', strutture: ['nerve:ileoinguinale', 'nerve:ileoipogastrico', 'nerve:genitofemorale'], nervi: ['nerve:ileoinguinale', 'nerve:ileoipogastrico', 'nerve:genitofemorale'], tipo: 'lesione_nervo' },
  { parole: ['nervo gluteo superiore', 'gluteo superiore', 'iniezione nel gluteo', 'danno dopo iniezione', 'iniezione sciatico', 'lesione da iniezione'], etichetta: 'Nervi dei glutei', strutture: ['nerve:gluteo_superiore', 'nerve:gluteo_inferiore', 'nerve:sciatico'], nervi: ['nerve:gluteo_superiore', 'nerve:gluteo_inferiore'], tipo: 'lesione_nervo' },
  { parole: ['nervo spinale', 'radice nervosa', 'radicolopatia', 'radicolite', 'radice schiacciata', 'nervo pizzicato', 'nervo schiacciato nella schiena', 'ernia che preme sul nervo', 'compressione radicolare'],
    etichetta: 'Radici nervose della colonna', strutture: ['nerve:spinale_C5', 'nerve:spinale_C6', 'nerve:spinale_C7', 'nerve:spinale_L4', 'nerve:spinale_L5', 'nerve:spinale_S1'], nervi: ['nerve:spinale_C5', 'nerve:spinale_C6', 'nerve:spinale_C7', 'nerve:spinale_L4', 'nerve:spinale_L5', 'nerve:spinale_S1'], tipo: 'lesione_nervo' },

  // ── Interventi e dispositivi comuni ──
  reg(['protesi d anca', 'protesi anca', 'protesi dell anca', 'anca artificiale', 'artroprotesi d anca', 'artroprotesi dell anca', 'protesi all anca', 'protesi totale d anca', 'anca protesizzata', 'sostituzione dell anca', 'protesi anca sinistra', 'protesi anca destra'],
    'Protesi d’anca', P('hip bone', 'femur'), GLUTEI.slice(0, 3), 'protesi'),
  reg(['protesi di ginocchio', 'protesi al ginocchio', 'protesi del ginocchio', 'ginocchio artificiale', 'artroprotesi di ginocchio', 'artroprotesi del ginocchio', 'ginocchio protesizzato', 'protesi totale di ginocchio', 'protesi monocompartimentale', 'sostituzione del ginocchio', 'protesi ginocchio sinistro', 'protesi ginocchio destro'],
    'Protesi di ginocchio', P('femur', 'tibia', 'patella'), QUADRICIPITE, 'protesi'),
  reg(['protesi di spalla', 'protesi alla spalla', 'protesi della spalla', 'spalla artificiale', 'protesi inversa di spalla', 'protesi di omero'], 'Protesi di spalla', P('scapula', 'humerus'), DELTOIDE, 'protesi'),
  reg(['protesi di caviglia', 'protesi alla caviglia', 'artrodesi della caviglia', 'caviglia artificiale'], 'Protesi di caviglia', P('tibia', 'talus', 'fibula'), PERONEI, 'protesi'),
  reg(['protesi di gomito', 'protesi al gomito', 'gomito artificiale'], 'Protesi di gomito', P('humerus', 'ulna', 'radius'), BICIPITE, 'protesi'),
  reg(['protesi di polso', 'protesi al polso', 'artrodesi del polso'], 'Protesi di polso', tutti(P('radius'), CARPO), ESTENSORI.slice(0, 3), 'protesi'),
  reg(['placca alla gamba', 'placca nella gamba', 'placca e viti alla gamba', 'chiodo nella gamba', 'chiodo al femore', 'chiodo nel femore', 'chiodo endomidollare', 'chiodo nella tibia', 'viti nella tibia', 'viti e placche alla gamba'],
    'Placca o chiodo alla gamba', P('femur', 'tibia', 'fibula'), tutti(QUADRICIPITE, HAMSTRING), 'protesi'),
  reg(['placca al polso', 'placca e viti al polso', 'viti al polso', 'placca nel polso', 'placca al radio', 'placca all avambraccio', 'placca nell avambraccio', 'placche all avambraccio'], 'Placca al polso o all’avambraccio', P('radius', 'ulna'), ESTENSORI.slice(0, 3), 'protesi'),
  reg(['placca all omero', 'viti all omero', 'chiodo all omero', 'placca nel braccio', 'chiodo nel braccio', 'placca alla spalla', 'viti alla spalla', 'placca alla clavicola', 'viti alla clavicola', 'placca clavicola'], 'Placca o chiodo alla spalla o al braccio', P('humerus', 'clavicle', 'scapula'), BICIPITE, 'protesi'),
  reg(['placca alla caviglia', 'viti alla caviglia', 'placca e viti alla caviglia', 'viti al malleolo', 'placca al malleolo', 'placca al piede', 'viti al piede', 'viti all alluce', 'viti nell alluce'], 'Placca o viti alla caviglia o al piede', P('tibia', 'fibula', 'talus', 'calcaneus', 'first metatarsal bone'), PERONEI, 'protesi'),
  reg(['viti alla schiena', 'barre alla schiena', 'barra alla schiena', 'fusione vertebrale', 'artrodesi lombare', 'stabilizzazione vertebrale', 'viti nella colonna', 'viti peduncolari', 'ferri nella schiena', 'ferri alla schiena', 'ferri nella colonna', 'cage lombare', 'protesi discale', 'protesi del disco'],
    'Viti o barre alla colonna', [lom(3), lom(4), lom(5), 'Sacrum', discoDi(lom(4)), discoDi(lom(5))], LOMBARE, 'protesi', { lato: 'centrale' }),
  reg(['viti al collo', 'placca al collo', 'placca cervicale', 'fusione cervicale', 'artrodesi cervicale', 'protesi cervicale', 'protesi del disco cervicale'], 'Placca o fusione cervicale', [cerv(4), cerv(5), cerv(6), cerv(7), discoDi(cerv(5)), discoDi(cerv(6))], COLLO, 'protesi', { lato: 'centrale' }),
  reg(['pacemaker', 'defibrillatore', 'stent', 'valvola cardiaca', 'bypass', 'intervento al cuore', 'cuore operato'], 'Dispositivo o intervento al torace', ['Body of sternum', 'Manubrium', ...COSTOLE.slice(0, 5)], PETTORALE.slice(1, 2), 'protesi', { lato: 'centrale', attenzione: true }),
  reg(['intervento allo sterno', 'sternotomia', 'sterno aperto', 'cicatrice sul petto', 'cicatrice sullo sterno'], 'Sterno (dopo intervento)', ['Body of sternum', 'Manubrium', 'Xiphoid process'], PETTORALE.slice(1, 2), 'intervento', { lato: 'centrale' }),
  reg(['taglio cesareo', 'cesareo', 'cicatrice cesareo', 'cicatrice addominale', 'intervento all addome', 'appendicectomia', 'appendicite operata', 'isterectomia', 'operata di appendicite', 'addome operato', 'cicatrice sulla pancia', 'laparotomia', 'laparoscopia', 'ernia operata', 'intervento di ernia', 'colecistectomia', 'operata alla pancia'],
    'Addome (dopo intervento)', P('hip bone'), ADDOME, 'intervento', { attenzione: true }),
  reg(['mastectomia', 'intervento al seno', 'operata al seno', 'seno operato', 'tumore al seno operato', 'linfonodi ascellari asportati', 'svuotamento ascellare', 'linfedema al braccio', 'cicatrice al seno', 'quadrantectomia', 'protesi al seno', 'ricostruzione del seno'],
    'Torace e ascella (dopo intervento al seno)', COSTOLE.slice(0, 6), PETTORALE, 'intervento', { attenzione: true }),
  reg(['tiroide operata', 'tiroidectomia', 'intervento alla tiroide', 'cicatrice al collo', 'collo operato', 'intervento al collo'], 'Collo (dopo intervento)', ['Hyoid bone', 'Thyroid cartilage', cerv(6), cerv(7)], P('sternohyoid', 'sternothyroid', 'sternocleidomastoid', 'omohyoid', 'platysma'), 'intervento', { lato: 'centrale', attenzione: true }),
  reg(['intervento alla mandibola', 'mandibola operata', 'placca alla mandibola', 'viti alla mandibola', 'frattura della mandibola', 'mandibola rotta', 'chirurgia ortognatica', 'impianti dentali', 'denti del giudizio', 'estrazione dei denti'], 'Mandibola (dopo intervento o frattura)', ['Mandible'], P('masseter', 'medial pterygoid', 'temporalis'), 'intervento'),
  reg(['intervento al naso', 'setto deviato operato', 'rinoplastica', 'naso operato', 'setto nasale operato'], 'Naso (dopo intervento)', P('nasal bone'), P('nasalis'), 'intervento'),
  reg(['bacino rotto', 'frattura del bacino', 'frattura del sacro', 'frattura dell anca', 'anca rotta', 'frattura del cotile', 'frattura pubica', 'frattura dell ileo', 'frattura dell ischio', 'frattura del pube'], 'Bacino o anca (frattura)', ['Sacrum', ...P('hip bone', 'femur')], GLUTEI.slice(0, 3), 'frattura'),
  reg(['frattura vertebrale', 'vertebra rotta', 'crollo vertebrale', 'frattura da compressione', 'schiacciamento della vertebra', 'vertebra schiacciata', 'cedimento vertebrale', 'vertebra fratturata', 'frattura della colonna', 'colonna rotta', 'frattura lombare', 'frattura dorsale', 'frattura cervicale', 'frattura del collo vertebra', 'frattura L1', 'frattura L2', 'frattura D12', 'frattura T12'],
    'Vertebre (frattura)', [tor(11), tor(12), lom(1), lom(2), lom(3)], LOMBARE, 'frattura', { lato: 'centrale', attenzione: true }),
  reg(['frattura del cranio', 'cranio rotto', 'trauma cranico', 'botta in testa', 'commozione cerebrale', 'caduta in testa', 'testa rotta', 'trauma alla testa', 'cranio fratturato'], 'Cranio', ['Frontal bone', 'Occipital bone', 'Sphenoid bone', ...P('parietal bone', 'temporal bone')], SOTTOOCCIPITALI, 'frattura', { lato: 'centrale', attenzione: true }),

  // ── Ernie e dischi (generate sotto) ──
  reg(['ernia del disco', 'ernie del disco', 'ernia discale', 'ernie discali', 'discopatia', 'protrusione discale', 'protrusione', 'protrusioni', 'disco', 'dischi', 'ernia lombare', 'bulging', 'bulging discale', 'degenerazione discale', 'discartrosi', 'ernia alla schiena', 'ernie alla schiena'],
    'Dischi della colonna', [], LOMBARE, 'dolore_articolare', { strutture: [discoDi(lom(3)), discoDi(lom(4)), discoDi(lom(5))], ossa: [discoDi(lom(3)), discoDi(lom(4)), discoDi(lom(5)), lom(3), lom(4), lom(5)], lato: 'centrale' }),
  reg(['ernia cervicale', 'ernie cervicali', 'ernia del collo', 'ernia al collo', 'protrusione cervicale', 'discopatia cervicale', 'artrosi cervicale', 'cervicoartrosi', 'ernia c5 c6', 'ernia c6 c7'], 'Dischi del collo', [], COLLO, 'dolore_articolare',
    { strutture: [discoDi(cerv(4)), discoDi(cerv(5)), discoDi(cerv(6)), discoDi(cerv(7))], ossa: [discoDi(cerv(4)), discoDi(cerv(5)), discoDi(cerv(6)), discoDi(cerv(7)), cerv(5), cerv(6), cerv(7)], lato: 'centrale' }),
  reg(['ernia dorsale', 'ernie dorsali', 'discopatia dorsale', 'ernia al dorso'], 'Dischi del dorso', [], DORSO, 'dolore_articolare',
    { strutture: [tor(6), tor(7), tor(8), tor(9)].map(discoDi), ossa: [tor(6), tor(7), tor(8), tor(9)].map(discoDi).concat([tor(6), tor(7), tor(8), tor(9)]), lato: 'centrale' }),
  reg(['scoliosi', 'scoliotico', 'cifosi', 'iperlordosi', 'lordosi', 'iperlordosi lombare', 'ipercifosi', 'gobba', 'colonna storta', 'schiena curva', 'schiena storta', 'colonna vertebrale', 'vertebre', 'artrosi alla schiena', 'artrosi della colonna', 'spondilolistesi', 'spondilosi', 'spondilolisi', 'stenosi del canale', 'stenosi lombare', 'canale stretto', 'stenosi vertebrale', 'listesi'],
    'Colonna vertebrale', [cerv(3), cerv(4), cerv(5), cerv(6), cerv(7), tor(3), tor(6), tor(9), tor(12), lom(2), lom(4), 'Sacrum'], tutti(LOMBARE, DORSO.slice(0, 5)), 'dolore_articolare', { lato: 'centrale' }),
  reg(['osteoporosi', 'ossa fragili', 'osteopenia'], 'Colonna e femore (ossa)', [lom(1), lom(2), lom(3), ...P('femur', 'hip bone')], LOMBARE, 'altro'),
  reg(['fibromialgia', 'dolore diffuso', 'dolori diffusi', 'dolore in tutto il corpo', 'dolori ovunque', 'dolore generalizzato', 'stanchezza muscolare', 'dolori muscolari diffusi', 'tutto il corpo dolorante'],
    'Dolore diffuso (colonna e schiena)', [], tutti(COLLO.slice(0, 2), TRAP, DORSO.slice(0, 3), LOMBARE.slice(0, 2), GLUTEI.slice(0, 2)), 'dolore_muscolare', { strutture: tutti(COLLO.slice(0, 2), TRAP, DORSO.slice(0, 3), LOMBARE.slice(0, 2), GLUTEI.slice(0, 2)), lato: 'entrambi' }),
];

// Ernie per livello (es. "ernia L4-L5", "L5-S1", "C5-C6", "D8-D9"):
// il disco "of <vertebra>" è quello sotto la vertebra nominata.
const LIVELLI = [];
const cervLivelli = [[3, 4], [4, 5], [5, 6], [6, 7]]; // C3-C4 … C6-C7 (C7-T1: disco "of seventh cervical")
for (const [a, b] of cervLivelli) {
  LIVELLI.push({ nome: `C${a}-C${b}`, discoVert: cerv(a), ossa: [cerv(a), cerv(b)], zona: 'cervicale' });
}
LIVELLI.push({ nome: 'C7-D1', discoVert: cerv(7), ossa: [cerv(7), tor(1)], zona: 'cervicale', alias: ['c7-t1', 'c7 t1', 'c7/t1', 'c7-t1', 'c7 d1', 'c7/d1'] });
for (let t = 1; t <= 10; t += 1) {
  LIVELLI.push({ nome: `D${t}-D${t + 1}`, discoVert: tor(t), ossa: [tor(t), tor(t + 1)], zona: 'dorsale', alias: [`t${t}-t${t + 1}`, `t${t} t${t + 1}`, `t${t}/t${t + 1}`] });
}
for (let l = 1; l <= 4; l += 1) {
  LIVELLI.push({ nome: `L${l}-L${l + 1}`, discoVert: lom(l), ossa: [lom(l), lom(l + 1)], zona: 'lombare' });
}
LIVELLI.push({ nome: 'L5-S1', discoVert: lom(5), ossa: [lom(5), 'Sacrum'], zona: 'lombare', alias: ['l5 s1', 'l5/s1', 'l5s1'] });

const VOCI_LIVELLI = LIVELLI.map(({ nome, discoVert, ossa, zona, alias = [] }) => {
  const chiaro = nome.toLowerCase();
  const sep = chiaro.replace('-', ' ');
  const slash = chiaro.replace('-', '/');
  const unito = chiaro.replace('-', '');
  const base = [chiaro, sep, slash, unito, ...alias];
  const parole = [];
  base.forEach((b) => {
    parole.push(b, `ernia ${b}`, `ernie ${b}`, `ernia del disco ${b}`, `protrusione ${b}`, `discopatia ${b}`, `disco ${b}`);
  });
  return {
    parole,
    etichetta: `Disco ${nome} (${zona})`,
    strutture: [discoDi(discoVert), ...ossa],
    tipo: 'dolore_articolare',
    lato: 'centrale',
  };
});

export const VOCI = [...VOCI_BASE, ...VOCI_LIVELLI];
