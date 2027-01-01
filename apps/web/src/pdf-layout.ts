/** Turns the positioned pieces of text on a PDF page into lines in a sensible reading order. */

export interface PlacedText {
  str: string;
  /** Position on the page as it is displayed: y grows downwards. */
  x: number;
  y: number;
  width: number;
  size: number;
  /** Written sideways or at an angle, such as a margin note. */
  turned: boolean;
  /** The PDF reader says that a line ends here. */
  eol: boolean;
}

interface Run { text: string; x: number; end: number; y: number; size: number; turned: boolean }

const overlap = (a0: number, a1: number, b0: number, b1: number) => Math.min(a1, b1) - Math.max(a0, b0);

/** A wide gap becomes a tab, so that numbers in neighbouring table columns do not run together. */
function glue(left: string, right: string, gap: number, size: number): string {
  if (gap > size * 1.5) return left.trimEnd() + '\t' + right.trimStart();
  if (gap > size * 0.18 && !/\s$/.test(left) && !/^\s/.test(right)) return `${left} ${right}`;
  return left + right;
}

function toRuns(items: PlacedText[]): Run[] {
  const runs: Run[] = [];
  let cur: Run | null = null;
  for (const it of items) {
    if (it.str) {
      const size: number = it.size || cur?.size || 10;
      // pdf.js fills a wide gap with one long space. Leave it out, so that it counts as a gap.
      if (!it.str.trim() && it.width > size * 1.2) continue;
      const same: boolean = cur !== null && cur.turned === it.turned
        && (it.turned || (Math.abs(it.y - cur.y) <= Math.max(size, cur.size) * 0.45 && it.x >= cur.end - size * 0.6));
      if (cur && same) {
        cur.text = glue(cur.text, it.str, it.turned ? 0 : it.x - cur.end, size);
        cur.end = Math.max(cur.end, it.x + it.width);
        cur.size = Math.max(cur.size, size);
      } else {
        cur = { text: it.str, x: it.x, end: it.x + it.width, y: it.y, size, turned: it.turned };
        runs.push(cur);
      }
    }
    if (it.eol && it.turned) cur = null;
  }
  return runs.filter((r) => r.text.trim());
}

const median = (ns: number[]) => [...ns].sort((a, b) => a - b)[Math.floor(ns.length / 2)] ?? 0;
const sameRow = (a: Run, b: Run) => Math.abs(a.y - b.y) <= Math.max(a.size, b.size) * 0.45;

/**
 * Some PDFs draw a whole column of labels first and the values afterwards. Read in
 * that order, "Name:" ends up far from the name. Put such columns side by side,
 * but leave columns of ordinary sentences one after the other.
 */
function sideBySide(a: Run[], b: Run[]): boolean {
  if (a.some((r) => r.turned) || b.some((r) => r.turned)) return false;
  const edge = (rs: Run[]) => [Math.min(...rs.map((r) => r.x)), Math.max(...rs.map((r) => r.end))] as const;
  const [a0, a1] = edge(a);
  const [b0, b1] = edge(b);
  if (overlap(a0, a1, b0, b1) > 2) return false;
  const matched = b.filter((r) => a.some((q) => sameRow(q, r))).length;
  if (matched < b.length * 0.5) return false;
  const sentences = (rs: Run[]) => rs.length > 2 && median(rs.map((r) => r.text.length)) >= 25;
  return !(sentences(a) && sentences(b));
}

export function layoutPage(items: PlacedText[]): string {
  const blocks: Run[][] = [];
  let prev: Run | null = null;
  for (const run of toRuns(items)) {
    const up = prev && (run.y < prev.y - prev.size * 0.5 || (sameRow(prev, run) && run.x < prev.x));
    if (!prev || up || run.turned !== prev.turned) blocks.push([]);
    blocks.at(-1)!.push(run);
    prev = run;
  }
  const merged: Run[][] = [];
  for (const block of blocks) {
    const last = merged.at(-1);
    if (last && sideBySide(last, block)) last.push(...block);
    else merged.push([...block]);
  }

  const parts = merged.map((block) => {
    if (block[0]!.turned) return block.map((r) => r.text.trim()).join('\n');
    const rows: Run[][] = [];
    for (const run of [...block].sort((a, b) => a.y - b.y)) {
      const row = rows.at(-1);
      if (row && sameRow(row[0]!, run)) row.push(run);
      else rows.push([run]);
    }
    // An empty line means a gap clearly larger than this block's usual distance between lines.
    const usual = median(rows.slice(1).map((row, i) => row[0]!.y - rows[i]![0]!.y));
    let out = '';
    let last: Run | null = null;
    for (const row of rows) {
      row.sort((a, b) => a.x - b.x);
      const line = row.slice(1).reduce((acc, r) => ({
        ...acc, text: glue(acc.text, r.text, Math.max(r.x - acc.end, r.size * 0.3), r.size), end: r.end, size: Math.max(acc.size, r.size),
      }), row[0]!);
      if (last) {
        const gap = line.y - last.y;
        const large = gap > Math.max(line.size, last.size) * 1.95 && (rows.length < 4 || gap > usual * 1.3);
        out += large ? '\n\n' : '\n';
      }
      out += line.text.trim();
      last = line;
    }
    return out;
  });
  return parts.join('\n');
}
