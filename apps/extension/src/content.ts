/** Runs in the three AI sites, before any of their own scripts. */
import { createPrivateEngine, type Engine } from '@pm/kit';
import { adapterFor, type SiteAdapter } from './adapters.ts';
import { readBox } from './box.ts';
import { installGuard } from './guard.ts';
import { createInspector } from './hide.ts';
import { Replies } from './replies.ts';
import { Session } from './session.ts';
import type { PageStatus } from './status.ts';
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

function start(adapter: SiteAdapter): void {
  installShield();
  const session = new Session();
  const engine = createPrivateEngine();
  const inspect = createInspector(session, __PM_TEST__ ? testEngine(engine) : engine);
  const layer = new Layer(
    { inspect, preview: (text, pieces) => session.preview(text, pieces), matcher: () => session.matcher() },
    () => void guard.openPrivateBox(),
  );
  const replies = new Replies(session);

  let changedAt = 0;
  /** When a chat without its own address lost all its messages. */
  let emptySince = 0;
  let hadReplies = false;
  const sync = () => {
    if (session.visit(adapter.conversationId(new URL(location.href)))) { changedAt = Date.now(); hadReplies = false; }
  };
  const guard = installGuard({ adapter, session, inspect, layer, sync, onReplySoon: () => schedule() });

  let status: PageStatus['state'] = 'starting';
  let noBoxSince = 0;
  let noSendSince = 0;

  function look(): void {
    layer.attach();
    sync();
    const now = Date.now();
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
        layer.notice('no-send', 'Private mode cannot find the send button',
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
        layer.notice('no-box', 'Private mode is not protecting this page',
          'We cannot find the message box here. Nothing you type on this page will be checked.');
      }
    }

    const found = adapter.findReplies();
    replies.update(found, now - changedAt > 1000);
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
        layer.notice('broken', 'Private mode is not working on this page', 'Something went wrong. Treat this page as not protected, and reload it.');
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
    if (message === 'status') reply({ state: status, site: adapter.name });
  });
}

const adapter = adapterFor(location.hostname);
if (adapter) start(adapter);
