import { describe, expect, it } from 'vitest';
import SOURCE from '../public/gym/sw.js?raw';

// The offline worker itself, run with a pretend cache and network.
const ORIGIN = 'https://app.test';
const ROWS = 'https://proyecto.supabase.co/rest/v1/user_stores?select=namespace%2Cdata';
const PHOTO = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/abc/exercises/Face_Pull/0.jpg';

type Net = (url: string) => string | Error;

function worker(network: Net, stored: Record<string, Record<string, string>> = {}) {
  const boxes = new Map(Object.entries(stored).map(([name, files]) =>
    [name, new Map(Object.entries(files).map(([url, body]) => [url, new Response(body)]))]));
  const urlOf = (request: Request | string): string => (typeof request === 'string' ? request : request.url);
  const open = async (name: string) => {
    if (!boxes.has(name)) boxes.set(name, new Map());
    const box = boxes.get(name)!;
    return {
      put: async (request: Request, response: Response) => { box.set(request.url, response); },
      match: async (request: Request) => box.get(request.url)?.clone(),
      keys: async () => [...box.keys()].map((url) => new Request(url)),
      delete: async (request: Request | string) => box.delete(urlOf(request)),
    };
  };
  const caches = {
    open,
    match: async (request: Request) => [...boxes.values()].map((box) => box.get(request.url)).find(Boolean)?.clone(),
    has: async (name: string) => boxes.has(name),
    keys: async () => [...boxes.keys()],
    delete: async (name: string) => boxes.delete(name),
  };
  const fetched = async (request: Request): Promise<Response> => {
    const answer = network(request.url);
    if (answer instanceof Error) throw answer;
    return new Response(answer);
  };
  const handlers: Record<string, (event: unknown) => void> = {};
  const self = {
    location: new URL(`${ORIGIN}/gym/sw.js`),
    addEventListener: (type: string, handler: (event: unknown) => void) => { handlers[type] = handler; },
    skipWaiting: async () => undefined,
    clients: { claim: async () => undefined },
  };
  new Function('self', 'caches', 'fetch', SOURCE)(self, caches, fetched);
  const settle = async (event: Record<string, unknown>, type: string): Promise<Response | undefined> => {
    const waits: Promise<unknown>[] = [];
    let answer: Promise<Response> | undefined;
    handlers[type]?.({ ...event, waitUntil: (work: Promise<unknown>) => waits.push(work), respondWith: (work: Promise<Response>) => { answer = work; } });
    const response = await answer;
    await Promise.all(waits);
    await new Promise((resolve) => setTimeout(resolve));
    return response;
  };
  return {
    // What the page gets: the worker's answer, or the network's when the worker stays out of it.
    get: async (url: string, init?: RequestInit): Promise<string> => {
      const request = new Request(url, init);
      return (await settle({ request }, 'fetch') ?? await fetched(request)).text();
    },
    activate: () => settle({}, 'activate'),
    saved: () => [...boxes.values()].flatMap((box) => [...box.keys()]),
  };
}

describe('offline worker of the gym app', () => {
  it('never answers the account with an old copy: a workout under way would go back to how it was', async () => {
    let cloud = 'antes de entrenar';
    const sw = worker(() => cloud);
    expect(await sw.get(ROWS)).toBe('antes de entrenar');
    cloud = 'con las series de hoy';
    expect(await sw.get(ROWS)).toBe('con las series de hoy');
  });

  it('keeps nothing of the account on the phone, where another person could sign in', async () => {
    const sw = worker(() => 'datos');
    await sw.get(ROWS, { headers: { authorization: 'Bearer x' } });
    await sw.get('https://proyecto.supabase.co/auth/v1/user');
    expect(sw.saved()).toEqual([]);
  });

  it('throws away the account copies that earlier versions kept, and only those', async () => {
    const sw = worker(() => 'x', { 'gym-v1': { [ROWS]: 'vieja', [PHOTO]: 'foto', [`${ORIGIN}/gym/icon.png`]: 'icono' }, 'viajes-v1': { 'https://tiles.test/1.png': 'mapa' } });
    await sw.activate();
    expect(sw.saved().sort()).toEqual([PHOTO, `${ORIGIN}/gym/icon.png`, 'https://tiles.test/1.png'].sort());
  });

  it('still opens the app files and the exercise photos without a connection', async () => {
    let online = true;
    const sw = worker((url) => (online ? `cuerpo de ${url}` : new Error('offline')));
    const files = [`${ORIGIN}/gym/icon.png`, `${ORIGIN}/assets/main-abcdef12.js`, PHOTO];
    for (const url of files) await sw.get(url);
    online = false;
    for (const url of files) expect(await sw.get(url)).toBe(`cuerpo de ${url}`);
  });
});
