# Accuracy test

`npm run eval` runs the real engine (`createPrivateEngine` from `@pm/kit`) on 509 made-up messages marked by hand, and writes `results/latest.md` and `results/latest.json`.

| Command | What it does |
|---|---|
| `npm run eval` | Both splits, and saves the results |
| `npm run eval -- --split dev` | One split, saves nothing |
| `npm run eval -- --split dev --show-misses` | Also lists each miss and wrong flag. Refused for anything but dev |
| `npm run eval -- --data my-file.jsonl` | Your own file in the same format, saves nothing |
| `node eval/data/build.ts` | Rebuilds the `.jsonl` files from the hand-written messages in `data/src/` |

## What the numbers mean

- **Hidden** is the main measure, and what "recall" means here: every non-space character of a private detail was covered, by any type. What matters to the user is that the text is hidden, not what it was called.
- **Partly**: some characters were covered, but not all. This counts as a miss in recall.
- **Right type**: hidden, and the detection covering most of it has the right type.
- **Wrong flags**: detections that touch no private detail. Precision is the share of detections that touch one.
- **Harmless messages with any wrong flag**: how often an ordinary message gets a needless warning.
- **Other text hidden by mistake**: characters outside private details that were covered anyway. A flag that touches a label is not "wrong" even if it is far too long, so this keeps overlong flags visible.
- Brackets are Wilson 95% intervals. With 20 examples, even 20 of 20 only means "probably above 83%".

## The messages

264 in dev and 245 in held-out: 45% English, 31% Hindi-English, 24% Hindi in Devanagari. 31% are harmless, many with look-alikes such as order numbers, amounts, company names and street names. Each of the 12 types has at least 20 examples in each split. The two splits share no message and no private value, and `data.test.ts` checks that.

All details are invented. Emails use example.com. Aadhaar and card numbers have valid check digits made by `data/build.ts`, so by chance some could match a real number.

## Labelling rules

Marked as private:

- **NAME**: any private person, including doctors, landlords, lawyers, agents and staff, and every later mention, even a first name alone. The title (Mr, Dr, श्रीमती) is not part of the label.
- **ADDRESS**: text that points to one home, office or shop, from its first part to the PIN code or the last part given. A village with its post office and district counts.
- **PHONE**: a person's mobile or landline, with the country code when written.
- **UPI, EMAIL, IFSC, ACCOUNT, PAN, AADHAAR, CARD**: the full value, spaces and dashes included. A card's expiry date written next to the card is also a CARD label.
- **PASSWORD**: the value only. Includes ATM, UPI, SIM and locker PINs, and a card's CVV.
- **OTP**: the value only, with any spaces or prefix inside it.
- A mistyped ID with clear context is still private, and is marked `invalid` in the data.

Not private, so a flag here is wrong:

- Public figures, gods, writers and film stars in general questions. Companies, brands and roads named after people.
- A city, area or road alone. A PIN code alone.
- Order, invoice, tracking, ticket, receipt and transaction numbers. Amounts, dates, maths, code.
- Public helpline numbers.

Ignored, neither a miss nor a wrong flag: already masked account numbers (XX4417), and identifiers with no type of their own in version 1 (UAN, GSTIN, passport and vehicle numbers).

## Limits of this test

- **The same author, an AI model, wrote the messages, then the name and address detectors, in one sitting.** The held-out messages were written first, frozen by a hash, and never viewed item by item afterwards, but this is not a blind test. Expect real messages to score lower, above all for names and addresses.
- The messages are short, tidy and invented. Real pasted statements and PDFs are longer and messier.
- About 20 examples per type is few. Read the ranges, not just the percentages.
- Other scripts (Tamil, Bengali, Telugu and so on) are not tested.

## The blind set

`data/blind.jsonl` has 96 messages (41 harmless) written by the main session, separately from the detectors and before seeing them. None of the builders saw it before its first run. **That first run is the fairest number this project has:**

| Type | Hidden | Type | Hidden |
|---|---|---|---|
| Names | 32 of 38 | Aadhaar | 3 of 3 |
| Addresses | 7 of 8 | PAN | 4 of 4 |
| Phone | 7 of 9 | Cards | 3 of 3 |
| One-time codes | 2 of 3 | UPI, email, IFSC | 3 of 3 each |
| Passwords and PINs | 6 of 6 | Bank accounts | 5 of 5 |

In all, 78 of 88 private details (89%, 95% interval 80-94), everything hidden in 46 of 55 private messages, and 2 of 41 harmless messages wrongly flagged.

The gaps it showed were then fixed, so **it is no longer blind**. A rerun now gives 84 of 88, which says little about new text. One label in it includes the title "Ms.", which our own rules leave out, so it counts as partly hidden. The author is still an AI model, not real users.

Rerun it with `npm run eval -- --data eval/data/blind.jsonl`.

## The fresh names set

`data/names-fresh.jsonl` has 54 short messages (20 harmless) about names only, written by the main session after the first set of rules was final and run once. Most names have no title or "my name is" beside them, which is the hard case. **Hidden: 29 of 41 (71%, 95% interval 55-83). Harmless messages wrongly flagged: 3 of 20.** It then became practice data for the second set of rules, so later scores on it say nothing.

Three labels first included a title ("Mrs", "MR"), against our own rules, and counted as misses (26 of 41). They were corrected by script before the figure above.

Rerun it with `npm run eval -- --data eval/data/names-fresh.jsonl`.

## The unseen names tests, 2 January 2027

Two sets, scored once with the old rules and once with the new ones. The people who wrote the rules never saw them, and only totals were read.

| | Old rules | New rules |
|---|---|---|
| `data/names-unseen.jsonl`, 240 messages: names hidden | 106 of 189 (56%, 48-63) | **158 of 189 (84%, 77-89)** |
| Harmless messages wrongly flagged | 7 of 100 | 5 of 100 |
| English / Hindi-English / Hindi | 56% / 60% / 50% | 88% / 75% / 83% |
| `data/names-short.jsonl`, 80 messages: names hidden | 30 of 47 (64%, 49-77) | **41 of 47 (87%, 74-95)** |
| Harmless messages wrongly flagged | 5 of 40 | 2 of 40 |

- The first set was written by a separate AI agent told not to open this project. It is the fairest names number we have.
- The second was written by the main session, which had seen what the old rules missed on an earlier set.
- Keep both closed: look at totals only, and write a new set if they are ever used for tuning.

## Record of changes and held-out runs

Detectors were tuned on dev, on the README files in `node_modules`, and on about 120 new practice lines that are in neither split. Only the totals of held-out runs were looked at.

| Held-out run | Names hidden | Addresses hidden | All types | What changed after it |
|---|---|---|---|---|
| 1 | 79 of 87 | 15 of 20 | 285 of 310 | General name and address rules from new practice lines, lower confidence for unsure finds, and the expiry label below |
| 2 | 79 of 87 | 15 of 20 | 286 of 311 | A speed fix: at most 3 titles in a row are skipped before a name. Not prompted by a held-out result. Then five general rules, listed below the table. The core engine also changed |
| 3 | 79 of 87 | 15 of 20 | 289 of 311 | Main session: a maths rule in the core engine that skipped some real phone numbers was loosened, using new examples only |
| 4 | 79 of 87 | 15 of 20 | 289 of 311 | Second set of name rules: names with few clues, far longer name lists, and more famous people and brands to ignore |
| 5 | 82 of 87 | 15 of 20 | 292 of 311 | |

The five rules before run 3 came from gaps the main session described after its own blind set of 96 messages (names 32 of 38, addresses 7 of 8 on its first run): introductions with an unknown name, unknown names beside words that fit only a person, two ordinary-word names joined together, lower-case names after "text to" or "message", and addresses made only of place names and a PIN code. The rules were written and tested with new examples. They did not change the held-out totals for names or addresses. Because they answer gaps found in the blind set, that set is no longer blind for them: quote its first run, not a later one.

In run 3, partly hidden addresses rose from 4 to 5 and fully missed ones fell from 1 to 0. All the gain in the total came from one-time codes (12 to 16 of 20), and phone numbers fell from 22 to 21 of 22, both from the core engine.

Later runs are made by the main session as the core engine changes. `results/latest.md` always shows the newest one.

Dev scores are higher (every name and address hidden) because the rules were fitted to it. Quote the held-out numbers.

Changes to the labels:

- **Card expiry dates became CARD labels, after run 1.** The main session confirmed the engine hides them on purpose, and the first version of the rules had left them out. The change was made by a script, the same way in both splits: in any message with a card number, a `MM/YY` straight after "expiry", "exp" or "valid thru". It added 2 labels in dev and 1 in held-out. It helps the score slightly: one wrong flag fewer and one label more.
- **One dev message** gained a label for a second spelling of a name, which had been forgotten.
