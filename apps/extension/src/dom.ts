/** Small helpers for reading the page. */

export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Checks often until `get` gives something, or the time is up. Uses timers, so it also works in a hidden tab. */
export async function waitFor<T>(get: () => T | null | undefined | false, ms: number): Promise<T | null> {
  const end = Date.now() + ms;
  for (;;) {
    const got = get();
    if (got) return got;
    if (Date.now() >= end) return null;
    await wait(25);
  }
}

export function visible(el: Element): boolean {
  return el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
}

const BLOCK = new Set([
  'ADDRESS', 'ARTICLE', 'BLOCKQUOTE', 'DIV', 'DL', 'DD', 'DT', 'FIGURE', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
  'HR', 'LI', 'OL', 'P', 'PRE', 'SECTION', 'TABLE', 'TBODY', 'THEAD', 'TR', 'UL',
]);
const SKIP = new Set(['BUTTON', 'SCRIPT', 'STYLE', 'SVG', 'TEMPLATE', 'NOSCRIPT']);

const clean = (s: string) => s.replace(/[\u200B\uFEFF]/g, '').replace(/\u00A0/g, ' ');
const keepsBreaks = (el: Element) => /^(pre|break)/.test(getComputedStyle(el).whiteSpace);

/** Readable plain text of a reply, with blank lines between paragraphs and simple list marks. */
export function replyText(root: Element): string {
  let out = '';
  let owed = 0; // line breaks owed before the next text
  let afterMark = false; // a list mark was just written, so stay on its line
  const put = (s: string) => {
    if (!s) return;
    if (out) out += '\n'.repeat(owed);
    owed = 0;
    afterMark = false;
    out += s;
  };
  const walk = (node: Node, pre: boolean): void => {
    if (node.nodeType === Node.TEXT_NODE) {
      let s = clean(node.nodeValue ?? '');
      if (!pre) s = s.replace(/[\t\r\n]+/g, ' ');
      // Spaces between blocks are only how the page is written, not part of the text.
      if (!pre && !s.trim() && (owed > 0 || afterMark || !out)) return;
      put(s);
      return;
    }
    if (!(node instanceof Element)) return;
    const tag = node.tagName.toUpperCase();
    if (SKIP.has(tag)) return;
    if (tag === 'BR') { if (node.nextSibling && out) out += '\n'; return; }
    const breaks = BLOCK.has(tag) ? (/^(P|PRE|H\d)$/.test(tag) && !node.closest('li') ? 2 : 1) : 0;
    if (out && !afterMark) owed = Math.max(owed, breaks);
    if (tag === 'LI') {
      const list = node.parentElement;
      put(list instanceof HTMLOListElement ? `${[...list.children].indexOf(node) + list.start}. ` : '- ');
      afterMark = true;
    }
    if ((tag === 'TD' || tag === 'TH') && node.previousElementSibling) put(' | ');
    const inPre = pre || keepsBreaks(node);
    for (const child of node.childNodes) walk(child, inPre);
    if (out && !afterMark) owed = Math.max(owed, breaks);
  };
  walk(root, keepsBreaks(root));
  return out.trimEnd();
}

/** The text in an editable element, one line per paragraph, empty lines included. */
export function editableText(root: Element): string {
  const lines: string[] = [];
  const walk = (el: Element): void => {
    let line = '';
    let open = false; // there is inline content that has not been added yet
    const flush = () => { if (open) lines.push(line); line = ''; open = false; };
    const inline = (node: Node): void => {
      if (node.nodeType === Node.TEXT_NODE) { line += clean(node.nodeValue ?? ''); open = true; return; }
      if (!(node instanceof Element) || SKIP.has(node.tagName.toUpperCase())) return;
      if (node.tagName === 'BR') {
        open = true;
        // A last line break only keeps an empty line open.
        if (node.nextSibling) { lines.push(line); line = ''; }
        return;
      }
      if (BLOCK.has(node.tagName)) { flush(); walk(node); return; }
      for (const child of node.childNodes) inline(child);
    };
    const before = lines.length;
    for (const child of el.childNodes) inline(child);
    flush();
    if (lines.length === before) lines.push('');
  };
  walk(root);
  return lines.join('\n');
}
