// Opens a page of this folder in a hidden Chrome (or Edge) and hands over what it sends back. Everything stays in this computer.
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer as createSocket } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

export const HERE = fileURLToPath(new URL('.', import.meta.url));
const PATIENCE = 120_000;
const BROWSERS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
];

const freePort = () => new Promise((resolve, reject) => {
  const socket = createSocket();
  socket.once('error', reject);
  socket.listen(0, '127.0.0.1', () => { const { port } = socket.address(); socket.close(() => resolve(port)); });
});

// What stops a recording before it starts, or nothing.
export const missing = () => (!BROWSERS.some(existsSync) ? 'Neither Chrome nor Edge found.'
  : !existsSync(join(HERE, 'model/figure.bin')) ? 'The model is not built: node scripts/gym-figure/build.mjs' : undefined);

// The page gets `query` and a token, and posts to /recorder/<token>/<step>/…; `receive(step, rest, body)` keeps each
// one, until it posts `done` (or `fail`, with the reason).
export async function runPage(page, query, receive) {
  const temp = await mkdtemp(join(tmpdir(), 'gym-figure-page-'));
  let finish, server, chrome, waiting;
  const finished = new Promise((resolve, reject) => { finish = { resolve, reject }; });
  const alive = () => { clearTimeout(waiting); waiting = setTimeout(() => finish.reject(new Error('Nothing from the page for two minutes')), PATIENCE); };
  // Only the page opened below knows the token.
  const token = randomUUID();
  const take = async (request) => {
    const [step, ...rest] = decodeURIComponent(request.url).split('/').filter(Boolean);
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const body = Buffer.concat(chunks);
    if (step === 'done') finish.resolve();
    else if (step === 'fail') finish.reject(new Error(body.toString()));
    else await receive(step, rest, body);
  };
  try {
    const port = await freePort();
    server = await createServer({
      configFile: false, root: join(HERE, '../..'), cacheDir: join(temp, 'vite'), logLevel: 'error', appType: 'mpa',
      server: { host: '127.0.0.1', port, strictPort: true, hmr: false, watch: null },
      optimizeDeps: { entries: [`scripts/gym-figure/${page}`], include: ['three', 'three/addons/environments/RoomEnvironment.js', 'three/addons/geometries/RoundedBoxGeometry.js'] },
      plugins: [{
        name: 'recorder',
        configureServer: ({ middlewares }) => {
          middlewares.use(`/recorder/${token}`, (request, response) => {
            alive();
            take(request).then(() => { response.end(); }, (error) => { response.statusCode = 500; response.end(); finish.reject(error); });
          });
        },
      }],
    });
    await server.listen();
    alive();
    chrome = spawn(BROWSERS.find(existsSync), ['--headless=new', `--user-data-dir=${join(temp, 'browser')}`, '--no-first-run', '--no-default-browser-check',
      '--disable-extensions', '--disable-sync', '--disable-background-networking',
      `http://127.0.0.1:${port}/scripts/gym-figure/${page}?${new URLSearchParams([['token', token], ...query])}`], { stdio: 'ignore' });
    chrome.once('error', finish.reject);
    chrome.once('exit', (code) => finish.reject(new Error(`The browser closed (${code})`)));
    await finished;
  } finally {
    clearTimeout(waiting);
    if (chrome?.exitCode === null) { const gone = new Promise((resolve) => { chrome.once('exit', resolve); }); chrome.kill(); await gone; }
    await server?.close();
    await rm(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
}
