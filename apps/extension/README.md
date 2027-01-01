# Browser extension

Hides private details in a message before it goes to ChatGPT, Gemini or Claude, and shows them again in the reply. Chrome, Manifest V3.

**Barely tested on the live, signed-in sites.** On 2 January 2027 it hid names and sent messages on signed-in ChatGPT, but did not show the details in the reply, because the page had a newer design. That design is now supported, tested only on sample pages that imitate it. Real pages can differ, so try it with made-up details first.

## Load it

To only use it, follow the [install steps](../../README.md#install-the-extension-free). To build it from the code:

1. In the project folder, run `npm run build -w @pm/extension`. This writes `apps/extension/dist`.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and pick `apps/extension/dist`.
4. Reload any ChatGPT, Gemini or Claude tab that was already open.

The extension's button in the toolbar says whether the current page is recognised.

## How it works

- **Sending.** It catches Enter, the send button and form submit before the page's own code does, and holds the message while it is checked on your device. Everything found is then hidden and the message goes, with no extra step. A small note says what kinds of detail were hidden. Before pressing send, the extension reads the box back, and only goes on if the protected text is there and no hidden value is left. Differences in spacing and blank lines are ignored in that comparison, because editors change them. If nothing is found, the message goes, with no claim that it is safe.
- **Off in one chat.** The switch above the message box, also in the toolbar popup, turns hiding off in the chat you are in. Messages and pastes then go to the site as they are, with no checks or warnings. Details hidden earlier still show in the replies. Other chats and new chats stay on. The choice is kept in the tab's memory only, so reloading the page turns hiding on again.
- **Ask me first.** A switch in the toolbar popup. With it on, a card comes up before each message or paste with private details. It shows each item with a tick box, a way to hide more text, and a preview of what the AI will see.
- **If a check fails**, the message is held and you are asked what to do, in both modes.
- **Pasting and dropping text.** Checked before the page gets it. Only plain text is passed on, so formatting is lost.
- **Private box.** The small button above the message box opens the extension's own writing box. The site gets only the version you approve.
- **Replies.** A card under each reply shows it with your details put back. The page's own text keeps the placeholders.
- **Per chat.** Each conversation has its own list of values, in the tab's memory only. It survives moving between chats in the same tab and the first address change of a new chat. Reloading or closing the tab forgets it, and old replies then say that the details are gone. Labels already on the page are not used again for new values.

### Keeping private text away from the page

Everything private is drawn in a blank frame inside a closed shadow root. The frame is needed: tests showed that a page can read text inside a closed shadow root by searching with `window.find()` and stretching the selection.

| Code | Job |
| --- | --- |
| `src/adapters.ts` | Finds the box, send button and replies on each site, with fallbacks |
| `src/guard.ts` | Holds, checks and releases messages and pastes |
| `src/box.ts` | Reads, fills and sends the site's box |
| `src/hide.ts`, `src/session.ts` | What to hide, and one vault per chat |
| `src/replies.ts` | Cards with restored replies |
| `src/ui/` | The interface |

## Permissions

One: `storage`, which Chrome shows no warning for. It keeps a single yes or no, the "ask me first" choice. A test fails if anything else is stored. The content script runs only on `https://chatgpt.com/*`, `https://gemini.google.com/*` and `https://claude.ai/*`, because that is where it reads and fills the message box. Chrome shows this as access to those three sites.

`chrome.storage.session` would let details survive a reload, but it needs a background worker, and keeps values for longer. It is not used. Extension pages have a strict content policy with no outside connections.

## Limits

- **It can miss things, and in automatic mode you only see that after sending.** Your sent message in the chat shows what the AI got. For anything sensitive, turn on "Ask me before each message" or use the Private box.
- **It can hide something the AI needs**, such as a number in a sum. Turn on "Ask me before each message" to untick it.
- **The site can read its own box while you type**, for example to save a draft. Hiding at send time cannot undo that. Use the private box, or paste, for anything sensitive.
- **Files, images and voice are not checked.** You get a warning when you attach a file or press a button that looks like upload or voice.
- **Only the main message box is checked.** Editing an old message, or any other box, gets a warning and no check.
- **Layout changes can break it.** If the box cannot be found on a chat page, a warning says the page is not protected. On other pages, such as lists and settings, it comes up only if you start writing in a large text box. Once closed, a warning stays closed until you open another page. If no reply can be found within 30 seconds of sending, a warning says so. If only the send button cannot be found, clicking it is not checked, but Enter still is. Buttons are partly found by their English names, so other site languages are more likely to fail.
- It guards against ordinary page code, not a hostile site or other extensions. A hostile page could still test a guess with `window.find()`, or ask you to type details somewhere else.
- After "Send without hiding", an unticked item, or while hiding is off in a chat, the AI gets the real text.
- It does not make you anonymous, and it is not a legal compliance tool.

## Tests

```
npx vitest run apps/extension
npm run e2e -w @pm/extension
```

The browser tests load the unpacked extension in Chromium and serve the pages in `samples/` at the real addresses. Everything else is blocked, so nothing reaches the internet.

The samples are hand-made imitations, not captures. The ChatGPT light page and the Gemini message box follow the live signed-out pages seen on 1 January 2027. The signed-in ChatGPT page, Gemini's send button and replies, and all of Claude are from memory. Three more samples (`chatgpt-new`, `gemini-react`, `claude-new`) copy only how newer page designs mark replies. Their editors are simple stand-ins, not the real ProseMirror or Quill.

Most tests use a second build in `.test-build/dist`, made with `node build.ts --test`. It opens the shadow roots and lets a test make the check fail. Never ship it. Separate tests run the shipped build and confirm that its roots are closed and the test code is gone. Screenshots are saved in `test-results/screenshots`.
