/**
 * Shared contract for every part of the project.
 * Changing this file affects the engine, names, extension, website and eval.
 */

export const PII_TYPES = [
  'AADHAAR', 'PAN', 'PHONE', 'CARD', 'UPI', 'EMAIL', 'IFSC', 'ACCOUNT',
  'PASSWORD', 'OTP', 'NAME', 'ADDRESS',
  /** Text the user chose to hide by hand. */
  'CUSTOM',
] as const;
export type PiiType = (typeof PII_TYPES)[number];

/** Plain-language labels for the user interface. */
export const PII_LABELS: Record<PiiType, string> = {
  AADHAAR: 'Aadhaar number',
  PAN: 'PAN',
  PHONE: 'Phone number',
  CARD: 'Card number',
  UPI: 'UPI ID',
  EMAIL: 'Email',
  IFSC: 'IFSC code',
  ACCOUNT: 'Bank account number',
  PASSWORD: 'Password or PIN',
  OTP: 'One-time code',
  NAME: 'Name',
  ADDRESS: 'Address',
  CUSTOM: 'Hidden by you',
};

/** One private detail found in a text. `text.slice(start, end) === value`, always. */
export interface Detection {
  type: PiiType;
  start: number;
  end: number;
  value: string;
  /** 0 to 1. Used to settle overlaps, and to let the interface mark unsure items. */
  confidence: number;
  /** Which detector found it, for example 'core:aadhaar' or 'names:honorific'. */
  source: string;
}

/** A detector may be sync or async, so a model can be added later. It must throw on failure, never return a partial result as if complete. */
export interface Detector {
  id: string;
  detect(text: string): Detection[] | Promise<Detection[]>;
}

/**
 * Callers MUST handle `ok: false` by warning the user. Text that failed analysis
 * is not protected and must never be presented or sent as if it were.
 * `detections` holds what the healthy detectors found; `failed` names the others.
 */
export type AnalyzeResult =
  | { ok: true; detections: Detection[] }
  | { ok: false; detections: Detection[]; failed: string[]; message: string };

export interface Engine {
  /** Sorted by start, never overlapping. */
  analyze(text: string): Promise<AnalyzeResult>;
}

export interface EngineOptions {
  detectors: Detector[];
}

/** A piece of protected or restored text, so interfaces can highlight without re-parsing. */
export interface Segment {
  text: string;
  /** Set when this piece is a placeholder (protect) or a restored value (restore). */
  placeholder?: string;
  type?: PiiType;
}

export interface ProtectResult {
  text: string;
  segments: Segment[];
  /** Distinct placeholders used in this text, in order of appearance. */
  placeholders: string[];
}

export interface RestoreResult {
  text: string;
  segments: Segment[];
  /** Distinct placeholders put back. */
  restored: string[];
  /** Text that looks like one of our placeholders but is not in this vault. Show these to the user. */
  unknown: string[];
}

export interface VaultEntry {
  placeholder: string;
  type: PiiType;
  /** The value as first written by the user. This is what restore puts back. */
  value: string;
}

/** Contains real private values. Keep in memory only; never write to disk or sync. */
export interface VaultSnapshot {
  version: 1;
  entries: VaultEntry[];
  /** Placeholder-looking text the user typed themselves, whose numbers must not be given out. */
  reserved?: string[];
}

/** One conversation's placeholder map. */
export interface Vault {
  /** Same type and same normalised value always give the same placeholder, such as [AADHAAR-1]. */
  placeholderFor(type: PiiType, value: string): string;
  entries(): VaultEntry[];
  /** Replaces the given detections (which must come from this exact text) with placeholders. */
  protect(text: string, detections: Detection[]): ProtectResult;
  /** Puts real values back. Tolerates small changes an AI makes, such as case or spacing. */
  restore(text: string): RestoreResult;
  snapshot(): VaultSnapshot;
  clear(): void;
}
