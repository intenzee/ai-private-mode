import type { PiiType } from '../../packages/core/src/types.ts';

export type Split = 'dev' | 'heldout';
export type Lang = 'en' | 'hi-en' | 'hi';

export interface Span { start: number; end: number }

/** One private detail marked by hand. `text.slice(start, end) === value`, always. */
export interface Label extends Span {
  type: PiiType;
  value: string;
  /** The writer mistyped it on purpose: still private, but it fails the format's own check. */
  invalid?: true;
}

/** One line of a .jsonl test file. A message with no labels is harmless. */
export interface Example {
  id: string;
  split: string;
  lang: Lang;
  kind: string;
  text: string;
  labels: Label[];
  /** Neither a miss nor a wrong flag, whatever the detectors do here. */
  ignore: Span[];
}
