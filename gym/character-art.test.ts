import { describe, expect, it } from 'vitest';
import { colorOf, DEFAULT_CHARACTER, fixCharacter, OPTIONS, TRAITS, type Character } from './character';
import { characterSvg, LAYERS, liftOf, pieces, poseSvg, pullerSvg, walkerSvg } from './character-art';
import { isSkinHidden, undressed } from './character-skin';
import { bodyArt, coversShoes, isDress, lowerParts } from './character-clothes';
import { hasHeadColor } from './character-extras';
import { SPLASH_KEY, SPLASH_VERSION } from './character-splash';
import html from './index.html?raw';

const squash = (text: string): string => text.replace(/\s+/g, '');
const open = (text: string, tag: string): number => (text.match(new RegExp(`<${tag}[\\s>]`, 'g')) ?? []).length;
const close = (text: string, tag: string): number => (text.match(new RegExp(`</${tag}>`, 'g')) ?? []).length;

function expectSound(character: Character): void {
  for (const [layer, markup] of Object.entries(pieces(character))) {
    // The bitmap of the hoodie is left out: any letters may turn up in it.
    expect(markup.replace(/base64,[^"]+/, ''), layer).not.toMatch(/undefined|NaN|null|\[object/);
    for (const tag of ['g', 'svg']) expect(open(markup, tag), layer).toBe(close(markup, tag));
  }
}

describe('Character drawing', () => {
  it('draws every option of every trait', () => {
    for (const trait of TRAITS) for (const { id } of OPTIONS[trait]) expectSound({ ...DEFAULT_CHARACTER, [trait]: id });
  });

  it('draws every hairstyle with every headwear', () => {
    for (const hair of OPTIONS.hair) for (const head of OPTIONS.head) expectSound({ ...DEFAULT_CHARACTER, hair: hair.id, head: head.id });
  });

  it('draws every top with every bottom, and every shoe with both', () => {
    for (const { id: top } of OPTIONS.top) for (const { id: bottom } of OPTIONS.bottom) expectSound({ ...DEFAULT_CHARACTER, top, bottom });
    // All that reaches the shoes from a top is whether it is long, short or bare.
    for (const top of ['camiseta', 'corta', 'tirantes']) for (const { id: bottom } of OPTIONS.bottom) for (const { id: shoes } of OPTIONS.shoes) {
      expectSound({ ...DEFAULT_CHARACTER, top, bottom, shoes });
    }
    // Thousands of drawings: slow when the whole suite runs at once.
  }, 30_000);

  it('a dress brings its own skirt, whatever is worn below', () => {
    for (const { id: top } of OPTIONS.top.filter(({ id }) => isDress(id))) {
      const legs = OPTIONS.bottom.map(({ id: bottom }) => pieces({ ...DEFAULT_CHARACTER, top, topColor: 'rosa', bottom, bottomColor: 'verde' }).legs);
      expect(new Set(legs).size, top).toBe(1);
      expect(walkerSvg({ ...DEFAULT_CHARACTER, top }), top).toContain('walk-skirt');
    }
  });

  it('every garment has a drawing of its own', () => {
    for (const [trait, layer] of [['top', 'torso'], ['bottom', 'legs'], ['shoes', 'legs']] as const) {
      const drawings = OPTIONS[trait].map(({ id }) => pieces({ ...DEFAULT_CHARACTER, [trait]: id })[layer]);
      expect(new Set(drawings).size, trait).toBe(drawings.length);
    }
  });

  it('every garment takes the colour chosen for it, whichever it is', () => {
    for (const [trait, layer, colors] of [['top', 'torso', 'topColor'], ['bottom', 'legs', 'bottomColor'], ['shoes', 'legs', 'shoesColor']] as const) for (const { id } of OPTIONS[trait]) {
      if (id === 'estampada') continue;
      const drawings = OPTIONS[colors].map((color) => pieces({ ...DEFAULT_CHARACTER, [trait]: id, [colors]: color.id })[layer]);
      expect(new Set(drawings).size, id).toBe(OPTIONS[colors].length);
    }
  });

  it('a long sleeve is told from the body it hangs by, in every colour', () => {
    for (const { id, color } of OPTIONS.topColor) {
      const { armCalm } = pieces({ ...DEFAULT_CHARACTER, top: 'sudadera', topColor: id });
      const arm = [...armCalm.matchAll(/<path d="M80 151l-4 23 0 13" fill="none" stroke="(#[0-9a-f]{6})"/g)].map((match) => match[1]);
      expect(arm, id).toHaveLength(2);
      expect(arm[1], id).toBe(color);
      expect(arm[0], id).not.toBe(color);
    }
  });

  it('the clothes can be drawn many times on a page', () => {
    for (const [trait, layer] of [['top', 'torso'], ['bottom', 'legs'], ['shoes', 'legs']] as const) for (const { id } of OPTIONS[trait]) {
      expect(pieces({ ...DEFAULT_CHARACTER, [trait]: id })[layer], id).not.toMatch(/ id="|url\(/);
    }
  });

  it('torn jeans show the skin of whoever wears them', () => {
    for (const { id, color } of OPTIONS.skin) {
      const { garment } = lowerParts({ top: 'camiseta', topColor: '#abcdef', bottom: 'rotos', bottomColor: '#123456', shoes: 'lona', shoesColor: '#654321' }, color!, 1, (markup) => markup, (markup) => markup, { body: '', leg: '' }, 0);
      expect(garment, id).toContain(color);
    }
  });

  it('the bare waist goes under the trousers, never over them', () => {
    const belly = 'L119.6 200H80.4';
    for (const top of ['top', 'tirantes', 'bandana', 'culturista']) {
      const p = pieces({ ...DEFAULT_CHARACTER, top, bottomColor: 'amarillo' });
      expect(p.torso).not.toContain(belly);
      expect(p.legs.indexOf(belly)).toBeGreaterThan(-1);
      expect(p.legs.indexOf(belly)).toBeLessThan(p.legs.indexOf('#e6b422'));
    }
  });

  it('only the foot of a boot shows under long trousers', () => {
    const legs = (bottom: string): string => pieces({ ...DEFAULT_CHARACTER, bottom, shoes: 'peludas' }).legs;
    expect(legs('corto')).toContain('M81.4 225H96.8');
    expect(legs('campana')).not.toContain('M81.4 225H96.8');
    for (const shoes of ['militares', 'agua']) {
      const boots = (bottom: string): string => pieces({ ...DEFAULT_CHARACTER, bottom, shoes }).legs;
      expect(boots('campana').length, shoes).not.toBe(boots('corto').length);
      expect(lowerParts({ top: 'camiseta', topColor: '#abcdef', bottom: 'corto', bottomColor: '#123456', shoes, shoesColor: '#654321' }, '#ffffff', 1, (markup) => markup, (markup) => markup, { body: '', leg: '' }, 0).over, shoes).not.toBe('');
    }
  });

  it('knows which trousers fall over the shoes', () => {
    expect(['cargo', 'campana', 'larga', 'pijama', 'palazzo'].every((bottom) => coversShoes('camiseta', bottom))).toBe(true);
    expect(['corto', 'mallas', 'plisada', 'karate', 'nadie'].some((bottom) => coversShoes('camiseta', bottom))).toBe(false);
    // A dress goes in place of the trousers.
    expect(coversShoes('vestido-largo', 'corto')).toBe(true);
    expect(coversShoes('vestido-flores', 'campana')).toBe(false);
  });

  it('legs, socks and shoes share their axis in every build', () => {
    for (const [build, shift] of [['delgada', '0.94'], ['ancha', '-1.36']]) {
      expect(pieces({ ...DEFAULT_CHARACTER, build }).legs).toMatch(new RegExp(`translate\\(${shift.slice(0, -1)}`));
    }
  });

  it('every kind of eyebrows, eyes, beard, freckles, skin and build has a drawing of its own', () => {
    for (const trait of ['brows', 'eyes', 'eyeColor', 'beard', 'freckles', 'skin', 'build'] as const) {
      const drawings = OPTIONS[trait].map(({ id }) => JSON.stringify(pieces({ ...DEFAULT_CHARACTER, eyes: 'redondos', [trait]: id })));
      expect(new Set(drawings).size, trait).toBe(drawings.length);
    }
  });

  it('eyebrows are told from a fringe of their colour, whichever it is', () => {
    for (const skin of ['porcelana', 'ebano']) for (const { id, color } of OPTIONS.hairColor) {
      const { faceCalm } = pieces({ ...DEFAULT_CHARACTER, skin, hairColor: id, brows: 'normales' });
      expect(faceCalm, id).not.toContain(color);
      expect(faceCalm, id).not.toBe(pieces({ ...DEFAULT_CHARACTER, skin, hairColor: id, brows: 'sin' }).faceCalm);
    }
  });

  it('closed eyes are seen on the deepest skin, over a lighter eyelid', () => {
    const face = (skin: string): string => pieces({ ...DEFAULT_CHARACTER, skin }).faceCalm;
    for (const skin of ['moreno', 'ebano', 'azabache']) expect(face(skin), skin).toContain('class="lid"');
    expect(face('calido')).not.toContain('class="lid"');
  });

  it('eyes of one colour each keep it on every face', () => {
    const odd = pieces({ ...DEFAULT_CHARACTER, eyes: 'redondos', eyeColor: 'dispares' });
    for (const face of [odd.faceCalm, odd.faceLook, odd.faceScared]) for (const color of ['#3b82c4', '#6b3f1f']) expect(face).toContain(color);
  });

  it('nothing on the head, the face or the skin uses an id: they are drawn many times on a page', () => {
    for (const trait of ['mood', 'eyes', 'brows', 'beard', 'freckles', 'marks', 'glasses', 'earrings', 'head', 'armInk', 'bodyInk', 'legInk'] as const) for (const { id } of OPTIONS[trait]) {
      const p = pieces({ ...DEFAULT_CHARACTER, top: 'top', bottom: 'corto', [trait]: id });
      expect(p.head + p.faceCalm + p.armCalm + p.legs + p.torso, `${trait} ${id}`).not.toMatch(/ id="|url\(/);
    }
  });

  it('what is worn on the head takes every colour, or says it has its own', () => {
    for (const { id } of OPTIONS.head) {
      const drawings = new Set(OPTIONS.headColor.map((color) => pieces({ ...DEFAULT_CHARACTER, head: id, headColor: color.id }).head));
      expect(drawings.size, id).toBe(hasHeadColor(id) ? OPTIONS.headColor.length : 1);
    }
  });

  it('a cuff is as wide as its sleeve', () => {
    const cuff = (build: string): number => Number(/<rect [^>]*width="([\d.]+)"/.exec(pieces({ ...DEFAULT_CHARACTER, build }).armCalm)![1]);
    const widths = ['delgada', 'media', 'ancha', 'grande', 'musculosa'].map(cuff);
    expect(widths).toEqual([...widths].sort((a, b) => a - b));
    expect(new Set(widths).size).toBe(5);
  });

  it('every expression has a face of its own, and lets go of it to sip', () => {
    const faces = OPTIONS.mood.map(({ id }) => pieces({ ...DEFAULT_CHARACTER, mood: id }).faceCalm);
    expect(new Set(faces).size).toBe(faces.length);
    for (const face of faces) {
      expect(face).toContain('sip-smile');
      expect(face).toContain('sip-lips');
    }
    for (const { id: mood } of OPTIONS.mood) for (const { id: eyes } of OPTIONS.eyes) for (const item of ['batido', 'nada']) expectSound({ ...DEFAULT_CHARACTER, mood, eyes, item, brows: 'gruesas' });
  });

  it('every thing to hold is drawn in the hand and on the kettlebell', () => {
    const held = OPTIONS.item.filter(({ id }) => id !== 'nada').map(({ id }) => pieces({ ...DEFAULT_CHARACTER, item: id }));
    expect(new Set(held.map((p) => p.item)).size).toBe(held.length);
    for (const p of held) {
      expect(p.item).not.toBe('');
      expect(p.itemTop).not.toBe('');
      expect(p.itemTop).not.toContain('sip-');
    }
  });

  it('an object can be drawn many times on a page, and an empty straw leaves no dot at its tip', () => {
    for (const { id } of OPTIONS.item) {
      const { item, itemTop } = pieces({ ...DEFAULT_CHARACTER, item: id });
      expect(item + itemTop, id).not.toMatch(/ id="|url\(/);
      // Its dash of 1 begins again when the path is as long as that.
      for (const [, length] of item.matchAll(/class="sip-straw"[^>]*pathLength="([^"]+)"/g)) expect(+length, id).toBeLessThan(1);
    }
  });

  it('with nothing in the hand both arms hang, and nobody sips', () => {
    const p = pieces({ ...DEFAULT_CHARACTER, item: 'nada', eyes: 'grandes' });
    expect([p.item, p.itemTop, p.sipArm, p.sipHand]).toEqual(['', '', '', '']);
    expect(p.armCalm.match(/cy="193"/g)).toHaveLength(2);
    expect(p.faceCalm + p.head).not.toContain('sip-');
    expect(pieces({ ...DEFAULT_CHARACTER, item: 'mancuerna' }).faceCalm).not.toContain('sip-');
    expect(pieces({ ...DEFAULT_CHARACTER, item: 'helado' }).faceCalm).toContain('sip-lips');
  });

  it('every hairstyle, pair of glasses, earring and headwear has a drawing of its own', () => {
    for (const [trait, layer] of [['hair', 'head'], ['head', 'head'], ['earrings', 'head'], ['glasses', 'faceCalm']] as const) {
      const drawings = OPTIONS[trait].map(({ id }) => { const p = pieces({ ...DEFAULT_CHARACTER, [trait]: id }); return p.back + p[layer]; });
      expect(new Set(drawings).size, trait).toBe(drawings.length);
    }
  });

  it('the «!» clears tall hair and tall hats', () => {
    const lift = (look: Partial<Character>): number => Number(/translate\(0 (-?[\d.]+)\)/.exec(pieces({ ...DEFAULT_CHARACTER, ...look }).alarm)![1]);
    expect(lift({ hair: 'afro' })).toBe(-12);
    expect(lift({ hair: 'afro', head: 'corona' })).toBe(-15);
    expect(lift({ hair: 'afro', head: 'vaquero' })).toBe(-5);
    expect(lift({ hair: 'calvo' })).toBeCloseTo(0);
  });

  it('hats open up over thick hair, and bands come down on flat hair', () => {
    const head = (hair: string, worn: string): string => pieces({ ...DEFAULT_CHARACTER, hair, head: worn }).head;
    for (const worn of ['gorro', 'gorra', 'bandana', 'cinta']) {
      expect(head('lisa', worn), worn).toContain('matrix(1.08');
      expect(head('corto', worn), worn).not.toContain('matrix(1.08');
    }
    expect(head('calvo', 'cascos')).not.toContain('100 93.4');
    expect(head('lisa', 'cascos')).toContain('100 93.4');
  });

  it('under a hat no ponytail or afro is simply cut at its edge', () => {
    for (const hair of ['coleta', 'coleta-alta', 'coletas', 'afro', 'rastas', 'rizado-largo']) {
      expect(pieces({ ...DEFAULT_CHARACTER, hair, head: 'gorro' }).back, hair).not.toContain('<svg');
    }
  });

  it('a scarf hides the hair and the earrings', () => {
    const scarf = { ...DEFAULT_CHARACTER, head: 'panuelo', hair: 'afro', earrings: 'aros' };
    expect(pieces(scarf).back).toBe('');
    expect(pieces(scarf).head).toBe(pieces({ ...scarf, hair: 'lisa', earrings: 'ninguno' }).head);
  });

  it('every tattoo and mark has a drawing of its own', () => {
    for (const trait of ['armInk', 'bodyInk', 'legInk', 'marks'] as const) {
      const drawings = OPTIONS[trait].map(({ id }) => JSON.stringify(pieces({ ...DEFAULT_CHARACTER, top: 'top', bottom: 'corto', [trait]: id })));
      expect(new Set(drawings).size, trait).toBe(OPTIONS[trait].length);
    }
  });

  it('says a tattoo is hidden exactly when the arms and the neck do not show it', () => {
    const hasInk = (c: Character, trait: 'armInk' | 'bodyInk', layer: 'armCalm' | 'torso'): boolean =>
      pieces(c)[layer] !== pieces({ ...c, [trait]: 'nada' })[layer];
    for (const { id: top } of OPTIONS.top) {
      const arm = { ...DEFAULT_CHARACTER, top, armInk: 'rosa' };
      expect(isSkinHidden('armInk', arm), top).toBe(!hasInk(arm, 'armInk', 'armCalm'));
      const neck = { ...DEFAULT_CHARACTER, top, bodyInk: 'cuello' };
      expect(isSkinHidden('bodyInk', neck), top).toBe(!hasInk(neck, 'bodyInk', 'torso'));
    }
  });

  it('the options of the editor never show a hidden tattoo', () => {
    for (const trait of ['armInk', 'bodyInk', 'legInk'] as const) for (const { id } of OPTIONS[trait]) {
      expect(isSkinHidden(trait, undressed(trait, { ...DEFAULT_CHARACTER, [trait]: id })), id).toBe(false);
    }
  });

  it('the height only moves what is over the hips, and only where it is asked for', () => {
    const tall = { ...DEFAULT_CHARACTER, height: 'alta' };
    expect([liftOf(tall), liftOf(DEFAULT_CHARACTER), liftOf({ ...tall, height: 'baja' })]).toEqual([-10, 0, 10]);
    expect(pieces(tall).torso).toBe(pieces(DEFAULT_CHARACTER).torso);
    expect(pieces(tall).legs).not.toBe(pieces(DEFAULT_CHARACTER).legs);
    expect(characterSvg(tall)).toBe(characterSvg(DEFAULT_CHARACTER));
    expect(characterSvg(tall, { stature: 1 })).toContain('translate(0 -10)');
  });

  it('sleeves follow the garment under the kettlebell too', () => {
    expect(pieces({ ...DEFAULT_CHARACTER, top: 'sudadera', topColor: 'azul' }).thumbSleeve).toContain('#3566b8');
    expect(pieces({ ...DEFAULT_CHARACTER, top: 'camiseta', topColor: 'azul' }).thumbSleeve).not.toContain('#3566b8');
  });

  it('never carries text from a tampered backup', () => {
    const character = fixCharacter({ hair: '<script>', topColor: '" onload="x' })!;
    expect(characterSvg(character)).not.toMatch(/script|onload/);
  });
});

describe('Sitting', () => {
  it('keeps the shoulders and chest at full height under a top without sleeves', () => {
    // The legs layer carries the skin of the body and is squashed to sit; the part above the hip must not be.
    const torsoSkin = 'M78.5 156Q78.5 142.4 92 141';
    const svg = poseSvg({ ...DEFAULT_CHARACTER, top: 'tirantes' }, 'sit', '64 88 72 150');
    // Drawn on its own before the shins and the squashed thighs, which both carry a clipped copy of the legs layer.
    expect(svg.slice(0, svg.indexOf('class="shin'))).toContain(torsoSkin);
  });

  it('every top that leaves skin in sight keeps it, sitting', () => {
    const torsoSkin = 'M78.5 156Q78.5 142.4 92 141';
    for (const { id: top } of OPTIONS.top) {
      if (!bodyArt(top, '#000000')) continue;
      const sitting = poseSvg({ ...DEFAULT_CHARACTER, top }, 'sit', '64 88 72 150');
      expect(sitting.slice(0, sitting.indexOf('class="shin')), top).toContain(torsoSkin);
    }
  });
});

describe('Pulling up', () => {
  const layers = (character = DEFAULT_CHARACTER): string[] => pullerSvg(character, '54 88 92 166').split(/(?=<svg class="chr )/);
  const hand = (character: typeof DEFAULT_CHARACTER): string => pieces(character, 0).armsUp.match(/<circle [^>]*cy="106"[^>]*>/)![0];

  it('goes up with everything but the arms, which stay between the body and the head', () => {
    const [body, arms, head] = layers();
    expect(layers()).toHaveLength(3);
    for (const up of [body, head]) { expect(up).toContain('pull-body'); expect(up).not.toContain(hand(DEFAULT_CHARACTER)); }
    expect(arms).not.toContain('pull-body');
    expect(arms.match(/class="pull-fore"/g)).toHaveLength(2);
    expect(arms.match(/class="pull-upper"/g)).toHaveLength(2);
  });

  it('turns each arm on the hand that holds the bar, whatever the build', () => {
    for (const { id: build } of OPTIONS.build) {
      const look = { ...DEFAULT_CHARACTER, build };
      const x = Number(Number(hand(look).match(/cx="([\d.-]+)"/)![1]).toFixed(2));
      const arms = layers(look)[1];
      expect(arms, build).toContain(hand(look));
      expect(arms, build).toContain(`<g transform="translate(${x} 106)"><g class="pull-fore">`);
    }
  });
});

describe('Stored layers', () => {
  it('keeps pieces() to the stored layers only', () => {
    expect(Object.keys(pieces(DEFAULT_CHARACTER)).sort()).toEqual([...LAYERS].sort());
  });
});

describe('Opening screen', () => {
  it('animates every landing the objects use', () => {
    const used = new Set(OPTIONS.item.flatMap(({ id }) => pieces({ ...DEFAULT_CHARACTER, item: id }).itemTop.match(/\bld-[a-z]+/g) ?? []));
    expect(used.size).toBeGreaterThan(10);
    for (const name of used) expect(html, name).toMatch(new RegExp(`\\.${name}\\b`));
  });

  it('has one slot per layer, holding the original character', () => {
    const slots = [...html.matchAll(/data-cp="(\w+)"/g)].map((match) => match[1]);
    expect(slots.sort()).toEqual([...LAYERS].sort());
    const page = squash(html);
    for (const [layer, markup] of Object.entries(pieces(DEFAULT_CHARACTER))) expect(page.includes(squash(markup)), layer).toBe(true);
  });

  it('reads the key and version the app writes', () => {
    expect(html).toContain(`localStorage.getItem('${SPLASH_KEY}')`);
    expect(html).toContain(`saved.v === ${SPLASH_VERSION} `);
  });
});

describe('Walking', () => {
  // Some hats have a drawing inside the drawing: only the outer ones count.
  const layers = (svg: string): string[] => svg.split(/(?=<svg class="chr )/);
  const mirrored = (svg: string): number => svg.split('matrix(-1 0 0 1 200 0)').length;
  const skirts = ['vaquera', 'plisada', 'larga', 'padel', 'satinada', 'volantes', 'tul'];

  it('is three drawings, one over another, with clips of their own', () => {
    const both = walkerSvg(DEFAULT_CHARACTER) + walkerSvg(DEFAULT_CHARACTER);
    expect(layers(both)).toHaveLength(6);
    expect(layers(both).slice(0, 3).map((svg) => svg.match(/class="chr ([^"]+)"/)![1])).toEqual(['walk-leg walk-leg-l', 'walk-leg walk-leg-r', 'walk-body']);
    const ids = [...both.matchAll(/<clipPath id="([^"]+)"/g)].map((match) => match[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('a skirt goes whole with the body and never with a leg', () => {
    for (const bottom of skirts) {
      const { garment } = lowerParts({ top: 'camiseta', topColor: '#abcdef', bottom, bottomColor: '#123456', shoes: 'lona', shoesColor: '#654321' }, '#ffffff', 1, (markup) => markup, (markup) => markup, { body: '', leg: '' }, 0);
      const character = { ...DEFAULT_CHARACTER, bottom };
      const [left, right, body] = layers(walkerSvg(character));
      const color = colorOf(character, 'bottomColor');
      expect(garment, bottom).toContain('#123456');
      expect(left, bottom).not.toContain(color);
      expect(right, bottom).not.toContain(color);
      // Out of the cut at the hip: the last clipped group is closed before the skirt starts.
      const skirt = body.indexOf('<g class="walk-skirt"');
      expect(skirt, bottom).toBeGreaterThan(0);
      expect(open(body.slice(0, skirt), 'g') - close(body.slice(0, skirt), 'g'), bottom).toBe(1);
    }
    expect(walkerSvg({ ...DEFAULT_CHARACTER, bottom: 'corto' })).not.toContain('walk-skirt');
  });

  it('walks empty-handed, with both arms, and lifts them to cheer', () => {
    const holding = { ...DEFAULT_CHARACTER, item: 'batido' };
    expect(squash(walkerSvg(holding)).replace(/walk\d+/g, '')).toBe(squash(walkerSvg({ ...holding, item: 'nada' })).replace(/walk\d+/g, ''));
    // The hanging arm is drawn once and mirrored; the lifted ones are not.
    expect(mirrored(walkerSvg(holding))).toBe(mirrored(walkerSvg(holding, { armsUp: true })) + 1);
  });

  it('draws every garment, shoe and build sound', () => {
    for (const { id: bottom } of OPTIONS.bottom) for (const { id: shoes } of OPTIONS.shoes) for (const { id: build } of OPTIONS.build) {
      const svg = walkerSvg({ ...DEFAULT_CHARACTER, top: 'camiseta', bottom, shoes, build });
      expect(svg).not.toMatch(/undefined|NaN|null|\[object/);
      expect(open(svg, 'g')).toBe(close(svg, 'g'));
    }
  });

  it('never carries text from a tampered card', () => {
    expect(walkerSvg(fixCharacter({ hair: '<script>', bottomColor: '" onload="x' })!)).not.toMatch(/script|onload/);
  });
});

describe('Poses in the plaza', () => {
  const view = '64 88 72 150';
  it('wear the printed hoodie only when asked', () => {
    const plain = poseSvg(DEFAULT_CHARACTER, 'sit', view);
    expect(plain).not.toContain('base64');
    expect(poseSvg(DEFAULT_CHARACTER, 'sit', view, { print: true })).toContain('base64');
  });

  it('without its print, the hoodie is the same in all the rest', () => {
    const bare = (svg: string): string => squash(svg.replace(/<image [^>]*>/, '')).replace(/sit\d+/g, '');
    expect(bare(poseSvg(DEFAULT_CHARACTER, 'sit', view))).toBe(bare(poseSvg(DEFAULT_CHARACTER, 'sit', view, { print: true })));
    expect(bare(characterSvg(DEFAULT_CHARACTER, { print: false }))).toBe(bare(characterSvg(DEFAULT_CHARACTER)));
  });
});
