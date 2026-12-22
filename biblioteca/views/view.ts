// What every screen gives to main.ts. `html` draws it whole; `mount` wires what a click handler cannot.
export interface View {
  title: string;
  html(): string;
  mount?(root: HTMLElement): void;
  // Buttons with data-action in this screen.
  actions?: Record<string, (target: HTMLElement) => void>;
}
