// The WordPress screens' look in EmDash's admin: the admin's own font, its
// light or dark mode (data-mode on <html>), and widths measured on this page,
// because the admin's menu takes a part of the window.

const DARK = `
--accent: #6ea3ff; --accent-hover: #8bb6ff; --accent-text: #9cc0ff; --accent-ink: #0b1b33; --accent-soft: #1c3359; --accent-50: #15294a;
--bg: #081426; --card: #15294a; --bg-2: #1c3359; --bg-3: #26406b; --hover: #223a63; --field: #0f2039;
--ink: #f2f6fc; --ink-2: #d0dbea; --muted: #a9b8cf; --line: #2a4067; --line-2: #37507c; --field-line: #7289ad;
--ok: #5fd9a3; --ok-soft: #153d3a; --warn: #f3c062; --warn-soft: #4a3c14; --err: #ff9a8c; --err-soft: #45262f; --info: #9cc0ff; --info-soft: #1c3359;
color-scheme: dark;`;

export const STYLE = `
.rpch-app {
--accent: #1a66e8; --accent-hover: #1454c4; --accent-text: #1454c4; --accent-ink: #fff; --accent-soft: #dfeaff; --accent-50: #f1f6ff;
--bg: #f5f8fc; --card: #fff; --bg-2: #eef3fa; --bg-3: #e1e9f4; --hover: #e9f0fa; --field: #fff;
--ink: #0e1a2b; --ink-2: #364356; --muted: #586579; --line: #e1e7f0; --line-2: #cdd6e3; --field-line: #828ea0;
--ok: #0f7a4b; --ok-soft: #e3f5ec; --warn: #8a5200; --warn-soft: #ffeaa8; --err: #b3261e; --err-soft: #fde8e6; --info: #1454c4; --info-soft: #eaf1ff;
color-scheme: light; container: rpch / inline-size; color: var(--ink); background: var(--bg); border: 1px solid var(--line); border-radius: 14px; overflow: clip; font-size: 14.5px; line-height: 1.55; }
[data-mode="dark"] .rpch-app {${DARK}}
.rpch-app *, .rpch-app *::before, .rpch-app *::after { box-sizing: border-box; }
.rpch-app :is(h2, h3, p, pre) { margin: 0; }
.rpch-app :is(input, select, textarea, button) { font: inherit; color: inherit; }
.rpch-app :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.rpch-app h2:focus { outline: 0; }
.rpch-app h2 { font-size: 26px; font-weight: 800; line-height: 1.2; }
.rpch-app a { color: var(--accent-text); }
.rpch-app ::placeholder { color: var(--muted); opacity: 1; }
.rpch-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.rpch-wait { padding: 40px 28px; display: grid; gap: 14px; justify-items: start; }
.rpch-ic { width: 20px; height: 20px; flex: none; display: block; }
.rpch-app[dir="rtl"] .rpch-ic.rpch-flip { transform: scaleX(-1); }

.rpch-tabs { display: flex; gap: 4px; padding: 10px 20px 0; border-bottom: 1px solid var(--line); overflow-x: auto; }
.rpch-tabs button { border: 0; background: none; padding: 9px 12px; border-bottom: 3px solid transparent; font-weight: 600; color: var(--muted); cursor: pointer; white-space: nowrap; }
.rpch-tabs button:hover { color: var(--ink); }
.rpch-tabs button:focus-visible { outline-offset: -3px; }
.rpch-tabs [aria-current] { color: var(--ink); border-color: var(--accent); }
.rpch-off-now { display: flex; flex-wrap: wrap; gap: 10px 16px; align-items: center; justify-content: space-between; padding: 12px 28px; background: var(--warn-soft); }
.rpch-cols { display: grid; grid-template-columns: minmax(0, 1fr) 400px; }
.rpch-main { min-width: 0; display: flex; flex-direction: column; }
.rpch-col { flex: 1; min-width: 0; width: 100%; max-width: 820px; margin-inline: auto; padding: 26px 28px 36px; }

.rpch-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap; margin-bottom: 22px; }
.rpch-lead { color: var(--ink-2); margin-top: 6px; max-width: 62ch; }
.rpch-sec { margin-top: 32px; }
.rpch-sec > h3 { font-size: 18px; font-weight: 700; margin-bottom: 4px; }
.rpch-sec > .rpch-help { margin-bottom: 12px; }
.rpch-sec > * + .rpch-card, .rpch-sec > .rpch-note + *, .rpch-card + .rpch-help { margin-top: 10px; }
.rpch-card { min-width: 0; background: var(--card); border: 1px solid var(--line); border-radius: 12px; }
.rpch-rows > * + * { border-top: 1px solid var(--line); }
.rpch-pad { padding: 20px; }
.rpch-card.rpch-pad:not(.rpch-grid) { display: grid; gap: 12px; }
.rpch-help { color: var(--muted); font-size: 13px; max-width: 65ch; }
.rpch-bad { color: var(--err); }
.rpch-grid { display: grid; gap: 16px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.rpch-full { grid-column: 1 / -1; }
.rpch-f { display: grid; gap: 5px; align-content: start; min-width: 0; }
.rpch-f > span:first-child:not(.rpch-sr) { font-weight: 600; font-size: 13.5px; }
.rpch-app :is(input[type="text"], input[type="date"], select, textarea) { width: 100%; min-width: 0; min-height: 40px; padding: 8px 12px; background: var(--field); border: 1px solid var(--field-line); border-radius: 8px; }
.rpch-app textarea { min-height: 84px; resize: vertical; display: block; }
.rpch-app :is(input, textarea)[dir="ltr"] { text-align: left; }
.rpch-app[dir="rtl"] :is(input, textarea)[dir="ltr"] { text-align: right; }
.rpch-app[dir="rtl"] :is(input, textarea)[dir="auto"] { text-align: right; }
.rpch-app [aria-invalid="true"] { border-color: var(--err); }
.rpch-logo { border-radius: 8px; border: 1px solid var(--line); object-fit: contain; background: #fff; }

.rpch-btn { display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-height: 38px; padding: 0 16px; border: 1px solid var(--line-2); border-radius: 999px; background: var(--card); font-weight: 600; font-size: 13.5px; cursor: pointer; white-space: nowrap; text-decoration: none; justify-self: start; }
.rpch-app .rpch-btn { color: var(--ink); }
.rpch-btn:hover { background: var(--hover); }
.rpch-btn.rpch-pri { background: var(--accent); border-color: var(--accent); }
.rpch-app .rpch-btn.rpch-pri { color: var(--accent-ink); }
.rpch-btn.rpch-pri:hover { background: var(--accent-hover); }
.rpch-btn.rpch-sm { min-height: 32px; padding: 0 12px; font-size: 13px; }
.rpch-btn .rpch-ic { width: 16px; height: 16px; }
.rpch-btn:is([disabled], [aria-disabled="true"]) { opacity: .5; cursor: default; pointer-events: none; }
.rpch-link { display: inline-flex; align-items: center; gap: 6px; border: 0; background: none; padding: 0; min-height: 32px; font-weight: 600; font-size: 13.5px; cursor: pointer; text-align: start; }
.rpch-app .rpch-link { color: var(--accent-text); }
.rpch-app .rpch-link.rpch-del { color: var(--err); }
.rpch-app .rpch-link[disabled] { color: var(--muted); cursor: default; }
.rpch-link:hover:not([disabled]) { text-decoration: underline; }
.rpch-link .rpch-ic { width: 16px; height: 16px; }
.rpch-ib { width: 34px; height: 34px; display: inline-grid; place-items: center; border: 0; border-radius: 8px; background: none; cursor: pointer; flex: none; }
.rpch-app .rpch-ib { color: var(--ink-2); }
.rpch-ib:hover { background: var(--hover); }
.rpch-ib[disabled] { opacity: .3; cursor: default; background: none; }
.rpch-ib .rpch-ic { width: 17px; height: 17px; }
.rpch-pill { display: inline-block; padding: 0 9px; border-radius: 999px; font-size: 12px; font-weight: 600; line-height: 21px; background: var(--bg-3); color: var(--ink-2); white-space: nowrap; }
.rpch-pill.rpch-ok { background: var(--ok-soft); color: var(--ok); }
.rpch-pill.rpch-info { background: var(--info-soft); color: var(--info); }
.rpch-note { display: flex; gap: 12px; padding: 13px 16px; border-radius: 10px; background: var(--info-soft); --ic-cut: var(--info-soft); }
.rpch-note > .rpch-ic { color: var(--info); margin-top: 1px; }
.rpch-note.rpch-warn { background: var(--warn-soft); --ic-cut: var(--warn-soft); }
.rpch-note.rpch-warn > .rpch-ic { color: var(--warn); }
.rpch-note b { display: block; }
.rpch-note + .rpch-code { margin-top: 10px; }

.rpch-sw { position: relative; width: 40px; height: 24px; flex: none; display: inline-block; }
.rpch-sw input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; z-index: 1; }
.rpch-sw i { position: absolute; inset: 0; border-radius: 99px; background: var(--bg-3); border: 1px solid var(--field-line); }
.rpch-sw i::after { content: ""; position: absolute; top: 3px; inset-inline-start: 3px; width: 16px; height: 16px; border-radius: 50%; background: var(--ink-2); transition: inset-inline-start 150ms; }
.rpch-sw input:checked + i { background: var(--accent); border-color: var(--accent); }
.rpch-sw input:checked + i::after { background: var(--accent-ink); inset-inline-start: 19px; }
.rpch-sw input:focus-visible + i { outline: 2px solid var(--accent); outline-offset: 2px; }
.rpch-tog { display: flex; gap: 16px; align-items: flex-start; padding: 16px 20px; }
.rpch-tog > div { flex: 1; min-width: 0; }
.rpch-seg { display: inline-flex; flex-wrap: wrap; padding: 3px; gap: 2px; background: var(--bg-2); border: 1px solid var(--line); border-radius: 8px; justify-self: start; }
.rpch-seg button { border: 0; background: none; min-height: 32px; padding: 0 13px; border-radius: 6px; font-size: 13.5px; font-weight: 600; cursor: pointer; }
.rpch-app .rpch-seg button { color: var(--muted); }
.rpch-app .rpch-seg [aria-pressed="true"] { background: var(--card); color: var(--ink); box-shadow: 0 1px 2px rgba(11, 27, 51, .25); }
.rpch-check { display: flex; gap: 9px; align-items: center; min-height: 34px; }
.rpch-check input { width: 17px; height: 17px; accent-color: var(--accent); margin: 0; flex: none; }

.rpch-branch { display: flex; align-items: center; gap: 12px; padding: 14px 16px; }
.rpch-mv { display: grid; }
.rpch-mv .rpch-ib { width: 28px; height: 24px; }
.rpch-who { flex: 1; min-width: 0; }
.rpch-who p { color: var(--muted); font-size: 13.5px; text-align: start; overflow-wrap: anywhere; }
.rpch-name { border: 0; background: none; padding: 0; margin-inline-end: 8px; font-weight: 700; font-size: 15.5px; cursor: pointer; text-align: start; overflow-wrap: anywhere; }
.rpch-app .rpch-name:hover { color: var(--accent-text); }
.rpch-off .rpch-name { color: var(--muted); }
.rpch-acts { display: flex; gap: 14px; }

.rpch-day { display: grid; grid-template-columns: 40px 88px minmax(0, 1fr) auto; gap: 10px; align-items: start; padding: 10px 16px; }
.rpch-day > .rpch-sw { margin-top: 7px; }
.rpch-day > .rpch-link { min-height: 38px; }
.rpch-day > b { line-height: 38px; font-weight: 600; }
.rpch-ranges { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; min-height: 38px; }
.rpch-rg { display: inline-flex; align-items: center; gap: 5px; }
.rpch-app .rpch-rg input { width: 70px; min-height: 36px; padding: 4px; text-align: center; font-variant-numeric: tabular-nums; }
.rpch-copy { grid-column: 1 / -1; background: var(--accent-50); border-radius: 10px; padding: 12px 14px; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.rpch-chip { min-height: 34px; padding: 0 12px; border-radius: 999px; border: 1px solid var(--field-line); background: var(--card); font-size: 13.5px; cursor: pointer; }
.rpch-app .rpch-chip[aria-pressed="true"] { background: var(--accent-soft); border-color: var(--accent); color: var(--accent-text); font-weight: 600; }
.rpch-date { display: grid; grid-template-columns: 156px 156px minmax(0, 1fr) 34px; gap: 10px; align-items: end; padding: 12px 16px; }
.rpch-date .rpch-ranges { grid-column: 1 / -1; }

.rpch-ch { display: grid; grid-template-columns: 24px 108px minmax(0, 1fr) auto; gap: 4px 12px; align-items: center; padding: 11px 16px; }
.rpch-ch > .rpch-ic, .rpch-line > .rpch-ic { color: var(--ink-2); }
.rpch-ch > b { font-weight: 600; font-size: 14px; }
.rpch-do { display: flex; align-items: center; gap: 4px; }
.rpch-fb { grid-column: 3 / -1; font-size: 13px; overflow-wrap: anywhere; }
.rpch-fb:empty { display: none; }
.rpch-good { color: var(--ok); }
.rpch-line { display: flex; align-items: center; gap: 12px; padding: 9px 16px; }
.rpch-line > .rpch-f { width: 140px; flex: none; }
.rpch-grow { flex: 1; min-width: 0; font-weight: 600; }
.rpch-grow input { font-weight: 400; }
.rpch-more { padding: 10px 16px; }
.rpch-pick { display: flex; align-items: center; gap: 6px; }
.rpch-an { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 9px 16px; }
.rpch-an code { font: inherit; font-weight: 600; font-size: 13.5px; text-align: start; overflow-wrap: anywhere; }
.rpch-app[dir="rtl"] .rpch-an code { text-align: right; }
.rpch-an span { text-align: start; }
.rpch-colors { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.rpch-colors button { width: 36px; height: 36px; border-radius: 50%; border: 1px solid var(--field-line); cursor: pointer; padding: 0; }
.rpch-colors [aria-pressed="true"] { box-shadow: 0 0 0 2px var(--card), 0 0 0 4px var(--accent); }
.rpch-colors input { width: 44px; height: 36px; border: 1px solid var(--field-line); border-radius: 8px; padding: 3px; background: var(--field); cursor: pointer; display: block; }
.rpch-app input[type="range"] { width: 100%; accent-color: var(--accent); min-height: 36px; margin: 0; }
.rpch-code { display: flex; gap: 12px; align-items: flex-start; justify-content: space-between; padding: 14px 16px; background: var(--card); border: 1px solid var(--line); border-radius: 10px; }
.rpch-code pre { min-width: 0; font: 13px/1.6 ui-monospace, SFMono-Regular, Menlo, monospace; white-space: pre-wrap; overflow-wrap: anywhere; text-align: left; }
.rpch-code + .rpch-help { margin-top: 10px; }
.rpch-by { margin-top: 36px; color: var(--muted); font-size: 13px; }

.rpch-aside { min-width: 0; background: var(--bg-2); border-inline-start: 1px solid var(--line); }
.rpch-stick { position: sticky; top: 0; height: clamp(420px, calc(100vh - 230px), 860px); padding: 16px; display: flex; flex-direction: column; gap: 12px; }
.rpch-asidetop { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
.rpch-asidetop h3 { font-size: 15px; font-weight: 700; }
.rpch-room { flex: 1; min-height: 0; display: grid; place-items: center; overflow: hidden; }
.rpch-device { position: relative; overflow: hidden; background: #fff; border-radius: 12px; box-shadow: 0 8px 30px rgba(11, 27, 51, .16); }
.rpch-device.rpch-phone { border: 7px solid #101722; border-radius: 32px; }
.rpch-device iframe { position: absolute; top: 0; left: 0; border: 0; transform-origin: 0 0; color-scheme: light; }

.rpch-bar { position: sticky; bottom: 0; z-index: 5; background: var(--card); border-top: 1px solid var(--line); box-shadow: 0 40px 0 var(--bg); }
.rpch-save { display: flex; align-items: center; gap: 12px; padding: 12px 28px; }
.rpch-save [role="status"] { color: var(--muted); font-size: 13.5px; margin-inline-end: auto; }
.rpch-swap { display: none; }
.rpch-problem { display: flex; flex-wrap: wrap; gap: 10px 16px; align-items: center; justify-content: space-between; padding: 11px 28px; background: var(--err-soft); color: var(--err); font-weight: 600; }

@container rpch (max-width: 1000px) {
.rpch-cols { grid-template-columns: minmax(0, 1fr); }
.rpch-aside { display: none; border: 0; }
.rpch-previewing .rpch-aside { display: block; }
.rpch-previewing .rpch-col { display: none; }
.rpch-previewing .rpch-main { order: 1; }
.rpch-swap { display: inline-flex; }
}
@container rpch (max-width: 640px) {
.rpch-tabs { padding-inline: 8px; }
.rpch-col { padding: 20px 14px 28px; }
.rpch-off-now, .rpch-save, .rpch-problem { padding-inline: 14px; }
.rpch-grid { grid-template-columns: minmax(0, 1fr); }
.rpch-btn, .rpch-btn.rpch-sm, .rpch-link, .rpch-chip, .rpch-seg button, .rpch-tabs button { min-height: 44px; }
.rpch-ib { width: 44px; height: 44px; }
.rpch-mv .rpch-ib { width: 40px; height: 34px; }
.rpch-app :is(input[type="text"], input[type="date"], select, textarea) { font-size: 16px; min-height: 44px; }
.rpch-branch { flex-wrap: wrap; }
.rpch-who { flex-basis: calc(100% - 60px); }
.rpch-acts { margin-inline-start: 52px; }
.rpch-day { grid-template-columns: 40px minmax(0, 1fr) auto; }
.rpch-day .rpch-ranges { grid-column: 1 / -1; grid-row: 2; }
.rpch-date { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
.rpch-ch { grid-template-columns: 24px minmax(0, 1fr) auto; }
.rpch-ch > label.rpch-i:not(:nth-child(2)) { grid-column: 1 / -1; grid-row: 2; }
.rpch-fb { grid-column: 1 / -1; }
.rpch-an { grid-template-columns: minmax(0, 1fr) auto; }
.rpch-an span { grid-column: 1; }
.rpch-an .rpch-btn { grid-column: 2; grid-row: 1 / span 2; }
.rpch-line { flex-wrap: wrap; }
}
@media (prefers-reduced-motion: reduce) { .rpch-sw i::after { transition: none; } }
`;
