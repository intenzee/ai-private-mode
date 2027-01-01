/** Reading, filling and sending the site's own message box. */
import type { SiteAdapter } from './adapters.ts';
import { editableText, wait, waitFor } from './dom.ts';

/**
 * Lets our own actions past our own guard. `open` is only ever true while one of our
 * events is being delivered. `approved` covers a site that sends a moment after the click.
 */
export const gate = { open: false, approved: '', until: 0 };

function through<T>(action: () => T): T {
  gate.open = true;
  try { return action(); } finally { gate.open = false; }
}

const isField = (box: HTMLElement): box is HTMLTextAreaElement => box instanceof HTMLTextAreaElement;

export const readBox = (box: HTMLElement): string => (isField(box) ? box.value : editableText(box));

/** Ignores only spacing and line layout, which editors change by themselves. */
const squash = (s: string) =>
  s.replace(/[\u200B\uFEFF]/g, '').replace(/[ \t\u00A0]+/g, ' ').replace(/ ?[\r\n]+ ?/g, '\n').replace(/\n+/g, '\n').trim();
export const sameText = (a: string, b: string) => squash(a) === squash(b);

export function approve(text: string): void {
  gate.approved = text;
  gate.until = Date.now() + 3000;
}
export const isApproved = (text: string) => Date.now() < gate.until && sameText(text, gate.approved);

/** True once the box holds the expected text and has stopped changing. */
async function settles(box: HTMLElement, good: (now: string) => boolean): Promise<boolean> {
  const hit = await waitFor(() => good(readBox(box)), 500);
  if (!hit) return false;
  await wait(60);
  return good(readBox(box));
}

function paste(box: HTMLElement, text: string): boolean {
  const data = new DataTransfer();
  data.setData('text/plain', text);
  const event = new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true, composed: true });
  return !through(() => box.dispatchEvent(event));
}

function selectAll(box: HTMLElement): void {
  box.focus();
  const range = document.createRange();
  range.selectNodeContents(box);
  const selection = getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
}

/** Replaces everything in the box. Returns false if the box did not end up with exactly this text. */
export async function fillBox(box: HTMLElement, text: string): Promise<boolean> {
  const good = (now: string) => sameText(now, text);
  if (isField(box)) {
    box.focus();
    // Set from the extension's own world, this goes straight to the element, so frameworks notice the change.
    box.value = text;
    box.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertReplacementText' }));
    return settles(box, good);
  }
  selectAll(box);
  await wait(20);
  through(() => document.execCommand('insertText', false, text));
  if (await settles(box, good)) return true;
  selectAll(box);
  await wait(20);
  paste(box, text);
  return settles(box, good);
}

export interface Caret { start: number; end: number; range: Range | null; }

export function saveCaret(box: HTMLElement): Caret {
  if (isField(box)) return { start: box.selectionStart, end: box.selectionEnd, range: null };
  const s = getSelection();
  const range = s?.rangeCount && box.contains(s.getRangeAt(0).commonAncestorContainer) ? s.getRangeAt(0).cloneRange() : null;
  return { start: 0, end: 0, range };
}

/** Puts text where the caret was, the way a paste would. Returns false if it cannot be seen in the box afterwards. */
export async function insertText(box: HTMLElement, text: string, caret: Caret): Promise<boolean> {
  box.focus();
  if (isField(box)) box.setSelectionRange(caret.start, caret.end);
  else {
    let range = caret.range;
    if (!range || !range.startContainer.isConnected) {
      range = document.createRange();
      range.selectNodeContents(box);
      range.collapse(false);
    }
    const s = getSelection();
    s?.removeAllRanges();
    s?.addRange(range);
    await wait(20);
  }
  // The site gets the first chance, as with a real paste. If it does nothing, type the text in.
  if (!paste(box, text)) through(() => document.execCommand('insertText', false, text));
  return settles(box, (now) => squash(now).includes(squash(text)));
}

/** Repeats the person's own Enter key, which the guard had held. */
export function repeatEnter(box: HTMLElement, like?: KeyboardEvent): void {
  const event = new KeyboardEvent('keydown', {
    key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true, composed: true,
    ctrlKey: like?.ctrlKey ?? false, metaKey: like?.metaKey ?? false, altKey: like?.altKey ?? false,
  });
  through(() => {
    // If the site leaves the key alone, Enter means a new line there.
    if (box.dispatchEvent(event)) document.execCommand(isField(box) ? 'insertText' : 'insertParagraph', false, '\n');
  });
}

const usable = (b: HTMLElement) => !(b as HTMLButtonElement).disabled && b.getAttribute('aria-disabled') !== 'true';

/**
 * Presses the site's send button, but only if `stillGood` holds at that very moment.
 * Returns 'changed' if the text is no longer what was agreed, and 'stuck' if the message did not leave the box.
 */
export async function pressSend(
  adapter: SiteAdapter, box: HTMLElement, stillGood: (now: string) => boolean,
): Promise<'sent' | 'changed' | 'stuck'> {
  const button = await waitFor(() => {
    const b = adapter.findSend(box);
    return b && usable(b) ? b : null;
  }, 2000);
  const now = readBox(box);
  if (!box.isConnected || !stillGood(now)) return 'changed';
  approve(now);
  if (button) through(() => button.click());
  else repeatEnter(box);
  const left = await waitFor(() => !sameText(readBox(adapter.findBox() ?? box), now), 3000);
  return left ? 'sent' : 'stuck';
}
