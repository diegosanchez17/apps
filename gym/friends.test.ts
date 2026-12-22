import { afterEach, describe, expect, it, vi } from 'vitest';
import { setClientForTests } from './cloud';
import { answerRequest, cancelRequest, cleanUsername, fetchFriends, removeFriend, searchUsers, sendMessage, sendRequest, type SendResult } from './friends';

afterEach(() => { setClientForTests(null); vi.useRealTimers(); vi.unstubAllGlobals(); });

function fakeRpc(answer: () => unknown) {
  const rpc = vi.fn(async (..._args: unknown[]) => answer());
  setClientForTests({ rpc } as never);
  return rpc;
}
const offline = (): never => { throw new Error('Failed to fetch'); };
const refused = () => ({ data: null, error: { message: 'no' } });

describe('sendRequest', () => {
  it('finds the person however the username is typed', async () => {
    expect(cleanUsername('  @Marta ')).toBe('marta');
    const rpc = fakeRpc(() => ({ data: 'sent', error: null }));
    await expect(sendRequest(' @Marta ')).resolves.toBe('sent');
    expect(rpc).toHaveBeenCalledWith('send_friend_request', { username: 'marta' });
  });

  it('does not ask for a username that cannot exist', async () => {
    const rpc = fakeRpc(() => ({ data: 'sent', error: null }));
    for (const name of ['', 'ab', 'persona@correo.com']) await expect(sendRequest(name)).resolves.toBe('invalid');
    expect(rpc).not.toHaveBeenCalled();
  });

  it('turns every failure into «error»', async () => {
    for (const answer of [offline, refused, () => ({ data: 'algo-nuevo', error: null })]) {
      fakeRpc(answer);
      await expect(sendRequest('marta')).resolves.toBe('error');
    }
  });
});

describe('searchUsers', () => {
  it('gives the usernames, or null when it could not ask', async () => {
    const rpc = fakeRpc(() => ({ data: [{ username: 'marta' }, { username: null }], error: null }));
    await expect(searchUsers(' @Mar ')).resolves.toEqual(['marta']);
    expect(rpc).toHaveBeenCalledWith('search_users', { term: 'mar' });
    for (const answer of [offline, refused]) { fakeRpc(answer); await expect(searchUsers('mar')).resolves.toBeNull(); }
  });
});

describe('fetchFriends', () => {
  it('gives null when the list cannot be loaded', async () => {
    fakeRpc(offline);
    await expect(fetchFriends()).resolves.toBeNull();
    fakeRpc(refused);
    await expect(fetchFriends()).resolves.toBeNull();
  });

  it('orders by who trained last and then by username, and drops what it does not know', async () => {
    const friend = (id: string, last: string | null, kind = 'friend') => ({ user_id: id, username: id, kind, card: { level: 2, streak: 0, last_workout: last } });
    fakeRpc(() => ({ error: null, data: [friend('zoe', null), friend('leo', '2026-12-01'), friend('bea', '2026-12-09'), friend('ana', '2026-12-01'),
      friend('raro', null, 'blocked'), { user_id: 'x', username: null, kind: 'received', card: null }] }));
    const list = (await fetchFriends())!;
    expect(list.filter((f) => f.kind === 'friend').map((f) => f.username)).toEqual(['bea', 'ana', 'leo', 'zoe']);
    expect(list.filter((f) => f.kind !== 'friend')).toEqual([{ id: 'x', username: 'Usuario', kind: 'received', card: null }]);
  });
});

describe('a bad connection', () => {
  it('gives up on a request that never ends', async () => {
    vi.useFakeTimers();
    setClientForTests({ rpc: () => new Promise(() => {}) } as never);
    const answers = Promise.all([fetchFriends(), sendRequest('marta'), removeFriend('u1')]);
    await vi.advanceTimersByTimeAsync(10_000);
    await expect(answers).resolves.toEqual([null, 'error', false]);
  });

  it('does not even try when the phone says it is offline', async () => {
    vi.stubGlobal('navigator', { onLine: false });
    const rpc = fakeRpc(() => ({ data: [], error: null }));
    await expect(fetchFriends()).resolves.toBeNull();
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe('answering and removing', () => {
  it('says whether it worked', async () => {
    const rpc = fakeRpc(() => ({ data: null, error: null }));
    await expect(answerRequest('u1', true)).resolves.toBe(true);
    await expect(removeFriend('u2')).resolves.toBe(true);
    await expect(cancelRequest('u3')).resolves.toBe(true);
    expect(rpc.mock.calls).toEqual([['answer_friend_request', { other: 'u1', accept: true }], ['remove_friendship', { other: 'u2' }], ['cancel_friend_request', { other: 'u3' }]]);
    fakeRpc(offline);
    await expect(answerRequest('u1', false)).resolves.toBe(false);
    fakeRpc(refused);
    await expect(removeFriend('u2')).resolves.toBe(false);
  });
});

describe('sendMessage', () => {
  it('has its words for each result', () => {
    const texts: Record<SendResult, string> = {
      sent: 'Solicitud enviada a marta', accepted: 'marta ya te la había enviado: ahora sois amigos', already: 'Ya sois amigos o ya se la habías enviado',
      not_found: 'No hay nadie con ese usuario', self: 'Ese eres tú', limit: 'Tienes demasiadas solicitudes sin responder. Cancela alguna',
      no_username: 'Tu cuenta no tiene nombre de usuario. Pide que te lo pongan', invalid: 'Escribe un usuario válido, de 3 a 20 letras o números',
      error: 'No se pudo. Revisa la conexión y prueba otra vez',
    };
    for (const [result, text] of Object.entries(texts)) {
      expect(sendMessage(result as SendResult, 'marta')).toEqual({ text, ok: result === 'sent' || result === 'accepted' });
    }
  });
});
