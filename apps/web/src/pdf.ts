/**
 * Reads the text of a PDF on this device. Loaded as one file with its worker inside,
 * so it also works after the network is switched off.
 */
import { getDocument, PDFWorker, VerbosityLevel, type PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';
import workerSource from 'virtual:pdf-worker';
import { layoutPage, type PlacedText } from './pdf-layout.ts';

export const MAX_BYTES = 20 * 1024 * 1024;
export const MAX_PAGES = 200;
/** Give up if nothing has moved for this long. */
const STUCK_MS = 30_000;
/** A page with less text than this is probably a picture with a page number or a stamp on it. */
const HARDLY_ANY = 25;

export type PdfOutcome =
  | { kind: 'ok'; text: string; pages: number; unread: number[]; sparse: number[]; oddLetters: boolean; formBoxes: boolean }
  | { kind: 'scan'; pages: number }
  | { kind: 'too-many-pages'; pages: number }
  | { kind: 'too-big' | 'not-pdf' | 'broken' | 'stopped' | 'stuck' };

export interface PdfHooks {
  onPage(page: number, pages: number): void;
  /** Resolves to null if the user gives up. */
  askPassword(wrongBefore: boolean): Promise<string | null>;
  stop: AbortSignal;
}

class Ended extends Error {
  readonly kind: 'stopped' | 'stuck';
  constructor(kind: 'stopped' | 'stuck') { super(kind); this.kind = kind; }
}

const letters = (s: string) => s.replace(/\s/g, '').length;
const list = (pages: { n: number; text: string }[], keep: (size: number) => boolean) =>
  pages.filter((p) => keep(letters(p.text))).map((p) => p.n);

export async function readPdf(file: Blob, hooks: PdfHooks): Promise<PdfOutcome> {
  if (file.size > MAX_BYTES) return { kind: 'too-big' };
  const data = new Uint8Array(await file.arrayBuffer());
  if (!new TextDecoder('latin1').decode(data.subarray(0, 1024)).includes('%PDF-')) return { kind: 'not-pdf' };

  let end!: (why: Ended) => void;
  const ended = new Promise<never>((_, no) => { end = no; });
  ended.catch(() => {});
  let timer: ReturnType<typeof setTimeout> | undefined;
  const moving = () => { clearTimeout(timer); timer = setTimeout(() => end(new Ended('stuck')), STUCK_MS); };
  const onStop = () => end(new Ended('stopped'));
  if (hooks.stop.aborted) return { kind: 'stopped' };
  hooks.stop.addEventListener('abort', onStop);

  let oddLetters = false;
  // Started from memory, the worker is bound by this page's security policy, so it cannot reach the network.
  const address = URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' }));
  const thread = new Worker(address, { type: 'module' });
  thread.addEventListener('error', () => end(new Ended('stuck')));
  const worker = PDFWorker.create({ port: thread, verbosity: VerbosityLevel.ERRORS });
  const task = getDocument({
    data, worker,
    verbosity: VerbosityLevel.ERRORS,
    // No network, no WebAssembly, no forms engine, no fonts added to the page.
    useWorkerFetch: false, disableRange: true, disableStream: true, disableAutoFetch: true,
    useWasm: false, enableXfa: false, disableFontFace: true, useSystemFonts: false,
    isOffscreenCanvasSupported: false, isImageDecoderSupported: false,
    // Extra font files are only needed to draw pages, or for Chinese, Japanese and Korean. We report those instead.
    BinaryDataFactory: class {
      // pdf.js chose this name for "give me an extra file". It loads nothing: it always refuses.
      fetch = async ({ kind }: { kind: string }): Promise<never> => {
        if (kind === 'cMapUrl') oddLetters = true;
        throw new Error('not included');
      };
    },
  });
  task.onPassword = (answer: (password: string) => void, reason: number) => {
    clearTimeout(timer);
    hooks.askPassword(reason === 2).then((password) => {
      if (password === null) return end(new Ended('stopped'));
      moving();
      answer(password);
    }, () => end(new Ended('stopped')));
  };

  try {
    moving();
    let doc: PDFDocumentProxy;
    try {
      doc = await Promise.race([task.promise, ended]);
    } catch (why) {
      if (why instanceof Ended) throw why;
      return { kind: 'broken' };
    }
    if (doc.numPages > MAX_PAGES) return { kind: 'too-many-pages', pages: doc.numPages };

    const pages: { n: number; text: string; failed?: boolean }[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      hooks.onPage(n, doc.numPages);
      moving();
      try {
        const { text, lost } = await Promise.race([readPage(doc, n), ended]);
        oddLetters ||= lost;
        pages.push({ n, text });
      } catch (why) {
        if (why instanceof Ended) throw why;
        pages.push({ n, text: '', failed: true });
      }
    }
    const text = pages.map((p) => p.text).filter((t) => t.trim()).join('\n\n');
    if (!letters(text)) return pages.every((p) => p.failed) ? { kind: 'broken' } : { kind: 'scan', pages: doc.numPages };
    // Scanning apps stamp their name on each page, so a stamp alone is still a scan.
    if (pages.every((p) => letters(p.text) < HARDLY_ANY * 2 && (!letters(p.text) || /scan(ned|ner)/i.test(p.text)))) {
      return { kind: 'scan', pages: doc.numPages };
    }
    const fields = await Promise.race([doc.getFieldObjects().catch(() => null), ended]);
    const formBoxes = [...(fields?.values() ?? [])].some((group) =>
      (group as { value?: unknown }[]).some((f) => typeof f.value === 'string' && f.value.trim() && f.value !== 'Off'));
    return {
      kind: 'ok', text, pages: doc.numPages, oddLetters, formBoxes,
      unread: list(pages, (size) => size === 0),
      sparse: list(pages, (size) => size > 0 && size < HARDLY_ANY),
    };
  } catch (why) {
    return { kind: why instanceof Ended ? why.kind : 'broken' };
  } finally {
    clearTimeout(timer);
    hooks.stop.removeEventListener('abort', onStop);
    task.destroy().catch(() => {});
    worker.destroy();
    thread.terminate();
    URL.revokeObjectURL(address);
  }
}

/** A piece of text from pdf.js, or the start of a marked part. `actualText` is our addition, see vite.config.ts. */
type Piece = { type?: string; actualText?: string | null; str?: string; transform?: number[]; width?: number; height?: number; hasEOL?: boolean };

/** Where a PDF says what a group of shapes really spells, use that instead of the shapes. */
function spelledOut(pieces: Piece[]): Piece[] {
  const out: Piece[] = [];
  let depth = 0;
  let group: { text: string; from: number; depth: number } | null = null;
  for (const piece of pieces) {
    if (piece.type?.startsWith('begin')) {
      depth++;
      // An empty ActualText would make visible words vanish, so ignore it.
      if (!group && piece.actualText) group = { text: piece.actualText, from: out.length, depth };
    } else if (piece.type === 'endMarkedContent') {
      if (group?.depth === depth) {
        const shapes = out.splice(group.from);
        const first = shapes.findIndex((p) => p.str?.trim());
        const last = shapes.findLastIndex((p) => p.str?.trim());
        if (first >= 0) {
          const [from, to] = [shapes[first]!, shapes[last]!];
          const along = Math.hypot(to.transform![4]! - from.transform![4]!, to.transform![5]! - from.transform![5]!);
          // pdf.js puts the space before a word inside the group. Keep it.
          out.push(...shapes.slice(0, first), { ...to, str: group.text, transform: from.transform!, width: along + to.width! }, ...shapes.slice(last + 1));
        }
        group = null;
      }
      depth--;
    } else out.push(piece);
  }
  return out;
}

async function readPage(doc: PDFDocumentProxy, n: number): Promise<{ text: string; lost: boolean }> {
  const page = await doc.getPage(n);
  const [a, b, c, d, e, f] = page.getViewport({ scale: 1 }).transform as [number, number, number, number, number, number];
  const content = await page.getTextContent({ includeMarkedContent: true });
  const placed: PlacedText[] = [];
  let lost = false;
  for (const item of spelledOut(content.items as Piece[])) {
    const str = item.str ?? '';
    // pdf.js writes a zero character for a shape whose letter it cannot tell.
    if (/[\u0000\uE000-\uF8FF\uFFFD]/.test(str)) lost = true;
    const [ia, ib, ic, id, ie, iff] = item.transform as [number, number, number, number, number, number];
    const across = a * ia + c * ib;
    const down = b * ia + d * ib;
    placed.push({
      // Hidden control characters would stop a number from being recognised.
      str: str.replace(/[\u0000-\u0008\u000B-\u001F\u007F\u00AD\u200B\uFEFF]/g, '').replace(/\u00A0/g, ' '),
      x: a * ie + c * iff + e, y: b * ie + d * iff + f,
      width: item.width ?? 0, size: Math.hypot(ic, id) || item.height || 0,
      turned: Math.abs(down) > Math.abs(across) * 0.2 || across < 0,
      eol: item.hasEOL ?? false,
    });
  }
  page.cleanup();
  return { text: layoutPage(placed), lost };
}
