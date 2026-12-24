/* Video Editor: .videoedit project files. A store-only zip with project.json and every media file under
   media/<id>.<ext>, so a project moves between browsers and machines with its footage. */
(function () {
  'use strict';
  const SE = window.SE, U = SE.util, M = SE.model;
  const PJ = SE.project = {};
  PJ.MIME = 'application/x-videoedit';

  PJ.toBlob = async function (p = SE.doc) {
    const doc = M.snapshot(p);
    const entries = [{ name: 'project.json', data: new TextEncoder().encode(JSON.stringify({ app: 'videoedit', version: 1, saved: new Date().toISOString(), project: doc }, null, 1)) }];
    for (const m of p.media) {
      const it = SE.media.get(m.id);
      if (it && it.blob && it.blob.size) entries.push({ name: 'media/' + m.id + '.' + (U.ext(m.name) || 'bin'), data: it.blob });
    }
    return new Blob([await SE.zip.write(entries)], { type: PJ.MIME });
  };
  PJ.fileName = () => (U.baseName(SE.doc.name).replace(/[\\/:*?"<>|]+/g, '-') || 'project') + '.videoedit';
  /** Load a .videoedit Blob/File as the current project. */
  PJ.load = async function (blob) {
    const files = await SE.zip.read(blob);
    const j = files.get('project.json');
    if (!j) throw new Error('This file has no project.json');
    const data = JSON.parse(await j.text());
    if (!data || data.app !== 'videoedit' || !data.project) throw new Error('Not a Video Editor project');
    const doc = M.normalize(data.project);
    for (const m of doc.media) if (m.kind === 'image' && m.dur == null) m.dur = Infinity;
    const blobs = new Map();
    for (const [name, b] of files) {
      const mm = /^media\/([^.]+)\./.exec(name);
      if (mm) { const meta = doc.media.find((x) => x.id === mm[1]); blobs.set(mm[1], new File([b], meta ? meta.name : name, { type: meta ? meta.type : '' })); }
    }
    if (SE.player) SE.player.pause();
    SE.media.clear();
    SE.setDoc(doc);
    // Titles that use a font the app does not have: asked about once per opened project (the Fonts panel stays available).
    if (window.TlbxFonts) { const names = [...new Set(doc.clips.filter((c) => c.kind === 'title').map((c) => c.text.font))]; TlbxFonts.ready().then(() => TlbxFonts.askOnce({}, names, { standard: M.FONTS })).catch(() => {}); }
    await SE.media.restore(doc.media, blobs);
    SE.app.select([]);
    SE.emit('change', { label: U.t('videoedit.io.open_project'), history: true });
    SE.emit('settings', {});
    await SE.session.save();
    return doc;
  };
  // PJ.driveId: the Files record the open project came from (or was saved to). Save writes back to it.
  PJ.driveId = null;
  PJ.openFile = async function (file, driveId) {
    if (SE.doc.clips.length && !(await TlbxUI.confirm(U.t('videoedit.io.open_project'), U.t('videoedit.io.replace_with', { name: file.name }), U.t('videoedit.io.open')))) return;
    const dlg = SE.progress.open(U.t('videoedit.io.opening', { name: file.name }), { cancel: false });
    try { await PJ.load(file); PJ.driveId = driveId || null; SE.app.status(U.t('videoedit.io.opened', { name: file.name })); }
    catch (e) { console.error(e); TlbxUI.alert(U.t('videoedit.io.open_project'), U.t('videoedit.io.open_failed', { error: e.message })); }
    finally { dlg.close(); }
  };
  SE.act.openProject = () => SE.intake.openProject(); // a source of the one intake (io/intake.js)
  SE.act.downloadProject = async function () {
    const dlg = SE.progress.open(U.t('videoedit.io.saving_project'), { cancel: false });
    try { dlg.set(0.3, U.t('videoedit.io.packing_media')); TlbxUI.download(await PJ.toBlob(), PJ.fileName()); SE.session.kept(); SE.app.status(U.t('videoedit.io.saved', { name: PJ.fileName() })); }
    catch (e) { TlbxUI.alert(U.t('videoedit.io.save_project'), U.t('videoedit.io.save_failed', { error: e.message })); }
    finally { dlg.close(); }
  };
  // File ▸ Save: writes back to the linked Drive project (first time: asks for a folder); a download without Drive.
  SE.act.saveProject = async function () {
    if (!window.TlbxHub || SE.offline) return SE.act.downloadProject();
    const dlg = SE.progress.open(U.t('videoedit.io.saving_project_to_tlbx_drive'), { cancel: false });
    try {
      dlg.set(0.3, U.t('videoedit.io.packing_media'));
      const blob = await PJ.toBlob(), name = PJ.fileName();
      if (!PJ.driveId) { const id = await TlbxHub.saveToDrive(blob, name, { from: 'videoedit' }); if (id) { PJ.driveId = id; SE.session.kept(); } return; }
      if (!(await TlbxHub.update(PJ.driveId, { blob, name, type: blob.type }))) await TlbxHub.put(blob, { id: PJ.driveId, name, from: 'videoedit' });
      SE.session.kept(); SE.app.status(U.t('videoedit.io.saved_drive', { name }));
    } catch (e) { TlbxUI.alert(U.t('videoedit.io.save_project'), U.t('videoedit.io.save_failed', { error: e.message })); }
    finally { dlg.close(); }
  };
  // File ▸ Save project to Files…: a new Drive file in a folder of your choice, which Save then keeps writing to.
  SE.act.saveProjectDrive = async function () {
    if (!window.TlbxHub) return;
    try { const id = await TlbxHub.saveToDrive(await PJ.toBlob(), PJ.fileName(), { from: 'videoedit' }); if (id) { PJ.driveId = id; SE.session.kept(); } } catch (e) { TlbxUI.toast(U.t('videoedit.io.save_failed', { error: e.message })); }
  };
})();
