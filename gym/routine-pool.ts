// What «Crear automáticamente» chooses from (routine-maker.ts): a hand-picked part of the bank, by muscle. The bank has
// hundreds of exercises, many of them rare; here only the usual ones, grouped by movement so a workout never does the
// same thing twice. Movements go from the one a workout should not miss to the ones that round it off, and so do the
// exercises of each. A movement two muscles share keeps its name in both.

export const KITS = {
  gym: { label: 'Gimnasio', hint: 'Con máquinas, poleas y barras.' },
  dumbbells: { label: 'Mancuernas', hint: 'Contando también con un banco.' },
  none: { label: 'Sin material', hint: 'Solo tu cuerpo y, como mucho, una silla.' },
} as const;
export type Kit = keyof typeof KITS;

// `big`: several joints, the lifts a workout starts with. `small`: one joint. `core`: abs, by reps. `hold`: abs, by time.
export type Role = 'big' | 'small' | 'core' | 'hold';

export type Move = { move: string; role: Role } & Partial<Record<Kit, readonly string[]>>;

export const POOL: Record<string, readonly Move[]> = {
  Pecho: [
    { move: 'press-plano', role: 'big',
      gym: ['Barbell_Bench_Press_-_Medium_Grip', 'Dumbbell_Bench_Press', 'Leverage_Chest_Press', 'Smith_Machine_Bench_Press'],
      dumbbells: ['Dumbbell_Bench_Press', 'Dumbbell_Bench_Press_with_Neutral_Grip'], none: ['Pushups', 'Push-Up_Wide'] },
    { move: 'press-inclinado', role: 'big',
      gym: ['Incline_Dumbbell_Press', 'Barbell_Incline_Bench_Press_-_Medium_Grip', 'Smith_Machine_Incline_Bench_Press', 'Leverage_Incline_Chest_Press'],
      dumbbells: ['Incline_Dumbbell_Press', 'Hammer_Grip_Incline_DB_Bench_Press'], none: ['Push-Ups_With_Feet_Elevated'] },
    { move: 'aperturas', role: 'small', gym: ['Butterfly', 'Cable_Crossover', 'Dumbbell_Flyes'], dumbbells: ['Dumbbell_Flyes'] },
    { move: 'press-declinado', role: 'big', gym: ['Dips_-_Chest_Version', 'Leverage_Decline_Chest_Press', 'Decline_Barbell_Bench_Press'],
      dumbbells: ['Decline_Dumbbell_Bench_Press'], none: ['Incline_Push-Up'] },
    { move: 'aperturas-altas', role: 'small', gym: ['Low_Cable_Crossover', 'Incline_Dumbbell_Flyes', 'Incline_Cable_Flye'], dumbbells: ['Incline_Dumbbell_Flyes'] },
    { move: 'pullover-pecho', role: 'small', gym: ['Bent-Arm_Dumbbell_Pullover'], dumbbells: ['Bent-Arm_Dumbbell_Pullover'] },
  ],
  Espalda: [
    { move: 'jalon', role: 'big',
      gym: ['Wide-Grip_Lat_Pulldown', 'V-Bar_Pulldown', 'Underhand_Cable_Pulldowns', 'Pullups', 'Close-Grip_Front_Lat_Pulldown', 'Chin-Up'] },
    { move: 'remo', role: 'big', gym: ['Seated_Cable_Rows', 'Bent_Over_Barbell_Row', 'T-Bar_Row_with_Handle', 'Leverage_Iso_Row'],
      dumbbells: ['Bent_Over_Two-Dumbbell_Row', 'Bent_Over_Two-Dumbbell_Row_With_Palms_In'] },
    { move: 'pullover-espalda', role: 'small', gym: ['Straight-Arm_Pulldown'] },
    { move: 'remo-una-mano', role: 'big', gym: ['One-Arm_Dumbbell_Row', 'Seated_One-arm_Cable_Pulley_Rows'], dumbbells: ['One-Arm_Dumbbell_Row'] },
    { move: 'remo-apoyado', role: 'big', gym: ['Lying_T-Bar_Row', 'Dumbbell_Incline_Row', 'Leverage_High_Row'], dumbbells: ['Dumbbell_Incline_Row'] },
    { move: 'retraccion', role: 'small', dumbbells: ['Middle_Back_Shrug'] },
  ],
  Hombro: [
    { move: 'press-hombro', role: 'big',
      gym: ['Dumbbell_Shoulder_Press', 'Standing_Military_Press', 'Leverage_Shoulder_Press', 'Smith_Machine_Overhead_Shoulder_Press', 'Arnold_Dumbbell_Press'],
      dumbbells: ['Dumbbell_Shoulder_Press', 'Arnold_Dumbbell_Press'] },
    { move: 'lateral', role: 'small', gym: ['Side_Lateral_Raise', 'Standing_Low-Pulley_Deltoid_Raise', 'Seated_Side_Lateral_Raise'],
      dumbbells: ['Side_Lateral_Raise', 'Seated_Side_Lateral_Raise'] },
    { move: 'posterior', role: 'small', gym: ['Face_Pull', 'Reverse_Machine_Flyes', 'Cable_Rear_Delt_Fly', 'Reverse_Flyes'],
      dumbbells: ['Reverse_Flyes', 'Seated_Bent-Over_Rear_Delt_Raise'] },
    { move: 'frontal', role: 'small', gym: ['Front_Cable_Raise', 'Front_Dumbbell_Raise', 'Front_Plate_Raise'],
      dumbbells: ['Front_Dumbbell_Raise', 'Front_Two-Dumbbell_Raise'] },
    { move: 'menton', role: 'big', gym: ['Upright_Barbell_Row'] },
    { move: 'rotacion', role: 'small', gym: ['External_Rotation_with_Cable'], dumbbells: ['External_Rotation'] },
  ],
  Trapecio: [
    { move: 'encogimientos', role: 'small', gym: ['Barbell_Shrug', 'Dumbbell_Shrug', 'Leverage_Shrug', 'Cable_Shrugs'], dumbbells: ['Dumbbell_Shrug'] },
    { move: 'menton', role: 'big', gym: ['Upright_Cable_Row', 'Smith_Machine_Upright_Row'], dumbbells: ['Standing_Dumbbell_Upright_Row'] },
  ],
  Bíceps: [
    { move: 'curl', role: 'small', gym: ['Barbell_Curl', 'EZ-Bar_Curl', 'Dumbbell_Bicep_Curl', 'Standing_Biceps_Cable_Curl', 'Dumbbell_Alternate_Bicep_Curl'],
      dumbbells: ['Dumbbell_Bicep_Curl', 'Dumbbell_Alternate_Bicep_Curl'] },
    { move: 'martillo', role: 'small', gym: ['Hammer_Curls', 'Cable_Hammer_Curls_-_Rope_Attachment', 'Cross_Body_Hammer_Curl'],
      dumbbells: ['Hammer_Curls', 'Cross_Body_Hammer_Curl'] },
    { move: 'predicador', role: 'small', gym: ['Preacher_Curl', 'Machine_Preacher_Curls', 'Cable_Preacher_Curl', 'One_Arm_Dumbbell_Preacher_Curl'],
      dumbbells: ['Concentration_Curls'] },
    { move: 'curl-estirado', role: 'small', gym: ['Incline_Dumbbell_Curl', 'Standing_One-Arm_Cable_Curl'], dumbbells: ['Incline_Dumbbell_Curl'] },
    { move: 'curl-invertido', role: 'small', gym: ['Reverse_Barbell_Curl'], dumbbells: ['Zottman_Curl'] },
  ],
  Tríceps: [
    { move: 'extension-abajo', role: 'small', gym: ['Triceps_Pushdown', 'Triceps_Pushdown_-_Rope_Attachment', 'Triceps_Pushdown_-_V-Bar_Attachment'],
      dumbbells: ['Tricep_Dumbbell_Kickback'] },
    { move: 'fondos', role: 'big', gym: ['Dip_Machine', 'Close-Grip_Barbell_Bench_Press', 'Dips_-_Triceps_Version'],
      dumbbells: ['Dumbbell_Floor_Press'], none: ['Bench_Dips'] },
    { move: 'sobre-la-cabeza', role: 'small', gym: ['Cable_Rope_Overhead_Triceps_Extension', 'Standing_Dumbbell_Triceps_Extension'],
      dumbbells: ['Standing_Dumbbell_Triceps_Extension', 'Dumbbell_One-Arm_Triceps_Extension'] },
    { move: 'press-frances', role: 'small', gym: ['EZ-Bar_Skullcrusher', 'Lying_Dumbbell_Tricep_Extension'], dumbbells: ['Lying_Dumbbell_Tricep_Extension'] },
    { move: 'triceps-una-mano', role: 'small', gym: ['Cable_One_Arm_Tricep_Extension', 'Reverse_Grip_Triceps_Pushdown'], dumbbells: ['Tate_Press'] },
    { move: 'flexion-cerrada', role: 'big', none: ['Push-Ups_-_Close_Triceps_Position'] },
    { move: 'plancha-triceps', role: 'small', none: ['Body-Up'] },
  ],
  Antebrazo: [
    { move: 'flexion-muneca', role: 'small', gym: ['Palms-Up_Barbell_Wrist_Curl_Over_A_Bench', 'Cable_Wrist_Curl', 'Seated_Dumbbell_Palms-Up_Wrist_Curl'],
      dumbbells: ['Seated_Dumbbell_Palms-Up_Wrist_Curl', 'Palms-Up_Dumbbell_Wrist_Curl_Over_A_Bench'] },
    { move: 'extension-muneca', role: 'small', gym: ['Palms-Down_Wrist_Curl_Over_A_Bench', 'Seated_Dumbbell_Palms-Down_Wrist_Curl'],
      dumbbells: ['Seated_Dumbbell_Palms-Down_Wrist_Curl', 'Palms-Down_Dumbbell_Wrist_Curl_Over_A_Bench'] },
    { move: 'agarre', role: 'small', gym: ['Wrist_Roller', 'Plate_Pinch'] },
  ],
  Abdomen: [
    { move: 'crunch', role: 'core', gym: ['Cable_Crunch', 'Ab_Crunch_Machine', 'Decline_Crunch', 'Crunches'],
      dumbbells: ['Crunches', 'Tuck_Crunch', 'Sit-Up'], none: ['Crunches', 'Tuck_Crunch', 'Sit-Up'] },
    { move: 'abdomen-inferior', role: 'core', gym: ['Hanging_Leg_Raise', 'Knee_Hip_Raise_On_Parallel_Bars', 'Reverse_Crunch', 'Flat_Bench_Lying_Leg_Raise', 'Cable_Reverse_Crunch'],
      dumbbells: ['Reverse_Crunch', 'Flat_Bench_Lying_Leg_Raise', 'Bent-Knee_Hip_Raise'], none: ['Reverse_Crunch', 'Bent-Knee_Hip_Raise', 'Bottoms_Up'] },
    { move: 'oblicuos', role: 'core', gym: ['Russian_Twist', 'Standing_Cable_Wood_Chop', 'Air_Bike', 'Oblique_Crunches_-_On_The_Floor'],
      dumbbells: ['Russian_Twist', 'Air_Bike', 'Alternate_Heel_Touchers'], none: ['Air_Bike', 'Russian_Twist', 'Alternate_Heel_Touchers', 'Cross-Body_Crunch'] },
    { move: 'plancha', role: 'hold', gym: ['Plank'], dumbbells: ['Plank'], none: ['Plank'] },
    { move: 'estabilidad', role: 'core', gym: ['Pallof_Press', 'Dead_Bug'], dumbbells: ['Dead_Bug'], none: ['Dead_Bug'] },
    { move: 'rueda', role: 'core', gym: ['Ab_Roller', 'Barbell_Ab_Rollout'] },
    { move: 'plancha-lateral', role: 'hold', gym: ['Side_Bridge'], dumbbells: ['Side_Bridge'], none: ['Side_Bridge'] },
    { move: 'navaja', role: 'core', gym: ['Jackknife_Sit-Up'], dumbbells: ['Jackknife_Sit-Up'], none: ['Jackknife_Sit-Up'] },
    { move: 'flexion-lateral', role: 'core', dumbbells: ['Dumbbell_Side_Bend'] },
  ],
  Lumbar: [
    { move: 'hiperextension', role: 'small', gym: ['Hyperextensions_Back_Extensions'] },
    { move: 'bisagra', role: 'big', gym: ['Barbell_Deadlift', 'Rack_Pulls'] },
  ],
  Cuádriceps: [
    { move: 'sentadilla', role: 'big', gym: ['Barbell_Squat', 'Hack_Squat', 'Smith_Machine_Squat'], dumbbells: ['Dumbbell_Squat'], none: ['Bodyweight_Squat'] },
    { move: 'extension-pierna', role: 'small', gym: ['Leg_Extensions', 'Single-Leg_Leg_Extension'] },
    { move: 'prensa', role: 'big', gym: ['Leg_Press'] },
    { move: 'zancada', role: 'big', gym: ['Dumbbell_Lunges', 'Smith_Single-Leg_Split_Squat', 'Split_Squat_with_Dumbbells'],
      dumbbells: ['Dumbbell_Lunges', 'Split_Squat_with_Dumbbells', 'Dumbbell_Rear_Lunge'], none: ['Bodyweight_Walking_Lunge'] },
    { move: 'subida-cajon', role: 'big', gym: ['Dumbbell_Step_Ups'], dumbbells: ['Dumbbell_Step_Ups'] },
    { move: 'salto', role: 'big', none: ['Freehand_Jump_Squat'] },
  ],
  Femoral: [
    { move: 'bisagra', role: 'big', gym: ['Romanian_Deadlift', 'Stiff-Legged_Dumbbell_Deadlift', 'Smith_Machine_Stiff-Legged_Deadlift'],
      dumbbells: ['Stiff-Legged_Dumbbell_Deadlift'] },
    { move: 'curl-femoral', role: 'small', gym: ['Lying_Leg_Curls', 'Seated_Leg_Curl', 'Standing_Leg_Curl'],
      dumbbells: ['Platform_Hamstring_Slides'], none: ['Platform_Hamstring_Slides'] },
    { move: 'buenos-dias', role: 'big', gym: ['Good_Morning'] },
  ],
  Glúteo: [
    { move: 'puente', role: 'big', gym: ['Barbell_Hip_Thrust', 'Barbell_Glute_Bridge'], dumbbells: ['Butt_Lift_Bridge'], none: ['Butt_Lift_Bridge'] },
    { move: 'patada', role: 'small', gym: ['One-Legged_Cable_Kickback', 'Glute_Kickback'], dumbbells: ['Glute_Kickback'], none: ['Glute_Kickback'] },
    { move: 'pull-through', role: 'small', gym: ['Pull_Through'] },
    { move: 'puente-una-pierna', role: 'small', gym: ['Single_Leg_Glute_Bridge'], dumbbells: ['Single_Leg_Glute_Bridge'], none: ['Single_Leg_Glute_Bridge'] },
  ],
  'Aductores y abductores': [
    { move: 'aductor', role: 'small', gym: ['Thigh_Adductor', 'Cable_Hip_Adduction'] },
    { move: 'abductor', role: 'small', gym: ['Thigh_Abductor'] },
  ],
  Gemelo: [
    { move: 'gemelo-de-pie', role: 'small', gym: ['Standing_Calf_Raises', 'Calf_Press_On_The_Leg_Press_Machine', 'Smith_Machine_Calf_Raise'],
      dumbbells: ['Standing_Dumbbell_Calf_Raise'] },
    { move: 'gemelo-sentado', role: 'small', gym: ['Seated_Calf_Raise'], dumbbells: ['Dumbbell_Seated_One-Leg_Calf_Raise'] },
  ],
};
