/** The floating part of the interface: review card, private box, notices and the small button. */
import { PII_LABELS, type Detection, type Segment } from '@pm/kit';
import { occurrences, piecesToHide, toItems, type Inspection, type Item, type KeyOf } from '../hide.ts';
import { PRIVATE_FIELD, privateFrame } from './frame.ts';
import { createRoot, h, pressable, type Root } from './shield.ts';

export type Choice =
  /** `text` is the protected text, `items` are all values with their ticks. */
  | { do: 'hide'; source: string; pieces: Detection[]; text: string; items: Item[] }
  | { do: 'raw' }
  | { do: 'retry' }
  | { do: 'edit' };

export interface Needs {
  inspect(text: string): Promise<Inspection>;
  preview(text: string, pieces: Detection[]): { text: string; segments: Segment[] };
  matcher(): KeyOf;
}

const WORDS = {
  send: { title: 'Check before you send', hide: 'Hide and send', raw: 'Send without hiding', back: 'Keep editing' },
  paste: { title: 'Check before you paste', hide: 'Hide and paste', raw: 'Paste without hiding', back: 'Cancel' },
};
const LIMIT = 'This site can read what you type in its own box, even before you send. To write in private, use the Private box button.';
const MISS = 'Private mode can miss things. Read the preview first.';

export function chips(segments: Segment[]): HTMLElement[] {
  return segments.map((s) => h('span', s.placeholder ? { class: 'chip' } : {}, s.text));
}

export class Layer {
  root: Root = createRoot('layer');
  private needs: Needs;
  private notices = h('div', { class: 'notices', role: 'alert' });
  private shown = new Map<string, HTMLElement>();
  /** Standing warnings the person has closed on this page. */
  private closed = new Set<string>();
  private pill = h('button', { type: 'button', class: 'pill box', title: 'Write here first. The site only gets the version you approve.' });
  /** Sits above the message box: the switch for this chat, and the private box. */
  private dock = h('div', { class: 'dock', hidden: true });
  private toggle = h('button', { type: 'button', class: 'pill toggle', role: 'switch', 'aria-checked': 'true', 'aria-label': 'Hide private details in this chat' });
  private toggleText = h('span', {}, 'Hiding on');
  private pillText = h('span', {}, 'Private box');
  private said = h('div', { class: 'unseen', role: 'status' });
  private flash = '';
  private flashing: ReturnType<typeof setTimeout> | undefined;
  private finish: ((c: Choice) => void) | null = null;
  private draft = '';
  private cancel = () => this.finish?.({ do: 'edit' });

  constructor(needs: Needs, onPrivateBox: () => void, onToggle: () => void) {
    this.needs = needs;
    const ns = 'http://www.w3.org/2000/svg';
    const lock = document.createElementNS(ns, 'svg');
    lock.setAttribute('viewBox', '0 0 16 16');
    lock.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', 'M3.5 7.5h9v6h-9zM5.5 7.5V5a2.5 2.5 0 0 1 5 0v2.5');
    lock.append(path);
    this.pill.append(lock, this.pillText);
    this.toggle.append(h('span', { class: 'track' }), this.toggleText);
    this.dock.append(pressable(this.toggle, onToggle), pressable(this.pill, onPrivateBox));
    this.root.body.append(this.dock, this.said, this.notices);
  }

  /** Puts the layer on the page, or back on it if the site removed it. */
  attach(): void {
    if (this.root.host.isConnected || !document.documentElement) return;
    // A card that was open is gone, so its question has to be closed too.
    this.finish?.({ do: 'edit' });
    document.documentElement.append(this.root.host);
  }

  /** Keeps the small buttons just above the message box. */
  placePill(composer: Element | null): void {
    this.dock.hidden = !composer;
    if (!composer) return;
    const r = composer.getBoundingClientRect();
    const above = r.top - this.dock.offsetHeight - 8;
    this.dock.style.top = `${Math.max(8, above)}px`;
    this.dock.style.left = `${Math.max(8, Math.min(r.right, innerWidth - 8) - this.dock.offsetWidth)}px`;
  }

  /** Whether hiding is on in this chat. */
  showState(on: boolean): void {
    if (this.toggle.getAttribute('aria-checked') === String(on)) return;
    this.toggle.setAttribute('aria-checked', String(on));
    this.toggleText.textContent = on ? 'Hiding on' : 'Hiding off in this chat';
    this.pill.hidden = !on;
  }

  /** Shown while a message is held and no card is open, so a slow check does not look like nothing. */
  working(on: boolean): void { this.pillText.textContent = on && !this.finish ? 'Checking your message…' : this.flash || 'Private box'; }

  /** After hiding without asking: says for a moment what kinds of detail were hidden, never the details. */
  hid(items: Item[]): void {
    const kinds = [...new Set(items.map((i) => PII_LABELS[i.type]))];
    const more = kinds.length > 3 ? ` and ${kinds.length - 3} more` : '';
    const show = (text: string) => {
      this.flash = text;
      this.said.textContent = text;
      this.pill.classList.toggle('did', !!text);
      this.working(false);
    };
    show(`${items.length} hidden: ${kinds.slice(0, 3).join(', ')}${more}`);
    clearTimeout(this.flashing);
    this.flashing = setTimeout(() => show(''), 6000);
  }

  notice(id: string, title: string, text: string): void {
    if (this.shown.has(id)) return;
    const close = h('button', { type: 'button', class: 'small' }, 'OK');
    const el = h('div', { class: 'warning notice' }, h('div', {}, h('strong', {}, title), text), pressable(close, () => { this.closed.add(id); this.clearNotice(id); }));
    this.shown.set(id, el);
    this.notices.append(el);
  }
  /** For a warning about the page itself, which is checked again every second. Once closed, it stays closed on this page. */
  standing(id: string, title: string, text: string): void { if (!this.closed.has(id)) this.notice(id, title, text); }
  noBox(): void {
    this.standing('no-box', 'Private mode is not protecting this page', 'We cannot find the message box here. Nothing you type on this page will be checked.');
  }
  /** Another page was opened, so its warnings count again. */
  newPage(): void { this.closed.clear(); }
  clearNotice(id: string): void {
    this.shown.get(id)?.remove();
    this.shown.delete(id);
  }

  /** Shows a card until one of its buttons gives an answer. A button that returns nothing keeps it open. */
  private open(
    title: string, content: HTMLElement[], buttons: [HTMLButtonElement, () => Choice | null][], focus: HTMLElement,
  ): Promise<Choice> {
    this.cancel();
    this.working(false);
    return new Promise((resolve) => {
      const inner = h('div', { class: 'inner' }, h('h2', {}, title), ...content);
      const foot = h('div', { class: 'foot' }, ...buttons.map(([button, answer]) => pressable(button, () => {
        const choice = answer();
        if (choice) done(choice);
      })));
      const frame = privateFrame(title, 'card', [h('div', { class: 'scroll' }, inner), foot], [inner, foot], this.cancel);
      const dialog = h('dialog', { 'aria-label': title }, frame.el);
      const done = (c: Choice) => {
        if (this.finish !== done) return;
        this.finish = null;
        dialog.close();
        dialog.remove();
        resolve(c);
      };
      this.finish = done;
      // Escape, when the focus is outside the frame.
      dialog.addEventListener('cancel', (e) => { e.preventDefault(); this.cancel(); });
      dialog.addEventListener('close', () => done({ do: 'edit' }));
      this.root.body.append(dialog);
      dialog.showModal();
      frame.fit();
      frame.focus(focus);
    });
  }

  /** The check did not work. Nothing has been sent, and the person decides. */
  failed(kind: 'send' | 'paste', reason: string): Promise<Choice> {
    const again = h('button', { type: 'button', class: 'main' }, 'Try again');
    const back = h('button', { type: 'button' }, WORDS[kind].back);
    const raw = h('button', { type: 'button', class: 'plain' }, kind === 'send' ? 'Send without checking' : 'Paste without checking');
    const title = kind === 'send' ? 'We could not check this message' : 'We could not check this text';
    const text = h('p', { class: 'warning' }, `${reason} It is not protected, and private details in it have not been hidden. Nothing has been ${kind === 'send' ? 'sent' : 'pasted'} yet.`);
    return this.open(title, [text], [[again, () => ({ do: 'retry' })], [back, () => ({ do: 'edit' })], [raw, () => ({ do: 'raw' })]], again);
  }

  /** Shows what was found in a message or a paste. */
  review(kind: 'send' | 'paste', text: string, detections: Detection[]): Promise<Choice> {
    const w = WORDS[kind];
    const picker = new Picker(this.needs, text, detections);
    const hide = h('button', { type: 'button', class: 'main' }, w.hide);
    const raw = h('button', { type: 'button' }, w.raw);
    const back = h('button', { type: 'button', class: 'plain' }, w.back);
    const count = picker.items.length;
    const content = [
      h('p', {}, `We found ${count} private detail${count === 1 ? '' : 's'}. Ticked ones will be hidden from the AI.`),
      picker.list, picker.adder, picker.previewBox,
      h('p', { class: 'quiet' }, `${MISS} ${LIMIT}`),
    ];
    picker.onChange = () => { hide.disabled = !picker.canHide(); };
    picker.onChange();
    const openedAt = Date.now();
    return this.open(w.title, content, [
      // A second Enter pressed by habit must not skip the review.
      [hide, () => (Date.now() - openedAt > 350 ? picker.result() : null)],
      [raw, () => ({ do: 'raw' })],
      [back, () => ({ do: 'edit' })],
    ], hide);
  }

  /** Our own writing box. The site only ever gets the protected text. */
  privateBox(): Promise<Choice> {
    const area = h('textarea', { ...PRIVATE_FIELD, 'aria-label': 'Write in private', placeholder: 'Write or paste your message here' });
    area.value = this.draft;
    const add = h('button', { type: 'button', class: 'main', disabled: true }, 'Put in message box');
    const close = h('button', { type: 'button', class: 'plain' }, 'Close');
    const status = h('p', { class: 'quiet', role: 'status' });
    const results = h('div', { class: 'results' });
    const content = [
      h('p', {}, 'The site does not see what you write here. It only gets the version shown under “What the AI will see”.'),
      area, status, results,
      h('p', { class: 'quiet' }, 'Private mode can miss things. Nothing is sent until you press send in the chat.'),
    ];

    let picker: Picker | null = null;
    /** The latest result, even if out of date, so ticks and extra words survive an edit. */
    let last: Picker | null = null;
    let run = 0;
    const ready = () => { add.disabled = !picker || !area.value.trim(); };
    const check = async () => {
      const mine = ++run;
      const text = area.value;
      const found = await this.needs.inspect(text);
      if (mine !== run) return;
      if (!found.ok) {
        status.className = 'warning';
        status.textContent = `${found.message} This text is not protected, so it cannot be put in the message box. Change the text to check it again.`;
        results.replaceChildren();
        return;
      }
      picker = new Picker(this.needs, text, found.detections, last);
      last = picker;
      picker.onChange = ready;
      status.className = 'quiet';
      status.textContent = !text.trim() ? '' : picker.items.length ? 'Ticked details will be hidden from the AI.'
        : 'We did not find anything to hide. We can miss things, so check it yourself.';
      results.replaceChildren(...(text.trim() ? [picker.list, picker.adder, picker.previewBox] : []));
      ready();
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    area.addEventListener('input', () => {
      this.draft = area.value;
      // The old result does not cover the new text, so the button waits for the next check.
      picker = null;
      ready();
      clearTimeout(timer);
      timer = setTimeout(() => void check(), 200);
    });
    if (this.draft) void check();
    return this.open('Private box', content, [
      [add, () => (picker && picker.text === area.value ? picker.result() : null)],
      [close, () => ({ do: 'edit' })],
    ], area);
  }
  /** Call once the private text has safely become a protected message. */
  forgetDraft(): void { this.draft = ''; }
}

/** The list of ticks, the way to hide extra text, and the preview. Shared by every card. */
class Picker {
  text: string;
  items: Item[];
  list = h('ul', { class: 'items' });
  adder: HTMLElement;
  previewBox: HTMLElement;
  onChange: () => void = () => {};
  private needs: Needs;
  private keyOf: KeyOf;
  private found: Detection[];
  private previewText = h('div', { class: 'preview', tabindex: '0', role: 'region', 'aria-label': 'What the AI will see' });
  private byHand: string[];

  constructor(needs: Needs, text: string, found: Detection[], before: Picker | null = null) {
    this.needs = needs;
    this.keyOf = needs.matcher();
    this.text = text;
    this.byHand = before?.byHand ?? [];
    this.found = [...found, ...this.byHand.flatMap((p) => occurrences(text, p, 'CUSTOM'))];
    this.items = toItems(this.found, this.keyOf, before?.items);

    const input = h('input', { ...PRIVATE_FIELD, type: 'text', id: 'more', placeholder: 'Type it exactly as in your message' });
    const said = h('p', { class: 'quiet said', role: 'status' });
    const form = h('form', { class: 'add' }, input, h('button', { type: 'submit' }, 'Hide this'));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const phrase = input.value.trim();
      if (!phrase) return;
      const hits = occurrences(text, phrase, 'CUSTOM');
      said.textContent = hits.length ? '' : 'That is not in your message. Check the spelling.';
      if (!hits.length) return;
      input.value = '';
      this.byHand.push(phrase);
      this.found.push(...hits);
      this.items = toItems(this.found, this.keyOf, this.items);
      this.render();
    });
    this.adder = h('div', {}, h('label', { class: 'label', for: 'more' }, 'Hide something else'), form, said);
    this.previewBox = h('div', {}, h('span', { class: 'label' }, 'What the AI will see'), this.previewText);
    this.render();
  }

  canHide(): boolean { return this.items.some((i) => i.on); }

  private pieces(): Detection[] { return piecesToHide(this.text, this.found, this.keyOf, this.items); }

  result(): Choice {
    const pieces = this.pieces();
    return { do: 'hide', source: this.text, pieces, text: this.needs.preview(this.text, pieces).text, items: this.items };
  }

  private render(): void {
    this.list.hidden = !this.items.length;
    this.list.replaceChildren(...this.items.map((item) => {
      const box = h('input', { type: 'checkbox' });
      box.checked = item.on;
      const as = h('span', { class: 'as' });
      const mark = () => as.replaceChildren(item.on ? h('span', { class: 'chip solid' }, 'Hidden') : h('span', { class: 'off' }, 'AI will see it'));
      mark();
      box.addEventListener('change', () => { item.on = box.checked; mark(); this.renderPreview(); });
      const notes = [PII_LABELS[item.type], item.times > 1 ? `${item.times} times` : '', item.sure ? '' : 'not sure'].filter(Boolean).join(', ');
      box.setAttribute('aria-label', `Hide ${notes}: ${item.value}`);
      return h('li', {}, h('label', {}, box, h('span', { class: 'kind' }, notes), h('span', { class: 'value' }, item.value), as));
    }));
    this.renderPreview();
  }

  private renderPreview(): void {
    this.previewText.replaceChildren(...chips(this.needs.preview(this.text, this.pieces()).segments));
    this.onChange();
  }
}
