import { placeholderSpans, resolveOverlaps } from './overlaps.ts';
import { repeatedValues } from './repeats.ts';
import { PII_TYPES, type Detection, type Detector, type Engine, type EngineOptions } from './types.ts';

const DEFAULT_TIMEOUT_MS = 5000;
const TYPES = new Set<string>(PII_TYPES);
/** Fixed wording: an error from a detector could contain the user's text. */
const FAILED_MESSAGE = 'Some checks did not run, so private details may be missed.';

function isValid(d: Detection, text: string): boolean {
  return typeof d === 'object' && d !== null && TYPES.has(d.type)
    && Number.isInteger(d.start) && Number.isInteger(d.end) && d.start >= 0 && d.start < d.end && d.end <= text.length
    && d.value === text.slice(d.start, d.end)
    && typeof d.confidence === 'number' && d.confidence >= 0 && d.confidence <= 1 && typeof d.source === 'string';
}

/** The detector's findings, or null if it threw, hung or returned something malformed. */
async function run(detector: Detector, text: string, timeoutMs: number): Promise<Detection[] | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    let found = detector.detect(text);
    if (!Array.isArray(found)) {
      const late = new Promise<null>((resolve) => { timer = setTimeout(() => resolve(null), timeoutMs); });
      const settled = await Promise.race([found, late]);
      if (!Array.isArray(settled)) return null;
      found = settled;
    }
    return found.every((d) => isValid(d, text)) ? [...found] : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** `timeoutMs` is per detector. It cannot interrupt a detector that blocks the thread. */
export function createEngine({ detectors, timeoutMs = DEFAULT_TIMEOUT_MS }: EngineOptions & { timeoutMs?: number }): Engine {
  return {
    async analyze(text) {
      const results = await Promise.all(detectors.map((d) => run(d, text, timeoutMs)));
      const failed = [...new Set(detectors.filter((_, i) => results[i] === null).map((d) => d.id))];
      const found = results.flatMap((r) => r ?? []);
      const all = [...found, ...repeatedValues(text, found)];
      const detections = resolveOverlaps(text, all, placeholderSpans(text));
      return failed.length ? { ok: false, detections, failed, message: FAILED_MESSAGE } : { ok: true, detections };
    },
  };
}
