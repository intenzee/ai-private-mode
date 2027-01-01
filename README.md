# Private mode for AI chats

Hides private details before your text reaches ChatGPT, Gemini or Claude, and puts them back in the reply. Everything happens on your device.

**Use it now: https://ai-private-mode.vercel.app** (free, no account, nothing to install)

> You write: My Aadhaar is 2345 6789 0124, write a complaint letter
> The AI sees: My Aadhaar is [AADHAAR-1], write a complaint letter
> You read the reply with your real number back in place

**It can miss things.** Always read the safe text before you send it. It does not make you anonymous and it is not a legal compliance tool.

Two forms share one engine:

- **Website**, made for phones: paste text or add a PDF, copy the safe text, paste the reply back.
- **Chrome extension** for laptops: works by itself in ChatGPT, Gemini and Claude. Type and press Enter: private details it finds are hidden on the way out and shown again in the reply. You can turn it off in chats where you do not need it, or make it ask you first.

It looks for Aadhaar, PAN, phone numbers, cards, UPI IDs, email, IFSC, bank account numbers, passwords and PINs, one-time codes, names and addresses, in English, Hindi and Hindi-English.

## Install the extension, free

For Chrome on a computer. It takes about two minutes.

1. Download **[private-mode.zip](https://github.com/intenzee/ai-private-mode/releases/latest/download/private-mode.zip)** and unzip it (double-click on a Mac, right-click and **Extract All** on Windows).
2. Move the unzipped folder somewhere you will keep it. Chrome uses it from there, so do not delete it.
3. Open `chrome://extensions` in Chrome and turn on **Developer mode**, top right.
4. Click **Load unpacked** and choose the unzipped folder.
5. Reload any ChatGPT, Gemini or Claude tabs that are open.

Try it with a made-up phone number first. This is an early version, and it has had little testing on the real sites. Chrome may remind you about developer mode, because the extension is not from its store. It does not update by itself: for a new version, download it again, replace the folder, and click the reload arrow on `chrome://extensions`.

## Run it yourself

You need Node 22.18 or newer. In this folder:

```
npm ci
npm run build
npm run preview -w @pm/web
```

Open http://localhost:4311. For the extension, open `chrome://extensions`, turn on Developer mode, click **Load unpacked** and pick `apps/extension/dist`.

## Measured accuracy

All test messages are made up, and written by an AI model. Real text will be messier, so expect lower numbers. "Hidden" means that every character of the detail was covered.

| | Blind set, first run (earlier rules) | Held-out set (current rules) |
|---|---|---|
| Messages | 96 | 245 |
| Names hidden | 32 of 38 (84%) | 82 of 87 (94%) |
| Addresses hidden | 7 of 8 | 15 of 20 (75%) |
| One-time codes hidden | 2 of 3 | 16 of 20 (80%) |
| Passwords and PINs hidden | 6 of 6 | 17 of 20 (85%) |
| Phone numbers hidden | 7 of 9 | 21 of 22 (95%) |
| PAN hidden | 4 of 4 | 19 of 20 (95%) |
| Aadhaar, cards, UPI, email, IFSC, bank accounts hidden | 20 of 20 | 122 of 122 |
| **All private details hidden** | **78 of 88 (89%)** | **292 of 311 (94%)** |
| Harmless messages wrongly flagged | 2 of 41 (5%) | 3 of 77 (4%) |

**Names are the weakest part, so they have their own harder test:** 240 messages by a writer who never saw how the tool works, where at least half the messages give no clue such as "my name is". Current rules hid **158 of 189 names (84%)** and wrongly flagged 5 of 100 harmless messages. The earlier rules hid 106 of 189 (56%).

So expect about one name in six to be missed, and some addresses, one-time codes and passwords. Ranges, rules and every run are in [eval/README.md](eval/README.md). Checking a message takes about a millisecond or less.

## How it works

| Folder | Job |
|---|---|
| `packages/core` | Finds details by pattern, check digits and nearby words. Swaps them for placeholders and back |
| `packages/names` | Finds names and addresses with word lists and cues. No AI model, no download |
| `packages/kit` | Joins the two into the one engine that everything uses |
| `apps/web` | The website and PDF reading |
| `apps/extension` | The extension, with one adapter per site |
| `eval` | Accuracy test sets and runner |
| `tests` | The no-network test and its leak detector |

- The same value always gets the same placeholder in a chat. Restoring copes with small changes an AI makes, such as `[Aadhaar 1]` or `\[AADHAAR-1\]`.
- If a check fails or takes too long, you are told, and the text is never shown or sent as safe.
- An on-device AI model for names was tried and left out for now: it found more names but gave about three times as many false alarms, and is a 178 MB download. A better one can be added as one more detector. See [packages/names/README.md](packages/names/README.md).

## Privacy

- No analytics, accounts, cookies or storage. Values live in memory until the tab closes.
- The website's security policy makes the browser block every outgoing connection from the page.
- The live site is hosted on Vercel, which can see that someone opened the page, as any host can. It never gets your text.
- The extension saves one thing, whether it should ask you before each message, and runs only on the three AI sites.
- Tests record all traffic in a real browser and fail if a private value appears in it, even disguised (encoded, or with other separators). Another test fails if shipped code uses any of the known ways to send or store data.

## Tests

| Command | What it checks |
|---|---|
| `npm test` | Engine, names, scoring and the source scan for ways to send data |
| `npm run e2e` | Website and extension in Chromium, including recorded traffic. First time on a new computer: `npx playwright install chromium` |
| `npm run eval` | Accuracy, per type |
| `npm run check` | Everything |
| `LIVE_URL=https://ai-private-mode.vercel.app npm run e2e:web` | The same browser tests, run against the live site |

GitHub runs the tests on every push. Vercel publishes `main` at the same time, without waiting for them, with the security headers in [vercel.json](vercel.json), which a test keeps equal to the page's own policy.

## Limits

- **Live sites:** on 1 January 2027 the extension was tried on the live, signed-out Gemini page, with sending blocked. It held the message, hid the number and pressed send. Real replies there, and the live ChatGPT and Claude sites, are **untested**. Sample pages for all three are hand-made imitations.
- **The AI site can read its own message box while you type**, before anything is hidden. Use the extension's Private box, or the website, for anything sensitive.
- **The extension sends without asking unless you turn on "Ask me before each message".** If it misses a detail, the AI gets it.
- Photos, scans and voice are not checked. Attached files are not checked by the extension.
- Only English and Devanagari letters. Tamil, Bengali and other scripts are not covered.
- Tested only in Chromium. Safari, Firefox and real phones are untested.
- Context can still identify you. Hiding a name does not hide a rare illness in a small town.
- The name is a working title, and no licence has been chosen yet.
- The extension is not in the Chrome Web Store. You have to install it by hand, and it does not update by itself. The package and listing text are ready in [apps/extension/store](apps/extension/store/LISTING.md).

More detail: [engine](packages/core/README.md), [names](packages/names/README.md), [website](apps/web/README.md), [extension](apps/extension/README.md), [accuracy](eval/README.md).
