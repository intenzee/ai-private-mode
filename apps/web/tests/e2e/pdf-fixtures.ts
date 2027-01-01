/** Makes small PDFs in memory, with made-up data. Nothing is written to disk. */
import { createHash } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import type { Browser } from '@playwright/test';

export interface MadePage {
  /** Each line is placed at x, y in points from the bottom left. */
  lines?: [x: number, y: number, text: string][];
  /** Draws a grey picture over the page, like a scan. */
  picture?: boolean;
  /** Overrides the font, for example to ask for a character map that we do not include. */
  cjk?: boolean;
  /** Adds one form box with this text typed into it. */
  formText?: string;
}

const latin1 = (s: string) => Buffer.from(s, 'latin1');
const md5 = (...parts: Buffer[]) => createHash('md5').update(Buffer.concat(parts)).digest();

/** Old PDF encryption (128-bit RC4). Node no longer offers it, and it is short. */
function rc4(key: Buffer, data: Buffer): Buffer {
  const s = Uint8Array.from({ length: 256 }, (_, i) => i);
  for (let i = 0, j = 0; i < 256; i++) {
    j = (j + s[i]! + key[i % key.length]!) & 255;
    [s[i], s[j]] = [s[j]!, s[i]!];
  }
  const out = Buffer.alloc(data.length);
  for (let n = 0, i = 0, j = 0; n < data.length; n++) {
    i = (i + 1) & 255;
    j = (j + s[i]!) & 255;
    [s[i], s[j]] = [s[j]!, s[i]!];
    out[n] = data[n]! ^ s[(s[i]! + s[j]!) & 255]!;
  }
  return out;
}
const PAD = Buffer.from('28BF4E5E4E758A4164004E56FFFA01082E2E00B6D0683E802F0CA9FE6453697A', 'hex');
const pad = (p: string) => Buffer.concat([latin1(p), PAD]).subarray(0, 32);
const nineteen = (key: Buffer, start: Buffer) => {
  let x = rc4(key, start);
  for (let i = 1; i <= 19; i++) x = rc4(Buffer.from(key.map((b) => b ^ i)), x);
  return x;
};

export function makePdf(pages: MadePage[], password?: string): Buffer {
  const id = md5(latin1('made-up file id'));
  let key: Buffer | null = null;
  let encrypt = '';
  if (password !== undefined) {
    let ownerKey = md5(pad(password));
    for (let i = 0; i < 50; i++) ownerKey = md5(ownerKey);
    const O = nineteen(ownerKey, pad(password));
    const P = -4;
    const p = Buffer.alloc(4);
    p.writeInt32LE(P);
    key = md5(pad(password), O, p, id);
    for (let i = 0; i < 50; i++) key = md5(key);
    const U = Buffer.concat([nineteen(key, md5(PAD, id)), Buffer.alloc(16)]);
    encrypt = `<< /Filter /Standard /V 2 /R 3 /Length 128 /P ${P} /O <${O.toString('hex')}> /U <${U.toString('hex')}> >>`;
  }
  const seal = (num: number, data: Buffer) => {
    if (!key) return data;
    const ref = Buffer.from([num & 255, (num >> 8) & 255, (num >> 16) & 255, 0, 0]);
    return rc4(md5(key, ref).subarray(0, 16), data);
  };
  const objects: Buffer[] = [];
  const put = (num: number, body: string) => { objects[num] = latin1(body); };
  const stream = (num: number, dict: string, data: Buffer) => {
    const sealed = seal(num, data);
    objects[num] = Buffer.concat([latin1(`<< ${dict} /Length ${sealed.length} >>\nstream\n`), sealed, latin1('\nendstream')]);
  };
  put(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  stream(4, '/Type /XObject /Subtype /Image /Width 8 /Height 8 /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode', deflateSync(Buffer.alloc(64, 200)));
  put(5, '<< /Type /Font /Subtype /Type0 /BaseFont /Made /Encoding /GBK-EUC-H /DescendantFonts [6 0 R] >>');
  put(6, '<< /Type /Font /Subtype /CIDFontType0 /BaseFont /Made /CIDSystemInfo 7 0 R >>');
  put(7, key ? '<< /Registry () /Ordering () /Supplement 2 >>' : '<< /Registry (Adobe) /Ordering (GB1) /Supplement 2 >>');
  const kids: string[] = [];
  pages.forEach((page, i) => {
    const num = 8 + i * 2;
    kids.push(`${num} 0 R`);
    put(num, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${num + 1} 0 R /Resources << /Font << /F1 3 0 R /F2 5 0 R >> /XObject << /Im 4 0 R >> >> >>`);
    const draw = [
      page.picture ? 'q 500 0 0 700 40 80 cm /Im Do Q' : '',
      ...(page.lines ?? []).map(([x, y, text]) => `BT /F1 12 Tf ${x} ${y} Td (${text.replace(/([\\()])/g, '\\$1')}) Tj ET`),
      page.cjk ? 'BT /F2 12 Tf 50 100 Td <C4E3BAC3> Tj ET' : '',
    ].join('\n');
    stream(num + 1, '', latin1(draw));
  });
  const boxes: string[] = [];
  pages.forEach((page, i) => {
    if (!page.formText) return;
    const num = objects.length;
    put(num, `<< /Type /Annot /Subtype /Widget /FT /Tx /T (box${i}) /V (${page.formText}) /DA (/F1 12 Tf) /Rect [50 50 250 80] /P ${8 + i * 2} 0 R >>`);
    boxes.push(`${num} 0 R`);
    objects[8 + i * 2] = latin1(objects[8 + i * 2]!.toString('latin1').replace('/Contents', `/Annots [${num} 0 R] /Contents`));
  });
  put(1, `<< /Type /Catalog /Pages 2 0 R${boxes.length ? ` /AcroForm << /Fields [${boxes.join(' ')}] >>` : ''} >>`);
  put(2, `<< /Type /Pages /Count ${pages.length} /Kids [${kids.join(' ')}] >>`);

  const chunks: Buffer[] = [latin1('%PDF-1.5\n')];
  let at = chunks[0]!.length;
  const where: number[] = [];
  for (let n = 1; n < objects.length; n++) {
    where[n] = at;
    const chunk = Buffer.concat([latin1(`${n} 0 obj\n`), objects[n]!, latin1('\nendobj\n')]);
    chunks.push(chunk);
    at += chunk.length;
  }
  const rows = where.slice(1).map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('');
  chunks.push(latin1(
    `xref\n0 ${objects.length}\n0000000000 65535 f \n${rows}trailer\n<< /Size ${objects.length} /Root 1 0 R /ID [<${id.toString('hex')}> <${id.toString('hex')}>]`
    + `${encrypt ? ` /Encrypt ${encrypt}` : ''} >>\nstartxref\n${at}\n%%EOF\n`));
  return Buffer.concat(chunks);
}

/** A PDF printed by Chromium itself, like one saved from a web page. */
export async function printPdf(browser: Browser, html: string): Promise<Buffer> {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>body{font:14px/1.6 sans-serif} td{padding:2px 24px 2px 0} section{break-after:page}</style>${html}`);
  const pdf = await page.pdf({ format: 'A4', margin: { top: '20mm', left: '20mm', right: '20mm', bottom: '20mm' } });
  await context.close();
  return pdf;
}

export const asFile = (buffer: Buffer, name = 'statement.pdf') => ({ name, mimeType: 'application/pdf', buffer });
