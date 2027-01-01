/** Stands between the person and the site's send action. */
import type { SiteAdapter } from './adapters.ts';
import { approve, fillBox, gate, insertText, isApproved, pressSend, readBox, repeatEnter, sameText, saveCaret } from './box.ts';
import type { Detection } from '@pm/kit';
import { piecesToHide, stillShowing, toItems, type Inspect, type Inspection } from './hide.ts';
import type { Session } from './session.ts';
import type { Choice, Layer } from './ui/layer.ts';

export interface GuardParts {
  adapter: SiteAdapter;
  session: Session;
  inspect: Inspect;
  layer: Layer;
  /** True if the person wants the card. Otherwise everything found is hidden without asking. */
  asks(): Promise<boolean>;
  /** Brings the session in line with the page, before every use. */
  sync(): void;
  onReplySoon(): void;
}

type Hidden = Extract<Choice, { do: 'hide' }>;

export function installGuard({ adapter, session, inspect, layer, asks, sync, onReplySoon }: GuardParts): { openPrivateBox(): Promise<void> } {
  let busy: 'sending' | 'filling' | null = null;
  /** A send that was asked for while text was still being put in the box. It runs right after. */
  let queued: Event | null = null;
  /** The last text that was checked while typing and had nothing to hide. */
  let clean: { text: string; version: number } | null = null;

  const stop = (e: Event) => { e.preventDefault(); e.stopImmediatePropagation(); };
  const left = () => { session.markSent(); onReplySoon(); };

  async function check(text: string): Promise<Inspection> {
    session.reserve(document.body.textContent ?? '');
    const version = session.version;
    const found = await inspect(text);
    if (found.ok && !found.detections.length) clean = { text, version };
    return found;
  }

  /** The same answer as the card gives when nothing is unticked. */
  function hideAll(text: string, detections: Detection[]): Hidden {
    const keyOf = session.matcher();
    const items = toItems(detections, keyOf);
    const pieces = piecesToHide(text, detections, keyOf, items);
    return { do: 'hide', source: text, pieces, text: session.preview(text, pieces).text, items };
  }

  /** Decides about one attempt to send. Returns without touching the event only if the text is known to have nothing to hide. */
  function onSend(e: Event, box: HTMLElement): void {
    if (gate.open) return;
    if (busy) { stop(e); if (busy === 'filling') queued = e; return; }
    sync();
    const text = readBox(box);
    if (!text.trim()) return;
    // Turned off in this chat. Only note that a message left, so a new chat stays the same chat when it gets its address.
    if (session.off) { session.markSent(); return; }
    if (isApproved(text) || (clean?.text === text && clean.version === session.version)) { left(); return; }
    stop(e);
    startHold(box, e);
  }

  function startHold(box: HTMLElement, e: Event): void {
    busy = 'sending';
    const slow = setTimeout(() => layer.working(true), 300);
    void hold(box, e)
      .catch(() => layer.notice('crash', 'Your message was not sent', 'Private mode had a problem while checking it. It is not protected. Reload the page and try again.'))
      .finally(() => { busy = null; clearTimeout(slow); layer.working(false); });
  }

  function filled(): void {
    busy = null;
    const e = queued;
    queued = null;
    const box = adapter.findBox();
    if (e && box) startHold(box, e);
  }

  async function hold(box: HTMLElement, e: Event): Promise<void> {
    for (;;) {
      const text = readBox(box);
      const found = await check(text);
      if (found.ok && !found.detections.length) {
        if (readBox(box) !== text) continue; // typed on while we were checking
        left();
        if (e.type === 'keydown') { approve(text); repeatEnter(box, e as KeyboardEvent); } else await send(box, text);
        return;
      }
      const auto = found.ok && !await asks();
      if (auto && readBox(box) !== text) continue;
      const choice = !found.ok ? await layer.failed('send', found.message)
        : auto ? hideAll(text, found.detections) : await layer.review('send', text, found.detections);
      if (choice.do === 'retry') continue;
      if (choice.do === 'edit') { box.focus(); return; }
      if (choice.do === 'raw') { await send(box, text); return; }
      if (await fill(box, text, choice) && await send(box, choice.text, choice) && auto) layer.hid(choice.items);
      return;
    }
  }

  /** Puts the protected text in the box and proves it is there. */
  async function fill(box: HTMLElement, expectedNow: string, choice: Hidden): Promise<boolean> {
    const safe = session.protect(choice.source, choice.pieces).text;
    const good = safe === choice.text && !stillShowing(safe, choice.items).length
      && box.isConnected && sameText(readBox(box), expectedNow) && await fillBox(box, safe)
      && !stillShowing(readBox(box), choice.items).length;
    if (!good) {
      layer.notice('fill', 'Your message was not sent',
        'We could not put the safe version in the message box. What is in the box now is not protected. Check it before you do anything else.');
    }
    return good;
  }

  async function send(box: HTMLElement, text: string, choice?: Hidden): Promise<boolean> {
    left();
    const result = await pressSend(adapter, box, (now) => sameText(now, text) && (!choice || !stillShowing(now, choice.items).length));
    if (result === 'changed') {
      layer.notice('changed', 'Your message was not sent', 'The text in the message box changed at the last moment. It may not be protected. Check it, then send again.');
    } else if (result === 'stuck') {
      layer.notice('stuck', 'Your message may not have been sent', 'It still seems to be in the message box. Look at it, then press send yourself.');
    }
    return result === 'sent';
  }

  async function handlePaste(box: HTMLElement, text: string): Promise<void> {
    const caret = saveCaret(box);
    for (;;) {
      const found = await check(text);
      let choice: Choice = { do: 'raw' };
      const auto = found.ok && !await asks();
      if (!found.ok) choice = await layer.failed('paste', found.message);
      else if (found.detections.length) choice = auto ? hideAll(text, found.detections) : await layer.review('paste', text, found.detections);
      if (choice.do === 'retry') continue;
      if (choice.do === 'edit') { box.focus(); return; }
      if (choice.do === 'raw') { await insertText(box, text, caret); return; }
      const safe = session.protect(choice.source, choice.pieces).text;
      if (safe !== choice.text || stillShowing(safe, choice.items).length) {
        layer.notice('paste', 'Nothing was pasted', 'We could not make a safe version of this text.');
      } else if (!await insertText(box, safe, caret)) {
        layer.notice('paste', 'Check the message box', 'We pasted the safe version, but cannot see it in the box. The site may have turned it into an attachment.');
      } else if (auto) layer.hid(choice.items);
      return;
    }
  }

  async function openPrivateBox(): Promise<void> {
    if (busy) return;
    busy = 'filling';
    try {
      sync();
      session.reserve(document.body.textContent ?? '');
      const choice = await layer.privateBox();
      const box = adapter.findBox();
      if (choice.do !== 'hide') { box?.focus(); return; }
      const safe = session.protect(choice.source, choice.pieces).text;
      const before = box ? readBox(box) : '';
      const all = before.trim() ? `${before.trimEnd()}\n${safe}` : safe;
      if (box && safe === choice.text && !stillShowing(safe, choice.items).length && await fillBox(box, all)) layer.forgetDraft();
      else layer.notice('private', 'We could not fill the message box', 'Your text is still in the private box. Open it to try again. Nothing was sent.');
    } finally { filled(); }
  }

  // Everything below is registered before any script of the page runs, so it always comes first.
  const on = <K extends keyof WindowEventMap>(type: K, run: (e: WindowEventMap[K]) => void) =>
    window.addEventListener(type, run, { capture: true });
  const inside = (e: Event, el: Element | null) => !!el && e.composedPath().includes(el);

  on('keydown', (e) => {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing || e.keyCode === 229) return;
    const box = adapter.findBox();
    if (box && inside(e, box)) onSend(e, box);
  });
  on('click', (e) => {
    const box = adapter.findBox();
    if (box && inside(e, adapter.findSend(box))) onSend(e, box);
  });
  on('submit', (e) => {
    const box = adapter.findBox();
    if (box && e.target instanceof Element && e.target.contains(box)) onSend(e, box);
  });

  let typing: ReturnType<typeof setTimeout> | undefined;
  on('input', (e) => {
    const box = adapter.findBox();
    if (!box || !inside(e, box)) return;
    // Check while typing, so that a message with nothing to hide can go without any delay.
    clearTimeout(typing);
    typing = setTimeout(() => {
      const text = readBox(box);
      if (busy || !text.trim()) return;
      sync();
      if (!session.off) void check(text);
    }, 120);
  });

  const warnFiles = () => {
    sync();
    if (!session.off) layer.notice('files', 'Files are not checked', 'Private mode cannot look inside files, photos or voice. Private details in them will reach the AI.');
  };
  const incoming = (e: ClipboardEvent | DragEvent, data: DataTransfer | null) => {
    if (gate.open || !data) return;
    sync();
    if (session.off && !busy) return;
    const box = adapter.findBox();
    const text = data.getData('text/plain');
    if (data.files.length && !text) { warnFiles(); return; }
    if (!box || !inside(e, box) || !text) return;
    stop(e);
    if (busy) return;
    if (data.files.length) layer.notice('only-text', 'Only the text was pasted', 'What you pasted also had a picture or file. Private mode cannot check those, so it left them out.');
    busy = 'filling';
    void handlePaste(box, text)
      .catch(() => layer.notice('paste', 'Nothing was pasted', 'Private mode had a problem while checking the text.'))
      .finally(filled);
  };
  on('paste', (e) => incoming(e, e.clipboardData));
  on('drop', (e) => incoming(e, e.dataTransfer));
  on('change', (e) => {
    if (e.target instanceof HTMLInputElement && e.target.type === 'file' && e.target.files?.length) warnFiles();
  });
  // Some sites open the file window without a file field we can see, so the buttons count too.
  on('click', (e) => {
    const button = e.target instanceof Element ? e.target.closest('button, [role="button"], [role="menuitem"]') : null;
    if (!button) return;
    const name = `${button.getAttribute('aria-label') ?? ''} ${button.textContent ?? ''}`.slice(0, 80);
    if (/\b(attach|upload|add (photos|files|images)|photos?|microphone|dictat\w*|voice)\b/i.test(name)) warnFiles();
  });

  const warned = new WeakSet<Element>();
  on('focusin', (e) => {
    const el = e.target;
    if (!(el instanceof HTMLTextAreaElement || (el instanceof HTMLElement && el.isContentEditable))) return;
    sync();
    if (session.off) return;
    const box = adapter.findBox();
    if (!box) { layer.noBox(); return; }
    if (box === el || box.contains(el) || warned.has(el)) return;
    warned.add(el);
    layer.notice('other-box', 'This box is not checked', 'Private mode only checks the main message box. Anything you type in this other box goes to the site as it is.');
  });

  return { openPrivateBox };
}
