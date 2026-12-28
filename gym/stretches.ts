// The stretches for after a workout, and which ones each day gets: always the same for the same day of a routine.
// Their figures are gym/stretches/<id>.mp4 and .webp, recorded by scripts/gym-figure with the left side stretched.
import { bankSheetFor, type BankIndex } from './bank';
import { findDay, type GymData, type RoutineDay, type Session } from './data';

export interface Stretch {
  id: string;
  name: string;
  // Read by figure-muscles.ts for the colours of the figure, as in the bank: the first line in strong blue.
  focus: string[];
  steps: string[];
  mistake: string;
  // Held once per side.
  perSide: boolean;
  floor: boolean;
  // Done moving all the time (warmups.ts), not held still.
  moving?: true;
}

export const STRETCHES: readonly Stretch[] = [
  // Standing.
  {
    id: 'abrazo', name: 'Abrazo al frente', focus: ['Trapecio medio', 'Romboides'], perSide: false, floor: false,
    steps: ['De pie, entrelaza los dedos delante del pecho.', 'Empuja las manos hacia delante y redondea la parte alta de la espalda.', 'Deja caer la cabeza y nota cómo se separan los omóplatos.'],
    mistake: 'Subir los hombros hacia las orejas.',
  },
  {
    id: 'dorsal-soporte', name: 'Dorsal agarrado a un soporte', focus: ['Dorsal ancho', 'Redondo mayor'], perSide: true, floor: false,
    steps: ['Agárrate a un soporte firme a la altura del pecho.', 'Lleva la cadera hacia atrás hasta estirar el brazo del todo.', 'Deja caer el peso atrás, con las rodillas algo flexionadas.'],
    mistake: 'Tirar con el brazo en vez de dejarlo suelto.',
  },
  {
    id: 'pecho-marco', name: 'Pecho en el marco de una puerta', focus: ['Pectoral mayor', 'Deltoides anterior'], perSide: true, floor: false,
    steps: ['Apoya el antebrazo en el marco, con el codo a la altura del hombro.', 'Da un paso adelante con el pie contrario.', 'Avanza el pecho despacio hasta notar tensión.'],
    mistake: 'Arquear la espalda para avanzar más.',
  },
  {
    id: 'manos-atras', name: 'Manos atrás entrelazadas', focus: ['Pectoral mayor', 'Deltoides anterior'], perSide: false, floor: false,
    steps: ['De pie, entrelaza los dedos detrás de la espalda.', 'Estira los codos y junta los omóplatos.', 'Sube las manos un poco, con el pecho abierto.'],
    mistake: 'Inclinar el cuerpo adelante para subir más las manos.',
  },
  {
    id: 'brazo-cruzado', name: 'Brazo cruzado por delante', focus: ['Deltoides posterior', 'Deltoides lateral'], perSide: true, floor: false,
    steps: ['Cruza el brazo estirado por delante del pecho.', 'Con el otro brazo, acércalo hacia ti por encima del codo.', 'Mantén el hombro bajo.'],
    mistake: 'Girar el tronco hacia el lado del brazo.',
  },
  {
    id: 'triceps-nuca', name: 'Codo detrás de la cabeza', focus: ['Tríceps'], perSide: true, floor: false,
    steps: ['Sube el brazo y dobla el codo, con la mano hacia la espalda.', 'Con la otra mano, tira suave del codo hacia la cabeza.', 'Mira al frente, sin bajar la cabeza.'],
    mistake: 'Arquear la zona lumbar.',
  },
  {
    id: 'biceps-pared', name: 'Brazo atrás en la pared', focus: ['Bíceps', 'Deltoides anterior'], perSide: true, floor: false,
    steps: ['De lado a la pared, apoya la palma detrás de ti, a la altura del hombro.', 'Estira el codo.', 'Gira el pecho despacio hacia el lado contrario.'],
    mistake: 'Doblar el codo o subir el hombro.',
  },
  {
    id: 'antebrazo', name: 'Antebrazo, tirando de los dedos', focus: ['Flexores de la muñeca'], perSide: true, floor: false,
    steps: ['Estira el brazo al frente con la palma hacia delante y los dedos arriba.', 'Con la otra mano, tira de los dedos hacia ti.', 'Mantén el codo estirado.'],
    mistake: 'Tirar de golpe: la muñeca se lleva la tensión.',
  },
  {
    id: 'trapecio', name: 'Oreja al hombro', focus: ['Trapecio superior', 'Elevador de la escápula'], perSide: true, floor: false,
    steps: ['Inclina la cabeza hacia un lado, llevando la oreja al hombro.', 'Apoya la mano de ese lado en la cabeza y deja que pese.', 'Baja el hombro contrario.'],
    mistake: 'Tirar fuerte de la cabeza.',
  },
  {
    id: 'cuadriceps-pie', name: 'Talón al glúteo', focus: ['Cuádriceps'], perSide: true, floor: false,
    steps: ['De pie, apóyate en algo firme con una mano.', 'Agárrate el pie y lleva el talón hacia el glúteo.', 'Junta las rodillas y aprieta el glúteo.'],
    mistake: 'Abrir la rodilla hacia fuera o arquear la espalda.',
  },
  {
    id: 'gemelo-pared', name: 'Gemelo en la pared', focus: ['Gemelos', 'Sóleo'], perSide: true, floor: false,
    steps: ['Apoya las manos en la pared y lleva una pierna atrás, estirada.', 'Clava el talón de atrás en el suelo, con la punta al frente.', 'Dobla la rodilla de delante y acércate a la pared.'],
    mistake: 'Levantar el talón de atrás.',
  },
  // On the floor, from the knees to the back.
  {
    id: 'zancada', name: 'Zancada con la rodilla en el suelo', focus: ['Recto femoral', 'Flexores de cadera'], perSide: true, floor: true,
    steps: ['Apoya una rodilla en el suelo y adelanta el otro pie.', 'Mete la pelvis y aprieta el glúteo de la pierna de atrás.', 'Avanza la cadera despacio, con el tronco recto.'],
    mistake: 'Hundir la zona lumbar para bajar más.',
  },
  {
    id: 'nino', name: 'Postura del niño', focus: ['Dorsal ancho', 'Erectores espinales'], perSide: false, floor: true,
    steps: ['De rodillas, siéntate sobre los talones.', 'Baja el pecho y camina con las manos hacia delante.', 'Apoya la frente y suelta el aire despacio.'],
    mistake: 'Despegar la cadera de los talones para llegar más lejos.',
  },
  {
    id: 'cobra', name: 'Cobra', focus: ['Recto abdominal', 'Oblicuos'], perSide: false, floor: true,
    steps: ['Boca abajo, apoya las manos a los lados del pecho.', 'Sube el pecho poco a poco, con la cadera en el suelo.', 'Lleva los hombros abajo y mira al frente.'],
    mistake: 'Subir tanto que te moleste la zona lumbar.',
  },
  {
    id: 'mariposa', name: 'Mariposa', focus: ['Aductores', 'Pectíneo y grácil'], perSide: false, floor: true,
    steps: ['Sentado, junta las plantas de los pies.', 'Agárrate los pies y alarga la espalda.', 'Deja caer las rodillas hacia el suelo.'],
    mistake: 'Hacer rebotes con las rodillas.',
  },
  {
    id: 'femoral-sentado', name: 'Sentado, una pierna estirada', focus: ['Isquiotibiales', 'Gemelos'], perSide: true, floor: true,
    steps: ['Sentado, estira una pierna y apoya el otro pie en el muslo.', 'Inclínate desde la cadera, con la espalda larga.', 'Llega con las manos hasta donde puedas.'],
    mistake: 'Encorvarse para tocar el pie.',
  },
  {
    id: 'giro-sentado', name: 'Giro sentado', focus: ['Glúteo medio', 'Glúteo mayor', 'Oblicuos'], perSide: true, floor: true,
    steps: ['Sentado, cruza una pierna por encima de la otra, con el pie en el suelo.', 'Abraza la rodilla con el brazo contrario.', 'Gira el tronco hacia la pierna cruzada, con la espalda recta.'],
    mistake: 'Levantar el glúteo del suelo.',
  },
  {
    id: 'femoral-tumbado', name: 'Pierna en alto, tumbado', focus: ['Isquiotibiales', 'Gemelos'], perSide: true, floor: true,
    steps: ['Boca arriba, dobla una pierna con el pie en el suelo.', 'Sube la otra y agárrala por detrás del muslo.', 'Estira la rodilla hasta notar tensión y acércala.'],
    mistake: 'Levantar la cadera del suelo.',
  },
  {
    id: 'figura-4', name: 'Glúteo tumbado, pierna cruzada', focus: ['Glúteo mayor', 'Glúteo medio'], perSide: true, floor: true,
    steps: ['Boca arriba, cruza el tobillo sobre la rodilla contraria.', 'Agarra por detrás el muslo de la pierna de abajo.', 'Tira de él hacia el pecho, con la cabeza relajada.'],
    mistake: 'Empujar la rodilla cruzada con fuerza.',
  },
  {
    id: 'rodilla-hombro', name: 'Rodilla al hombro contrario', focus: ['Glúteo mayor', 'Glúteo medio'], perSide: true, floor: true,
    steps: ['Boca arriba, estira una pierna en el suelo.', 'Agarra la otra rodilla con las dos manos.', 'Llévala en diagonal hacia el hombro contrario.'],
    mistake: 'Girar la cadera y despegarla del suelo.',
  },
  {
    id: 'rodillas-pecho', name: 'Rodillas al pecho', focus: ['Erectores espinales', 'Glúteo mayor'], perSide: false, floor: true,
    steps: ['Boca arriba, lleva las dos rodillas al pecho.', 'Abrázalas por debajo de la rodilla.', 'Pega la zona lumbar al suelo y respira hondo.'],
    mistake: 'Levantar la cabeza y tensar el cuello.',
  },
];

// The bank's muscles → their stretches, the first one always and the second one when there is room.
export const BY_MUSCLE: Readonly<Record<string, readonly string[]>> = {
  'Glúteos': ['figura-4', 'rodilla-hombro'],
  'Cuádriceps': ['cuadriceps-pie', 'zancada'],
  Femorales: ['femoral-tumbado', 'femoral-sentado'],
  Aductores: ['mariposa'],
  Abductores: ['giro-sentado'],
  Gemelos: ['gemelo-pared'],
  Lumbares: ['rodillas-pecho'],
  Dorsales: ['nino', 'dorsal-soporte'],
  'Espalda media': ['abrazo'],
  Pecho: ['pecho-marco', 'manos-atras'],
  Hombros: ['brazo-cruzado'],
  'Tríceps': ['triceps-nuca'],
  'Bíceps': ['biceps-pared'],
  Antebrazos: ['antebrazo'],
  Trapecios: ['trapecio'],
  Abdomen: ['cobra'],
};

// The main muscles of a day, the most worked first.
export function musclesOf(day: Pick<RoutineDay, 'exercises'>, data: Pick<GymData, 'exercises'>, bank: BankIndex): string[] {
  const sets = new Map<string, number>();
  for (const { exerciseId, sets: count } of day.exercises) {
    const def = data.exercises[exerciseId];
    for (const muscle of (def && bankSheetFor(def, bank))?.primary ?? []) sets.set(muscle, (sets.get(muscle) ?? 0) + count);
  }
  return [...sets].sort(([, a], [, b]) => b - a).map(([muscle]) => muscle);
}

const ENOUGH = 5, MOST = 6;
// Read from the routine, not from what was done today, so a day always brings the same ones: one per main muscle, the
// most worked first, and second ones of those when they are few. Empty when the bank knows none of its exercises.
export function stretchesFor(day: Pick<RoutineDay, 'exercises'>, data: Pick<GymData, 'exercises'>, bank: BankIndex): Stretch[] {
  const muscles = musclesOf(day, data, bank).map((muscle) => BY_MUSCLE[muscle] ?? []);
  const picked = new Set(muscles.flatMap(([first]) => first ?? []).slice(0, MOST));
  for (const [, second] of muscles) if (second && picked.size < ENOUGH) picked.add(second);
  // In the order of the list: standing first, so nobody gets down on the floor twice.
  return STRETCHES.filter(({ id }) => picked.has(id));
}


// Those of a workout already saved: the ones of its day as the routine has it.
export function stretchesOf(data: GymData, bank: BankIndex | undefined, session: Session): Stretch[] {
  const day = findDay(data, session.routineId, session.dayId);
  return bank && day ? stretchesFor(day, data, bank) : [];
}
