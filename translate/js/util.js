/* Translator: the one DOM lookup, the words (translate/i18n, shared/i18n) and the language of the page, shared by the
 * page's scripts. Classic script. Exposes TlbxTranslate.util: $(id), t(key, vars) (the key when the tables are missing),
 * onLang(fn), ui() (the page's language code), num(n), el(tag, attrs, ...kids), toast(msg, action). */
(function (g) {
  'use strict';
  const T = (g.TlbxTranslate = g.TlbxTranslate || {});
  const I = () => g.TlbxI18n;
  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : String(v));
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) n.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    return n;
  }
  T.util = {
    $: (id) => document.getElementById(id),
    t: (k, v) => (I() ? I().t(k, v) : k),
    onLang: (fn) => { if (I() && I().on) I().on(fn); },
    ui: () => (I() && I().get ? I().get() : document.documentElement.lang || 'en'),
    num: (n) => (I() && I().num ? I().num(n) : String(n)),
    el,
    toast: (msg, action) => { if (g.TlbxUI) g.TlbxUI.toast(msg, action ? 6000 : 3200, action || null); },
  };
})(window);
