// The studio: white background, light that turns with the camera, and one exercise at a time.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import bank from '../../gym/bank-data.json';
import { figureMuscles } from '../../gym/figure-muscles.ts';
import { loadFigure } from './figure.js';
import { STRETCHES } from '../../gym/stretches.ts';
import { WARMUPS } from '../../gym/warmups.ts';
import { MOVES } from './moves/index.js';
import { STRETCH_MOVES } from './moves/stretches.js';
import { WARMUP_MOVES } from './moves/warmups.js';

// Soft stain where the body meets the floor.
function contactShadow() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext('2d'), stain = pen.createRadialGradient(64, 64, 4, 64, 64, 64);
  stain.addColorStop(0, 'rgba(40,46,54,.34)');
  stain.addColorStop(1, 'rgba(40,46,54,0)');
  pen.fillStyle = stain;
  pen.fillRect(0, 0, 128, 128);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

// The light of every picture of the figure: a key light from the upper left and two cool ones from behind that draw the
// outline. What it returns turns with the camera, so the back is as well lit as the front.
export function lightStudio(renderer, scene) {
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = .95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const blur = new THREE.PMREMGenerator(renderer);
  scene.environment = blur.fromScene(new RoomEnvironment(), .04).texture;
  blur.dispose();

  scene.add(new THREE.HemisphereLight('#ffffff', '#6f7782', .42));
  const studio = new THREE.Group();
  scene.add(studio);
  const lamp = (color, power, x, y, z) => {
    const light = new THREE.DirectionalLight(color, power);
    light.position.set(x, y, z);
    light.target.position.set(0, .85, 0);
    studio.add(light, light.target);
    return light;
  };
  const key = lamp('#fffaf3', 1.95, -1.7, 3.1, 2.3);
  lamp('#dbe8ff', .75, 2.4, 2.0, -2.2);
  lamp('#dbe8ff', .45, -2.4, 1.4, -2.0);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  Object.assign(key.shadow.camera, { left: -1.4, right: 1.4, top: 1.7, bottom: -1.4, near: .5, far: 8 });
  Object.assign(key.shadow, { bias: -.0004, normalBias: .005, radius: 7 });
  return studio;
}

export async function createStage(canvas, size) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, .1, 30);
  scene.background = new THREE.Color('#ffffff');
  const studio = lightStudio(renderer, scene);

  // The shadow fades out before it reaches the edge of the picture.
  const shade = new THREE.ShadowMaterial({ color: '#28303a', opacity: .18 });
  shade.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec2 vFloor;\nvoid main() { vFloor = position.xy;');
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'varying vec2 vFloor;\nvoid main() {')
      .replace('#include <tonemapping_fragment>', 'gl_FragColor.a *= 1. - smoothstep(.25, 1.05, length(vFloor));\n#include <tonemapping_fragment>');
  };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), shade);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const contact = contactShadow();
  scene.add(contact);

  const fig = await loadFigure('/scripts/gym-figure/model/');
  // `room`: equipment that stands still or moves on its own, not with the body.
  fig.room = new THREE.Group();
  scene.add(fig.root, fig.room);

  const gear = {};
  let move, shot, held;
  return {
    fig,
    show(id, view) {
      move = MOVES[id] ?? STRETCH_MOVES[id] ?? WARMUP_MOVES[id];
      shot = move.views[view];
      held = gear[id] ??= move.gear(fig);
      for (const [other, thing] of Object.entries(gear)) thing.show(other === id);
      contact.visible = move.ground !== null;
      const [width, depth, z] = move.ground ?? [.8, .5, .04];
      contact.scale.set(width, depth, 1);
      contact.position.set(0, .001, z);
      fig.paint(figureMuscles([...bank, ...STRETCHES, ...WARMUPS].find((known) => known.id === id).focus), move.only);
      return move;
    },
    draw(t) {
      const pose = move.pose(t);
      fig.pose(pose);
      held.pose?.(pose);
      studio.rotation.y = shot.yaw;
      scene.environmentRotation.y = shot.yaw - .8;
      // `up`: how much higher than its target the camera stands; `x`, `z`: target away from the centre.
      const { yaw, y, d, up = .1, x = 0, z = 0 } = shot;
      camera.position.set(x + Math.sin(yaw) * d, y + up, z + Math.cos(yaw) * d);
      camera.lookAt(x, y, z);
      renderer.render(scene, camera);
    },
  };
}
