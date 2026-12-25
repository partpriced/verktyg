/* Checksum: the page as the suite's View · Panel (shared/frame): the file and its hash in the middle, and on the right the
 * Algorithm and the published hash to check against, with Copy hash stuck to the panel's foot (the suite rule,
 * shared/frame/HANDOFF.md). Phones: the panel is a bottom sheet whose foot (Settings + Copy hash) always shows. The
 * controls are the page's own (the panel adopts them); js/checksum.js wires them. Classic script, before checksum.js. */
(function (g) {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const t = (k) => (g.TlbxI18n ? g.TlbxI18n.t(k) : k);
  // the header (shared/appbar): the home link and the name, then the panel's show/hide button (TlbxFrame puts it in
  // .ck-tools), so a hidden panel (Ctrl+Alt+B, remembered) can always be brought back with Copy hash
  const bar = g.TlbxAppBar.mount($('ck-bar'), { home: '../', title: 'Checksum' });   // i18n-ignore: the app's name
  const tools = Object.assign(document.createElement('div'), { className: 'ck-tools' });
  bar.element.querySelector('.sab-actions').after(tools);
  const fr = g.TlbxFrame.mount($('ck-frame'), {
    list: null, view: $('ck-view'), panel: $('ck-side'), phone: '(max-width: 760px)', panelLabel: 'checksum.app.settings',
    storageKey: 'checksum', button: tools, phoneButton: false, width: 300, min: 260,
  });
  const panel = g.TlbxFrame.panel($('ck-side'), { title: 'Checksum' });
  const groups = [...$('ck-side').querySelectorAll('.ck-group')];
  // built again on a language change: the section titles and the phone's Settings button read the current language
  function draw() {
    panel.render(groups.map((gr) => ({ title: t(gr.dataset.key), key: gr.dataset.key, settings: gr })));
    panel.footer([{ el: $('ck-copy') }], { more: t('checksum.app.settings') });
  }
  draw();
  if (g.TlbxI18n && g.TlbxI18n.on) g.TlbxI18n.on(draw);
  g.TlbxChecksumFrame = { frame: fr, panel, bar };
})(typeof window !== 'undefined' ? window : globalThis);
