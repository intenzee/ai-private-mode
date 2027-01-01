/**
 * Stands in for @pm/kit in a second, test-only build, so that a failed check can be
 * tried in the real page without putting any test switch in the product.
 */
import { createEngine, type Detector } from '@pm/core';
import { createPrivateEngine as real } from '../../../../packages/kit/src/index.ts';

export * from '../../../../packages/kit/src/index.ts';

const broken: Detector = {
  id: 'test:broken',
  detect: (text) => {
    if (text.includes('BREAK-ONE-CHECK')) throw new Error('made to fail');
    return [];
  },
};

export function createPrivateEngine() {
  const engine = real();
  const partly = createEngine({ detectors: [broken] });
  return {
    async analyze(text: string) {
      if (text.includes('BREAK-EVERYTHING')) throw new Error('made to fail');
      const result = await engine.analyze(text);
      const extra = await partly.analyze(text);
      return extra.ok ? result : { ...extra, detections: result.detections };
    },
  };
}
