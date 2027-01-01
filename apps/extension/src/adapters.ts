/**
 * One adapter per site, behind one interface. Each list of selectors runs from the
 * most exact to the most general, and the first visible match wins.
 * If nothing matches, the adapter says so, and the page is shown as not protected.
 */
import { visible } from './dom.ts';

export interface SiteAdapter {
  name: string;
  findBox(): HTMLElement | null;
  findSend(box: HTMLElement): HTMLElement | null;
  /** True while the site shows a stop button in place of the send button. */
  isAnswering(box: HTMLElement): boolean;
  /** The frame around the message box, its buttons included. */
  composer(box: HTMLElement): Element;
  findReplies(): HTMLElement[];
  /** True if a page at this address should have a message box. */
  isChat(url: URL): boolean;
  /** Null for a new chat that has no address of its own yet. */
  conversationId(url: URL): string | null;
}

interface SiteConfig {
  name: string;
  box: string[];
  send: string[];
  stop: string[];
  composer: string;
  replies: string[];
  conversation: RegExp;
  chat: RegExp;
}

function makeAdapter(c: SiteConfig): SiteAdapter {
  const first = (selectors: string[], within: ParentNode): HTMLElement | null => {
    for (const s of selectors) {
      for (const el of within.querySelectorAll<HTMLElement>(s)) if (visible(el)) return el;
    }
    return null;
  };
  const composer = (box: HTMLElement): Element => box.closest(c.composer) ?? box.parentElement ?? box;
  return {
    name: c.name,
    composer,
    findBox: () => first(c.box, document),
    findSend: (box) => first(c.send, composer(box)),
    isAnswering: (box) => first(c.stop, composer(box)) !== null,
    findReplies() {
      for (const s of c.replies) {
        const all = [...document.querySelectorAll<HTMLElement>(s)];
        // A selector can match both a reply and a part inside it. Keep the outer one.
        const outer = all.filter((el) => !all.some((o) => o !== el && o.contains(el)));
        if (outer.length) return outer;
      }
      return [];
    },
    isChat: (url) => c.chat.test(url.pathname),
    conversationId(url) {
      const id = c.conversation.exec(url.pathname)?.[1];
      // ChatGPT can use a temporary address, /c/WEB:..., until the real one is known.
      return !id || /^WEB(:|%3A)/i.test(id) ? null : id;
    },
  };
}

const STOP = ['button[data-testid="stop-button"]', 'button[aria-label*="Stop" i]', 'button.send-button.stop'];

const chatgpt = makeAdapter({
  name: 'ChatGPT',
  box: [
    'div#prompt-textarea[contenteditable="true"]',
    'textarea#mobile-composer-prompt',
    'form textarea[name="prompt"]',
    'textarea#prompt-textarea',
    'form div.ProseMirror[contenteditable="true"]',
    'form textarea[aria-label*="ChatGPT" i]',
  ],
  send: [
    'button[data-testid="send-button"]',
    'button#composer-submit-button:not([data-testid="stop-button"])',
    'button[aria-label="Send message"]',
    'button[aria-label^="Send" i]',
    'button[type="submit"]:not([aria-label*="Stop" i])',
  ],
  stop: STOP,
  composer: 'form',
  replies: [
    // In use since September 2026.
    '[data-markdown-text-style="assistant-message"]',
    '[data-message-author-role="assistant"] .markdown',
    '[data-message-author-role="assistant"]',
    '[data-turn="assistant"] .markdown',
    '[role="region"][aria-label="Conversation"] .markdown',
    '[data-chatgpt-search-unit-key$=":assistant"]',
  ],
  conversation: /\/c\/([^/]+)/,
  chat: /^\/(?:$|c\/|g\/)/,
});

const gemini = makeAdapter({
  name: 'Gemini',
  box: [
    'input-area-v2 rich-textarea div.ql-editor[contenteditable="true"]',
    'rich-textarea div.ql-editor[contenteditable="true"]',
    'rich-textarea [contenteditable="true"][role="textbox"]',
    'div.ql-editor[contenteditable="true"][role="textbox"]',
    '[contenteditable="true"][role="textbox"][aria-label*="Gemini" i]',
  ],
  send: [
    'button.send-button:not(.stop)',
    'button[aria-label="Send message"]',
    '.send-button-container button:not([aria-label*="Stop" i])',
    'button[aria-label^="Send" i]',
  ],
  stop: STOP,
  composer: 'input-area-v2, .input-area-container, input-container, form',
  replies: [
    'model-response message-content .markdown', 'model-response message-content', 'message-content .markdown', 'model-response',
    // A second page design, seen since December 2026.
    'section[data-test-id="model-response"] [data-model-response-turn-id]', 'section[data-test-id="model-response"]',
  ],
  conversation: /^(?:\/u\/\d+)?\/(?:app|gem\/[^/]+)\/([^/]+)/,
  chat: /^(?:\/u\/\d+)?\/(?:app|gem)(?:\/|$)/,
});

const claude = makeAdapter({
  name: 'Claude',
  box: [
    'div[contenteditable="true"].ProseMirror[data-testid="chat-input"]',
    '[data-testid="chat-input"][contenteditable="true"]',
    'fieldset div[contenteditable="true"].ProseMirror',
    'fieldset [contenteditable="true"]',
    'div[contenteditable="true"].ProseMirror[aria-label*="Claude" i]',
  ],
  send: [
    'button[aria-label="Send message"]',
    'button[data-testid="send-button"]',
    'button[aria-label^="Send" i]',
    'button[type="submit"]:not([aria-label*="Stop" i])',
  ],
  stop: STOP,
  composer: 'fieldset, form',
  replies: [
    // In use since October 2026.
    ...['[data-testid="assistant-message"]', '[data-cds="AssistantMessage"]', '[data-is-streaming]']
      .map((turn) => `${turn} .standard-markdown, ${turn} .progressive-markdown`),
    '.font-claude-response', '[data-is-streaming] .font-claude-message', '[data-is-streaming]', '.font-claude-message',
  ],
  conversation: /^\/chat\/([^/]+)/,
  chat: /^\/(?:$|new$|chat\/|project\/)/,
});

export function adapterFor(host: string): SiteAdapter | null {
  if (host === 'chatgpt.com') return chatgpt;
  if (host === 'gemini.google.com') return gemini;
  if (host === 'claude.ai') return claude;
  return null;
}
