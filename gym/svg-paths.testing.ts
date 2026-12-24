// For the tests of the drawings: the paths a browser would refuse, cutting the drawing short.

const COUNT: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
const NUMBER = /[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g;

const isSound = (d: string): boolean => /^\s*[Mm]/.test(d) && [...d.matchAll(/([a-df-zA-DF-Z])([^a-df-zA-DF-Z]*)/g)].every(([, command, rest]) => {
  const wanted = COUNT[command.toUpperCase()];
  const given = rest.match(NUMBER)?.length ?? 0;
  if (wanted === undefined || rest.replace(NUMBER, '').replace(/[\s,]/g, '')) return false;
  return wanted ? given > 0 && given % wanted === 0 : given === 0;
});

export const brokenPaths = (svg: string): string[] => [...svg.matchAll(/ d="([^"]*)"/g)].map(([, d]) => d).filter((d) => !isSound(d));
