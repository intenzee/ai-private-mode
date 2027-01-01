import { PII_TYPES } from '../../packages/core/src/types.ts';
import type { Rate, Score, TypeScore } from './score.ts';

const pct = (n: number): string => `${(n * 100).toFixed(n === 1 || n === 0 ? 0 : 1)}%`;
export const rate = (r: Rate): string =>
  r.value === null ? '-' : `${pct(r.value)} (${Math.floor(r.low * 100)}-${Math.ceil(r.high * 100)})`;

const HEADER = ['type', 'labelled', 'hidden', 'partly', 'missed', 'right type', 'recall (95%)', 'wrong flags', 'precision (95%)'];

const row = (name: string, t: TypeScore): string[] => [
  name, String(t.labelled), String(t.hidden), String(t.partly), String(t.missed), String(t.rightType),
  rate(t.recall), String(t.wrongFlags), rate(t.precision),
];

const rows = (s: Score): string[][] => [
  ...PII_TYPES.flatMap((type) => (s.types[type] ? [row(type, s.types[type])] : [])),
  row('ALL', s.all),
];

function summary(s: Score): string[] {
  const langs = Object.entries(s.languages).map(([k, v]) => `${k} ${rate(v)}`).join(', ');
  return [
    `Messages with private details where everything was hidden: ${s.fullyProtected.hits} of ${s.fullyProtected.total}, ${rate(s.fullyProtected)}`,
    `Harmless messages with any wrong flag: ${s.harmlessFlagged.hits} of ${s.harmlessFlagged.total}, ${rate(s.harmlessFlagged)}`,
    `Recall by language: ${langs || '-'}`,
    `Other text hidden by mistake: ${s.extraHidden.value === null ? '-' : pct(s.extraHidden.value)} of characters outside private details`,
    ...(s.failed ? [`WARNING: analysis failed on ${s.failed} messages`] : []),
  ];
}

export interface SplitReport { name: string; score: Score; msPerMessage: { mean: number; p95: number; max: number } }

const timing = (r: SplitReport): string =>
  `Time per message: mean ${r.msPerMessage.mean.toFixed(2)} ms, 95th percentile ${r.msPerMessage.p95.toFixed(2)} ms, slowest ${r.msPerMessage.max.toFixed(2)} ms`;

export function toConsole(r: SplitReport): string {
  const table = [HEADER, ...rows(r.score)];
  const widths = HEADER.map((_, c) => Math.max(...table.map((line) => line[c]!.length)));
  const lines = table.map((line) => line.map((cell, c) => (c ? cell.padStart(widths[c]!) : cell.padEnd(widths[c]!))).join('  '));
  return [`\n== ${r.name}: ${r.score.messages} messages ==`, ...lines, ...summary(r.score), timing(r)].join('\n');
}

export function toMarkdown(reports: SplitReport[], generated: string): string {
  return [
    '# Accuracy results', '',
    `Generated ${generated} by \`npm run eval\`. Made-up messages only. How to read this is in \`eval/README.md\`.`, '',
    '- **Hidden**: every non-space character of the private detail was covered. This is what recall measures.',
    '- **Wrong flags**: detections that touch no private detail.',
    '- Brackets show a 95% interval. With about 20 examples of a type, the real rate could be well away from the printed one.', '',
    ...reports.flatMap((r) => [
      `## ${r.name} (${r.score.messages} messages)`, '',
      `| ${HEADER.join(' | ')} |`, `|${HEADER.map((_, i) => (i ? '---:' : '---')).join('|')}|`,
      ...rows(r.score).map((line) => `| ${line.join(' | ')} |`), '',
      ...[...summary(r.score), timing(r)].map((line) => `- ${line}`), '',
    ]),
  ].join('\n');
}
