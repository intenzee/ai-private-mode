/// <reference types="vite/client" />

/** The pdf.js worker as text. Made by the plugin in vite.config.ts. */
declare module 'virtual:pdf-worker' {
  const source: string;
  export default source;
}
