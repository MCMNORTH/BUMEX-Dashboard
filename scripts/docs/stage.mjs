// What a documentation scenario does in the page (scripts/docs/shots.mjs): open an address as someone, in a language;
// click, type, hover; outline what the reader is to use, with a number when the article counts them; crop.
//
// A target is a CSS selector, or { sel, text } (the first visible element matching sel whose text includes text; without
// sel, the smallest visible element with that text), or { label } (an aria-label that includes it); { within: target }
// looks inside another target only; { smallest: true } takes the innermost match (nested cards). In marks, a target
// may carry n (the number drawn beside it) and pad.

const READY = "document.readyState === 'complete' && Boolean(document.querySelector('.rail')) && document.body.innerText.length > 60 && !document.querySelector('.loading, [aria-busy=\"true\"]')";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// installed in the page once per load: finding a target, drawing the marks
const INSTALL = `(() => {
  if (window.__docs) return true;
  const visible = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const find = (t) => {
    if (typeof t === 'string') return [...document.querySelectorAll(t)].find(visible) || null;
    const root = t.within ? find(t.within) : document;
    if (!root) return null;
    let list = [...root.querySelectorAll(t.sel || (t.label ? '[aria-label]' : '*'))].filter(visible);
    if (t.label) list = list.filter((e) => (e.getAttribute('aria-label') || '').includes(t.label));
    if (t.text) list = list.filter((e) => [].concat(t.text).every((x) => (e.innerText || e.textContent || '').includes(x)));
    if (t.sel && !t.smallest) return list[0] || null;
    return list.sort((a, b) => { const x = a.getBoundingClientRect(), y = b.getBoundingClientRect(); return x.width * x.height - y.width * y.height; })[0] || null;
  };
  const style = document.createElement('style');
  style.textContent = '.docs-frame{position:fixed;z-index:2147483646;pointer-events:none;border:2.5px solid #d83b01;border-radius:4px;box-shadow:0 0 0 2px rgba(255,255,255,.85)}'
    + '.docs-badge{position:fixed;z-index:2147483647;pointer-events:none;min-width:22px;height:22px;padding:0 6px;border-radius:11px;background:#d83b01;color:#fff;font:600 12px/22px "Segoe UI",system-ui,sans-serif;text-align:center;box-shadow:0 0 0 2px #fff,0 2px 6px rgba(0,0,0,.3)}'
    + '*,*::before,*::after{caret-color:transparent!important}';
  document.head.appendChild(style);
  window.__docs = {
    find,
    rect: (t) => { const e = find(t); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; },
    clear: () => document.querySelectorAll('.docs-frame, .docs-badge').forEach((n) => n.remove()),
    mark: (marks) => {
      window.__docs.clear();
      const missing = [];
      for (const m of marks) {
        const e = find(m);
        if (!e) { missing.push(typeof m === 'string' ? m : JSON.stringify(m)); continue; }
        const r = e.getBoundingClientRect();
        const pad = m.pad ?? 3;
        const f = document.createElement('div');
        f.className = 'docs-frame';
        Object.assign(f.style, { left: (r.left - pad) + 'px', top: (r.top - pad) + 'px', width: (r.width + pad * 2) + 'px', height: (r.height + pad * 2) + 'px' });
        document.body.appendChild(f);
        if (m.n !== undefined) {
          const b = document.createElement('div');
          b.className = 'docs-badge';
          b.textContent = String(m.n);
          const left = m.badge === 'right' ? r.right + pad - 4 : m.badge === 'below' ? r.left + r.width / 2 - 11 : r.left - pad - 11;
          const top = m.badge === 'below' ? r.bottom + pad + 2 : r.top - pad - 11;
          Object.assign(b.style, { left: Math.max(2, Math.min(window.innerWidth - 26, left)) + 'px', top: Math.max(2, Math.min(window.innerHeight - 24, top)) + 'px' });
          document.body.appendChild(b);
        }
      }
      return missing;
    },
  };
  return true;
})()`;

export function helpers(tab, { lang, cookies, view, db }) {
  const js = (value) => JSON.stringify(value);
  const install = () => tab.evaluate(INSTALL);
  const self = {
    lang,
    db, // the throwaway database, to read an id or a link the scenario needs
    say: (fr, en) => (lang === "fr" ? fr : en),
    sleep,
    tab,
    // bare: a page outside the app (the public invoice), no rail to wait for
    async open(who, path = "/vanguard", ready, { bare = false } = {}) {
      if (!cookies[who]) throw new Error(`no session for ${who}`);
      await tab.signIn(cookies[who]);
      await tab.setCookie("bumex-locale", lang);
      // light theme, the drawer open with its labels (the person's choices, kept by the browser: lib/theme.ts, store.ts)
      await tab.go("/login");
      // every shot starts from the same browser: nothing remembered from the one before (a help left open…)
      await tab.evaluate("localStorage.clear(), sessionStorage.clear(), localStorage.setItem('bumex-theme', 'light'), localStorage.setItem('bumex-vanguard-prefs', JSON.stringify({ sidebarOpen: true, nav: 2 })), true");
      await tab.go(path);
      if (!(await tab.until(bare ? "document.readyState === 'complete'" : READY, 30_000))) throw new Error(`${path} did not finish loading`);
      if (ready && !(await tab.until(typeof ready === "function" ? ready(self) : ready, 20_000))) throw new Error(`${path}: not ready (${ready})`);
      await sleep(700);
      await install();
    },
    // wait until the page has stopped moving: no loading shape, animations finished, nothing focused
    async settle() {
      await tab.until(`!document.querySelector('.loading, [aria-busy="true"]')`, 10_000);
      await sleep(350);
      await tab.evaluate("document.getAnimations().forEach((a) => { try { a.finish(); } catch { /* endless */ } }), true").catch(() => undefined);
      await install();
    },
    async wait(expression, timeout = 15_000) {
      if (!(await tab.until(expression, timeout))) throw new Error(`waited for ${expression}`);
    },
    async exists(target) {
      await install();
      return Boolean(await tab.evaluate(`Boolean(window.__docs.find(${js(target)}))`));
    },
    async click(target, { wait = 500 } = {}) {
      await install();
      const ok = await tab.evaluate(`(() => { const e = window.__docs.find(${js(target)}); if (!e) return false; e.scrollIntoView({ block: 'nearest' }); e.click(); return true; })()`);
      if (!ok) throw new Error(`nothing to click: ${js(target)}`);
      await sleep(wait);
      await install();
    },
    // a real click of the mouse (menus that open on the pointer, as Radix's)
    async press(target, { wait = 500 } = {}) {
      await install();
      const r = await tab.evaluate(`(() => { const e = window.__docs.find(${js(target)}); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
      if (!r) throw new Error(`nothing to press: ${js(target)}`);
      for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await tab.send("Input.dispatchMouseEvent", { type, x: r.x, y: r.y, button: "left", buttons: type === "mousePressed" ? 1 : 0, clickCount: 1, pointerType: "mouse" });
      await sleep(wait);
      await install();
    },
    // a file given to a file input (even a hidden one), as if picked by the person
    async upload(selector, file, { wait = 1200 } = {}) {
      const r = await tab.send("Runtime.evaluate", { expression: `document.querySelector(${js(selector)})` });
      const objectId = r.result?.result?.objectId;
      if (!objectId) throw new Error(`no file input: ${selector}`);
      await tab.send("DOM.enable");
      await tab.send("DOM.setFileInputFiles", { files: [file], objectId });
      await sleep(wait);
      await install();
    },
    // a click on the page's title: a list left open by a field (an account picker) closes, nothing else changes
    async dismiss() {
      await self.press(".sheet-head h1", { wait: 300 }).catch(() => undefined);
    },
    // types into a field as a person would (React sees each change)
    async type(target, text, { wait = 400 } = {}) {
      await install();
      const ok = await tab.evaluate(`(() => {
        const e = window.__docs.find(${js(target)}); if (!e) return false;
        e.focus();
        const proto = e instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : e instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
        Object.getOwnPropertyDescriptor(proto, 'value').set.call(e, ${js(text)});
        e.dispatchEvent(new Event('input', { bubbles: true }));
        e.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      })()`);
      if (!ok) throw new Error(`no field: ${js(target)}`);
      await sleep(wait);
    },
    async key(key, { wait = 400 } = {}) {
      const codes = { Escape: 27, Enter: 13, ArrowDown: 40 };
      await tab.send("Input.dispatchKeyEvent", { type: "keyDown", key, windowsVirtualKeyCode: codes[key] ?? 0 });
      await tab.send("Input.dispatchKeyEvent", { type: "keyUp", key, windowsVirtualKeyCode: codes[key] ?? 0 });
      await sleep(wait);
    },
    async hover(target, { wait = 600 } = {}) {
      await install();
      const r = await tab.evaluate(`window.__docs.rect(${js(target)})`);
      if (!r) throw new Error(`nothing to hover: ${js(target)}`);
      await tab.hover(r.x + r.width / 2, r.y + r.height / 2);
      await sleep(wait);
    },
    async mark(marks) {
      await install();
      return tab.evaluate(`window.__docs.mark(${js(marks)})`);
    },
    // the part of the screen to keep: a target (its box), several ({ union: [...] }), or x/y/width/height; pad around it
    async region(clip) {
      await install();
      const pad = clip.pad ?? 12;
      let box;
      if ("width" in clip && "x" in clip) box = clip;
      else {
        const targets = clip.union ?? [clip.target ?? clip];
        // the first target in sight (a card below the fold is scrolled to)
        await tab.evaluate(`(() => { const e = window.__docs.find(${js(targets[0])}); if (e) e.scrollIntoView({ block: 'nearest' }); return true; })()`);
        await sleep(250);
        const rects = (await Promise.all(targets.map((t) => tab.evaluate(`window.__docs.rect(${js(t)})`)))).filter(Boolean);
        if (!rects.length) throw new Error(`nothing to crop to: ${js(clip)}`);
        const left = Math.min(...rects.map((r) => r.x)), top = Math.min(...rects.map((r) => r.y));
        const right = Math.max(...rects.map((r) => r.x + r.width)), bottom = Math.max(...rects.map((r) => r.y + r.height));
        box = { x: left, y: top, width: right - left, height: bottom - top };
      }
      const x = Math.max(0, Math.floor(box.x - pad)), y = Math.max(0, Math.floor(box.y - pad));
      const width = Math.min(view.width - x, Math.ceil(box.width + pad * 2) + (clip.extendRight ?? 0));
      const height = Math.min(view.height - y, Math.ceil(box.height + pad * 2) + (clip.extendDown ?? 0));
      return { x, y, width, height };
    },
  };
  return self;
}
