import { describe, expect, it } from 'vitest';
import { migrate, type GymData, type Session } from './data';
import { balance, buy, earned, owns, SHOP_ITEMS, shopFamily } from './shop';

const session = (coins?: 1 | 2): Session => ({ id: crypto.randomUUID(), date: '', routineId: 'r', dayId: 'd', entries: {}, ...(coins && { coins }) });
const withCoins = (coins: (1 | 2 | undefined)[], owned: string[] = []): GymData =>
  ({ ...migrate({ sessions: [] }), sessions: coins.map(session), shop: { owned } });

describe('shop catalog', () => {
  it('catalog matches the spec', () => {
    const prices = Object.fromEntries(SHOP_ITEMS.map((item) => [item.id, item.price]));
    expect(prices).toEqual({
      pastel: 10, tierra: 10, oceano: 12, neon: 15,
      confetti: 8, hearts: 10, stars: 12, gold: 20,
      sand: 25, forest: 30, midnight: 40,
      atardecer: 12, selva: 12, caramelo: 10, retro: 15,
      bubbles: 10, snow: 12, balloons: 15, dumbbells: 18,
      lavender: 25, peach: 25, carbon: 30, abyss: 35, vino: 35, kawaii: 50, trainer: 50,
      balon: 8, palomitas: 10, microfono: 12, camara: 15, mando: 20, varita: 25, guitarra: 30, sable: 40,
      cabana: 20, playa: 25, loft: 30, dojo: 35, gamer: 40, castillo: 45, atico: 50, submarino: 60, nave: 75,
      tortuga: 10, conejo: 15, pinguino: 20, loro: 25, capibara: 30, panda: 35, ajolote: 45, dragon: 60,
    });
    expect(SHOP_ITEMS.reduce((sum, item) => sum + item.price, 0)).toBe(1326);
    expect(SHOP_ITEMS.filter((item) => item.kind === 'theme')).toHaveLength(10);
    expect(SHOP_ITEMS.some((item) => ['font', 'sound'].includes(item.kind as string))).toBe(false);
    expect(SHOP_ITEMS.find((item) => item.id === 'gold')!.name).toBe('Tesoro');
    for (const item of SHOP_ITEMS.filter((i) => i.kind === 'palette')) {
      expect(item.colors).toHaveLength(6);
      for (const color of item.colors!) expect(color).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
});

describe('wallet', () => {
  it('earned sums session coins', () => {
    expect(earned(withCoins([1, 2, undefined]))).toBe(3);
  });

  it('balance never shows below zero', () => {
    const data = withCoins([1, 2], ['neon']);
    expect(balance(data)).toBe(0);
    expect(owns(data, 'neon')).toBe(true);
  });

  it('buy charges when there is enough', () => {
    const data = withCoins([2, 2, 2, 2, 2, 2]);
    expect(buy(data, 'oceano')).toBe(true);
    expect(balance(data)).toBe(0);
    expect(buy(data, 'confetti')).toBe(false);
    expect(data.shop.owned).toEqual(['oceano']);
  });

  it('buy is idempotent', () => {
    const data = withCoins([2, 2, 2, 2, 2, 2, 2, 2, 2, 2]);
    expect(buy(data, 'confetti')).toBe(true);
    expect(buy(data, 'confetti')).toBe(false);
    expect(balance(data)).toBe(12);
    expect(buy(data, 'nope')).toBe(false);
  });
});

describe('migrate keeps the wallet safe', () => {
  it('migrate drops bad coins and shop', () => {
    const base = migrate({ sessions: [] });
    const raw = {
      ...base,
      sessions: [
        { ...session(), coins: 9 }, { ...session(), coins: 'x' }, { ...session(), coins: 2, games: ['pairs', 'pairs', 'chess', 'hidden'] },
      ],
      shop: { owned: ['neon', 'neon', 'fake', 3] },
    };
    const data = migrate(raw);
    expect(data.sessions.map((s) => s.coins)).toEqual([undefined, undefined, 2]);
    expect(data.sessions[2].games).toEqual(['hidden', 'pairs']);
    expect(data.shop).toEqual({ owned: ['neon'] });
    // Fonts were withdrawn from the shop: an old purchase is dropped and its coins come back.
    expect(migrate({ ...base, shop: { owned: ['nunito', 'gong', 'neon'] } }).shop).toEqual({ owned: ['neon'] });
    expect(migrate({ ...base, shop: 'x' }).shop).toEqual({ owned: [] });
    expect(migrate({ sessions: [] }).shop).toEqual({ owned: [] });
  });
});

describe('earning', () => {
  it('blockPassed needs every game of the block', async () => {
    const { blockPassed } = await import('./shop');
    const block = ['wordsearch', 'crossword', 'hidden', 'pairs', 'lift', 'plates'] as const;
    expect(blockPassed({ ...session(), block: [...block], games: ['wordsearch', 'crossword', 'hidden', 'pairs', 'lift'] })).toBe(false);
    expect(blockPassed({ ...session(), block: [...block], games: [...block] })).toBe(true);
    expect(blockPassed({ ...session(), games: ['wordsearch', 'crossword', 'hidden', 'pairs'] })).toBe(false);
    // An old draft with no block needs all of them.
    expect(blockPassed({ ...session(), games: ['wordsearch', 'crossword', 'hidden', 'pairs', 'lift', 'plates'] })).toBe(false);
    expect(blockPassed(session())).toBe(false);
  });

  it('coinsFor pays the workout, the block, a record and the week that reaches its goal', async () => {
    const { coinsFor, MAX_COINS } = await import('./shop');
    expect(coinsFor({ block: false, records: 0, weekDone: false })).toEqual({ coins: 1, reasons: ['workout'] });
    expect(coinsFor({ block: true, records: 0, weekDone: false })).toEqual({ coins: 2, reasons: ['workout', 'block'] });
    // Several records still earn one coin.
    expect(coinsFor({ block: false, records: 3, weekDone: false })).toEqual({ coins: 2, reasons: ['workout', 'record'] });
    expect(coinsFor({ block: false, records: 0, weekDone: true })).toEqual({ coins: 3, reasons: ['workout', 'week'] });
    expect(coinsFor({ block: true, records: 1, weekDone: true }).coins).toBe(MAX_COINS);
    expect(MAX_COINS).toBe(5);
  });

  it('recordGame adds each game once', async () => {
    const { recordGame } = await import('./shop');
    const draft = session();
    recordGame(draft, 'pairs');
    recordGame(draft, 'pairs');
    recordGame(draft, 'hidden');
    expect(draft.games).toEqual(['pairs', 'hidden']);
  });

  it('recordGame ignores missing draft', async () => {
    const { recordGame } = await import('./shop');
    expect(() => recordGame(undefined, 'pairs')).not.toThrow();
  });
});

describe('using what you bought', () => {
  it('falls back when not owned', async () => {
    const { effective } = await import('./shop');
    const defaults = { theme: 'system', celebration: 'fireworks' };
    const choice = { theme: 'kawaii', celebration: 'dumbbells' };
    expect(effective(choice, withCoins([]))).toEqual(defaults);
    expect(effective(choice, withCoins([], ['kawaii', 'dumbbells']))).toEqual(choice);
    expect(effective({ ...defaults, theme: 'dark' }, withCoins([]))).toEqual({ ...defaults, theme: 'dark' });
    expect(effective({ theme: 'neon', celebration: 'neon' }, withCoins([], ['neon']))).toEqual(defaults);
  });

  it('dayColors includes owned palettes', async () => {
    const { dayColors } = await import('./shop');
    const { DAY_COLORS } = await import('./data');
    expect(dayColors(withCoins([]))).toEqual(DAY_COLORS);
    const colors = dayColors(withCoins([], ['pastel']));
    expect(colors).toHaveLength(DAY_COLORS.length + 6);
    expect(colors).toContain('#f9a8d4');
  });
});

describe('shopFamily', () => {
  it('lists each family cheapest first, with Hello Kitty and Pokémon the dearest themes', () => {
    for (const kind of ['palette', 'celebration', 'theme'] as const) {
      const prices = shopFamily(kind).map((item) => item.price);
      expect(prices).toEqual([...prices].sort((a, b) => a - b));
      expect(shopFamily(kind).every((item) => item.kind === kind)).toBe(true);
    }
    expect(shopFamily('theme').slice(-2).map((item) => item.id).sort()).toEqual(['kawaii', 'trainer']);
    expect(shopFamily('theme').at(-3)!.price).toBeLessThan(50);
  });
});

