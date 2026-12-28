// npm run figure -- <exercise id> [<id>…]   → out/<id>.<view>.mp4 and .webp, ready to review
// npm run figure -- --sheet <id> [<id>…]    → out/<id>.<view>.sheet.png, eight moments of the movement at a glance
//
// Draws the figure in a hidden Chrome (or Edge) and hands the frames to ffmpeg. Everything stays in this computer.
import { execFile, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm, stat, writeFile } from 'node:fs/promises';
import { createServer as createSocket } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { createServer } from 'vite';
import { MOVES as EXERCISES } from './moves/index.js';
import { STRETCH_MOVES } from './moves/stretches.js';
import { WARMUP_MOVES } from './moves/warmups.js';

const MOVES = { ...EXERCISES, ...STRETCH_MOVES, ...WARMUP_MOVES };

const HERE = fileURLToPath(new URL('.', import.meta.url));
const OUT = join(HERE, 'out');
const FPS = 25, SIZE = 720, KB = 1024, MAX_VIDEO = 350 * KB, MAX_IMAGE = 30 * KB, PATIENCE = 120_000;
const BROWSERS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
];
const run = promisify(execFile);
const ffmpeg = (...args) => run('ffmpeg', ['-v', 'error', '-y', ...args]);

const args = process.argv.slice(2), isSheet = args.includes('--sheet'), ids = args.filter((arg) => arg !== '--sheet');
const unknown = ids.filter((id) => !Object.hasOwn(MOVES, id));
if (!ids.length || unknown.length) {
  console.error(unknown.length ? `No movement for: ${unknown.join(', ')}` : 'Which exercise? npm run figure -- <id>');
  console.error(`Available: ${Object.keys(MOVES).join(', ')}`);
  process.exit(1);
}
const browser = BROWSERS.find(existsSync);
if (!browser) { console.error('Neither Chrome nor Edge found.'); process.exit(1); }
if (!existsSync(join(HERE, 'model/figure.bin'))) { console.error('The model is not built: node scripts/gym-figure/build.mjs'); process.exit(1); }

const jobs = ids.flatMap((id) => Object.keys(MOVES[id].views).map((view) => ({ id, view, key: `${id}~${view}${isSheet ? '~8' : ''}` })));
const temp = await mkdtemp(join(tmpdir(), 'gym-figure-'));
await mkdir(OUT, { recursive: true });

const freePort = () => new Promise((resolve, reject) => {
  const socket = createSocket();
  socket.once('error', reject);
  socket.listen(0, '127.0.0.1', () => { const { port } = socket.address(); socket.close(() => resolve(port)); });
});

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

let finish, server, chrome, waiting;
const finished = new Promise((resolve, reject) => { finish = { resolve, reject }; });
const alive = () => { clearTimeout(waiting); waiting = setTimeout(() => finish.reject(new Error('No frames for two minutes')), PATIENCE); };
// Only the page opened below knows the token.
const token = randomUUID(), encoding = [];

async function receive(request) {
  const [step, key, ...rest] = decodeURIComponent(request.url).split('/').filter(Boolean);
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const body = Buffer.concat(chunks);
  if (step === 'done') return finish.resolve();
  if (step === 'fail') return finish.reject(new Error(body.toString()));
  const job = jobs.find((known) => known.key === key);
  if (!job) throw new Error(`Unknown job ${key}`);
  const folder = join(temp, `${job.id}.${job.view}`);
  if (step === 'start') { await mkdir(folder); [job.frames, job.still] = rest.map(Number); }
  if (step === 'frame') await writeFile(join(folder, `${String(Number(rest[0])).padStart(4, '0')}.png`), body);
  if (step === 'end') encoding.push(encode(job, folder, job.still).then((line) => console.log(line)));
}

try {
  const port = await freePort();
  server = await createServer({
    configFile: false, root: join(HERE, '../..'), cacheDir: join(temp, 'vite'), logLevel: 'error', appType: 'mpa',
    server: { host: '127.0.0.1', port, strictPort: true, hmr: false, watch: null },
    optimizeDeps: { entries: ['scripts/gym-figure/record.html'], include: ['three', 'three/addons/environments/RoomEnvironment.js', 'three/addons/geometries/RoundedBoxGeometry.js'] },
    plugins: [{
      name: 'recorder',
      configureServer: ({ middlewares }) => {
        middlewares.use(`/recorder/${token}`, (request, response) => {
          alive();
          receive(request).then(() => { response.end(); }, (error) => { response.statusCode = 500; response.end(); finish.reject(error); });
        });
      },
    }],
  });
  await server.listen();
  const query = new URLSearchParams([['token', token], ['size', String(isSheet ? SIZE : SIZE * 2)], ...jobs.map(({ key }) => ['job', key])]);
  alive();
  chrome = spawn(browser, ['--headless=new', `--user-data-dir=${join(temp, 'browser')}`, '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--disable-sync', '--disable-background-networking', `http://127.0.0.1:${port}/scripts/gym-figure/record.html?${query}`], { stdio: 'ignore' });
  chrome.once('error', finish.reject);
  chrome.once('exit', (code) => finish.reject(new Error(`The browser closed (${code})`)));
  await finished;
  await Promise.all(encoding);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  clearTimeout(waiting);
  if (chrome?.exitCode === null) { const gone = new Promise((resolve) => { chrome.once('exit', resolve); }); chrome.kill(); await gone; }
  await Promise.allSettled(encoding);
  await server?.close();
  await rm(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
process.exit();
