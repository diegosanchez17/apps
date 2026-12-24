// Coins and the «Tienda»: the catalog, the balance and buying. Pure: callers persist `data` afterwards.
// Coins live on each saved session and purchases in `data.shop`, so both travel with a backup.

import { DAY_COLORS, type GymData, type Session } from './data';
import { GAME_IDS, type GameId } from './games/state';

export type ShopKind = 'palette' | 'celebration' | 'theme' | 'home' | 'pet' | 'item';

export interface ShopItem {
  id: string;
  kind: ShopKind;
  name: string;
  price: number;
  // Palettes only: six day colours that join the colour picker in «Rutinas».
  colors?: string[];
}

export const SHOP_ITEMS: readonly ShopItem[] = [
  { id: 'pastel', kind: 'palette', name: 'Pastel', price: 10, colors: ['#f9a8d4', '#a5b4fc', '#86efac', '#fde68a', '#93c5fd', '#fdba74'] },
  { id: 'tierra', kind: 'palette', name: 'Tierra', price: 10, colors: ['#a16207', '#b45309', '#78716c', '#65a30d', '#9a3412', '#ca8a04'] },
  { id: 'oceano', kind: 'palette', name: 'Océano', price: 12, colors: ['#0891b2', '#0e7490', '#14b8a6', '#38bdf8', '#1d4ed8', '#0f766e'] },
  { id: 'neon', kind: 'palette', name: 'Neón', price: 15, colors: ['#39ff14', '#ff073a', '#00f0ff', '#ff00e5', '#faff00', '#ff6600'] },
  { id: 'caramelo', kind: 'palette', name: 'Caramelo', price: 10, colors: ['#f472b6', '#fb7185', '#c084fc', '#facc15', '#2dd4bf', '#f9a8d4'] },
  { id: 'atardecer', kind: 'palette', name: 'Atardecer', price: 12, colors: ['#f43f5e', '#fb923c', '#fbbf24', '#e11d48', '#c2410c', '#a855f7'] },
  { id: 'selva', kind: 'palette', name: 'Selva', price: 12, colors: ['#15803d', '#4d7c0f', '#059669', '#65a30d', '#166534', '#a3e635'] },
  { id: 'retro', kind: 'palette', name: 'Retro', price: 15, colors: ['#e76f51', '#f4a261', '#e9c46a', '#2a9d8f', '#264653', '#d62828'] },
  { id: 'confetti', kind: 'celebration', name: 'Confeti', price: 8 },
  { id: 'hearts', kind: 'celebration', name: 'Corazones', price: 10 },
  { id: 'stars', kind: 'celebration', name: 'Estrellas', price: 12 },
  // Was «Lluvia dorada»; the id stays so earlier purchases keep working.
  { id: 'gold', kind: 'celebration', name: 'Tesoro', price: 20 },
  { id: 'bubbles', kind: 'celebration', name: 'Burbujas', price: 10 },
  { id: 'snow', kind: 'celebration', name: 'Nieve', price: 12 },
  { id: 'balloons', kind: 'celebration', name: 'Globos', price: 15 },
  { id: 'dumbbells', kind: 'celebration', name: 'Lluvia de pesas', price: 18 },
  { id: 'sand', kind: 'theme', name: 'Arena', price: 25 },
  { id: 'forest', kind: 'theme', name: 'Bosque', price: 30 },
  { id: 'midnight', kind: 'theme', name: 'Medianoche', price: 40 },
  { id: 'lavender', kind: 'theme', name: 'Lavanda', price: 25 },
  { id: 'peach', kind: 'theme', name: 'Melocotón', price: 25 },
  { id: 'carbon', kind: 'theme', name: 'Carbón', price: 30 },
  { id: 'abyss', kind: 'theme', name: 'Abismo', price: 35 },
  { id: 'vino', kind: 'theme', name: 'Vino', price: 35 },
  // Named by the user after what inspired them; colours only, no characters or logos from either brand.
  { id: 'kawaii', kind: 'theme', name: 'Hello Kitty', price: 50 },
  { id: 'trainer', kind: 'theme', name: 'Pokémon', price: 50 },
  // For the hand of the Minimi; the other objects are free (held.ts).
  { id: 'balon', kind: 'item', name: 'Balón', price: 8 },
  { id: 'palomitas', kind: 'item', name: 'Palomitas', price: 10 },
  { id: 'microfono', kind: 'item', name: 'Micrófono', price: 12 },
  { id: 'camara', kind: 'item', name: 'Cámara instantánea', price: 15 },
  { id: 'mando', kind: 'item', name: 'Mando de consola', price: 20 },
  { id: 'varita', kind: 'item', name: 'Varita mágica', price: 25 },
  { id: 'guitarra', kind: 'item', name: 'Guitarra eléctrica', price: 30 },
  { id: 'sable', kind: 'item', name: 'Espada láser', price: 40 },
  // The other four homes are free (homes.ts).
  { id: 'cabana', kind: 'home', name: 'Cabaña', price: 20 },
  { id: 'playa', kind: 'home', name: 'Casa en la playa', price: 25 },
  { id: 'loft', kind: 'home', name: 'Loft', price: 30 },
  { id: 'dojo', kind: 'home', name: 'Dojo', price: 35 },
  { id: 'gamer', kind: 'home', name: 'Cuarto gamer', price: 40 },
  { id: 'castillo', kind: 'home', name: 'Castillo', price: 45 },
  { id: 'atico', kind: 'home', name: 'Ático de noche', price: 50 },
  { id: 'submarino', kind: 'home', name: 'Submarino', price: 60 },
  { id: 'nave', kind: 'home', name: 'Nave espacial', price: 75 },
  // The other two pets are free (pets.ts).
  { id: 'tortuga', kind: 'pet', name: 'Tortuga', price: 10 },
  { id: 'conejo', kind: 'pet', name: 'Conejo', price: 15 },
  { id: 'pinguino', kind: 'pet', name: 'Pingüino', price: 20 },
  { id: 'loro', kind: 'pet', name: 'Loro', price: 25 },
  { id: 'capibara', kind: 'pet', name: 'Capibara', price: 30 },
  { id: 'panda', kind: 'pet', name: 'Panda', price: 35 },
  { id: 'ajolote', kind: 'pet', name: 'Ajolote', price: 45 },
  { id: 'dragon', kind: 'pet', name: 'Dragón', price: 60 },
];

// One family as the shop shows it: cheapest first; equal prices keep catalogue order.
export function shopFamily(kind: ShopKind): ShopItem[] {
  return SHOP_ITEMS.filter((item) => item.kind === kind).sort((a, b) => a.price - b.price);
}

// Sold until they became free (pets.ts). With no price they give their coins back; the purchase itself stays, for the
// medal «Primera compra» and for a phone still on the version that sold them.
const FREED = ['gato', 'perro'];

// What a purchase may be.
export const SHOP_IDS: ReadonlySet<string> = new Set([...SHOP_ITEMS.map((item) => item.id), ...FREED]);

export const shopItem = (id: string): ShopItem | undefined => SHOP_ITEMS.find((item) => item.id === id);

export const earned = (data: GymData): number => data.sessions.reduce((sum, session) => sum + (session.coins ?? 0), 0);

const spent = (data: GymData): number => data.shop.owned.reduce((sum, id) => sum + (shopItem(id)?.price ?? 0), 0);

// Deleting a workout takes its coins back; what was bought stays, so the balance shown stops at 0.
export const balance = (data: GymData): number => Math.max(0, earned(data) - spent(data));

export const owns = (data: GymData, id: string): boolean => data.shop.owned.includes(id);

export function buy(data: GymData, id: string): boolean {
  const item = shopItem(id);
  if (!item || owns(data, id) || balance(data) < item.price) return false;
  data.shop.owned = [...data.shop.owned, id];
  return true;
}

// ---- Earning ----

// A rest game finished (won or lost) while this workout's draft is open; each game counts once.
export function recordGame(draft: Session | undefined, id: GameId): void {
  if (!draft) return;
  const games = draft.games ?? [];
  if (!games.includes(id)) draft.games = [...games, id];
}

// Every game of the workout's block was passed during it (all of them for an old draft with no block).
export const blockPassed = (draft: Session): boolean =>
  (draft.block?.length ? draft.block : GAME_IDS).every((id) => draft.games?.includes(id));

// What a finished workout earns. The games pay, and so does training well: beating a record,
// and the workout that reaches the week's goal (only that one, so a sixth workout in a 4-day week does not).
export type CoinReason = 'workout' | 'block' | 'record' | 'week';
export const COIN_RULES: readonly { reason: CoinReason; coins: number; label: string }[] = [
  { reason: 'workout', coins: 1, label: 'Por entreno terminado' },
  { reason: 'block', coins: 1, label: 'Si completas el bloque de juegos' },
  { reason: 'record', coins: 1, label: 'Si haces algún récord' },
  { reason: 'week', coins: 2, label: 'Al completar la semana' },
];
export const MAX_COINS = COIN_RULES.reduce((sum, rule) => sum + rule.coins, 0);

export function coinsFor(earned: { block: boolean; records: number; weekDone: boolean }): { coins: number; reasons: CoinReason[] } {
  const reasons: CoinReason[] = ['workout'];
  if (earned.block) reasons.push('block');
  if (earned.records > 0) reasons.push('record');
  if (earned.weekDone) reasons.push('week');
  const coins = reasons.reduce((sum, reason) => sum + COIN_RULES.find((rule) => rule.reason === reason)!.coins, 0);
  return { coins, reasons };
}

// ---- Using what you bought ----

export interface Looks {
  theme: string;
  celebration: string;
}

const FREE_THEMES = ['system', 'light', 'dark'];

// The phone's choices as they apply: anything not owned (say, after restoring an older backup) goes back to the default.
export function effective(choice: Looks, data: GymData): Looks {
  const ownsKind = (id: string, kind: ShopKind): boolean => owns(data, id) && shopItem(id)?.kind === kind;
  return {
    theme: FREE_THEMES.includes(choice.theme) || ownsKind(choice.theme, 'theme') ? choice.theme : 'system',
    celebration: choice.celebration === 'fireworks' || ownsKind(choice.celebration, 'celebration') ? choice.celebration : 'fireworks',
  };
}

// The day colour picker: the standard colours, then those of each palette you own.
export const dayColors = (data: GymData): string[] =>
  [...DAY_COLORS, ...SHOP_ITEMS.filter((item) => item.kind === 'palette' && owns(data, item.id)).flatMap((item) => item.colors!)];
