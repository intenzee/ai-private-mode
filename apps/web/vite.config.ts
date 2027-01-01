import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { transform } from 'esbuild';
import { defineConfig, type Plugin } from 'vite';

/**
 * connect-src 'none' means that the browser itself blocks anything that tries to send text out.
 * The PDF worker starts from a blob: address, so it inherits this policy.
 */
export const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  'img-src data:',
  'worker-src blob:',
  "connect-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
].join('; ');

/** Only in the build: the dev server needs a connection to reload the page. */
const policy = (): Plugin => ({
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: (html) => html.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${CSP}">`),
  },
});

/**
 * Gives the page the pdf.js worker as a string, with one addition. PDFs saved from Chrome and
 * Android keep the real letters of joined Hindi text in a field named ActualText, which pdf.js
 * does not pass on. Without it "रवि" arrives as "रव", and a private name could be missed.
 */
const pdfWorker = (): Plugin => {
  const id = 'virtual:pdf-worker';
  return {
    name: 'pdf-worker',
    resolveId: (source) => (source === id ? `\0${id}` : undefined),
    async load(asked) {
      if (asked !== `\0${id}`) return;
      const file = createRequire(import.meta.url).resolve('pdfjs-dist/legacy/build/pdf.worker.mjs');
      const spot = 'type: "beginMarkedContentProps",';
      const parts = readFileSync(file, 'utf8').split(spot);
      if (parts.length !== 2) this.error('pdf.js has changed. Check the ActualText addition in vite.config.ts.');
      const added = ' actualText: args[1] instanceof Dict && typeof args[1].get("ActualText") === "string" ? stringToPDFString(args[1].get("ActualText")) : null,';
      const { code } = await transform(parts.join(spot + added), { minify: true, format: 'esm', target: ['chrome107', 'safari16', 'firefox104'] });
      return `export default ${JSON.stringify(code)};`;
    },
  };
};

export default defineConfig({
  root: import.meta.dirname,
  base: './',
  plugins: [policy(), pdfWorker()],
  build: {
    target: ['chrome107', 'safari16', 'firefox104'],
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: { input: ['index.html', 'privacy.html'].map((f) => join(import.meta.dirname, f)) },
    // No helper code that could load things by itself.
    modulePreload: false,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2500,
  },
  // A strict default for the local servers. A real host should send the same header.
  preview: { headers: { 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' } },
});
