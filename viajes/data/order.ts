export function moveItem<T>(list: T[], from: number, to: number): T[] {
  const copy = [...list];
  const [item] = copy.splice(from, 1);
  copy.splice(Math.max(0, Math.min(to, copy.length)), 0, item);
  return copy;
}

export function nextPosition(items: { position: number }[]): number {
  return items.length ? Math.max(...items.map((item) => item.position)) + 1 : 0;
}
