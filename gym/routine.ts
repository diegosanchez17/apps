// Routine 03 (December 2026), from Rutina_3_Empuje_Tiron_Pierna.pdf.
// Days are listed in the recommended training order; the app suggests them in that sequence.

export interface Exercise {
  id: string;
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
  notes?: string;
}

export interface Day {
  id: string;
  letter: string;
  name: string;
  shortName: string;
  focus: string;
  exercises: Exercise[];
}

export interface Plan {
  id: string;
  name: string;
  days: Day[];
}

const HEAVY_REST = 150;  // 2-3 min on the main lift (first exercise of each day)
const REST = 75;         // 1-1:30 min on the rest

const ex = (id: string, name: string, sets: number, reps: string, notes: string, heavy = false): Exercise =>
  ({ id, name, sets, reps, notes, restSeconds: heavy ? HEAVY_REST : REST });

const PUSH: Day = {
  id: 'push', letter: 'A', name: 'Empuje', shortName: 'Empuje', focus: 'Pecho · hombro · tríceps',
  exercises: [
    ex('bench', 'Press banca plano con barra', 4, '6-8', 'Básico pesado del día', true),
    ex('incline-db', 'Press inclinado con mancuernas', 3, '8-10', 'Pecho superior'),
    ex('ohp', 'Press militar', 3, '8-10', 'Hombro anterior'),
    ex('cable-lateral', 'Elevación lateral en polea', 3, '12-15', 'Hombro lateral · controla la bajada'),
    ex('skullcrusher', 'Rompecráneos', 3, '8-10', 'Tríceps'),
  ],
};

const PULL: Day = {
  id: 'pull', letter: 'B', name: 'Tirón', shortName: 'Tirón', focus: 'Espalda · hombro post. · bíceps',
  exercises: [
    ex('assisted-pullup', 'Dominada asistida · agarre neutro', 4, '6-8', 'Básico pesado del día · palmas enfrentadas', true),
    ex('t-row', 'Remo en T', 3, '8-10', 'Grosor de espalda · espalda neutra'),
    ex('lat-pulldown', 'Jalón en polea · agarre prono ancho', 3, '10-12', 'Anchura de espalda'),
    ex('reverse-pec-deck', 'Pec deck inverso', 3, '12-15', 'Hombro posterior'),
    ex('bayesian-curl', 'Curl bayesian en polea', 3, '10-12', 'Bíceps en estiramiento'),
  ],
};

export const PLANS: Plan[] = [
  {
    id: 'option-a',
    name: 'Opción A · 3 días',
    days: [
      PUSH,
      {
        id: 'legs', letter: 'C', name: 'Pierna', shortName: 'Pierna', focus: 'Glúteo · cuádriceps · femoral',
        exercises: [
          ex('smith-squat', 'Sentadilla profunda en Smith', 4, '6-8', 'Básico pesado del día', true),
          ex('hip-thrust', 'Hip thrust', 4, '8-10', 'Glúteo'),
          ex('rdl', 'Peso muerto rumano', 3, '8-10', 'Femoral y glúteo'),
          ex('smith-bulgarian', 'Búlgaras en Smith', 3, '8-10', 'Por pierna'),
          ex('lying-leg-curl', 'Curl femoral tumbado', 3, '10-12', 'Femoral'),
        ],
      },
      PULL,
    ],
  },
  {
    id: 'option-b',
    name: 'Opción B · 4 días',
    days: [
      {
        id: 'quads', letter: 'D', name: 'Cuádriceps y femoral', shortName: 'Cuádriceps', focus: 'Pierna',
        exercises: [
          ex('hack-squat', 'Sentadilla hack profunda', 4, '6-8', 'Básico pesado del día', true),
          ex('smith-bulgarian', 'Búlgaras en Smith', 3, '8-10', 'Por pierna'),
          ex('lying-leg-curl', 'Curl femoral tumbado', 3, '10-12', 'Femoral'),
          ex('single-leg-extension', 'Extensión de cuádriceps unilateral', 3, '12-15', 'Por pierna'),
          ex('adductor', 'Aductores', 3, '12-15', 'Interior del muslo'),
        ],
      },
      PUSH,
      {
        id: 'glutes', letter: 'C', name: 'Glúteo', shortName: 'Glúteo', focus: 'Glúteo · cadena posterior',
        exercises: [
          ex('hip-thrust', 'Hip thrust', 4, '6-8', 'Básico pesado del día', true),
          ex('rdl', 'Peso muerto rumano', 3, '8-10', 'Femoral y glúteo'),
          ex('glute-hyperextension', 'Hiperextensión de glúteo', 3, '10-12', 'Espalda redondeada, aprieta glúteo'),
          ex('glute-kickback', 'Patada de glúteo en máquina', 3, '12-15', 'Por pierna'),
          ex('abductor', 'Abductores', 3, '12-15', 'Glúteo medio'),
        ],
      },
      PULL,
    ],
  },
];

export const GUIDELINES = [
  { title: 'Doble progresión', text: 'Cuando completes todas las series en el tope del rango, sube el peso y vuelve al mínimo.' },
  { title: 'Intensidad', text: 'Termina cada serie a 1-2 repeticiones del fallo. En los aislamientos puedes llegar al fallo en la última.' },
  { title: 'Descansos', text: '2-3 min en los básicos (el primero de cada día) · 1-1:30 min en el resto.' },
];
