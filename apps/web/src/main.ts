import { createPrivateEngine, PII_LABELS, PII_TYPES, type Segment } from '@pm/kit';
import { EXAMPLE_TEXT, exampleReply } from './example.ts';
import type { PdfOutcome } from './pdf.ts';
import { createSession, wholeWords } from './session.ts';

const MAX_TEXT = 200_000;

function $<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing #${id}`);
  return el as T;
}
function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  Object.assign(node, props);
  node.append(...kids);
  return node;
}
const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`;
const show = (node: HTMLElement, on: boolean) => { node.hidden = !on; };

const source = $<HTMLTextAreaElement>('source');
const reply = $<HTMLTextAreaElement>('reply');
const phrase = $<HTMLInputElement>('phrase');
const check = $<HTMLButtonElement>('check');
const original = $('original');
const safe = $('safe');

const session = createSession(createPrivateEngine());
// Fetched now, not when a PDF is chosen, so that PDFs work without a connection.
const loadReader = () => import('./pdf.ts');
let reader = loadReader();
reader.then(() => { document.documentElement.dataset.pdf = 'ready'; }, () => {});

let usedExample = false;
let stale = false;
let laterMessage = false;

/* Messages */

function problem(text: string) {
  $('problem').textContent = text;
  show($('problem'), text !== '');
  if (text) $('problem').scrollIntoView({ block: 'nearest' });
}
function goTo(id: string) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $(id).focus({ preventScroll: true });
  $(id).scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
}

/* Step 1: text in */

source.addEventListener('input', () => {
  problem('');
  show($('pdf-result'), false);
  if (source.value !== EXAMPLE_TEXT) usedExample = false;
  outOfDate();
});

function outOfDate() {
  if (session.isChecked) stale = true;
  session.invalidate();
  render();
}

async function runCheck(then = 'h-2') {
  problem('');
  const text = source.value;
  if (!text.trim()) {
    problem('Add some text first.');
    source.focus();
    return;
  }
  if (text.length > MAX_TEXT) {
    outOfDate();
    problem(`This text is too long. Please keep it under ${MAX_TEXT.toLocaleString('en-IN')} letters, or check it in parts.`);
    return;
  }
  session.invalidate();
  check.disabled = true;
  check.textContent = 'Checking…';
  // Let the button repaint before the work starts.
  await new Promise((r) => setTimeout(r, 20));
  const outcome = await session.check(text);
  check.disabled = false;
  if (outcome === 'replaced') return render();
  stale = false;
  render();
  if (outcome === 'failed') {
    problem("We couldn't check this text properly, so we won't show a safe version. Nothing was sent. Please try again, or remove your private details by hand.");
    return;
  }
  goTo(then);
}
check.addEventListener('click', () => runCheck());

$('example').addEventListener('click', () => {
  source.value = EXAMPLE_TEXT;
  usedExample = true;
  show($('pdf-result'), false);
  void runCheck();
});

/* PDFs */

const fileInput = $<HTMLInputElement>('pdf-file');
const password = $<HTMLInputElement>('pdf-password');
let stopReading: AbortController | null = null;
let answerPassword: ((value: string | null) => void) | null = null;

$('add-pdf').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => {
  const file = fileInput.files?.[0];
  fileInput.value = '';
  if (file) void addPdf(file);
});
$('pdf-cancel').addEventListener('click', () => stopReading?.abort());
$('pdf-skip').addEventListener('click', () => answerPassword?.(null));
$('pdf-open').addEventListener('click', () => answerPassword?.(password.value));
password.addEventListener('keydown', (e) => { if (e.key === 'Enter') answerPassword?.(password.value); });

document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', (e) => {
  const file = e.dataTransfer?.files[0];
  if (!file) return;
  e.preventDefault();
  void addPdf(file);
});

function askPassword(wrongBefore: boolean): Promise<string | null> {
  $('pdf-lock-label').textContent = wrongBefore
    ? "That password didn't work. Try again."
    : 'This PDF is locked. Type its password to open it.';
  show($('pdf-busy'), false);
  show($('pdf-lock'), true);
  password.value = '';
  password.focus();
  return new Promise((resolve) => {
    answerPassword = (value) => {
      answerPassword = null;
      password.value = '';
      show($('pdf-lock'), false);
      show($('pdf-busy'), value !== null);
      resolve(value);
    };
  });
}

const pageList = (pages: number[]) => {
  const words = pages.length > 8 ? [...pages.slice(0, 7), `${pages.length - 7} more`] : pages;
  const last = words.at(-1);
  return words.length === 1 ? `Page ${last}` : `Pages ${words.slice(0, -1).join(', ')} and ${last}`;
};

async function addPdf(file: File) {
  if (stopReading) return;
  problem('');
  show($('pdf-result'), false);
  const stop = new AbortController();
  stopReading = stop;
  $('pdf-progress').textContent = 'Opening the PDF…';
  show($('pdf-busy'), true);
  setBusy(true);
  let outcome: PdfOutcome | { kind: 'no-reader' } | { kind: 'too-long' };
  try {
    const { readPdf } = await reader.catch(() => (reader = loadReader()));
    outcome = await readPdf(file, {
      stop: stop.signal,
      askPassword,
      onPage: (page, pages) => { $('pdf-progress').textContent = `Reading page ${page} of ${pages}…`; },
    });
  } catch {
    outcome = { kind: 'no-reader' };
  }
  stopReading = null;
  show($('pdf-busy'), false);
  show($('pdf-lock'), false);
  setBusy(false);

  if (outcome.kind === 'ok') {
    const before = usedExample ? '' : source.value.trimEnd();
    const joined = before ? `${before}\n\n${outcome.text}` : outcome.text;
    if (joined.length > MAX_TEXT) outcome = { kind: 'too-long' };
    else {
      source.value = joined;
      usedExample = false;
      // Stop at the notes if something was not read, so that they are not scrolled past.
      return runCheck(pdfResult(file.name, outcome) ? 'pdf-result' : 'h-2');
    }
  }
  const why: Record<Exclude<typeof outcome.kind, 'ok'>, string> = {
    scan: "This looks like a scan or photo. We can't read those yet.",
    'too-big': 'This PDF is too big. We can read files up to 20 MB.',
    'too-many-pages': 'This PDF has too many pages. We can read up to 200 pages. Try saving only the pages you need.',
    'too-long': 'This PDF has too much text to check at once. Try saving only the pages you need.',
    'not-pdf': "This file isn't a PDF. Please choose a PDF.",
    broken: "We couldn't open this PDF. It may be damaged. Try downloading it again.",
    stuck: 'Reading this PDF took too long, so we stopped. Try a smaller PDF.',
    stopped: '',
    'no-reader': "The PDF reader didn't load. Check your connection, then reload this page. You can still paste text.",
  };
  problem(why[outcome.kind]);
}

function setBusy(busy: boolean) {
  for (const id of ['add-pdf', 'example', 'check']) $<HTMLButtonElement>(id).disabled = busy;
  source.readOnly = busy;
}

function pdfResult(name: string, r: Extract<PdfOutcome, { kind: 'ok' }>): boolean {
  const lines: string[] = [];
  const read = r.pages - r.unread.length;
  lines.push(r.unread.length ? `Added ${read} of ${plural(r.pages, 'page')} from ${name}.` : `Added ${plural(r.pages, 'page')} from ${name}.`);
  if (r.unread.length) lines.push(`${pageList(r.unread)} ${r.unread.length > 1 ? 'were' : 'was'} not read. There is no text there that we can read, so it may be a scan or photo.`);
  if (r.sparse.length) lines.push(`${pageList(r.sparse)} ${r.sparse.length > 1 ? 'have' : 'has'} very little text. Words inside pictures are not read.`);
  if (r.formBoxes) lines.push('This PDF has a form. What is typed in the boxes may be missing here.');
  if (r.oddLetters) lines.push('Some letters use a font that we could not read, so words may be missing or wrong.');
  const box = $('pdf-result');
  box.replaceChildren(...lines.map((line) => el('p', { textContent: line })));
  show(box, true);
  return lines.length > 1;
}

/* Step 2: review */

function pieces(segments: Segment[], className: string): (Node | string)[] {
  return segments.map((s) => (s.placeholder ? el('mark', { className, textContent: s.text }) : s.text));
}

function render() {
  const result = session.safe();
  show($('review'), result !== null);
  check.textContent = stale ? 'Check again' : 'Check my text';
  show($('chat-note'), laterMessage);
  $('chat-note').textContent = 'Same chat as before. Details you already hid keep the same label.';
  // The example would replace what the person wrote, so offer it only while there is nothing to lose.
  show($('example'), usedExample || !source.value.trim());
  show($('reply-body'), session.knows > 0 || source.value !== '');
  hidePick();
  renderReply();

  if (!result) {
    // Remove old results from the page, so that nothing out of date can be read or copied.
    for (const id of ['original', 'safe', 'found', 'copy-note', 'phrase-note']) $(id).replaceChildren();
    $('summary').textContent = stale ? 'You changed the text. Check it again to get the safe version.' : 'Your text will show here after the check.';
    show($('example-reply'), false);
    return;
  }

  original.replaceChildren(...session.original().map((p) => (p.id
    ? el('mark', { className: `${p.hidden ? 'found' : 'left'}${p.unsure ? ' unsure' : ''}`, textContent: p.text })
    : p.text)));
  safe.replaceChildren(...pieces(result.segments, 'ph'));
  renderList();
  $('copy-note').textContent = '';
  show($('example-reply'), usedExample && result.placeholders.length > 0);
}

let drawnRows = '';
function renderList() {
  const items = session.items();
  const hidden = items.filter((i) => i.hidden).length;
  const unsure = items.filter((i) => i.unsure && i.hidden).length;
  $('summary').textContent = !items.length
    ? "We didn't find any private details. Please read the text yourself before you send it."
    : `${hidden ? `${plural(hidden, 'private detail')} hidden.` : 'Nothing is hidden now.'}${unsure ? ` Please check ${unsure === 1 ? 'the one' : `the ${unsure}`} we are not sure about.` : ''}`;
  show($('list-hint'), items.length > 0);

  const groups = PII_TYPES.map((type) => ({ type, items: items.filter((i) => i.type === type) })).filter((g) => g.items.length);
  // Ticking a box changes no rows, so leave them alone. That is quick on long lists and keeps the focus in place.
  const rows = items.map((i) => `${i.id} ${i.count} ${i.unsure}`).join('\n');
  const boxes = $('found').querySelectorAll<HTMLInputElement>('input');
  if (rows === drawnRows && boxes.length) {
    const ticked = new Map(items.map((i) => [i.id, i.hidden]));
    for (const box of boxes) box.checked = ticked.get(box.dataset.id ?? '') ?? true;
    return;
  }
  drawnRows = rows;
  $('found').classList.toggle('long', items.length > 10);
  $('found').replaceChildren(...(groups.length ? groups.map((g) =>
    el('fieldset', {}, el('legend', { textContent: PII_LABELS[g.type] }), ...g.items.map((item) => {
      const box = el('input', { type: 'checkbox', checked: item.hidden });
      box.dataset.id = item.id;
      const extra: HTMLElement[] = [];
      if (item.count > 1) extra.push(el('span', { className: 'times', textContent: `${item.count} times` }));
      if (item.unsure) extra.push(el('span', { className: 'tag', textContent: 'Please check' }));
      return el('label', { className: 'item' }, box, el('span', { className: 'value' }, item.value), ...extra);
    })))
    : [el('p', { className: 'empty', textContent: 'Nothing found. Hide anything private by hand.' })]));
}

$('found').addEventListener('change', (e) => {
  const box = e.target as HTMLInputElement;
  const id = box.dataset.id;
  if (!id) return;
  session.setHidden(id, box.checked);
  const at = $('found').scrollTop;
  render();
  $('found').scrollTop = at;
  // The list was drawn again, so give the keyboard its place back.
  for (const b of $('found').querySelectorAll<HTMLInputElement>('input')) if (b.dataset.id === id) b.focus({ preventScroll: true });
});

function hideByHand(words: string) {
  const outcome = session.hidePhrase(words);
  render();
  $('phrase-note').textContent = outcome === 'hidden' ? `Hidden: ${words.trim()}`
    : outcome === 'already' ? 'That is already hidden.'
    : words.trim() ? "We can't find that in your text. Check the spelling."
    : 'Type the words you want to hide.';
  if (outcome !== 'missing') phrase.value = '';
}
$('hide-phrase').addEventListener('click', () => hideByHand(phrase.value));
phrase.addEventListener('keydown', (e) => { if (e.key === 'Enter') hideByHand(phrase.value); });

/* Hiding by selecting, with a mouse, a keyboard or a finger */

let picked = '';
let pickTimer: ReturnType<typeof setTimeout> | undefined;
function hidePick() {
  picked = '';
  show($('pick'), false);
}
document.addEventListener('selectionchange', () => {
  clearTimeout(pickTimer);
  const sel = getSelection();
  const range = sel && !sel.isCollapsed && sel.rangeCount ? sel.getRangeAt(0) : null;
  if (!range || !original.contains(range.startContainer) || !original.contains(range.endContainer)) {
    // Phones drop the selection just before the tap on our button arrives.
    pickTimer = setTimeout(hidePick, 400);
    return;
  }
  const before = document.createRange();
  before.setStart(original, 0);
  before.setEnd(range.startContainer, range.startOffset);
  const start = before.toString().length;
  const words = wholeWords(original.textContent ?? '', start, start + range.toString().length);
  if (!words) return hidePick();
  picked = words;
  const short = words.replace(/\s+/g, ' ');
  $('pick-hide').textContent = `Hide “${short.length > 32 ? `${short.slice(0, 30)}…` : short}”`;
  show($('pick'), true);
});
$('pick').addEventListener('pointerdown', (e) => e.preventDefault());
$('pick-hide').addEventListener('click', () => {
  clearTimeout(pickTimer);
  const words = picked;
  getSelection()?.removeAllRanges();
  if (words) hideByHand(words);
});

/* Copying */

async function copy(text: string, from: HTMLElement): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers, or a page opened without https.
    const range = document.createRange();
    range.selectNodeContents(from);
    const sel = getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    const done = document.execCommand('copy');
    if (done) sel?.removeAllRanges();
    return done;
  }
}
const BY_HAND = "We couldn't copy it. The text is selected, so you can copy it yourself.";

$('copy-safe').addEventListener('click', async () => {
  const result = session.safe();
  if (!result) return;
  $('copy-note').textContent = (await copy(result.text, safe))
    ? `Copied. ${result.placeholders.length ? 'Paste it into your AI chat, then come back with the reply.' : 'Nothing is hidden in this text.'}`
    : BY_HAND;
});
$('copy-reply').addEventListener('click', async () => {
  const done = await copy(session.restore(reply.value).text, $('restored'));
  $('copy-reply-note').textContent = done ? 'Copied. This has your real details in it.' : BY_HAND;
});

/* Step 3: the reply */

reply.addEventListener('input', renderReply);
$('example-reply').addEventListener('click', () => {
  const used = session.safe()?.segments.flatMap((s) => (s.placeholder && s.type ? [{ placeholder: s.placeholder, type: s.type }] : [])) ?? [];
  reply.value = exampleReply(used);
  renderReply();
});

function renderReply() {
  const text = reply.value;
  show($('restored-box'), text.trim() !== '');
  $('copy-reply-note').textContent = '';
  if (!text.trim()) {
    $('restored').replaceChildren();
    show($('unknown'), false);
    return;
  }
  const result = session.restore(text);
  $('restored').replaceChildren(...pieces(result.segments, 'back'));
  $('restored-note').textContent = result.restored.length
    ? `${plural(result.restored.length, 'detail')} put back.`
    : 'There were no hidden details to put back in this reply.';
  $('unknown').textContent = result.unknown.length
    ? `We don't know ${result.unknown.join(', ')}. The AI may have made ${result.unknown.length > 1 ? 'these' : 'this'} up, or changed a label. Please fix ${result.unknown.length > 1 ? 'them' : 'it'} by hand.`
    : '';
  show($('unknown'), result.unknown.length > 0);
}

/* What next */

function emptyPage() {
  stale = false;
  usedExample = false;
  source.value = '';
  reply.value = '';
  phrase.value = '';
  problem('');
  $('pdf-result').replaceChildren();
  show($('pdf-result'), false);
}
$('follow-up').addEventListener('click', () => {
  session.invalidate();
  laterMessage = session.knows > 0;
  emptyPage();
  render();
  goTo('step-1');
  source.focus({ preventScroll: true });
});

const confirmBox = $<HTMLDialogElement>('confirm');
$('start-over').addEventListener('click', () => {
  confirmBox.showModal();
  $('confirm-no').focus();
});
$('confirm-no').addEventListener('click', () => confirmBox.close());
$('confirm-yes').addEventListener('click', () => {
  confirmBox.close();
  session.clear();
  laterMessage = false;
  emptyPage();
  render();
  scrollTo({ top: 0 });
  source.focus({ preventScroll: true });
});

addEventListener('beforeunload', (e) => {
  if (session.knows || source.value.trim() || reply.value.trim()) e.preventDefault();
});

// A browser may fill the boxes again after a reload. Start empty, as the page promises.
emptyPage();
render();
