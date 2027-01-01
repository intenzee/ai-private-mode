import { join } from 'node:path';
import { mergeConfig } from 'vite';
import production from '../../vite.config.ts';

/** The production build, except that the engine can be made to fail. Never deployed. */
export default mergeConfig(production, {
  resolve: { alias: [{ find: /^@pm\/kit$/, replacement: join(import.meta.dirname, 'kit.ts') }] },
  build: { outDir: join(import.meta.dirname, '../../test-results-build/dist') },
});
