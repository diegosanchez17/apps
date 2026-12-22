// Draws every frame of the exercises asked for and sends it to record.mjs, which opens this page.
import { createStage } from './stage.js';

const FPS = 25;
const asked = new URLSearchParams(location.search);
const send = async (path, body) => {
  const response = await fetch(`/recorder/${asked.get('token')}/${path}`, { method: 'POST', body });
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
};

try {
  const canvas = document.getElementById('stage');
  const stage = await createStage(canvas, Number(asked.get('size')));
  for (const job of asked.getAll('job')) {
    const [id, view, count] = job.split('~');
    const move = stage.show(id, view);
    // The last frame leads to the first: time goes round at `total`.
    const all = Math.round(move.total * FPS), frames = Number(count) || all;
    const heat = Array.from({ length: all }, (_, i) => move.pose(i * move.total / all).heat ?? 0);
    const top = Math.max(...heat), hardest = heat.flatMap((value, i) => (value > top - 1e-3 ? [i] : []));
    await send(`start/${job}/${frames}/${hardest[hardest.length >> 1]}`);
    for (let i = 0; i < frames; i++) {
      stage.draw(i * move.total / frames);
      await send(`frame/${job}/${i}`, await new Promise((resolve) => canvas.toBlob(resolve, 'image/png')));
    }
    await send(`end/${job}`);
  }
  await send('done');
} catch (error) {
  await send('fail', String(error?.stack ?? error));
}
