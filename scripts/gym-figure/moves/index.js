// The recorded movements, by the exercise's id in the bank. Each one follows the steps written on its sheet.
import { benchLegRaise } from './bench-legs.js';
import { backExtension } from './back-extension.js';
import { benchPress, closeGripPress, dumbbellPress, neutralPress, widePress } from './bench-press.js';
import { barPushdown, cableCurl, reverseCableCurl, reversePushdown, ropeCurl, ropePushdown, vPushdown } from './cable-arms.js';
import { cableRaise, crossover, facePull } from './cable-shoulders.js';
import { barbellCalf, dumbbellCalf, seatedCalfRaise, standingCalf } from './calf-raise.js';
import { chinUp } from './chin-up.js';
import { alternateCurl, alternateHammerCurl, alternateInclineCurl, barbellCurl, closeCurl, curl, hammerCurl, inclineCurl, inclineHammerCurl, reverseCurl, reverseDumbbellCurl, seatedCurl, wideCurl, zBarCurl, zottmanCurl } from './curl.js';
import { deadlift, sumoDeadlift } from './deadlift.js';
import { airSquat, dumbbellSquat, gobletSquat, plieSquat } from './deep-squat.js';
import { closePushUp, crunch, plank, pushUp, sitUp, widePushUp } from './floor.js';
import { fly, inclineFly, reverseFly, seatedReverseFly } from './fly.js';
import { doubleFrontRaise, frontRaise, plateRaise } from './front-raise.js';
import { crossedSquat, frontSquat } from './front-squat.js';
import { floorBridge, gluteBridge, singleBridge } from './glute-bridge.js';
import { chestDip, dip, legRaise } from './hanging.js';
import { dumbbellHinge, goodMorning, hinge, stiffLegs } from './hinge.js';
import { hipThrust } from './hip-thrust.js';
import { inclineDumbbellPress, inclineNeutralPress, inclinePress } from './incline-press.js';
import { kickback } from './kickback.js';
import { lateralRaise, seatedLateralRaise } from './lateral-raise.js';
import { curlLegs, extendLegs, narrowPress, pressCalves, pressLegs } from './leg-machines.js';
import { barbellLunge, lunge, rearLunge, splitSquat } from './lunge.js';
import { oneArmRow } from './one-arm-row.js';
import { overheadPress } from './overhead-press.js';
import { preacherCurl, preacherDumbbells, preacherHammer, reversePreacher } from './preacher-curl.js';
import { closePulldown, latPulldown, underhandPulldown } from './pulldown.js';
import { pullUp } from './pull-up.js';
import { dumbbellRow, reverseRow, row, tricepsKickback } from './row.js';
import { abduction, adduction, butterfly } from './seated-machines.js';
import { arnoldPress, palmsInPress, pressBehindNeck, seatedBarbellPress, seatedPress, standingPress } from './seated-press.js';
import { seatedRow } from './seated-row.js';
import { barbellShrug, cableShrug, dumbbellShrug, shrugBehind } from './shrug.js';
import { barOverhead, dumbbellCrusher, dumbbellOverhead, seatedOverhead, skullCrusher } from './skull-crusher.js';
import { fullSquat, narrowSquat, squat, wideSquat } from './squat.js';
import { ropeStraightArm, straightArmPulldown } from './straight-arm-pulldown.js';
import { cableUprightRow, dumbbellUprightRow, uprightRow } from './upright-row.js';

export const MOVES = {
  Barbell_Squat: squat,
  Dumbbell_Bicep_Curl: curl,
  'Barbell_Bench_Press_-_Medium_Grip': benchPress,
  Pullups: pullUp,
  Romanian_Deadlift: hinge,
  Barbell_Hip_Thrust: hipThrust,
  Standing_Military_Press: overheadPress,
  Side_Lateral_Raise: lateralRaise,
  'Wide-Grip_Lat_Pulldown': latPulldown,
  Bent_Over_Barbell_Row: row,
  Dumbbell_Bench_Press: dumbbellPress,
  'Barbell_Incline_Bench_Press_-_Medium_Grip': inclinePress,
  Incline_Dumbbell_Press: inclineDumbbellPress,
  Dumbbell_Flyes: fly,
  Dumbbell_Shoulder_Press: seatedPress,
  Reverse_Flyes: reverseFly,
  Barbell_Curl: barbellCurl,
  Hammer_Curls: hammerCurl,
  'EZ-Bar_Skullcrusher': skullCrusher,
  'Close-Grip_Barbell_Bench_Press': closeGripPress,
  Barbell_Deadlift: deadlift,
  'Chin-Up': chinUp,
  Underhand_Cable_Pulldowns: underhandPulldown,
  Front_Squat_Clean_Grip: frontSquat,
  'Stiff-Legged_Dumbbell_Deadlift': dumbbellHinge,
  Barbell_Glute_Bridge: gluteBridge,
  Dumbbell_Lunges: lunge,
  Split_Squat_with_Dumbbells: splitSquat,
  'One-Arm_Dumbbell_Row': oneArmRow,
  Seated_Cable_Rows: seatedRow,
  Triceps_Pushdown: barPushdown,
  'Triceps_Pushdown_-_Rope_Attachment': ropePushdown,
  Cable_Crossover: crossover,
  Face_Pull: facePull,
  'Standing_Low-Pulley_Deltoid_Raise': cableRaise,
  Standing_Biceps_Cable_Curl: cableCurl,
  'One-Legged_Cable_Kickback': kickback,
  Pushups: pushUp,
  Parallel_Bar_Dip: dip,
  Plank: plank,
  Crunches: crunch,
  Hanging_Leg_Raise: legRaise,
  Hyperextensions_Back_Extensions: backExtension,
  Leg_Press: pressLegs,
  Leg_Extensions: extendLegs,
  Lying_Leg_Curls: curlLegs,
  Standing_Calf_Raises: standingCalf,
  Seated_Calf_Raise: seatedCalfRaise,
  Butterfly: butterfly,
  Thigh_Abductor: abduction,
  Incline_Dumbbell_Flyes: inclineFly,
  Barbell_Shrug: barbellShrug,
  Dumbbell_Shrug: dumbbellShrug,
  Front_Dumbbell_Raise: frontRaise,
  Seated_Side_Lateral_Raise: seatedLateralRaise,
  Arnold_Dumbbell_Press: arnoldPress,
  Upright_Barbell_Row: uprightRow,
  'Straight-Arm_Pulldown': straightArmPulldown,
  'Bent_Over_Two-Dumbbell_Row': dumbbellRow,
  Incline_Dumbbell_Curl: inclineCurl,
  Preacher_Curl: preacherCurl,
  Goblet_Squat: gobletSquat,
  Bodyweight_Squat: airSquat,
  'Stiff-Legged_Barbell_Deadlift': stiffLegs,
  Butt_Lift_Bridge: floorBridge,
  Thigh_Adductor: adduction,
  'EZ-Bar_Curl': zBarCurl,
  Reverse_Barbell_Curl: reverseCurl,
  'Wide-Grip_Standing_Barbell_Curl': wideCurl,
  'Close-Grip_Standing_Barbell_Curl': closeCurl,
  Dumbbell_Alternate_Bicep_Curl: alternateCurl,
  Alternate_Hammer_Curl: alternateHammerCurl,
  Standing_Dumbbell_Reverse_Curl: reverseDumbbellCurl,
  Zottman_Curl: zottmanCurl,
  Seated_Dumbbell_Curl: seatedCurl,
  Incline_Hammer_Curls: inclineHammerCurl,
  Alternate_Incline_Dumbbell_Curl: alternateInclineCurl,
  'Two-Arm_Dumbbell_Preacher_Curl': preacherDumbbells,
  Preacher_Hammer_Dumbbell_Curl: preacherHammer,
  Reverse_Barbell_Preacher_Curls: reversePreacher,
  'Cable_Hammer_Curls_-_Rope_Attachment': ropeCurl,
  Reverse_Cable_Curl: reverseCableCurl,
  'Wide-Grip_Barbell_Bench_Press': widePress,
  Dumbbell_Bench_Press_with_Neutral_Grip: neutralPress,
  Hammer_Grip_Incline_DB_Bench_Press: inclineNeutralPress,
  'Push-Up_Wide': widePushUp,
  'Push-Ups_-_Close_Triceps_Position': closePushUp,
  'Dips_-_Chest_Version': chestDip,
  'Reverse_Grip_Bent-Over_Rows': reverseRow,
  'Close-Grip_Front_Lat_Pulldown': closePulldown,
  'Rope_Straight-Arm_Pulldown': ropeStraightArm,
  Barbell_Full_Squat: fullSquat,
  Wide_Stance_Barbell_Squat: wideSquat,
  Narrow_Stance_Squats: narrowSquat,
  Dumbbell_Squat: dumbbellSquat,
  Plie_Dumbbell_Squat: plieSquat,
  Sumo_Deadlift: sumoDeadlift,
  Good_Morning: goodMorning,
  Barbell_Lunge: barbellLunge,
  Dumbbell_Rear_Lunge: rearLunge,
  Narrow_Stance_Leg_Press: narrowPress,
  Calf_Press_On_The_Leg_Press_Machine: pressCalves,
  Front_Barbell_Squat: crossedSquat,
  Standing_Barbell_Calf_Raise: barbellCalf,
  Standing_Dumbbell_Calf_Raise: dumbbellCalf,
  Seated_Barbell_Military_Press: seatedBarbellPress,
  Standing_Dumbbell_Press: standingPress,
  'Standing_Palms-In_Dumbbell_Press': palmsInPress,
  'Front_Two-Dumbbell_Raise': doubleFrontRaise,
  Front_Plate_Raise: plateRaise,
  'Seated_Bent-Over_Rear_Delt_Raise': seatedReverseFly,
  Standing_Barbell_Press_Behind_Neck: pressBehindNeck,
  Standing_Dumbbell_Upright_Row: dumbbellUprightRow,
  Upright_Cable_Row: cableUprightRow,
  Cable_Shrugs: cableShrug,
  Barbell_Shrug_Behind_The_Back: shrugBehind,
  Reverse_Grip_Triceps_Pushdown: reversePushdown,
  'Triceps_Pushdown_-_V-Bar_Attachment': vPushdown,
  Lying_Dumbbell_Tricep_Extension: dumbbellCrusher,
  Standing_Dumbbell_Triceps_Extension: dumbbellOverhead,
  Standing_Overhead_Barbell_Triceps_Extension: barOverhead,
  'Standing_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension': tricepsKickback,
  Seated_Triceps_Press: seatedOverhead,
  'Sit-Up': sitUp,
  Flat_Bench_Lying_Leg_Raise: benchLegRaise,
  Single_Leg_Glute_Bridge: singleBridge,
};
