# @pm/core

Finds private details in text, swaps them for placeholders such as `[AADHAAR-1]`, and puts them back. It runs on the device, has no dependencies, and never sends, logs or stores text.

```ts
const engine = createEngine({ detectors: coreDetectors() }); // optional: timeoutMs per detector, 5000 by default
const vault = createVault();                                 // one per conversation, in memory only
const found = await engine.analyze(text);
if (!found.ok) { /* warn the user: this text is not protected */ }
const safe = vault.protect(text, [...found.detections, ...manualDetections(text, 'text to hide')]);
const reply = vault.restore(aiReply);                        // reply.unknown lists look-alikes we never made
```

## What it finds

| Type | Rule |
| --- | --- |
| AADHAAR | 12 digits that pass the check. Fails the check, or has 10, 11 or 13 digits: only beside "Aadhaar/आधार". Also `XXXX XXXX 1234` and labelled 16-digit virtual IDs. |
| CARD | 13 to 19 digits with a known prefix that pass the check, or any near "card". Also expiry dates next to a card, and masked cards. |
| PAN, IFSC | By pattern. A PAN with one character wrong counts only beside "PAN". Obvious patterns such as `ABCDE1234F` are skipped when the sentence says format, example or sample. Lower case is fine, spaces only when labelled. An IFSC from a bank not on the list needs a label. |
| EMAIL, UPI | A UPI ID has a known handle, such as `@ybl`, or a UPI label. |
| PHONE | Indian mobiles in common groupings, `+` numbers, and landlines when labelled or written as 0, a known city code and a grouped number (unsure). |
| ACCOUNT | 9 to 18 digits near "account", "a/c", "khata" or "खाता", or beside an IFSC code. |
| PASSWORD | Passwords, PINs and **CVVs**, only with context. In a list whose heading says passwords, the other lines count too. |
| OTP | One-time codes, only with context. The cue may be one sentence away if someone "told" or "sent" the number. |

- Words nearby decide. "Order no 9876543210" is left alone; "mobile 9876543210" is hidden.
- Matching ignores zero-width characters, odd spaces, long dashes and digit script. Offsets always refer to the original text.
- Later copies of a value already found (4 characters or more) are hidden too.

## Overlaps

Score is confidence plus up to 0.4 for length, so a fairly sure address keeps the phone number inside it. Anything a losing detection covered stays hidden as its own piece.

## Placeholders

- Same type and same value give the same placeholder. Spacing, `+91`, digit script and case do not matter, except that passwords must match exactly.
- **Restoring gives the form written first.** If `+91 98765 43210` came first, a later `9876543210` comes back as `+91 98765 43210`.
- A number the user already typed, such as a literal `[PAN-1]`, is never used for a real value. `snapshot()` carries these in an extra `reserved` field, so keep the whole object.
- Restore accepts changed case, spaces, dashes, brackets, Markdown escapes, full-width and Hindi forms. Without brackets it accepts only `PAN-1` or `PAN_1` standing alone; lower case only for Aadhaar, PAN, UPI, IFSC and OTP. Round brackets are kept as punctuation.

## Known limits

- It can miss things. Do not promise complete protection.
- Not found: unlabelled passwords, multi-word passwords without quotes, account numbers with letters or under 9 digits, unlabelled landlines from smaller towns, passport, voter and licence numbers, text inside images.
- An unlabelled 10-digit number starting with 6 to 9 is taken for a phone number. A random 12-digit number has a 1 in 10 chance of passing the Aadhaar check.
- "My password is" followed by an ordinary word is a guess: a list of common words ("wrong", "expired", "गलत") is skipped.
- If a literal `[PAN-1]` is typed after `[PAN-1]` already stands for a real value, it is treated as ours.
- The timeout cannot stop a detector that blocks the thread.

Tests: `npx vitest run packages/core`
