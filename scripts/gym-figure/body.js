// Draws the body standing, from the front and from behind, and sends body.mjs two things of each side: the light on it
// without any colour, and the outline of every muscle as seen from there.
import * as THREE from 'three';
import { loadFigure } from './figure.js';
import { lightStudio } from './stage.js';
import { REGION_MUSCLES } from './regions.js';
import { outline } from './trace.js';

// Tall enough for the biggest of its uses (212 px at three pixels each), drawn at twice that.
const HEIGHT = 720, WIDTH = 312, SCALE = 2;
// The picture in the units of the drawing (gym/muscle-map.ts): 197 tall.
const UNITS = 197, UNIT = HEIGHT * SCALE / UNITS;
const STANCE = { open: true, arm: { out: 4, elbow: 10, raise: 0, twist: 38 }, foot: { x: .105, z: 0, toes: 12, knees: 7 }, heat: 1 };
// Small, the body needs a little more light and shade than it has.
const DEPTH = 1.25;
const VIEWS = { front: 0, back: Math.PI };

const asked = new URLSearchParams(location.search);
const send = async (path, body) => {
  const response = await fetch(`/recorder/${asked.get('token')}/${path}`, { method: 'POST', body });
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
};

const w = WIDTH * SCALE, h = HEIGHT * SCALE;
const flat = document.createElement('canvas');
flat.width = w; flat.height = h;
const pen = flat.getContext('2d', { willReadFrequently: true });
function pixels(canvas) {
  pen.clearRect(0, 0, w, h);
  pen.drawImage(canvas, 0, 0);
  return pen.getImageData(0, 0, w, h).data;
}

// How light each point is next to the usual muscle: darker becomes black and lighter white, as see-through as the
// difference. Over any flat colour, that gives the colour the body's own light.
function lightOnly(data) {
  const light = (i) => (data[i] * .299 + data[i + 1] * .587 + data[i + 2] * .114) / 255;
  const seen = [];
  for (let i = 0; i < data.length; i += 4 * 7) if (data[i + 3] > 250) seen.push(light(i));
  const usual = seen.sort((a, b) => a - b)[Math.floor(seen.length * .72)];
  const out = new ImageData(w, h);
  for (let i = 0; i < data.length; i += 4) {
    const ratio = (light(i) / usual) ** DEPTH;
    out.data.fill(ratio < 1 ? 0 : 255, i, i + 3);
    out.data[i + 3] = data[i + 3] * (ratio < 1 ? 1 - ratio : Math.min(.55, (ratio - 1) * 1.1));
  }
  return out;
}

async function shrink(image) {
  pen.putImageData(image, 0, 0);
  const small = document.createElement('canvas');
  small.width = WIDTH; small.height = HEIGHT;
  const brush = small.getContext('2d');
  brush.imageSmoothingQuality = 'high';
  brush.drawImage(flat, 0, 0, WIDTH, HEIGHT);
  return new Promise((resolve) => small.toBlob(resolve, 'image/webp', .82));
}

try {
  const canvas = document.getElementById('stage');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  const scene = new THREE.Scene(), studio = lightStudio(renderer, scene);
  // From afar, so the feet are not seen from above.
  const camera = new THREE.PerspectiveCamera(8, WIDTH / HEIGHT, 1, 40);
  const fig = await loadFigure('/scripts/gym-figure/model/');
  scene.add(fig.root);
  fig.pose(STANCE);
  const box = { y: .878, tall: 1.80 }, far = box.tall / 2 / Math.tan(4 * Math.PI / 180);

  const shapes = {};
  for (const [view, yaw] of Object.entries(VIEWS)) {
    studio.rotation.y = yaw;
    scene.environmentRotation.y = yaw - .8;
    camera.position.set(Math.sin(yaw) * far, box.y, Math.cos(yaw) * far);
    camera.lookAt(0, box.y, 0);
    const draw = (muscles) => { fig.paint(new Map(muscles.map((muscle) => [muscle, 'main']))); renderer.render(scene, camera); return pixels(canvas); };

    const plain = draw([]);
    await send(`light/${view}`, await shrink(lightOnly(plain)));
    if (asked.has('check')) { renderer.render(scene, camera); await send(`plain/${view}`, await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))); }
    // Painted blue, a muscle loses its red, also where it shines.
    const painted = (data) => Float32Array.from({ length: w * h }, (_, i) => (plain[i * 4 + 3] > 128 && 1 - data[i * 4] / (plain[i * 4] + 1) > .3 ? 1 : 0));
    const solid = Float32Array.from({ length: w * h }, (_, i) => plain[i * 4 + 3] / 255);
    shapes[view] = { body: outline(solid, w, h, { unit: UNIT, blur: 0, least: 40, loose: .12 }) };
    for (const [region, muscles] of Object.entries(REGION_MUSCLES)) {
      const d = outline(painted(draw(muscles)), w, h, { unit: UNIT, blur: 5, least: 5, loose: .16 });
      if (d) shapes[view][region] = d;
    }
  }
  await send('shapes', JSON.stringify(shapes));
  await send('done');
} catch (error) {
  await send('fail', String(error?.stack ?? error));
}
