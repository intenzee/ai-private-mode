/**
 * Builds the extension.
 *   node build.ts          shipped build, into dist/
 *   node build.ts --test   test build with open shadow roots, into .test-build/dist/. Never ship it.
 */
import { cp, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { build } from 'esbuild';

const here = import.meta.dirname;

export async function buildExtension({ test = false } = {}): Promise<string> {
  const out = test ? join(here, '.test-build', 'dist') : join(here, 'dist');
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  await build({
    entryPoints: { content: join(here, 'src/content.ts'), popup: join(here, 'src/popup.ts') },
    outdir: out,
    bundle: true,
    format: 'iife',
    target: 'chrome120',
    // Keep the code readable for anyone who wants to check it, but drop test-only branches.
    minifySyntax: true,
    charset: 'utf8',
    legalComments: 'none',
    define: { __PM_TEST__: String(test) },
  });
  await Promise.all([
    cp(join(here, 'src/manifest.json'), join(out, 'manifest.json')),
    cp(join(here, 'src/popup.html'), join(out, 'popup.html')),
    cp(join(here, 'src/popup.css'), join(out, 'popup.css')),
    cp(join(here, 'icons'), join(out, 'icons'), { recursive: true, filter: (f) => !f.endsWith('.svg') }),
  ]);
  return out;
}

if (import.meta.main) {
  const out = await buildExtension({ test: process.argv.includes('--test') });
  process.stdout.write(`Built ${out}\n`);
}
