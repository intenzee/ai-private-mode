import { ASK } from './mode.ts';
import type { PageStatus } from './status.ts';

const WORDS: Record<PageStatus['state'], (site: string) => [string, string]> = {
  on: (site) => [`Private mode is on for ${site}`, 'Just type and press Enter. Private details we find are hidden on the way out, and shown to you in the reply.'],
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

async function ask(): Promise<void> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const status = (await chrome.tabs.sendMessage(tab!.id!, 'status')) as PageStatus;
  const [title, more] = WORDS[status.state](status.site);
  show(title, more, status.state === 'on');
}

ask().catch(() => show('Not protecting this page',
  'Private mode works on ChatGPT, Gemini and Claude. If you are on one of them, reload the page.'));

const box = document.getElementById('ask') as HTMLInputElement;
void chrome.storage.local.get(ASK).then((v) => { box.checked = v[ASK] === true; box.disabled = false; });
box.addEventListener('change', () => void chrome.storage.local.set({ [ASK]: box.checked }));
