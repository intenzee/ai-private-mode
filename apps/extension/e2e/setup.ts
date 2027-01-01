import { buildExtension } from '../build.ts';

/** Fresh builds for every run: the shipped one, and the one with open shadow roots. */
export default async function setup(): Promise<void> {
  await Promise.all([buildExtension(), buildExtension({ test: true })]);
}
