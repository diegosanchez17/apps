// npm run figure:body → gym/body/: the body of the muscle maps, its light (front.webp, back.webp) and the outline of each
// muscle (shapes.json). With --check it also leaves in out/ the figure as it was drawn.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { HERE, missing, runPage } from './page.mjs';

const TO = join(HERE, '../../gym/body'), OUT = join(HERE, 'out');
const problem = missing();
if (problem) { console.error(problem); process.exit(1); }
await Promise.all([TO, OUT].map((folder) => mkdir(folder, { recursive: true })));

const save = async (file, data) => { await writeFile(file, data); console.log(`${file}: ${Math.round(data.length / 1024)} KB`); };
await runPage('body.html', process.argv.includes('--check') ? [['check', '1']] : [], (step, [view], body) => {
  if (step === 'light') return save(join(TO, `${view}.webp`), body);
  if (step === 'plain') return save(join(OUT, `body.${view}.png`), body);
  return save(join(TO, 'shapes.json'), body);
});
process.exit();
