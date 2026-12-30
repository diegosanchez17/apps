// npm run figure -- <exercise id> [<id>…]   → out/<id>.<view>.mp4 and .webp, ready to review
// npm run figure -- --sheet <id> [<id>…]    → out/<id>.<view>.sheet.png, eight moments of the movement at a glance
//
// Draws the figure in a hidden Chrome (or Edge) and hands the frames to ffmpeg. Everything stays in this computer.
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { MOVES as EXERCISES } from './moves/index.js';
import { STRETCH_MOVES } from './moves/stretches.js';
import { WARMUP_MOVES } from './moves/warmups.js';
import { HERE, missing, runPage } from './page.mjs';

const MOVES = { ...EXERCISES, ...STRETCH_MOVES, ...WARMUP_MOVES };

const OUT = join(HERE, 'out');
const FPS = 25, SIZE = 720, KB = 1024, MAX_VIDEO = 350 * KB, MAX_IMAGE = 30 * KB;
const run = promisify(execFile);
const ffmpeg = (...args) => run('ffmpeg', ['-v', 'error', '-y', ...args]);

const args = process.argv.slice(2), isSheet = args.includes('--sheet'), ids = args.filter((arg) => arg !== '--sheet');
const unknown = ids.filter((id) => !Object.hasOwn(MOVES, id));
if (!ids.length || unknown.length) {
  console.error(unknown.length ? `No movement for: ${unknown.join(', ')}` : 'Which exercise? npm run figure -- <id>');
  console.error(`Available: ${Object.keys(MOVES).join(', ')}`);
  process.exit(1);
}
const problem = missing();
if (problem) { console.error(problem); process.exit(1); }

const jobs = ids.flatMap((id) => Object.keys(MOVES[id].views).map((view) => ({ id, view, key: `${id}~${view}${isSheet ? '~8' : ''}` })));
const temp = await mkdtemp(join(tmpdir(), 'gym-figure-'));
await mkdir(OUT, { recursive: true });

// Lowers the quality step by step until the file fits.
async function fit(file, limit, qualities, encode) {
  for (const quality of qualities) {
    await encode(quality);
    const { size } = await stat(file);
    if (size <= limit) return `${Math.round(size / KB)} KB (${quality})`;
  }
  await rm(file, { force: true });
  throw new Error(`${file} does not fit in ${limit / KB} KB`);
}

async function encode({ id, view }, frames, still) {
  const from = join(frames, '%04d.png'), to = join(OUT, `${id}.${view}`);
  if (isSheet) {
    await ffmpeg('-i', from, '-vf', 'scale=480:480:flags=lanczos,tile=4x2', '-frames:v', '1', `${to}.sheet.png`);
    return `${id} ${view}: sheet`;
  }
  // The colours are tagged, so the video and its still picture look the same.
  const scale = `scale=${SIZE}:${SIZE}:flags=lanczos`;
  const video = await fit(`${to}.mp4`, MAX_VIDEO, [20, 23, 25, 27, 29, 31], (crf) => ffmpeg('-framerate', String(FPS), '-i', from,
    '-vf', `${scale}:out_color_matrix=bt709:out_range=tv,format=yuv420p`, '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf),
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-an', `${to}.mp4`));
  const image = await fit(`${to}.webp`, MAX_IMAGE, [90, 84, 78, 72, 66, 60, 54], (quality) => ffmpeg('-i', join(frames, `${String(still).padStart(4, '0')}.png`),
    '-vf', scale, '-c:v', 'libwebp', '-quality', String(quality), '-frames:v', '1', `${to}.webp`));
  return `${id} ${view}: video ${video}, image ${image}`;
}

const encoding = [];

async function receive(step, [key, ...rest], body) {
  const job = jobs.find((known) => known.key === key);
  if (!job) throw new Error(`Unknown job ${key}`);
  const folder = join(temp, `${job.id}.${job.view}`);
  if (step === 'start') { await mkdir(folder); [job.frames, job.still] = rest.map(Number); }
  if (step === 'frame') await writeFile(join(folder, `${String(Number(rest[0])).padStart(4, '0')}.png`), body);
  if (step === 'end') encoding.push(encode(job, folder, job.still).then((line) => console.log(line)));
}

try {
  await runPage('record.html', [['size', String(isSheet ? SIZE : SIZE * 2)], ...jobs.map(({ key }) => ['job', key])], receive);
  await Promise.all(encoding);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await Promise.allSettled(encoding);
  await rm(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
process.exit();
