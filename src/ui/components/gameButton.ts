import { el } from './dom';

export type ButtonVariant = 'primary' | 'secondary' | 'quiet';

export interface GameButton {
  element: HTMLButtonElement;
  setLabel(text: string): void;
  setBusy(busy: boolean): void;
  setDisabled(disabled: boolean): void;
}

/**
 * Every control states its visual states in CSS: idle, hover, keyboard focus (focus-visible),
 * pressed (:active), disabled, selected ([aria-pressed="true"]) and busy ([data-busy="true"]).
 * Clicks are ignored while busy and for a short moment after a click, so rapid taps cannot
 * trigger an action twice.
 */
export function createButton(doc: Document, options: { variant?: ButtonVariant; onClick: () => void; guardMs?: number }): GameButton {
  const label = el(doc, 'span', { className: 'btn-label' });
  const button = el(doc, 'button', { className: `btn btn-${options.variant ?? 'secondary'}`, attrs: { type: 'button' } }, label);
  let lastClick = Number.NEGATIVE_INFINITY;
  const guardMs = options.guardMs ?? 250;

  button.addEventListener('click', () => {
    if (button.dataset['busy'] === 'true') return;
    const now = performance.now();
    if (now - lastClick < guardMs) return;
    lastClick = now;
    options.onClick();
  });

  return {
    element: button,
    setLabel: (text) => {
      label.textContent = text;
    },
    setBusy: (busy) => {
      button.dataset['busy'] = String(busy);
      button.setAttribute('aria-busy', String(busy));
    },
    setDisabled: (disabled) => {
      button.disabled = disabled;
    },
  };
}
