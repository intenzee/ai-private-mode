# Names and addresses

`nameDetectors()` returns two detectors that run on the device, with no model and no download.

- `names:person`: word lists (Latin and Devanagari) plus cues such as "my name is", "मेरा नाम", "Dr", "S/o", "Dear", "Regards", "Name:", "X ji", a "Name" column in a table, and later mentions of a name already found. Public figures, gods, firms and roads are left alone unless a cue points at a private person.
  - **Lone names** ("told neha to", "Prakash owes me", "Arshdeep and I", "X ka birthday", "X ne mujhe") are found from the words next to them. Each word has a strength: clear names need little support, names that are also words (Asha, Kiran, Prem, दीपक) need a person-like phrase or a second name. Most of these finds stay under 0.75.
  - **Two words**: one clear name hides both parts. A name joined by and, aur or और lends support to the other one, in both directions.
  - **Endings** that only names have (-preet, -vinder, -bhai, -kumar) count as names without being listed. A Hindi word that is not listed is also checked by its Latin spelling, with more support needed.
  - **Famous first names** (Kabir, Arjun, Lakshman) are left alone when the text is about poetry, history, an epic, sport or film, or names another famous person and has no "I" or "my".
- `names:address`: reads the pieces between commas and line breaks, and joins them when together they point at one place. A city, a road or a PIN code alone is not an address.

Confidence below 0.75 means "please check".

**Accuracy** (see `eval/README.md`): on a separate unseen test made mostly of names with few clues, 158 of 189 names (84%) were hidden and 5 of 100 harmless messages were wrongly flagged. On held-out messages (run 5), 82 of 87 names and 15 of 20 addresses were fully hidden. The other 5 addresses were partly hidden. Real text will probably do worse.

**Size**: about 122 KB minified and gzipped, mostly word lists. **Speed**: about 0.6 ms per 1,000 characters for both on the build Mac. Time grows in step with length, and a test checks that on hostile text.

## Known weak spots

- A name that is not in the lists and has no cue or person-like words near it. This is the largest gap.
- A lone name that is also an ordinary word, and a lone family name at the start of a sentence.
- A lone first name in a text about sport, films or poetry, when nothing says it is a private person.
- An address with no number, no PIN code and no village words, one with a PIN code but all in lower case and no number, or one broken up by other text.
- Someone who shares a public figure's full name, when nothing nearby marks them as private.
- Tamil, Bengali, Telugu, Gurmukhi and other scripts: no support.

## What an on-device model could add

A model reads context, so it could catch unlisted names and oddly written addresses. One candidate has since been tried, see the trial at the end. The rest of this section is from memory: confirm each licence, size and language list at the official source first.

| Candidate | Why | Licence to confirm | Rough size |
|---|---|---|---|
| IndicNER (AI4Bharat) | Trained for names in Indian languages | Believed to be MIT | Hundreds of MB as published, less when quantised |
| GLiNER multilingual, small or medium | Takes your own labels, such as "person" and "home address" | Differs by version. Some are non-commercial | About 150 to 400 MB quantised |
| A multilingual MiniLM or DistilBERT tuned for names | Smallest of these, runs in a browser | Depends on the base model and its training data | About 30 to 140 MB quantised |
| OpenAI Privacy Filter | Made for private details | Apache 2.0 on its Hugging Face page | 809 MB or more in browser formats |

Hindi-English in Latin letters is the main doubt for all of them, so run the held-out test before choosing one.

**How it would plug in**: as another `Detector` whose `detect` is async, for example `{ id: 'names:model', detect: async (text) => ... }`, added in `packages/kit`. The engine already accepts async detectors and settles overlaps by confidence. It would need to:

- run in a Web Worker, so the page stays responsive
- split long text into overlapping parts and turn token positions back into exact text offsets
- throw if the model is missing or fails, so the user is warned
- load only after the user agrees, with the size shown. Downloading a model is a network request, so the no-network rule needs a decision first
- keep these rules running beside it, since they cost almost nothing

## Model trial, 1 January 2027: not added

Tried `Xenova/bert-base-multilingual-cased-ner-hrl`, 8-bit version, 178 MB, with transformers.js 4.4.0. The original model (`Davlan/bert-base-multilingual-cased-ner-hrl`) is under AFL-3.0. It was trained on news in 10 languages, and Hindi is not one of them. It ran as one more async detector, with no change to the engine. The cut-off (0.8) was chosen on dev, then each other set was run once with it.

| | Rules at that time | Model instead of name rules | Rules and model |
|---|---|---|---|
| Names hidden, held-out | 79 of 87 | 57 of 87 | 85 of 87 |
| Names hidden, fresh names set | 29 of 41 | 29 of 41 | 35 of 41 |
| Harmless messages wrongly flagged, held-out | 4 of 77 | 14 of 77 | 14 of 77 |
| Harmless messages wrongly flagged, fresh names set | 3 of 20 | 8 of 20 | 9 of 20 |

- **Speed in Chromium on this Mac, one thread:** about 0.1 s for a short message and 1.3 s for 1,000 characters, plus 2.6 s to load from disk. Not measured on a phone, which will be slower. The rules take under 1 ms.
- **Download:** 178 MB for the model, 3 MB for its word pieces and about 15 MB for the runner. The website is about 0.6 MB compressed today.
- On dev, many false alarms were public figures and gods ("Mahatma Gandhi", "Hanuman"). Passing its finds through our own public figure list might remove some. Not tried.

The name rules were improved a day later and now hide 82 of 87 held-out names with 3 of 77 false alarms, close to what the model added and without its cost. The model has not been retried with them.

The model added real recall, but not enough for the size and false alarms, above all on phones. A smaller model trained on Indian names would be worth testing.
