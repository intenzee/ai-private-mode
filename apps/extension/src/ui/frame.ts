/**
 * Everything private that we draw goes in a small blank frame inside a closed shadow root.
 *
 * A closed shadow root alone is not enough. A page can still search the whole window with
 * find(), stretch the selection from there, and read text inside a closed root with
 * getSelection(). A frame has its own selection, and as it sits in a closed root, the page
 * cannot find the frame. Keys and clicks inside it never reach the page either.
 */
import { h, themed } from './shield.ts';
import { css } from './styles.ts';

/**
 * For text fields. Chrome's enhanced spell check and some writing helpers send what is typed
 * to a server, so ask them all to stay out.
 */
export const PRIVATE_FIELD = {
  spellcheck: 'false', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', writingsuggestions: 'false',
  translate: 'no', 'data-gramm': 'false', 'data-lt-active': 'false', 'data-1p-ignore': 'true',
};

export interface PrivateFrame {
  el: HTMLIFrameElement;
  focus(inside: HTMLElement): void;
  /** Makes the frame as tall as its content. Also happens by itself when the content changes. */
  fit(): void;
}

/** `tall` lists the elements whose heights add up to the full height. */
export function privateFrame(
  title: string, kind: 'card' | 'reply', content: HTMLElement[], tall: HTMLElement[], onEscape?: () => void,
): PrivateFrame {
  const el = h('iframe', { class: `frame-${kind}`, title });
  const fit = () => {
    const height = tall.reduce((sum, part) => sum + part.offsetHeight, 0);
    if (height) el.style.height = `${height}px`;
  };
  const sizes = new ResizeObserver(fit);
  for (const part of tall) sizes.observe(part);
  let body: HTMLElement | null = null;
  // A blank frame is ready as soon as it is on the page. If the site moves it, it loads again, and is filled again.
  el.addEventListener('load', () => {
    const doc = el.contentDocument!;
    const sheet = new (el.contentWindow as Window & typeof globalThis).CSSStyleSheet();
    sheet.replaceSync(css);
    doc.adoptedStyleSheets = [sheet];
    doc.documentElement.lang = 'en';
    if (body) themed.drop(body);
    body = doc.body;
    body.className = `in-${kind}`;
    themed.add(body);
    body.replaceChildren(...content);
    doc.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !e.isComposing && onEscape) { e.preventDefault(); onEscape(); }
    });
    fit();
  });
  return { el, fit, focus(inside) { el.contentWindow?.focus(); inside.focus(); } };
}
