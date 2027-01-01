/** Runs in the three AI sites, before any of their own scripts. */
import { createPrivateEngine, type Engine } from '@pm/kit';
import { adapterFor, type SiteAdapter } from './adapters.ts';
import { readBox } from './box.ts';
import { installGuard } from './guard.ts';
import { createInspector } from './hide.ts';
import { followMode } from './mode.ts';
import { Replies } from './replies.ts';
import { Session } from './session.ts';
import type { Ask, PageStatus } from './status.ts';
import { Layer } from './ui/layer.ts';
import { installShield, matchTheme } from './ui/shield.ts';

/** Test build only: lets a test make the check fail or hang. */
function testEngine(real: Engine): Engine {
  return {
    analyze(text) {
      const mode = document.documentElement.dataset.pmTest;
      if (mode === 'throw') throw new Error('test');
      if (mode === 'hang') return new Promise(() => {});
      if (mode === 'partial') return Promise.resolve({ ok: false, detections: [], failed: ['test'], message: 'test' });
      return real.analyze(text);
    },
  };
}

/** How long to wait for a first reply before saying that none can be found. */
const NO_REPLY = __PM_TEST__ ? 2500 : 30_000;

function start(adapter: SiteAdapter): void {
  installShield();
  const session = new Session();
  const engine = createPrivateEngine();
  const inspect = createInspector(session, __PM_TEST__ ? testEngine(engine) : engine);
  const layer = new Layer(
    { inspect, preview: (text, pieces) => session.preview(text, pieces), matcher: () => session.matcher() },
    () => void guard.openPrivateBox(),
    () => turn(session.off),
  );
  const replies = new Replies(session);

  let changedAt = 0;
  /** When a chat without its own address lost all its messages. */
  let emptySince = 0;
  let hadReplies = false;
  /** When a message was last sent without any reply being found since. */
  let sentAt = 0;
  const sync = () => {
    if (session.visit(adapter.conversationId(new URL(location.href)))) { changedAt = Date.now(); hadReplies = false; }
  };
  const guard = installGuard({ adapter, session, inspect, layer, asks: followMode(), sync, onReplySoon: () => { sentAt ||= Date.now(); schedule(); } });

  let status: PageStatus['state'] = 'starting';
  let path = location.pathname;
  let noBoxSince = 0;
  let noSendSince = 0;

  /** Turns hiding on or off in this chat. Details hidden before still show in the replies. */
  function turn(on: boolean): void {
    sync();
    session.turn(on);
    layer.showState(on);
    if (!on) for (const id of ['no-box', 'no-send', 'files']) layer.clearNotice(id);
    schedule();
  }

  function look(): void {
    layer.attach();
    sync();
    layer.showState(!session.off);
    const now = Date.now();
    if (path !== location.pathname) {
      path = location.pathname;
      noBoxSince = 0;
      layer.clearNotice('no-box');
      layer.newPage();
    }
    const box = adapter.findBox();
    if (box) {
      noBoxSince = 0;
      layer.clearNotice('no-box');
      const composer = adapter.composer(box);
      matchTheme(composer);
      layer.placePill(composer);
      // Many sites only show the send button once there is text, so its absence counts only then.
      const missing = readBox(box).trim() !== '' && !adapter.findSend(box) && !adapter.isAnswering(box);
      noSendSince = missing ? noSendSince || now : 0;
      if (missing && now - noSendSince > 1500) {
        status = 'no-send';
        if (!session.off) layer.standing('no-send', 'Private mode cannot find the send button',
          'If you click send, your message will not be checked. Press Enter to send instead, or use the Private box.');
      } else if (!missing) {
        status = 'on';
        layer.clearNotice('no-send');
      }
    } else {
      layer.placePill(null);
      noBoxSince ||= now;
      if (document.readyState !== 'loading' && now - noBoxSince > 3000) {
        status = 'no-box';
        // Lists, settings and the like have no chat. There, the guard warns once the person starts writing.
        if (!session.off && adapter.isChat(new URL(location.href))) layer.noBox();
      }
    }

    const found = adapter.findReplies();
    replies.update(found, now - changedAt > 1000);
    if (found.length) {
      sentAt = 0;
      layer.clearNotice('no-replies');
    } else if (!session.off && sentAt && now - sentAt > NO_REPLY && session.entries().length && !(box && adapter.isAnswering(box))) {
      sentAt = 0;
      layer.notice('no-replies', 'We cannot find the replies on this page',
        `If ${adapter.name} has answered, your real details will not show in its reply. The page may have a new design.`);
    }
    if (found.length) { hadReplies = true; emptySince = 0; }
    else if (hadReplies && session.hasSent) {
      // A new chat can start without the address changing. Wait a little, as sites redraw.
      emptySince ||= now;
      if (now - emptySince > 1500) { session.startOver(); hadReplies = false; emptySince = 0; }
    }
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  function schedule(): void {
    timer ??= setTimeout(() => {
      timer = undefined;
      try { look(); } catch {
        status = 'broken';
        layer.standing('broken', 'Private mode is not working on this page', 'Something went wrong. Treat this page as not protected, and reload it.');
      }
    }, 100);
  }

  new MutationObserver(schedule).observe(document, { childList: true, subtree: true, characterData: true });
  window.addEventListener('scroll', schedule, { capture: true, passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('popstate', sync);
  (window as { navigation?: EventTarget }).navigation?.addEventListener('currententrychange', () => { sync(); schedule(); });
  setInterval(schedule, 1000);
  schedule();

  chrome.runtime.onMessage.addListener((message: unknown, _sender, reply: (s: PageStatus) => void) => {
    const ask = message as Ask;
    if (ask !== 'status' && ask !== 'turn-on' && ask !== 'turn-off') return;
    if (ask !== 'status') turn(ask === 'turn-on');
    else sync();
    reply({ state: session.off && status !== 'broken' ? 'off' : status, site: adapter.name });
  });
}

const adapter = adapterFor(location.hostname);
if (adapter) start(adapter);
