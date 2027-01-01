import { ASK } from './mode.ts';
import type { Ask, PageStatus } from './status.ts';

const WORDS: Record<PageStatus['state'], (site: string) => [string, string]> = {
  on: (site) => [`Private mode is on for ${site}`, 'Just type and press Enter. Private details we find are hidden on the way out, and shown to you in the reply.'],
  off: () => ['Turned off in this chat', 'Your messages go out exactly as you type them. Nothing is checked or hidden. Other chats are not affected.'],
  starting: () => ['Still looking at this page', 'Open this again in a few seconds.'],
  'no-box': (site) => ['Not protecting this page', `We cannot find the message box. ${site} may have changed its layout, or this page has no chat.`],
  'no-send': () => ['Only partly working here', 'We cannot find the send button. Press Enter to send, or use the Private box.'],
  broken: () => ['Not protecting this page', 'Something went wrong. Reload the page.'],
};

function show(title: string, more: string, good = false): void {
  const state = document.getElementById('state')!;
  state.textContent = title;
  state.classList.toggle('on', good);
  document.getElementById('more')!.textContent = more;
}

const chat = document.getElementById('chat') as HTMLInputElement;

async function ask(what: Ask = 'status'): Promise<void> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const status = (await chrome.tabs.sendMessage(tab!.id!, what)) as PageStatus;
  const [title, more] = WORDS[status.state](status.site);
  show(title, more, status.state === 'on');
  chat.checked = status.state !== 'off';
  document.getElementById('here')!.hidden = status.state === 'broken';
}

const lost = () => {
  document.getElementById('here')!.hidden = true;
  show('Not protecting this page', 'Private mode works on ChatGPT, Gemini and Claude. If you are on one of them, reload the page.');
};
ask().catch(lost);
chat.addEventListener('change', () => void ask(chat.checked ? 'turn-on' : 'turn-off').catch(lost));

const box = document.getElementById('ask') as HTMLInputElement;
void chrome.storage.local.get(ASK).then((v) => { box.checked = v[ASK] === true; box.disabled = false; });
box.addEventListener('change', () => void chrome.storage.local.set({ [ASK]: box.checked }));
