/* Image Compressor: what the page's scripts share. The words (compress/i18n, the shared tables: TlbxI18n; the key itself
 * when no table is loaded), file sizes in the reader's language, one DOM lookup and element maker (TlbxUI.el: names are
 * never parsed as HTML), and the settings kept in this browser. Classic script, first of the app's scripts; sets
 * TlbxCompress.t, fmtBytes, pct, $, el, onLang, store. */
(function (g) {
  'use strict';
  const S = (g.TlbxCompress = g.TlbxCompress || {});
  const I = () => g.TlbxI18n;
  S.t = (k, v) => (I() && I().t ? I().t(k, v) : k);
  const num = (x, d) => (I() && I().num ? I().num(Number(x.toFixed(d)), { minimumFractionDigits: d, maximumFractionDigits: d }) : x.toFixed(d));
  S.fmtBytes = (n) => S.size.bytes(n, num);
  /** "−83%" saved, "+12%" bigger, "0%". */
  S.pct = (before, after) => {
    const k = S.size.saving(before, after), p = Math.round(Math.abs(k) * 100);
    return p === 0 ? '0%' : (k > 0 ? '−' : '+') + num(p, 0) + '%';
  };
  S.$ = (id) => document.getElementById(id);
  S.el = (...a) => g.TlbxUI.el(...a);
  S.onLang = (fn) => (I() && I().on ? I().on(fn) : null);
  const KEY = 'tlbx.compress.settings';
  /** The settings this browser last used (a convenience only: a private window starts from the defaults). */
  S.store = {
    load() { try { return S.settings.normalize(JSON.parse(g.localStorage.getItem(KEY) || '{}')); } catch (e) { return S.settings.normalize({}); } },
    save(s) { try { g.localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* storage off: nothing kept */ } },
  };
})(window);
