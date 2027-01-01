import { normalize } from './normalize.ts';
import { placeholderSpans, resolveOverlaps } from './overlaps.ts';
import { findPlaceholders } from './placeholders.ts';
import { PII_TYPES, type Detection, type PiiType, type ProtectResult, type RestoreResult, type Segment, type Vault, type VaultEntry, type VaultSnapshot } from './types.ts';

/** Two values with the same key are the same private detail. */
function keyOf(type: PiiType, value: string): string {
  const v = normalize(value).text.trim();
  const tight = v.replace(/[\s.()-]/g, '');
  switch (type) {
    case 'PASSWORD':
      // Case, spaces and symbols all matter. Only a PIN written in other digits is the same PIN.
      return /^\d+$/.test(v) ? v : value;
    case 'OTP':
      return tight;
    case 'PHONE': {
      const digits = tight.replace(/\D/g, '').replace(/^0+/, '');
      const local = digits.length >= 12 && digits.startsWith('91') ? digits.slice(2).replace(/^0+/, '') : digits;
      return local.length === 10 || !tight.startsWith('+') ? local || tight : `+${digits}`;
    }
    case 'AADHAAR': case 'CARD': case 'ACCOUNT':
      return tight.toLowerCase().replace(/[*•●]/g, 'x');
    case 'PAN':
      return tight.toUpperCase();
    case 'IFSC':
      return tight.toUpperCase().replace(/^([A-Z]{4})O/, '$10');
    case 'EMAIL': case 'UPI':
      return v.replace(/\s/g, '').toLowerCase();
    default:
      return v.replace(/\s+/g, ' ').toLowerCase();
  }
}

export function createVault(snapshot?: VaultSnapshot): Vault {
  /** By type and key. Also holds the order in which values were first seen. */
  const byKey = new Map<string, VaultEntry>();
  const byPlaceholder = new Map<string, VaultEntry>();
  /** Placeholder-like text the user wrote, which is not ours. */
  const reserved = new Set<string>();
  const highest = new Map<PiiType, number>();
  const id = (type: PiiType, value: string) => `${type}\n${keyOf(type, value)}`;

  const add = (entry: VaultEntry): void => {
    if (!byKey.has(id(entry.type, entry.value))) byKey.set(id(entry.type, entry.value), entry);
    byPlaceholder.set(entry.placeholder, entry);
    const n = Number(/-(\d+)\]$/.exec(entry.placeholder)?.[1] ?? 0);
    highest.set(entry.type, Math.max(n, highest.get(entry.type) ?? 0));
  };

  if (snapshot) {
    if (snapshot.version !== 1 || !Array.isArray(snapshot.entries)
      || !snapshot.entries.every((e) => PII_TYPES.includes(e.type) && typeof e.value === 'string' && new RegExp(`^\\[${e.type}-[1-9]\\d*\\]$`).test(e.placeholder))) {
      throw new Error('This saved list of private details cannot be read.');
    }
    for (const e of snapshot.entries) add({ placeholder: e.placeholder, type: e.type, value: e.value });
    for (const r of snapshot.reserved ?? []) reserved.add(r);
  }

  const vault: Vault = {
    placeholderFor(type, value) {
      const known = byKey.get(id(type, value));
      if (known) return known.placeholder;
      let n = (highest.get(type) ?? 0) + 1;
      while (reserved.has(`[${type}-${n}]`)) n++;
      const entry: VaultEntry = { placeholder: `[${type}-${n}]`, type, value };
      add(entry);
      return entry.placeholder;
    },

    entries: () => [...byPlaceholder.values()].map((e) => ({ ...e })),

    protect(text, detections): ProtectResult {
      if (!detections.every((d) => Number.isInteger(d.start) && d.start >= 0 && d.start < d.end && text.slice(d.start, d.end) === d.value)) {
        throw new Error('These private details do not belong to this text.');
      }
      for (const m of findPlaceholders(text)) if (!byPlaceholder.has(m.placeholder)) reserved.add(m.placeholder);
      const ours = placeholderSpans(text, (p) => byPlaceholder.has(p));
      const pieces: (Detection | { start: number; end: number; ours: VaultEntry })[] = [
        ...resolveOverlaps(text, detections, ours),
        ...ours.map(([start, end]) => ({ start, end, ours: byPlaceholder.get(text.slice(start, end))! })),
      ].sort((a, b) => a.start - b.start);

      const segments: Segment[] = [];
      let at = 0;
      for (const p of pieces) {
        if (p.start > at) segments.push({ text: text.slice(at, p.start) });
        const type = 'ours' in p ? p.ours.type : p.type;
        const placeholder = 'ours' in p ? p.ours.placeholder : vault.placeholderFor(p.type, p.value);
        segments.push({ text: placeholder, placeholder, type });
        at = p.end;
      }
      if (at < text.length) segments.push({ text: text.slice(at) });
      return {
        text: segments.map((s) => s.text).join(''),
        segments,
        placeholders: [...new Set(segments.flatMap((s) => s.placeholder ?? []))],
      };
    },

    restore(text): RestoreResult {
      const segments: Segment[] = [];
      const restored = new Set<string>();
      const unknown = new Set<string>();
      let at = 0;
      // One pass over the original, so a restored value is never read again.
      for (const m of findPlaceholders(text)) {
        const entry = byPlaceholder.get(m.placeholder);
        if (!entry) {
          if (m.distinctive) unknown.add(text.slice(m.start, m.end));
          continue;
        }
        if (m.start > at) segments.push({ text: text.slice(at, m.start) });
        segments.push({ text: entry.value, placeholder: entry.placeholder, type: entry.type });
        restored.add(entry.placeholder);
        at = m.end;
      }
      if (at < text.length) segments.push({ text: text.slice(at) });
      return { text: segments.map((s) => s.text).join(''), segments, restored: [...restored], unknown: [...unknown] };
    },

    snapshot(): VaultSnapshot {
      const s: VaultSnapshot = { version: 1, entries: vault.entries() };
      if (reserved.size) s.reserved = [...reserved];
      return s;
    },

    clear() {
      byKey.clear();
      byPlaceholder.clear();
      reserved.clear();
      highest.clear();
    },
  };
  return vault;
}
