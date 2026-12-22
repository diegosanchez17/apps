import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';

vi.mock('../shared/toast', () => ({ showToast: vi.fn() }));
// The sheet and the question need a page; nothing here opens them.
vi.mock('./sheet', () => ({ openSheet: vi.fn(), dismissSheet: vi.fn() }));

let screen: typeof import('./friends-screen');
let toast: Mock;
let rpc: Mock;
let rows: unknown[] | null;
let works: boolean;
const row = (id: string, kind: string) => ({ user_id: id, username: id, kind, card: null });
const calls = (name: string): number => rpc.mock.calls.filter(([called]) => called === name).length;
const button = (act: string, id = ''): HTMLElement => ({ dataset: { friendAct: act, id } }) as unknown as HTMLElement;

beforeEach(async () => {
  vi.resetModules();
  const { setClientForTests } = await import('./cloud');
  toast = (await import('../shared/toast')).showToast as unknown as Mock;
  toast.mockClear();
  rows = [];
  works = true;
  rpc = vi.fn(async (name: string) => {
    if (name === 'list_friends') return rows ? { data: rows, error: null } : { data: null, error: { message: 'offline' } };
    if (name === 'send_friend_request') return { data: works ? 'sent' : null, error: works ? null : { message: 'offline' } };
    return { data: null, error: works ? null : { message: 'offline' } };
  });
  setClientForTests({ rpc } as never);
  screen = await import('./friends-screen');
});

function fakeForm(value: string) {
  const input = { value, focus: vi.fn() };
  const status = { textContent: '', classList: { toggle: vi.fn() } };
  const submit = { disabled: false };
  const form = { elements: { namedItem: () => input }, querySelector: (selector: string) => (selector === '[role="status"]' ? status : submit) };
  return { form: form as unknown as HTMLFormElement, input, status, submit };
}

describe('the list', () => {
  it('counts the requests received and tells who listens', async () => {
    const listener = vi.fn();
    screen.onFriendsChange(listener);
    rows = [row('marta', 'received'), row('ana', 'friend')];
    await screen.refreshFriends();
    expect(screen.friendsState().status).toBe('ready');
    expect(screen.receivedCount()).toBe(1);
    expect(listener).toHaveBeenCalled();
  });

  it('keeps what it had when a refresh fails', async () => {
    rows = null;
    await screen.refreshFriends();
    expect(screen.friendsState().status).toBe('failed');
    rows = [row('ana', 'friend')];
    await screen.refreshFriends();
    rows = null;
    await screen.refreshFriends();
    expect(screen.friendsState()).toMatchObject({ status: 'ready', friends: [{ id: 'ana' }] });
  });

  it('tells nobody when a refresh brings the same', async () => {
    rows = [row('ana', 'friend')];
    await screen.refreshFriends();
    const listener = vi.fn();
    screen.onFriendsChange(listener);
    await screen.refreshFriends();
    expect(listener).not.toHaveBeenCalled();
    rows = [row('ana', 'friend'), row('marta', 'received')];
    await screen.refreshFriends();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('asks once for two refreshes at the same time', async () => {
    await Promise.all([screen.refreshFriends(), screen.refreshFriends()]);
    expect(calls('list_friends')).toBe(1);
  });
});

describe('answering', () => {
  it('sends one answer for a double tap and refreshes after it', async () => {
    rows = [row('marta', 'received')];
    await screen.refreshFriends();
    expect(screen.handleFriendsClick(button('accept', 'marta'))).toBe(true);
    expect(screen.friendsState().busy.has('marta')).toBe(true);
    screen.handleFriendsClick(button('accept', 'marta'));
    rows = [row('marta', 'friend')];
    await vi.waitFor(() => expect(screen.friendsState().busy.size).toBe(0));
    expect(calls('answer_friend_request')).toBe(1);
    expect(screen.friendsState().friends[0].kind).toBe('friend');
    expect(toast).not.toHaveBeenCalled();
  });

  it('says so when it could not', async () => {
    rows = [row('marta', 'received')];
    await screen.refreshFriends();
    works = false;
    screen.handleFriendsClick(button('reject', 'marta'));
    await vi.waitFor(() => expect(toast).toHaveBeenCalled());
    expect(screen.friendsState().busy.size).toBe(0);
  });

  it('says it failed without waiting for the list', async () => {
    rows = [row('marta', 'received')];
    await screen.refreshFriends();
    rpc.mockImplementation(async (name: string) => (name === 'list_friends' ? new Promise(() => {}) : { data: null, error: { message: 'offline' } }));
    screen.handleFriendsClick(button('accept', 'marta'));
    await vi.waitFor(() => expect(toast).toHaveBeenCalled());
  });

  it('cancels a request without being able to end a friendship', async () => {
    rows = [row('pablo', 'sent')];
    await screen.refreshFriends();
    screen.handleFriendsClick(button('cancel', 'pablo'));
    await vi.waitFor(() => expect(screen.friendsState().busy.size).toBe(0));
    expect(calls('cancel_friend_request')).toBe(1);
    expect(calls('remove_friendship')).toBe(0);
  });

  it('leaves other buttons alone', () => {
    expect(screen.handleFriendsClick({ dataset: {} } as unknown as HTMLElement)).toBe(false);
  });
});

describe('sending', () => {
  it('sends once for a double tap, then empties the field and refreshes', async () => {
    const { form, input, status, submit } = fakeForm('@Marta');
    await Promise.all([screen.submitRequest(form), screen.submitRequest(form)]);
    expect(calls('send_friend_request')).toBe(1);
    expect(status.textContent).toBe('Solicitud enviada a marta');
    expect(input.value).toBe('');
    expect(submit.disabled).toBe(false);
    expect(calls('list_friends')).toBe(1);
  });

  it('keeps what was typed when it fails', async () => {
    works = false;
    const { form, input, status } = fakeForm('marta');
    await screen.submitRequest(form);
    expect(input.value).toBe('marta');
    expect(calls('list_friends')).toBe(1);  // The request may have arrived all the same.
    expect(status.textContent).toBe('No se pudo. Revisa la conexión y prueba otra vez');
  });
});

describe('suggestions', () => {
  const typing = (value: string) => {
    const input = { value };
    const box = { innerHTML: '' };
    return { input, box, form: { elements: { namedItem: () => input }, querySelector: () => box } as unknown as HTMLFormElement };
  };

  it('asks once for the last thing typed', async () => {
    const { form, input, box } = typing('ma');
    const first = screen.suggest(form);
    input.value = 'mar';
    await Promise.all([first, screen.suggest(form)]);
    expect(rpc.mock.calls.filter(([name]) => name === 'search_users')).toEqual([['search_users', { term: 'mar' }]]);
    expect(box.innerHTML).not.toBe('');
  });

  it('drops an old answer that arrives after the field was emptied', async () => {
    const { form, input, box } = typing('mar');
    let arrive = (_: unknown): void => {};
    rpc.mockImplementation(() => new Promise((resolve) => { arrive = resolve; }));
    const old = screen.suggest(form);
    await vi.waitFor(() => expect(calls('search_users')).toBe(1));
    input.value = '';
    await screen.suggest(form);
    arrive({ data: [{ username: 'marta' }], error: null });
    await old;
    expect(box.innerHTML).toContain('al menos 2 letras');
  });
});

describe('the bell', () => {
  it('opens the requests in a sheet that answers taps', async () => {
    const { openSheet } = await import('./sheet');
    const opened = openSheet as unknown as Mock;
    opened.mockClear();
    rows = [row('marta', 'received')];
    await screen.refreshFriends();
    expect(screen.handleFriendsClick(button('requests'))).toBe(true);
    const [html, options] = opened.mock.calls[0];
    expect(html).toContain('Recibidas · 1');
    const listen = vi.fn();
    options.setup({ querySelector: () => null, addEventListener: listen });
    listen.mock.calls[0][1]({ target: { closest: () => button('accept', 'marta') } });
    await vi.waitFor(() => expect(calls('answer_friend_request')).toBe(1));
  });
});

describe('«+»', () => {
  it('opens the form in a sheet, ready to send', async () => {
    const { openSheet } = await import('./sheet');
    const opened = openSheet as unknown as Mock;
    opened.mockClear();
    expect(screen.handleFriendsClick(button('add'))).toBe(true);
    const [html, options] = opened.mock.calls[0];
    expect(html).toContain('Añadir amigo');
    const listen = vi.fn();
    options.setup({ querySelector: () => ({ addEventListener: listen }), addEventListener: vi.fn() });
    const event = { preventDefault: vi.fn(), currentTarget: fakeForm('marta').form };
    listen.mock.calls[0][1](event);
    expect(event.preventDefault).toHaveBeenCalled();
    await vi.waitFor(() => expect(calls('send_friend_request')).toBe(1));
  });
});

describe('the sheet of a friend', () => {
  it('gives the focus back to whoever opened it, or to the lists', async () => {
    const { openSheet } = await import('./sheet');
    const opened = openSheet as unknown as Mock;
    opened.mockClear();
    rows = [row('ana', 'friend')];
    await screen.refreshFriends();
    const minimi = {} as HTMLElement;
    screen.openFriend('ana', () => minimi);
    expect(opened.mock.calls[0][1].returnFocus()).toBe(minimi);
    screen.openFriend('nobody', () => minimi);
    expect(opened).toHaveBeenCalledTimes(1);
  });
});
