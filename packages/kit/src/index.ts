/** The one entry point the website, the extension and the accuracy script all use. */
import { coreDetectors, createEngine, type Engine } from '@pm/core';
import { nameDetectors } from '@pm/names';

export * from '@pm/core';

export function createPrivateEngine(): Engine {
  return createEngine({ detectors: [...coreDetectors(), ...nameDetectors()] });
}
