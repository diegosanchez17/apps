// The movements to warm up before a workout, and which ones each day gets: always the same for the same day of a routine.
// Their figures are gym/warmups/<id>.mp4 and .webp, recorded by scripts/gym-figure with the left side moving.
import type { BankIndex } from './bank';
import { activeRoutine, draftKey, type GymData, type RoutineDay } from './data';
import { musclesOf, type Stretch } from './stretches';

const moving = true as const;

export const WARMUPS: readonly Stretch[] = [
  // Standing.
  {
    id: 'marcha', name: 'Marcha con rodillas altas', focus: ['Flexores de cadera', 'Recto femoral', 'Gemelos'], perSide: false, floor: false, moving,
    steps: ['De pie, sube una rodilla hasta la altura de la cadera.', 'Bájala y sube la otra, con los brazos acompañando.', 'Empieza despacio y acelera un poco cada vez.'],
    mistake: 'Echar el tronco hacia atrás para subir más la rodilla.',
  },
  {
    id: 'tobillo-pared', name: 'Tobillo en la pared', focus: ['Sóleo', 'Gemelos'], perSide: true, floor: false, moving,
    steps: ['Apoya las manos en la pared y adelanta un pie, a un palmo de ella.', 'Lleva la rodilla de delante hacia la pared.', 'Vuelve atrás y repite, sin parar.'],
    mistake: 'Despegar el talón de delante.',
  },
  {
    id: 'balanceo-frontal', name: 'Balanceo de pierna adelante y atrás', focus: ['Isquiotibiales', 'Flexores de cadera', 'Glúteo mayor'], perSide: true, floor: false, moving,
    steps: ['Agárrate a algo firme con una mano.', 'Balancea la pierna estirada adelante y atrás.', 'Gana altura poco a poco, con el tronco quieto.'],
    mistake: 'Arquear la espalda cuando la pierna va atrás.',
  },
  {
    id: 'balanceo-lateral', name: 'Balanceo de pierna a los lados', focus: ['Glúteo medio', 'Aductores'], perSide: true, floor: false, moving,
    steps: ['Apoya las dos manos en algo firme, delante de ti.', 'Balancea la pierna hacia fuera.', 'Al volver, crúzala por delante de la otra.'],
    mistake: 'Inclinar el cuerpo hacia el lado contrario.',
  },
  {
    id: 'bisagra', name: 'Bisagra de cadera', focus: ['Isquiotibiales', 'Glúteo mayor', 'Erectores espinales'], perSide: false, floor: false, moving,
    steps: ['De pie, manos en la cadera y rodillas algo flexionadas.', 'Lleva la cadera atrás y baja el pecho, con la espalda recta.', 'Sube apretando los glúteos.'],
    mistake: 'Redondear la espalda.',
  },
  {
    id: 'sentadilla', name: 'Sentadilla sin peso', focus: ['Cuádriceps', 'Glúteo mayor'], perSide: false, floor: false, moving,
    steps: ['Pies a la anchura de los hombros y brazos al frente.', 'Baja despacio, con las rodillas hacia las puntas de los pies.', 'Sube sin parar y baja un poco más cada vez.'],
    mistake: 'Levantar los talones.',
  },
  {
    id: 'circulos-brazos', name: 'Círculos de brazos', focus: ['Deltoides lateral', 'Deltoides anterior', 'Trapecio superior'], perSide: false, floor: false, moving,
    steps: ['De pie, deja los brazos estirados a los lados.', 'Súbelos por delante y bájalos por detrás, en círculos grandes.', 'A mitad de tiempo, cambia de sentido.'],
    mistake: 'Arquear la espalda cuando los brazos están arriba.',
  },
  {
    id: 'angeles-pared', name: 'Ángeles en la pared', focus: ['Deltoides lateral', 'Trapecio inferior', 'Manguito rotador'], perSide: false, floor: false, moving,
    steps: ['Apoya la espalda y la cabeza en la pared.', 'Sube los brazos doblados, con las manos cerca de la pared.', 'Sigue hasta casi estirarlos y vuelve a bajar.'],
    mistake: 'Despegar la zona lumbar de la pared.',
  },
  {
    id: 'juntar-omoplatos', name: 'Juntar omóplatos', focus: ['Romboides', 'Trapecio medio'], perSide: false, floor: false, moving,
    steps: ['De pie, estira los brazos al frente.', 'Lleva los codos atrás y junta los omóplatos.', 'Vuelve al frente y deja que se separen.'],
    mistake: 'Subir los hombros hacia las orejas.',
  },
  {
    id: 'rotacion-hombro', name: 'Rotación de hombro', focus: ['Manguito rotador', 'Deltoides posterior'], perSide: false, floor: false, moving,
    steps: ['Pega los codos al cuerpo, doblados en ángulo recto.', 'Abre las manos hacia fuera sin mover los codos.', 'Vuelve al centro despacio.'],
    mistake: 'Separar los codos del cuerpo.',
  },
  {
    id: 'flexiones-pared', name: 'Flexiones en la pared', focus: ['Pectoral mayor', 'Tríceps', 'Deltoides anterior'], perSide: false, floor: false, moving,
    steps: ['Apoya las manos en la pared, a la altura del pecho.', 'Dobla los codos y acerca el pecho, con el cuerpo recto.', 'Empuja hasta estirar los brazos.'],
    mistake: 'Dejar caer la cadera hacia la pared.',
  },
  // On the floor.
  {
    id: 'puente', name: 'Puente de glúteo', focus: ['Glúteo mayor', 'Isquiotibiales'], perSide: false, floor: true, moving,
    steps: ['Boca arriba, dobla las rodillas y apoya los pies.', 'Sube la cadera hasta alinearla con hombros y rodillas.', 'Aprieta los glúteos arriba y baja despacio.'],
    mistake: 'Subir arqueando la espalda.',
  },
  {
    id: 'gato-camello', name: 'Gato y camello', focus: ['Erectores espinales', 'Recto abdominal'], perSide: false, floor: true, moving,
    steps: ['A cuatro patas, manos bajo los hombros y rodillas bajo la cadera.', 'Redondea la espalda y mete la cabeza.', 'Luego húndela despacio y mira al frente.'],
    mistake: 'Doblar los codos.',
  },
  {
    id: 'giro-cuatro-patas', name: 'Giro de espalda a cuatro patas', focus: ['Oblicuos', 'Romboides', 'Trapecio medio'], perSide: true, floor: true, moving,
    steps: ['A cuatro patas, lleva una mano a la nuca.', 'Baja el codo hacia el brazo de apoyo.', 'Ábrelo hacia el techo, siguiéndolo con la mirada.'],
    mistake: 'Mover la cadera hacia un lado.',
  },
];

const FIRST = 'marcha';

// The bank's muscles → their movements, the first one before the second ones of any muscle.
export const WARM_BY_MUSCLE: Readonly<Record<string, readonly string[]>> = {
  'Glúteos': ['puente', 'sentadilla'],
  'Cuádriceps': ['sentadilla', 'tobillo-pared'],
  Femorales: ['bisagra', 'balanceo-frontal'],
  Aductores: ['sentadilla', 'balanceo-lateral'],
  Abductores: ['balanceo-lateral', 'puente'],
  Gemelos: ['tobillo-pared', 'sentadilla'],
  Lumbares: ['bisagra', 'gato-camello'],
  Dorsales: ['circulos-brazos', 'giro-cuatro-patas'],
  'Espalda media': ['juntar-omoplatos', 'gato-camello'],
  Pecho: ['flexiones-pared', 'angeles-pared'],
  Hombros: ['circulos-brazos', 'rotacion-hombro'],
  'Tríceps': ['flexiones-pared', 'circulos-brazos'],
  'Bíceps': ['circulos-brazos', 'rotacion-hombro'],
  Antebrazos: ['circulos-brazos', 'rotacion-hombro'],
  Trapecios: ['juntar-omoplatos', 'circulos-brazos'],
  Abdomen: ['gato-camello', 'puente'],
};

// Short on purpose: a long warm-up ends up skipped.
const MOST = 5;

export function warmupFor(day: Pick<RoutineDay, 'exercises'>, data: Pick<GymData, 'exercises'>, bank: BankIndex): Stretch[] {
  const muscles = musclesOf(day, data, bank).map((muscle) => WARM_BY_MUSCLE[muscle] ?? []);
  if (!muscles.length) return [];
  const wanted = [FIRST, ...[0, 1].flatMap((turn) => muscles.flatMap((own) => own[turn] ?? []))];
  const picked = new Set([...new Set(wanted)].slice(0, MOST));
  return WARMUPS.filter(({ id }) => picked.has(id));
}

// The warm-up to offer now for a day of the active routine: none once a set is ticked. One already done stays, to do it again.
export function warmupNow(data: GymData, day: RoutineDay, bank: BankIndex | undefined): Stretch[] {
  const draft = data.drafts[draftKey(activeRoutine(data).id, day.id)];
  const hasBegun = Object.values(draft?.entries ?? {}).flat().some((set) => set.done);
  return !bank || hasBegun ? [] : warmupFor(day, data, bank);
}
