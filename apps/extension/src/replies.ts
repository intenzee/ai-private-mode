/** Shows replies with the real details put back, in our own closed area next to each reply. */
import { replyText } from './dom.ts';
import type { Session } from './session.ts';
import { chips } from './ui/layer.ts';
import { privateFrame } from './ui/frame.ts';
import { createRoot, dropRoot, h, pressable, type Root } from './ui/shield.ts';

interface Card {
  root: Root;
  /** The reply text and vault state last drawn. */
  drawn: string;
  attachedAt: number;
  restored: string;
  full: HTMLElement;
  lost: HTMLElement;
  title: HTMLElement;
  buttons: HTMLElement[];
}

export class Replies {
  private cards = new Map<HTMLElement, Card>();
  private session: Session;
  constructor(session: Session) { this.session = session; }

  /** Safe to call often. It only touches the page when something changed. */
  update(replies: HTMLElement[], showLost: boolean): void {
    for (const [reply, card] of this.cards) {
      if (!reply.isConnected || !replies.includes(reply)) { dropRoot(card.root); this.cards.delete(reply); }
    }
    for (const reply of replies) {
      const raw = reply.textContent ?? '';
      let card = this.cards.get(reply);
      if (!card && !raw.includes('[')) continue;
      const key = `${this.session.version}|${showLost}|${raw}`;
      if (card?.drawn !== key) {
        const r = this.session.restore(replyText(reply));
        const useful = r.restored.length > 0 || (showLost && r.unknown.length > 0);
        if (!useful) {
          if (card) { dropRoot(card.root); this.cards.delete(reply); }
          continue;
        }
        card ??= this.create();
        this.cards.set(reply, card);
        card.drawn = key;
        card.restored = r.text;
        const some = r.restored.length > 0;
        card.title.textContent = some ? 'Reply with your details' : 'Some details cannot be shown';
        for (const b of card.buttons) b.hidden = !some;
        card.full.hidden = !some || card.full.dataset.closed === 'yes';
        card.full.replaceChildren(...chips(r.segments));
        card.lost.hidden = !r.unknown.length;
        card.lost.textContent = `We do not have the details for ${[...new Set(r.unknown)].join(', ')}. Private mode forgets them when the page is reloaded or closed.`;
      }
      // The site may redraw and drop our card. Put it back, but not in an endless tug of war.
      if (card!.root.host.parentNode !== reply.parentNode && Date.now() - card!.attachedAt > 250) {
        card!.attachedAt = Date.now();
        reply.after(card!.root.host);
      }
    }
  }

  private create(): Card {
    const root = createRoot('reply');
    const title = h('strong');
    const copy = h('button', { type: 'button', class: 'small' }, 'Copy');
    const toggle = h('button', { type: 'button', class: 'small', 'aria-expanded': 'true' }, 'Hide my details');
    const full = h('div', { class: 'full', tabindex: '0', role: 'region', 'aria-label': 'Reply with your details' });
    const lost = h('p', { class: 'quiet lost' });
    const card: Card = { root, drawn: '', attachedAt: 0, restored: '', full, lost, title, buttons: [copy, toggle] };
    const copyForm = pressable(copy, () => {
      const say = (s: string) => { copy.textContent = s; setTimeout(() => { copy.textContent = 'Copy'; }, 1800); };
      // The frame has the focus now, so the clipboard has to be asked from there.
      copy.ownerDocument.defaultView!.navigator.clipboard.writeText(card.restored).then(() => say('Copied'), () => say('Could not copy'));
    });
    const toggleForm = pressable(toggle, () => {
      const open = full.dataset.closed === 'yes';
      full.dataset.closed = open ? 'no' : 'yes';
      full.hidden = !open;
      toggle.textContent = open ? 'Hide my details' : 'Show my details';
      toggle.setAttribute('aria-expanded', String(open));
    });
    const all = h('div', {},
      h('div', { class: 'bar' }, h('div', {}, title, h('span', { class: 'quiet' }, 'Shown on your device only.')), copyForm, toggleForm),
      full, lost);
    root.body.append(privateFrame('Reply with your details', 'reply', [all], [all]).el);
    return card;
  }
}
