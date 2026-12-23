// On a bench that goes down towards the head, with the legs hooked at its high end.
import { barbell, dumbbells, together } from '../gear.js';
import { declineBench, smithRails } from '../machines.js';
import { press } from './bench-press.js';
import { arc, fly, wide } from './fly.js';
import { kneeOf, legTo } from './legs.js';
import { mix } from './timing.js';
import { fromHips } from './trunk.js';

const PITCH = -106, HIPS = [.64, 0], point = (at) => { const [y, z] = fromHips(at, PITCH); return [HIPS[0] + y, HIPS[1] + z]; };
const bent = { hip: 10, knee: 80 }, KNEE = kneeOf(HIPS, PITCH, bent), shin = (bent.hip - PITCH - bent.knee) * Math.PI / 180, ANKLE = [KNEE[0] - .395 * Math.cos(shin), KNEE[1] + .395 * Math.sin(shin)];
const lying = { body: { at: [0, ...HIPS], pitch: PITCH }, neck: 4, leg: { ...legTo(HIPS, PITCH, ANKLE), ankle: 14, out: 5 } };
const bench = (fig) => declineBench(fig, { hips: HIPS, pitch: PITCH, knee: KNEE, ankle: ANKLE });
export const DECLINED = { shoulder: point([1.392, -.006]), lying, bench };

const [UP, BACK] = DECLINED.shoulder, LOW = point([1.270, .170]);
const view = { yaw: .85, y: .70, d: 4.6, up: 1.7, z: -.10 };
export const declinePress = press({ top: [UP + .562, BACK + .03, .345], chest: [LOW[0], LOW[1], .345], pole: [.62, -.55, -1], tip: -6, view, lying, under: bench, gear: barbell });
export const declineDumbbellPress = press({ top: [UP + .588, BACK + .02, .150], chest: [LOW[0] + .080, LOW[1] - .02, .400], pole: [.80, -.40, -1], tip: -2, view, lying, under: bench, gear: dumbbells });

const span = (width, dz = .03) => Math.sqrt(.578 ** 2 - (width - .166) ** 2 - dz ** 2);
// Hands further apart than the shoulders, to the bottom of the chest.
export const wideDeclinePress = press({ top: [UP + span(.420), BACK + .03, .420], chest: [LOW[0], LOW[1], .420], pole: [.80, -.42, -1], tip: -6, view, lying, under: bench, gear: barbell });
// On rails, straight above the bottom of the chest.
export const smithDeclinePress = press({ top: [UP + span(.345, LOW[1] - BACK), LOW[1], .345], chest: [LOW[0], LOW[1], .345], pole: [.62, -.55, -1], tip: -4, view: { ...view, d: 5.0, up: 1.5 }, lying, under: bench, gear: (fig) => together(barbell(fig), smithRails(fig, { z: LOW[1], height: 1.75 })) });

export const declineFly = {
  ...fly,
  views: { front: view },
  gear: (fig) => together(bench(fig), dumbbells(fig)),
  pose(t) {
    const k = wide.at(t), pose = fly.pose(t);
    return { ...pose, foot: null, ...lying, arm: arc(mix(-5, 84, k), { reach: .574, low: .03, girdle: pose.girdle, rise: -14 }) };
  },
};
