/* ITpris Verktyg shell: the OS layer. Every app page loads it with one line:
 *   a script tag pointing at ../shell/shell.js          (pages in a folder)
 *   a script tag pointing at shell/shell.js             (the homepage)
 * It loads what it needs in order (brand, registry, TlbxUI, the language files, then shell/*.js and shell.css, skipping
 * what is already on the page; i18n.js then fetches English and the chosen language), applies the chosen language (TlbxI18n.apply) once the header is in, adds the Apps and Notifications buttons to the page header, and binds Ctrl+Space.
 * Options on the tag: data-no-header (no buttons), data-brand-src (see brand/brand.js).
 * Exposes window.TlbxShell (core helpers) and, once booted, TlbxShell.switcher / .drawer / .notify / .tabs.
 * Also loads the touch layer (shared/input: window.TlbxTouch).
 * Modules: shell/notify.js TlbxNotify · shell/layout.js TlbxLayout · shell/tabs.js TlbxOpenTabs ·
 *          shell/switcher.js TlbxSwitcher · shell/drawer.js TlbxDrawer · shell/header.js TlbxHeader. */
(function () {
  'use strict';
  if (window.TlbxShell) return;
  const me = document.currentScript;
  const ROOT = new URL('../', me && me.src ? me.src : location.href);
  const RECENT_KEY = 'tlbx.shell.recent.v1';

  function readRecent() {
    try {
      const env = JSON.parse(localStorage.getItem(RECENT_KEY) || 'null');
      if (env && env.v === 1 && Array.isArray(env.data)) return env.data.filter((x) => typeof x === 'string').slice(0, 8);
    } catch (e) { /* unreadable: no recents */ }
    return [];
  }
  function pushRecent(id) {
    const list = [id, ...readRecent().filter((x) => x !== id)].slice(0, 8);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify({ v: 1, data: list })); } catch (e) { /* storage blocked */ }
  }
  /** The registry in default order: the brand's appOrder first, then the registry's own order. */
  function sortedApps() {
    const reg = window.TLBX_APPS || [];
    const order = (window.TlbxBrand && window.TlbxBrand.order) || [];
    const rank = (a) => { const i = order.indexOf(a.id); return i < 0 ? 1e6 + reg.indexOf(a) : i; };
    return reg.slice().sort((a, b) => rank(a) - rank(b));
  }
  /** The registry app whose folder this page is in (longest path wins), or null on the homepage. The page's base address
   *  decides: a single-app site's root is its app's page with a base in the app's folder (tools/seo/mainapp.mjs). */
  function detectCurrent() {
    let best = null, len = -1;
    const here = new URL(document.baseURI).pathname;
    for (const a of window.TLBX_APPS || []) {
      if (!a.path || a.path.startsWith('#')) continue;
      const p = new URL(a.path, ROOT).pathname;
      if (here.startsWith(p) && p.length > len) { best = a; len = p.length; }
    }
    return best;
  }

  const S = {
    ROOT,
    currentApp: null,
    noHeader: !!(me && me.hasAttribute('data-no-header')),
    apps: sortedApps,
    brandOrder: () => (window.TlbxBrand && window.TlbxBrand.order) || [],
    appUrl: (app) => new URL(app.path, ROOT).href,
    navigate(url) { location.assign(window.TlbxParent ? window.TlbxParent.href(url) : url); },   // a hidden app's: on the parent site
    recent: readRecent,
    /** Loads a script by its site-root path (resolves true, or false when it fails): a module's late parts. */
    load: (src) => addScript(src),
    /** Text made safe inside HTML (the one escape of the shell's modules). */
    esc: (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]),
    ready: null,
  };
  window.TlbxShell = S;

  function addCss(href) {
    if (document.querySelector(`link[data-shell-css="${href}"]`)) return;
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = new URL(href, ROOT).href;
    l.dataset.shellCss = href;
    document.head.append(l);
  }
  function addScript(src, data) {
    return new Promise((res) => {
      const s = document.createElement('script');
      s.src = new URL(src, ROOT).href;
      s.async = false;
      if (data) Object.assign(s.dataset, data);
      s.onload = () => res(true);
      s.onerror = () => res(false);
      document.head.append(s);
    });
  }

  const queue = [];
  if (!window.TLBX_APPS) queue.push(['shared/apps.js']);
  if (!window.TlbxParent) queue.push(['shared/parent/parent.js']);   // a single-app site's links to its suite (after the registry)
  if (!window.TLBX_ICONS) queue.push(['shared/app-icons.js']); // before brand.js, which puts the app's icon in the header brand
  if (!window.TlbxBrand) queue.push(['brand/brand.js', { brandSrc: (me && me.dataset.brandSrc) || '' }]);
  if (!window.TlbxUI) { addCss('shared/tlbxui.css'); queue.push(['shared/tlbxui.js']); }
  // The language: i18n.js fetches its own tables (English and the chosen language), after this queue; S.ready waits for them.
  // a page with no app code: the shell's ui parts (header, drawer, theme names) at once, the rest on first use (shared/i18n/HANDOFF.md)
  if (!window.TlbxI18n) queue.push(['shared/i18n/i18n.js', { late: '1', uiParts: 'shell,shell2' }]);
  if (!window.TlbxLangSwitch) queue.push(['shared/i18n/switcher.js']);   // the header's language menu
  addCss('shell/shell.css');
  addCss('brand/brand.css');   // the brand link's app icon and badge
  addCss('shared/ui/hbtn.css');   // the look of every shared header button (Apps, the bell, Drive, Tour, View)
  if (!window.TlbxHbtn) queue.push(['shared/ui/hbtn.js']);
  // Touch and pen for every app (double tap, long press, pinch on surfaces, palm rejection): shared/input/HANDOFF.md
  if (!(window.TlbxTouch && window.TlbxTouch.ready)) { addCss('shared/input/touch.css'); queue.push(['shared/input/gesture.js'], ['shared/input/events.js'], ['shared/input/touch.js']); }
  if (!window.TlbxTyping) queue.push(['shared/input/typing.js']);   // the one "typing in a field" guard every shortcut asks
  if (!window.TlbxKeyboard) queue.push(['shared/input/keyboard.js']);   // typing stays above the on-screen keyboard
  if (!window.TlbxPWA) queue.push(['shared/pwa.js']);   // every app works offline after its first visit
  if (!window.TlbxTutorialVideo) queue.push(['shared/ui/video.js']);   // tutorial links play in a dialog on the page
  for (const m of ['notify', 'layout', 'tabs', 'switcher', 'drawer', 'header']) queue.push(['shell/' + m + '.js']);

  // All at once: the browser fetches them side by side and, as they are not async, runs them in this order (one
  // round trip in all, not one per file)
  S.ready = Promise.all(queue.map(([src, data]) => addScript(src, data))).then(() => window.TlbxI18n && window.TlbxI18n.ready()).then(() => {
    S.currentApp = detectCurrent();
    if (S.currentApp) pushRecent(S.currentApp.id);
    S.notify = window.TlbxNotify;
    S.tabs = window.TlbxOpenTabs;
    S.switcher = window.TlbxSwitcher;
    S.drawer = window.TlbxDrawer;
    S.layout = window.TlbxLayout;
    if (!S.noHeader && window.TlbxHeader) window.TlbxHeader.mount();
    if (window.TlbxI18n) window.TlbxI18n.apply(); // the chosen language, from the profile, on every shell page
    if (window.TlbxTutorialVideo) window.TlbxTutorialVideo.wire(document);
    // The offline worker: a page that mounts TlbxPWA itself (with its Install button) does so at load; the shell
    // registers it on every other page a moment later, so each app works offline after its first visit.
    const pwa = () => setTimeout(() => { const P = window.TlbxPWA; if (P && P.mounted && !P.mounted()) P.mount({}); }, 1500);
    if (document.readyState === 'complete') pwa(); else window.addEventListener('load', pwa, { once: true });
    // AI agents (WebMCP, shared/agent/boot.js): after the page has painted and loaded, when the browser is idle. It adds
    // "AI agents…" to Help and, only where the browser has the API and the setting is on, registers the app's tools.
    const agents = () => (window.requestIdleCallback ? requestIdleCallback(() => addScript('shared/agent/boot.js'), { timeout: 2000 }) : setTimeout(() => addScript('shared/agent/boot.js'), 300));
    if (document.readyState === 'complete') agents(); else window.addEventListener('load', agents, { once: true });
    return S;
  });
})();
