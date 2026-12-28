// The puppet (rigSvg) from one movement to the next, at home (home-life.ts) and in the plaza (plaza-stage.ts).

const BLEND_MS = 260;

const jointsOf = (rig: Element): SVGGElement[] => [...rig.querySelectorAll<SVGGElement>('[class^="rg-"]')];

// However each joint is right now.
export const caughtPose = (rig: Element): string[] => jointsOf(rig).map((joint) => getComputedStyle(joint).transform);

// From however it is to the next thing it does (`data-act`, home.css and plaza-acts.css), without a jump. `from`: the pose
// of another drawing of the same one, which this one takes over.
export function poseRig(rig: SVGSVGElement, act: string, from?: string[]): void {
  if (!from && rig.dataset.act === act) return;
  const caught = from ?? caughtPose(rig);
  rig.dataset.act = act;
  jointsOf(rig).forEach((joint, i) => joint.animate([{ transform: caught[i], offset: 0 }], { duration: BLEND_MS, easing: 'ease-out' }));
}
