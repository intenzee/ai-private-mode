# Website

One page, mobile first. Paste text or add a PDF, check what gets hidden, copy the safe text, then paste the AI's reply to get your details back. Plain TypeScript and Vite, no framework. Detection and placeholders come from `@pm/kit`.

"Private mode for AI chats" is a working title.

## Run it

From the project root:

| What | Command |
| --- | --- |
| Develop, on port 4310 | `npm run dev -w @pm/web` |
| Build into `apps/web/dist` | `npm run build:web` |
| View the build, on port 4311 | `npm run preview -w @pm/web` |
| Browser tests | `npm run e2e:web` |
| Unit tests | `npx vitest run apps/web` |

The browser tests build the site themselves and use ports 4311 and 4312, so stop the preview first.

## Where things are

- `src/main.ts`: the page.
- `src/session.ts`: one chat. What was found, what is unticked or hidden by hand, and the placeholder map.
- `src/pdf.ts`: reads a PDF with pdf.js.
- `src/pdf-layout.ts`: turns positioned text into lines, in reading order.
- `vite.config.ts`: the security policy, and the PDF worker with one small addition.
- `tests/failing-engine`: a second, test-only build in which the check can be made to fail. The product has no test switch.

## How PDFs work

- The reader and its worker are one file, loaded with the page. It is about 1.8 MB, or 560 KB compressed. After that, PDFs work offline.
- The worker starts from memory (a `blob:` address), so it inherits the page's security policy.
- We read text only. Pages are never drawn, and pdf.js runs without WebAssembly, its forms engine or network loading.
- PDFs saved from Chrome or Android store joined Hindi letters in a field named `ActualText`, which pdf.js ignores. `vite.config.ts` adds one property to the worker to pass it on. If a pdf.js update changes that spot, the build stops with a message.
- Limits: 20 MB, 200 pages and 200,000 letters in the box. Reading stops if nothing moves for 30 seconds.

What it can't read, and what the page says:

| Case | What happens |
| --- | --- |
| Scan or photo | Refused, with a clear message. There is no text recognition. |
| Some scanned pages | The other pages are added, and the page numbers that were not read are listed. |
| Words inside pictures on a page that has enough text | Not read, and **not** reported. |
| Text typed into form boxes | Not read. The page says it may be missing. |
| Chinese, Japanese or Korean fonts that need extra map files | The page says words may be missing. The files would add about 1.2 MB. |
| Columns and tables | Usually right, but the order is a best guess. |

## Privacy measures

- **The browser blocks sending.** The built page has a Content-Security-Policy with `default-src 'none'` and `connect-src 'none'`. Tests plant attempts with fetch, a WebSocket, a picture, a beacon, a form and a worker, and all are blocked.
- **Nothing from outside.** No outside fonts, scripts or pictures, no analytics and no service worker.
- **Memory only.** Nothing goes into browser storage, cookies or the address. Reloading or closing the tab clears everything.
- **Browser features that send or save typed text are turned off where a page can ask for it:** spelling services, writing suggestions, page translation and saved form text.
- **Old results are removed.** Editing the text, or a check that fails, takes the safe text off the page.
- Links to the AI chats carry no text and no referrer.

## Limits

- Private details can be missed. The page says so next to the copy button. It makes no promise of full protection or legal compliance.
- The policy can't stop a browser extension, a keyboard app or other software on the device from reading the page. It also doesn't cover opening a new address, so the code itself must never put text in a link.
- The clipboard holds what you copy. Some phones and laptops share it between devices.
- iPhones may not show the warning before a tab closes, and a phone can drop a tab in the background. The page tells people this.
- The policy is in the page itself. A host should also send it as a header, with `frame-ancestors 'none'`, which a page can't set for itself.
- The dev server runs without the policy. Use the build for anything real.
- Tested in Chromium only. Not yet tried in Safari, Firefox or on a real phone.
