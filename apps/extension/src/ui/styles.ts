export const css = `
:host { all: initial; }
[data-theme] {
  --bg: #ffffff; --soft: #f4f5f3; --line: #dfe2dd; --text: #1d2320; --quiet: #5b645f;
  --accent: #1d6a58; --on-accent: #ffffff; --chip: #dceee8; --chip-text: #14503f;
  --warn: #fff3dc; --warn-line: #e6c278; --warn-text: #5f4106; --shadow: 0 12px 40px rgb(20 30 26 / .22);
  color-scheme: light;
  font: 14px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans Devanagari", sans-serif;
  color: var(--text); text-align: start; letter-spacing: normal;
}
[data-theme="dark"] {
  --bg: #232725; --soft: #2d3230; --line: #434a46; --text: #eceeec; --quiet: #a9b2ad;
  --accent: #86cdb8; --on-accent: #10231d; --chip: #24463c; --chip-text: #b5e6d7;
  --warn: #3d3218; --warn-line: #7c6329; --warn-text: #f6deaa; --shadow: 0 12px 40px rgb(0 0 0 / .55);
  color-scheme: dark;
}
* { box-sizing: border-box; }
h2, p, ul, form { margin: 0; padding: 0; }
button, input, textarea { font: inherit; color: inherit; }
button {
  border: 1px solid var(--line); background: var(--bg); border-radius: 8px; padding: 8px 14px; cursor: pointer; white-space: nowrap;
}
form.press { display: contents; }
button:hover { background: var(--soft); }
button.main { background: var(--accent); border-color: var(--accent); color: var(--on-accent); font-weight: 600; }
button.main:hover { filter: brightness(1.08); }
button.plain { border-color: transparent; background: none; color: var(--quiet); }
button.plain:hover { color: var(--text); background: var(--soft); }
button.small { padding: 3px 10px; font-size: 13px; }
button:disabled { opacity: .45; cursor: default; filter: none; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.quiet { color: var(--quiet); font-size: 13px; }

/* Around the private frames. */
iframe { display: block; width: 100%; border: 0; background: var(--bg); }
dialog {
  width: min(560px, calc(100vw - 24px)); margin: auto; padding: 0; max-width: none; max-height: none;
  border: 1px solid var(--line); border-radius: 14px; background: var(--bg); box-shadow: var(--shadow); overflow: hidden;
}
dialog::backdrop { background: rgb(12 18 15 / .45); }
iframe.frame-card { max-height: min(740px, calc(100dvh - 26px)); }
.reply { margin: 12px 0; border: 1px solid var(--line); border-radius: 12px; overflow: hidden; max-width: 100%; }

/* Inside a card. */
.in-card { margin: 0; height: 100vh; overflow: hidden; display: flex; flex-direction: column; background: var(--bg); }
.scroll { flex: 1; min-height: 0; overflow-y: auto; }
.inner { padding: 20px 22px 16px; display: flex; flex-direction: column; gap: 16px; }
h2 + p { margin-top: -12px; }
h2 { font-size: 18px; line-height: 1.3; font-weight: 650; }
.results { display: flex; flex-direction: column; gap: 16px; }
.results:empty, p:empty { display: none; }
.label { font-weight: 600; margin-bottom: 6px; display: block; }
.foot { display: flex; flex-wrap: wrap; gap: 8px; padding: 14px 22px; border-top: 1px solid var(--line); background: var(--bg); }

.items { list-style: none; border: 1px solid var(--line); border-radius: 10px; }
.items li + li { border-top: 1px solid var(--line); }
.items label { display: grid; grid-template-columns: auto 1fr auto; gap: 1px 10px; padding: 9px 12px; cursor: pointer; align-items: center; }
.items input { grid-row: span 2; width: 17px; height: 17px; margin: 0; accent-color: var(--accent); }
.items .kind { font-size: 13px; color: var(--quiet); }
.items .value { grid-column: 2; overflow-wrap: anywhere; font-weight: 500; max-height: 4.5em; overflow: hidden; }
.items .as { grid-row: 1 / span 2; grid-column: 3; }
.items .off { font-size: 13px; color: var(--quiet); }

.chip { background: var(--chip); color: var(--chip-text); border-radius: 5px; padding: 1px 5px; font-size: .93em; font-weight: 550; }
.chip.solid { white-space: nowrap; }
.preview {
  background: var(--soft); border-radius: 10px; padding: 11px 13px; white-space: pre-wrap; overflow-wrap: anywhere; max-height: 190px; overflow-y: auto;
}
.add { display: flex; gap: 8px; }
.add input, textarea {
  flex: 1; min-width: 0; width: 100%; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); padding: 8px 11px;
}
textarea { display: block; flex: none; height: 150px; resize: vertical; }
.said { min-height: 0; margin-top: 5px; }

.warning { background: var(--warn); border: 1px solid var(--warn-line); color: var(--warn-text); border-radius: 10px; padding: 10px 13px; }

.notices {
  position: fixed; z-index: 2147483647; top: 14px; left: 50%; transform: translateX(-50%); width: min(520px, calc(100vw - 24px));
  display: flex; flex-direction: column; gap: 8px; pointer-events: none;
}
.notice { pointer-events: auto; display: flex; gap: 10px; align-items: flex-start; box-shadow: var(--shadow); }
.notice > div { flex: 1; }
.notice strong { display: block; font-weight: 650; }
.notice button { color: inherit; border-color: var(--warn-line); background: none; }

.dock { position: fixed; z-index: 2147483646; display: flex; gap: 6px; max-width: calc(100vw - 16px); }
.track { width: 26px; height: 15px; border-radius: 999px; background: var(--accent); position: relative; flex: none; }
.track::after { content: ""; position: absolute; top: 2px; left: 13px; width: 11px; height: 11px; border-radius: 50%; background: var(--on-accent); }
.toggle[aria-checked="false"] .track { background: var(--quiet); }
.toggle[aria-checked="false"] .track::after { left: 2px; background: var(--bg); }
.toggle[aria-checked="false"] { background: var(--warn); border-color: var(--warn-line); color: var(--warn-text); }
@media (forced-colors: active) { .track { border: 1px solid; } .track::after { background: CanvasText; } }
.pill {
  display: flex; align-items: center; gap: 7px; padding: 5px 12px; border-radius: 999px;
  font-size: 13px; background: var(--bg); box-shadow: 0 2px 10px rgb(0 0 0 / .1);
}
.pill.did { background: var(--chip); color: var(--chip-text); border-color: transparent; }
.unseen { position: fixed; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.pill svg { width: 13px; height: 13px; fill: none; stroke: var(--accent); stroke-width: 1.8; stroke-linecap: round; }
[hidden] { display: none !important; }

/* Inside the frame next to a reply. */
.in-reply { margin: 0; overflow: hidden; background: var(--bg); }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; padding: 9px 9px 9px 14px; }
.bar > div { flex: 1; min-width: 180px; }
.bar strong { font-weight: 600; display: block; }
.full { border-top: 1px solid var(--line); padding: 12px 14px; white-space: pre-wrap; overflow-wrap: anywhere; max-height: 420px; overflow-y: auto; }
.lost { border-top: 1px solid var(--line); padding: 9px 14px; }

@media (max-width: 480px) { .foot button { flex: 1 1 100%; } }
@media (prefers-reduced-motion: no-preference) {
  dialog[open] { animation: rise .16s ease-out; }
  @keyframes rise { from { opacity: 0; transform: translateY(6px); } }
}
`;
