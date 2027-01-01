# Chrome Web Store: what to paste where

Developer dashboard: https://chrome.google.com/webstore/devconsole

## Package

Upload `private-mode-0.4.0.zip` from this folder. It is not kept in git. Make it again with `npm run zip -w @pm/extension`, and the pictures with `npm run pictures -w @pm/extension`. Raise `version` in `src/manifest.json` and `package.json` before every new upload.

## Store listing

**Title** and **summary** come from the package.

**Description**

Hide your private details before they reach an AI chat.

Type in ChatGPT, Gemini or Claude as usual and press Enter. Private details we find are swapped for labels such as [PHONE-1] before the message is sent. When the reply comes, you see it with your real details put back.

What it looks for:

• Names and addresses
• Phone numbers and email addresses
• Aadhaar, PAN, cards, UPI, bank accounts and IFSC codes
• Passwords and one-time codes

It is made for India, and reads English, Hindi and Hindi written in English letters.

Good to know:

• Everything happens in your browser. Your text is not sent to us.
• No account, no adverts, no tracking.
• Turn it off in any chat where you do not need it, with the switch above the message box.
• Turn on "Ask me before each message" to check and change what is hidden.
• Use the Private box to write before the site sees anything.

Please read this too:

• It can miss things, above all unusual names and addresses. Your sent message shows what the AI got.
• The chat site can read its own message box while you type.
• Files, photos and voice are not checked.

The code is public. Not made by or connected with OpenAI, Google or Anthropic.

**Category:** Privacy & Security, or Tools if that is not offered
**Language:** English

**Images** (in this folder)

- Store icon: `../icons/128.png`
- Screenshots, in this order: `screenshot-1.png`, `screenshot-2.png`, `screenshot-3.png`. They show the real extension on a plain sample chat with made-up details.
- Small promo tile: `promo-440x280.png`

**Homepage URL:** https://ai-private-mode.vercel.app
**Support URL:** https://github.com/intenzee/ai-private-mode/issues

## Privacy practices

**Single purpose**

Hides private details in messages a person sends to ChatGPT, Gemini and Claude, and shows those details again in the reply.

**storage justification**

Saves one yes or no: whether the person wants to be asked before each message. Nothing else is stored.

**Host permission justification**

The extension runs only on chatgpt.com, gemini.google.com and claude.ai. It has to read the message box to find private details, replace them before the message is sent, and read the reply to show the details again. All of this happens inside the browser. It makes no network requests.

**Are you using remote code?** No.

**Data usage**

Google asks for this even when data never leaves the device. Tick:

- Personally identifiable information
- Financial and payment information
- Authentication information
- Personal communications
- Website content

Leave the others empty. Tick all three statements: no selling, no unrelated use, no use for credit or lending. All three are true.

**Privacy policy URL:** https://ai-private-mode.vercel.app/privacy.html

## Distribution

Free. All regions. For a first try, choose Private with trusted testers, and change it to Public later.

## Test instructions for the reviewer

Open chatgpt.com, gemini.google.com or claude.ai. Type "My phone is 98765 43210. Write a short note." and press Enter. The sent message shows [PHONE-1]. If the reply repeats the label, a card below it shows the real number. The extension itself needs no account.

## Before you submit

- Try it on signed-in ChatGPT, Gemini and Claude with made-up details. It has only been tested fully on sample pages.
- Settle the name. Browsers already use "private mode" for private windows, and Google does not allow an extension to look like a browser feature.
