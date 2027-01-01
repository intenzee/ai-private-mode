/**
 * Our interface lives in closed shadow roots, so the page cannot reach in. Key presses and
 * clicks on it would still travel past the page's own listeners, so they are stopped here, in
 * the very first listener on the window. Private text gets one more wall: see frame.ts.
 */
import { css } from './styles.ts';

export interface Root {
  host: HTMLElement;
  /** Everything we draw goes inside this element. */
  body: HTMLElement;
}

const roots = new Map<EventTarget, Root>();

const PRIVATE_EVENTS = [
  'keydown', 'keypress', 'keyup', 'beforeinput', 'input', 'compositionstart', 'compositionupdate', 'compositionend',
  'paste', 'copy', 'cut', 'click', 'auxclick', 'dblclick', 'contextmenu', 'mousedown', 'mouseup', 'pointerdown', 'pointerup',
  'touchstart', 'touchend', 'dragstart', 'drag', 'dragend', 'dragenter', 'dragover', 'drop', 'focusin', 'focusout', 'focus', 'blur',
];

/** Must run before anything else, at document_start. */
export function installShield(): void {
  for (const type of PRIVATE_EVENTS) {
    window.addEventListener(type, (event) => {
      if (event.target && roots.has(event.target)) event.stopImmediatePropagation();
    }, { capture: true, passive: true });
  }
}

let sheet: CSSStyleSheet | null = null;
let theme = 'light';
const themedElements = new Set<HTMLElement>();
/** Elements that carry the light or dark look. */
export const themed = {
  add(el: HTMLElement): void {
    // Forget parts that are gone, such as replies from an earlier chat.
    for (const old of themedElements) if (!old.isConnected) themedElements.delete(old);
    themedElements.add(el);
    el.dataset.theme = theme;
  },
  drop(el: HTMLElement): void { themedElements.delete(el); },
};

export function createRoot(kind: 'layer' | 'reply'): Root {
  const host = document.createElement('div');
  host.setAttribute('data-private-mode', kind);
  const shadow = host.attachShadow({ mode: __PM_TEST__ ? 'open' : 'closed' });
  if (!sheet) { sheet = new CSSStyleSheet(); sheet.replaceSync(css); }
  shadow.adoptedStyleSheets = [sheet];
  const body = document.createElement('div');
  body.className = kind;
  shadow.append(body);
  body.dataset.theme = theme;
  const root: Root = { host, body };
  roots.set(host, root);
  return root;
}

export function dropRoot(root: Root): void {
  root.host.remove();
  roots.delete(root.host);
}

/** Follows the site's own light or dark look, which can differ from the computer's setting. */
export function matchTheme(near: Element | null): void {
  let dark = matchMedia('(prefers-color-scheme: dark)').matches;
  for (let el: Element | null = near ?? document.body; el; el = el.parentElement) {
    const c = /rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/.exec(getComputedStyle(el).backgroundColor);
    if (!c || (c[4] !== undefined && Number(c[4]) < 0.5)) continue;
    dark = 0.299 * Number(c[1]) + 0.587 * Number(c[2]) + 0.114 * Number(c[3]) < 128;
    break;
  }
  const next = dark ? 'dark' : 'light';
  if (next === theme) return;
  theme = next;
  for (const el of [...themedElements, ...[...roots.values()].map((r) => r.body)]) el.dataset.theme = theme;
}

type Child = Node | string | null | false;

/** Builds an element. Never uses HTML strings, so text from a page or a person stays text. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K, attrs: Record<string, string | boolean | null> = {}, ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === true) el.setAttribute(k, '');
    else if (typeof v === 'string') el.setAttribute(k, v);
  }
  el.append(...children.filter((c): c is Node | string => c !== null && c !== false));
  return el;
}

/**
 * Makes a button work. Its click never gets past the shield, by design, but the browser still
 * turns the click (or Enter, or Space) into a form submit, and that event never leaves a shadow root.
 */
export function pressable(button: HTMLButtonElement, run: () => void): HTMLFormElement {
  button.type = 'submit';
  const form = h('form', { class: 'press' }, button);
  form.addEventListener('submit', (e) => { e.preventDefault(); run(); });
  return form;
}
