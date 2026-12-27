// The name of the open exercise goes on one line: a long one is written a little smaller, never under MIN_SIZE.
// One that would need less than that keeps to two lines instead of being cut.
export const MIN_SIZE = 16;
export const WRAPPED_SIZE = 18;

// `text` is the width of the name at `size`; `beside` is what goes on the same line and does not shrink (the «?»).
export function nameSize(text: number, size: number, beside: number, room: number): number {
  if (text + beside <= room) return size;
  const fits = Math.floor(((room - beside) / text) * size * 2) / 2;
  return fits >= MIN_SIZE ? fits : WRAPPED_SIZE;
}

export function fitName(root: ParentNode): void {
  const heading = root.querySelector<HTMLElement>('#wk-name');
  const name = heading?.firstChild;
  if (!heading || !name) return;
  heading.style.fontSize = '';
  heading.style.whiteSpace = 'nowrap';
  const range = document.createRange();
  range.selectNode(name);
  const text = range.getBoundingClientRect().width;
  const help = heading.querySelector<HTMLElement>('.wk-help');
  const beside = help ? help.offsetWidth + parseFloat(getComputedStyle(help).marginLeft) : 0;
  const size = parseFloat(getComputedStyle(heading).fontSize);
  const fitted = nameSize(text, size, beside, heading.clientWidth);
  heading.style.whiteSpace = '';
  if (fitted !== size) heading.style.fontSize = `${fitted}px`;
}
