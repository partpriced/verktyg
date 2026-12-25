/* Image to 3D: the page as the suite's View · Panel (shared/frame): the 3D view in the middle, the settings (Picture,
 * Depth, Subject, Output, Controls) in the panel on the right, the exports as its Result section and "Open in 3D Modeller"
 * stuck to its foot (the suite rule, shared/frame/HANDOFF.md). Phones: the panel is a bottom sheet whose foot (Settings +
 * Open in 3D Modeller) always shows. The header is the shared app bar (shared/appbar): the home link, the name, and Open
 * image… and From Files… as its actions (in its ⋯ menu when the window is narrow). Runs before app/main.js, which
 * wires and enables #btnObj, #btnGlb and #btnSend (drawn once here, never redrawn) and gives the actions their steps
 * (TlbxImg3D.app.pick, .fromDrive). Classic script. */
(function (g) {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const t = (k) => (g.TlbxI18n ? g.TlbxI18n.t(k) : k);
  const app = () => (g.TlbxImg3D && g.TlbxImg3D.app) || {};
  const NAME = 'Image to 3D';   // i18n-ignore: the app's name (the app list's, tlbxAppName, when the page has it)
  const bar = g.TlbxAppBar.mount($('bar'), { home: '../', title: g.tlbxAppName ? g.tlbxAppName('img3d') : NAME });
  bar.element.querySelector('.sab-name').setAttribute('data-app-name', 'img3d');
  const home = bar.element.querySelector('a.brand');
  home.setAttribute('data-i18n-attr', 'title:img3d.app.home;aria-label:img3d.app.home');
  /** The bar's two actions, in the current language. Their buttons keep the ids the tour and the tests know. */
  function actions() {
    bar.setActions([
      { id: 'open', label: t('img3d.app.open'), icon: 'open', onClick: () => app().pick() },
      { id: 'drive', label: t('img3d.app.drive'), onClick: () => app().fromDrive() },
    ]);
    const b = (id) => bar.element.querySelector(`.sab-actions [data-id="${id}"]`);
    b('open').id = 'btnOpen'; b('open').title = t('img3d.app.open_tip');
    b('drive').id = 'btnDrive'; b('drive').title = t('img3d.app.drive_title');
    home.title = t('img3d.app.home'); home.setAttribute('aria-label', t('img3d.app.home'));
  }
  actions();
  const fr = g.TlbxFrame.mount($('work'), {
    list: null, view: $('stage'), panel: $('panel'), phone: '(max-width: 720px)',
    panelLabel: 'img3d.app.settings',   // a key: the frame reads it again on a language change
    storageKey: 'img3d', button: bar.element, phoneButton: false, width: 280, min: 240,
  });
  const panel = g.TlbxFrame.panel($('panel'), { title: t('img3d.app.panel_title') });
  const groups = [...$('panel').querySelectorAll('.i3-group')];
  // built again on a language change: the section titles and the phone's Settings button read the current language
  function draw() {
    panel.setTitle(t('img3d.app.panel_title'));
    panel.render([
      ...groups.map((gr) => ({ title: t(gr.dataset.key), key: gr.dataset.title, settings: gr })),
      { title: t('img3d.group.result'), key: 'result', actions: [{ el: $('btnObj') }, { el: $('btnGlb') }] },
    ]);
    panel.footer([{ el: $('btnSend') }], { more: t('img3d.app.settings') });
  }
  draw();
  if (g.TlbxI18n && g.TlbxI18n.on) g.TlbxI18n.on(() => { draw(); actions(); });
  (g.TlbxImg3D = g.TlbxImg3D || {}).layout = { frame: fr, panel, bar };
})(typeof window !== 'undefined' ? window : globalThis);
