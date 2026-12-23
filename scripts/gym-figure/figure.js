// The figure on screen: one mesh whose joints turn in the shader, with the worked muscles in blue.
import * as THREE from 'three';
import { PIECES } from './pieces.js';
import { createRig } from './rig.js';

const LEVEL = { main: 255, soft: 128 };
// Painted only on the sheet that covers them: their tops peek out at the neck.
const ONLY_THROUGH = /iliocostalis lumborum|longissimus thoracis/i;

export async function loadFigure(base) {
  const [meta, bin] = await Promise.all([
    fetch(`${base}figure.json`).then((response) => response.json()),
    fetch(`${base}figure.bin`).then((response) => response.arrayBuffer()),
  ]);
  const read = (Type, name) => new Type(bin, meta.attrs[name][0], meta.attrs[name][1]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(read(Int16Array, 'position'), (x) => x / 10000), 3));
  geometry.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(read(Int8Array, 'normal'), 4), 3, 0, true));
  geometry.setAttribute('aTone', new THREE.BufferAttribute(read(Uint8Array, 'tone'), 4, false));
  geometry.setAttribute('aFollow', new THREE.BufferAttribute(read(Uint8Array, 'follow'), 4, true));
  geometry.setAttribute('aTrunk', new THREE.BufferAttribute(read(Uint8Array, 'trunk'), 4, true));
  geometry.setAttribute('aFibre', new THREE.BufferAttribute(read(Int16Array, 'fibre'), 4, true));
  geometry.setIndex(new THREE.BufferAttribute(read(Uint32Array, 'index'), 1));
  const piece = read(Uint16Array, 'piece'), tone = read(Uint8Array, 'tone'), hot = new Uint8Array(piece.length);
  geometry.setAttribute('aHot', new THREE.BufferAttribute(hot, 1, true));

  const rig = createRig(meta);
  const U = {
    uTurn: { value: rig.turns }, uPivot: { value: rig.pivots }, uRoll: { value: rig.rolls },
    uTrunk: { value: rig.trunk }, uTrunkPivot: { value: rig.trunkPivots },
    uAnchor: { value: ['chest', 'back', 'shoulder'].map((name) => new THREE.Vector3(...meta.anchors[name])) },
    uToes: { value: rig.toes }, uBall: { value: new THREE.Vector2(rig.ball[1], rig.ball[2]) }, uBulge: { value: rig.shape.bulge }, uGirdle: { value: rig.shape.girdle }, uBreath: { value: 0 }, uOpen: { value: 0 }, uHeat: { value: 0 },
    uGrey: { value: new THREE.Color('#8d959f') }, uPale: { value: new THREE.Color('#b9bfc6') },
    uMain: { value: new THREE.Color('#0a4fb0') }, uCalm: { value: new THREE.Color('#2f78c8') }, uSoft: { value: new THREE.Color('#74a6da') },
  };
  // Shared by the picture and its shadow, so both bend alike.
  const bend = (s, body) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aTone, aFollow, aTrunk, aFibre; attribute float aHot;
      uniform vec4 uTurn[16]; uniform vec3 uPivot[16]; uniform vec4 uTrunk[2]; uniform vec4 uRoll[2]; uniform vec3 uTrunkPivot[2]; uniform vec3 uAnchor[3]; uniform vec2 uBulge[2]; uniform vec3 uGirdle[2]; uniform float uBreath, uOpen; uniform float uToes[2]; uniform vec2 uBall;
      varying vec3 vTone; varying vec4 vFibre;
      vec3 turn(vec3 v, vec4 q, float w) { float a = q.w * w * .5; vec4 k = vec4(q.xyz * sin(a), cos(a)); return v + 2. * cross(k.xyz, cross(k.xyz, v) + k.w * v); }
      // Each joint turns the vertex by a fraction of its angle, so muscles bend around the joint instead of collapsing.
      void follow(inout vec3 p, inout vec3 n) {
        int id = int(aTone.z + .5), sheet = id / 4, s = (id - sheet * 4) * 4; vec3 rest = p; bool leg = s >= 8;
        // Breathing opens the ribs and the belly.
        float rib = leg ? 0. : smoothstep(1.02, 1.2, p.y) * (1. - smoothstep(1.33, 1.42, p.y)) * (1. - aFollow.w) * aTrunk.x, belly = leg ? 0. : smoothstep(.93, 1.02, p.y) * (1. - smoothstep(1.08, 1.2, p.y)) * smoothstep(0., .08, p.z);
        p += uBreath * (rib * vec3(p.x * .035, .0035, max(p.z, 0.) * .075) + belly * vec3(0., 0., .0035));
        // Wide muscles stretch between the trunk and where they hold the arm.
        if (sheet > 0) {
          vec3 whole = p, wholeN = n; vec3 hold = uAnchor[sheet - 1]; if (s == 4) hold.x = -hold.x;
          vec3 there = uPivot[s + 3] + turn(hold - uPivot[s + 3], uTurn[s + 3], 1.);
          // With the arm ahead, the back goes round the ribs instead of cutting through them.
          vec3 pull = (there - hold) * aFollow.w; if (sheet == 2 && pull.z > 0.) pull.z *= aFollow.w;
          p += pull; n = normalize(mix(n, turn(n, uTurn[s + 3], 1.), aFollow.w * aFollow.w * .8));
          // Pulled straight, the strands would sink into the ribs or under their neighbours: they swell a little instead.
          if (sheet < 3) { float u = sqrt(aFollow.w); p += wholeN * aTrunk.w * (.015 + .015 * smoothstep(.06, .25, there.z - hold.z)) * 4. * u * (1. - u) * smoothstep(.04, .10, length(there - hold)) * (sheet == 2 ? smoothstep(.045, .10, abs(rest.x)) : 1.); }
          if (sheet == 3) {
            // Turns with the arm little by little and gathers over the joint: no point gets closer to the bone than at rest.
            // Over the shoulder's edge it already turns a good part, as the shoulder blade does.
            vec4 q = uTurn[s + 3]; float w = mix(aFollow.w, 1., .42 * smoothstep(.09, .165, abs(rest.x)) * smoothstep(.5, 1.5, abs(q.w))); vec3 S = uPivot[s + 3], E = uPivot[s + 2] - S, F = turn(E, q, 1.);
            vec3 own = turn(whole - S, uRoll[s / 4], aTrunk.w), out0 = own - E * clamp(dot(own, E) / dot(E, E), 0., 1.);
            vec3 at = mix(turn(own, q, w), own + (there - hold) * w, .24 * (1. - smoothstep(.45, .95, w)));
            float along = clamp(dot(at, F) / dot(F, F), 0., 1.);
            vec3 out1 = at - F * along, way = turn(out0, q, w); way -= F * dot(way, F) / dot(F, F);
            float gap = max(0., length(out0) - length(out1)) * smoothstep(0., .3, w);
            p = S + at + normalize(out1 + way * .5 + 1e-5) * gap;
            n = turn(turn(wholeN, uRoll[s / 4], aTrunk.w), q, w);
          }
        } else {
          // The toes bend first, at the ball of the foot.
          if (leg && aTrunk.w > 0.) { vec4 q = vec4(1., 0., 0., uToes[s / 4 - 2]); vec3 at = vec3(p.x, uBall); p = at + turn(p - at, q, aTrunk.w); n = turn(n, q, aTrunk.w); }
          for (int j = 0; j < 4; j++) { if (j == 3 && !leg && aTrunk.w > 0.) { vec4 r = uRoll[s / 4]; p = uPivot[s + 3] + turn(p - uPivot[s + 3], r, aTrunk.w); n = turn(n, r, aTrunk.w); }
          float w = aFollow[j];
          // An open hand bends far back: the ends of the forearm's tendons go with it instead of coming through the wrist.
          if (j == 0 && !leg && aFollow.y > 0.) w = max(w, uOpen * (1. - smoothstep(.868, .908, rest.y)));
          if (w <= 0.) continue; p = uPivot[s + j] + turn(p - uPivot[s + j], uTurn[s + j], w); n = turn(n, uTurn[s + j], w); } }
        // The shoulder blade carries the whole arm with it and drags the chest and back near it.
        if (!leg) { float arm = max(aFollow.w, smoothstep(.035, .165, abs(rest.x)) * smoothstep(1.2, 1.36, rest.y) * (1. - smoothstep(1.44, 1.5, rest.y))); p += (rest.x < 0. ? uGirdle[1] * vec3(-1., 1., 1.) : uGirdle[0]) * arm; }
        for (int j = 1; j >= 0; j--) { float w = aTrunk[j]; if (w <= 0.) continue; p = uTrunkPivot[j] + turn(p - uTrunkPivot[j], uTrunk[j], w); n = turn(n, uTrunk[j], w); }
      }`);
    const move = 'vec3 moved = position + normal * aTrunk.z * (aTone.z < .5 ? uBulge[0].x : aTone.z < 1.5 ? uBulge[1].x : aTone.z < 2.5 ? uBulge[0].y : uBulge[1].y); vec3 movedN = normal; follow(moved, movedN); vTone = vec3(aTone.xy / 255., aHot); vFibre = vec4(aFibre.xyz * .65534, aFibre.w);';
    s.vertexShader = body ? s.vertexShader.replace('#include <beginnormal_vertex>', move + ' vec3 objectNormal = movedN;').replace('#include <begin_vertex>', 'vec3 transformed = moved;') : s.vertexShader.replace('#include <begin_vertex>', move + ' vec3 transformed = moved;');
  };
  const material = new THREE.MeshPhysicalMaterial({ roughness: .5, metalness: 0, clearcoat: .22, clearcoatRoughness: .42, envMapIntensity: .32 });
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); bend(s, true);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vTone; varying vec4 vFibre; uniform float uHeat; uniform vec3 uGrey, uPale, uMain, uCalm, uSoft;
      float hash3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
      float noise3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      // Bundles of fibres, fading out when they get thinner than a pixel.
      float strands(vec3 q) { vec3 a = q * 210., b = q * 620.; float la = 1. - smoothstep(.35, 1., length(fwidth(a))), lb = 1. - smoothstep(.35, 1., length(fwidth(b))); return (abs(noise3(a) * 2. - 1.) * .65) * la + (abs(noise3(b) * 2. - 1.) * .35) * lb; }`)
      .replace('#include <color_fragment>', `float strand = vFibre.w > .5 ? strands(vFibre.xyz + 5.) * (1. - vTone.y * .5) : 0.;
        vec3 base = mix(uGrey, uPale, vTone.y * .85); float h = vTone.z;
        base = mix(base, uSoft, smoothstep(0., .5, h)); base = mix(base, mix(uCalm, uMain, uHeat), smoothstep(.5, 1., h));
        diffuseColor.rgb = base * mix(.34, 1., pow(vTone.x, 1.25)) * (1. - mix(.16, .30, step(.25, vTone.z)) * (1. - strand) * step(.5, vFibre.w));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (vFibre.w > .5) { vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); float hx = dFdx(strand), hy = dFdy(strand); vec3 grad = sign(det) * (hx * r1 + hy * r2) * .00075; normal = normalize(abs(det) * normal + grad); }`)
      .replace('#include <opaque_fragment>', `float rim = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.2); outgoingLight += rim * mix(vec3(.09, .10, .12), base * .35, step(.25, vTone.z)); outgoingLight += base * smoothstep(.5, 1., vTone.z) * uHeat * .04;
        #include <opaque_fragment>`);
  };
  const shadow = new THREE.MeshDepthMaterial();
  shadow.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); bend(s, false); };
  const mesh = new THREE.Mesh(geometry, material);
  Object.assign(mesh, { frustumCulled: false, castShadow: true, receiveShadow: true, customDepthMaterial: shadow });

  // What follows the body: `root` the whole of it, `chest` and `held` (both hands) what hangs from them.
  const frame = (matrix) => { const group = new THREE.Group(); group.matrixAutoUpdate = false; group.matrix = matrix; return group; };
  const root = frame(rig.root), chest = frame(rig.chest), held = rig.held.map(frame);
  root.add(mesh, chest, ...held);

  return {
    root, chest, held, grip: rig.grip, across: rig.across, palm: rig.palm, info: rig.info, ankles: rig.ankles, knees: rig.knees, uniforms: U,
    // `tones`: Map of muscle → 'main' | 'soft'. A hidden muscle paints the sheet that covers it. `only`: 'left' or 'right'
    // when just that side works.
    paint(tones, only = null) {
      const levelOf = (name) => Math.max(0, ...[...tones].map(([muscle, shade]) => (PIECES[muscle].test(name) ? LEVEL[shade] : 0)));
      const rests = (name) => only !== null && !new RegExp(`\\b${only}\\b`, 'i').test(name);
      const own = meta.names.map((name) => (ONLY_THROUGH.test(name) || rests(name) ? 0 : levelOf(name)));
      const under = meta.names.map((name, id) => rests(name) ? 0 : Math.max(0, ...(meta.hidden[id] ?? []).map(levelOf)));
      for (let i = 0; i < piece.length; i++) {
        // Tendons stay pale; not so the ones that let a hidden muscle show.
        const tendon = Math.min(1, Math.max(0, (tone[i * 4 + 1] / 255 - .3) / .6));
        hot[i] = Math.max(own[piece[i]] * (1 - tendon * .9), under[piece[i]] * tone[i * 4 + 3] / 255);
      }
      geometry.attributes.aHot.needsUpdate = true;
    },
    // `pose.open`: with open hands instead of closed.
    pose(pose) {
      rig.pose(pose);
      geometry.setDrawRange(...meta.hands[pose.open ? 'open' : 'closed']);
      U.uOpen.value = pose.open ? 1 : 0;
      U.uBreath.value = rig.shape.breath;
      U.uHeat.value = rig.shape.heat;
      root.matrixWorldNeedsUpdate = true;
    },
  };
}
