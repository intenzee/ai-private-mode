/*
 * Behaviour for the sample pages. Hand-made imitation of how the real sites act, not their code:
 * - keeps its own copy of the draft, built from input events, and sends that copy (not what is on screen)
 * - sends on Enter and on click, by POST to its own address
 * - moves from the new-chat address to one with an id after the first message
 * - streams the reply in small steps and redraws it, as frameworks do
 * - writes down everything a page could see, in window.__seen, so tests can look for private values
 */
(() => {
  const cfg = document.body.dataset;
  const $ = (s, el = document) => el.querySelector(s);
  const box = $(cfg.box);
  const field = box instanceof HTMLTextAreaElement;
  const thread = $(cfg.thread);
  const seen = (window.__seen = []);
  window.__sent = [];
  let draft = '';

  for (const type of ['keydown', 'keypress', 'keyup', 'beforeinput', 'input', 'paste', 'copy', 'drop', 'click', 'focusin', 'change', 'compositionend']) {
    for (const where of [window, document]) {
      where.addEventListener(type, (e) => {
        seen.push([type, e.key, e.data, e.target?.value, e.target?.textContent, e.clipboardData?.getData('text/plain'),
          String(getSelection())].filter(Boolean).join(' | '));
      }, true);
    }
  }

  const read = () => (field ? box.value : [...box.children].map((p) => p.textContent).join('\n') || box.textContent);
  const draw = (text) => {
    if (field) { box.value = text; return; }
    box.replaceChildren(...text.split('\n').map((line) => {
      const p = document.createElement('p');
      p.append(line || document.createElement('br'));
      return p;
    }));
  };

  const sendSlot = $(cfg.sendSlot);
  const button = $(cfg.send);
  const showButton = () => {
    // Gemini only has a send button once there is text.
    if ('sendAppears' in cfg) { if (draft.trim()) sendSlot.append(button); else button.remove(); } else button.disabled = !draft.trim();
  };
  if (window.__noSend) button.remove(); else showButton();

  box.addEventListener('input', () => {
    // For tests: a site whose editor refuses changes and puts its own text back.
    if (window.__stubborn) { draw(draft); return; }
    draft = read();
    if (!window.__noSend) showButton();
  });
  if (!field) {
    // Rich editors handle paste themselves.
    box.addEventListener('paste', (e) => {
      e.preventDefault();
      document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
    });
  }

  const newId = () => `sample-${Math.random().toString(36).slice(2, 10)}`;

  async function send() {
    const message = draft;
    if (!message.trim()) return;
    draft = '';
    draw('');
    if (!window.__noSend) showButton();
    window.__sent.push(message);
    const mine = document.createElement('div');
    mine.className = 'mine';
    mine.textContent = message;
    thread.append(mine);
    const res = await fetch('/sample-api/conversation', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message }) });
    if (location.pathname === cfg.home) history.pushState({}, '', cfg.chat + newId());
    stream(await res.text());
  }

  function replyShell() {
    const outer = $('template').content.firstElementChild.cloneNode(true);
    return [outer, outer.matches(cfg.reply) ? outer : $(cfg.reply, outer)];
  }
  function fill(el, text) {
    // **bold** becomes its own element, so a placeholder can be split across elements.
    el.replaceChildren(...text.split('\n\n').map((para) => {
      const p = document.createElement('p');
      for (const [i, part] of para.split('**').entries()) {
        if (i % 2) { const b = document.createElement('strong'); b.textContent = part; p.append(b); } else p.append(part);
      }
      return p;
    }));
  }
  // For tests: a chat that already has messages when the page opens.
  for (const text of window.__history ?? []) {
    const [outer, el] = replyShell();
    fill(el, text);
    thread.append(outer);
  }

  function stream(text) {
    let [outer, el] = replyShell();
    thread.append(outer);
    let n = 0;
    const timer = setInterval(() => {
      n = Math.min(text.length, n + 14);
      if (n === text.length) {
        clearInterval(timer);
        // Final redraw with a brand new element, as a framework may do.
        const [next, nextEl] = replyShell();
        fill(nextEl, text);
        outer.replaceWith(next);
        window.__replies = (window.__replies ?? 0) + 1;
        return;
      }
      fill(el, text.slice(0, n));
    }, 15);
  }

  box.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
    e.preventDefault();
    send();
  });
  const form = box.closest('form');
  if (form && button.type === 'submit') form.addEventListener('submit', (e) => { e.preventDefault(); send(); });
  else button.addEventListener('click', send);

  $('#new-chat').addEventListener('click', () => {
    history.pushState({}, '', cfg.home);
    thread.replaceChildren();
  });
})();
