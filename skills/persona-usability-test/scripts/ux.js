function findTab(chrome, id) {
  const ws = chrome.windows();
  for (let w = 0; w < ws.length; w++) {
    const ts = ws[w].tabs();
    for (let t = 0; t < ts.length; t++) {
      if (String(ts[t].id()) === String(id)) return { win: ws[w], tab: ts[t], index: t + 1 };
    }
  }
  throw new Error("tab " + id + " not found (closed?) - reopen with: ux.sh open <url>");
}

function exec(chrome, id, code) {
  const { tab } = findTab(chrome, id);
  const r = chrome.execute(tab, { javascript: code });
  return r === undefined || r === null ? "" : String(r);
}

const SNAP = `(() => {
  const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const sel = 'a[href],button,input,textarea,select,[role=button],[role=link],[role=tab],[role=menuitem],[role=option],[role=switch],[role=checkbox],[role=combobox],[contenteditable=true],summary';
  const els = [...document.querySelectorAll(sel)].filter(vis);
  let n = 0; const items = [];
  document.querySelectorAll('[data-ux]').forEach(e => e.removeAttribute('data-ux'));
  for (const el of els) {
    n++; el.setAttribute('data-ux', n);
    const tag = el.tagName.toLowerCase();
    const role = el.getAttribute('role') || tag;
    let label = (el.getAttribute('aria-label') || el.innerText || el.value || el.getAttribute('placeholder') || el.getAttribute('title') || el.getAttribute('href') || '').replace(/\\s+/g, ' ').trim().slice(0, 80);
    const extra = [];
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') extra.push('disabled');
    if (el.getAttribute('aria-expanded')) extra.push('expanded=' + el.getAttribute('aria-expanded'));
    if (el.getAttribute('aria-selected') === 'true' || el.getAttribute('aria-checked') === 'true' || el.getAttribute('data-state') === 'active' || el.getAttribute('data-state') === 'checked') extra.push('selected');
    if (tag === 'input') extra.push('type=' + (el.type || 'text'));
    if (tag === 'a') extra.push('href=' + (el.getAttribute('href') || '').slice(0, 60));
    items.push('[' + n + '] ' + role + ' "' + label + '"' + (extra.length ? ' (' + extra.join(', ') + ')' : ''));
  }
  const text = (document.body.innerText || '').replace(/\\n{2,}/g, '\\n').slice(0, MAXTEXT);
  return 'URL: ' + location.href + '\\nTITLE: ' + document.title + '\\nSCROLL: ' + Math.round(scrollY) + '/' + Math.round(document.documentElement.scrollHeight - innerHeight) + '\\n--- VISIBLE TEXT ---\\n' + text + '\\n--- INTERACTIVE ELEMENTS ---\\n' + items.slice(0, 250).join('\\n');
})()`;

function run(argv) {
  const chrome = Application("Google Chrome");
  const op = argv[0];
  if (op === "setup") {
    const w = chrome.Window().make();
    w.tabs[0].url = argv[1];
    return String(w.id());
  }
  if (op === "open") {
    const winId = argv[1];
    const w = chrome.windows.byId(Number(winId));
    const t = chrome.Tab({ url: argv[2] });
    const before = new Set(w.tabs().map((x) => String(x.id())));
    w.tabs.push(t);
    try { const id = t.id(); if (id) return String(id); } catch (e) {}
    const fresh = w.tabs().map((x) => String(x.id())).filter((id) => !before.has(id));
    return fresh[fresh.length - 1] || "open failed";
  }
  if (op === "nav") { findTab(chrome, argv[1]).tab.url = argv[2]; delay(3); return "ok"; }
  if (op === "close") { findTab(chrome, argv[1]).tab.close(); return "closed"; }
  if (op === "snap") return exec(chrome, argv[1], SNAP.replace("MAXTEXT", argv[2] || "6000"));
  if (op === "js") return exec(chrome, argv[1], argv[2]);
  if (op === "click") {
    return exec(chrome, argv[1], `(() => { const el = document.querySelector('[data-ux="${argv[2]}"]'); if (!el) return 'no element ${argv[2]} - run snap again'; el.scrollIntoView({block:'center'}); const o = {bubbles:true, cancelable:true, view:window}; el.dispatchEvent(new PointerEvent('pointerdown', o)); el.dispatchEvent(new MouseEvent('mousedown', o)); el.dispatchEvent(new PointerEvent('pointerup', o)); el.dispatchEvent(new MouseEvent('mouseup', o)); el.click(); return 'clicked ' + (el.innerText || el.getAttribute('aria-label') || el.tagName).trim().slice(0,60); })()`);
  }
  if (op === "type") {
    const text = JSON.stringify(argv[3]);
    return exec(chrome, argv[1], `(() => { const el = document.querySelector('[data-ux="${argv[2]}"]'); if (!el) return 'no element ${argv[2]} - run snap again'; el.focus(); const v = ${text};
      if (el.isContentEditable) { document.execCommand('selectAll'); document.execCommand('insertText', false, v); return 'typed (contenteditable)'; }
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
      el.dispatchEvent(new Event('input', {bubbles:true})); el.dispatchEvent(new Event('change', {bubbles:true})); return 'typed'; })()`);
  }
  if (op === "enter") {
    return exec(chrome, argv[1], `(() => { const el = document.querySelector('[data-ux="${argv[2]}"]') || document.activeElement; el.focus(); const o = {key:'Enter', code:'Enter', keyCode:13, which:13, bubbles:true, cancelable:true}; el.dispatchEvent(new KeyboardEvent('keydown', o)); el.dispatchEvent(new KeyboardEvent('keypress', o)); el.dispatchEvent(new KeyboardEvent('keyup', o)); return 'enter sent'; })()`);
  }
  if (op === "scroll") return exec(chrome, argv[1], `scrollBy(0, ${Number(argv[2]) || 600}); document.querySelectorAll('main, [data-radix-scroll-area-viewport], .overflow-y-auto').forEach(e => e.scrollBy(0, ${Number(argv[2]) || 600})); 'scrolled'`);
  if (op === "activate") {
    const f = findTab(chrome, argv[1]);
    f.win.activeTabIndex = f.index;
    f.win.index = 1;
    chrome.activate();
    const b = f.win.bounds();
    return [b.x, b.y, b.width, b.height].join(",");
  }
  return "usage: setup|open|nav|close|snap|js|click|type|enter|scroll|activate";
}
