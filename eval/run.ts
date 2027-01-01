/**
 * Measures the real engine on hand-labelled, made-up messages.
 *
 *   npm run eval                                 both splits, and writes results/latest.*
 *   npm run eval -- --split dev                  one split, writes nothing
 *   npm run eval -- --split dev --show-misses    also lists misses and wrong flags (dev only)
 *   npm run eval -- --data my-file.jsonl         another file in the same format, writes nothing
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { createPrivateEngine } from '@pm/kit';
import type { Example } from './lib/format.ts';
import { toConsole, toMarkdown, type SplitReport } from './lib/report.ts';
import { score, type Scored } from './lib/score.ts';

export function parseJsonl(content: string): Example[] {
  return content.split('\n').filter((line) => line.trim()).map((line, i) => {
    const e = JSON.parse(line) as Example;
    e.labels ??= [];
    e.ignore ??= [];
    for (const l of e.labels) {
      if (e.text.slice(l.start, l.end) !== l.value) throw new Error(`line ${i + 1}: a label does not match its text`);
    }
    return e;
  });
}

async function main(): Promise<void> {
  const { values: args } = parseArgs({
    options: {
      data: { type: 'string' },
      split: { type: 'string' },
      'show-misses': { type: 'boolean', default: false },
    },
  });
  if (args.split && args.split !== 'dev' && args.split !== 'heldout') throw new Error('--split must be dev or heldout');
  if (args['show-misses'] && (args.data || args.split !== 'dev')) {
    throw new Error('--show-misses works with --split dev only, so nobody tunes on held-out messages');
  }

  const engine = createPrivateEngine();
  const own = (split: string): URL => new URL(`./data/${split}.jsonl`, import.meta.url);
  const inputs: [string, string | URL][] = args.data
    ? [[args.data, args.data]]
    : (args.split ? [args.split] : ['dev', 'heldout']).map((s) => [s, own(s)]);

  const reports: SplitReport[] = [];
  for (const [name, file] of inputs) {
    const examples = parseJsonl(readFileSync(file, 'utf8'));
    // Warm up, so the first messages do not carry the cost of compiling the code.
    for (const e of examples.slice(0, 50)) await engine.analyze(e.text);

    const results: Scored[] = [];
    const times: number[] = [];
    for (const example of examples) {
      const start = performance.now();
      const result = await engine.analyze(example.text);
      times.push(performance.now() - start);
      results.push({ example, detections: result.detections, failed: !result.ok });
    }
    times.sort((a, b) => a - b);
    const { score: s, misses, wrongFlags } = score(results);
    const report: SplitReport = {
      name, score: s,
      msPerMessage: {
        mean: times.reduce((a, b) => a + b, 0) / times.length,
        p95: times[Math.floor(times.length * 0.95)] ?? 0,
        max: times.at(-1) ?? 0,
      },
    };
    reports.push(report);
    console.log(toConsole(report));
    if (s.failed) process.exitCode = 1;

    if (args['show-misses']) {
      console.log('\nNot fully hidden:');
      for (const m of misses) console.log(`  ${m.id} ${m.type} ${m.outcome}: ${JSON.stringify(m.value)} got ${JSON.stringify(m.got)}`);
      console.log('\nWrong flags:');
      for (const w of wrongFlags) console.log(`  ${w.id} ${w.type} ${JSON.stringify(w.value)} (${w.source})`);
    }
  }

  if (!args.data && !args.split) {
    const generated = new Date().toISOString();
    mkdirSync(new URL('./results/', import.meta.url), { recursive: true });
    writeFileSync(new URL('./results/latest.json', import.meta.url), JSON.stringify({ generated, node: process.version, splits: reports }, null, 2) + '\n');
    writeFileSync(new URL('./results/latest.md', import.meta.url), toMarkdown(reports, generated));
    console.log('\nWrote eval/results/latest.json and latest.md');
  }
}

if (import.meta.main) await main();
