/* Image Editor: Hub integration. Open files from Files, send the image to other
 * ITpris Verktyg apps, and open whatever another app sent here (?drive=<id>).
 * Works without the hub (offline file, old browsers): every entry point checks for it. */
'use strict';

// The offline single-file edition has no Files (it lives with the website), so the hub is off there.
const hub = () => (document.documentElement.dataset.offline ? null : window.TlbxHub || null);
async function finishPending() {
  if (TE.el) await endTypeEdit();
  if (TRANSFORM.active) commitTransform();
}
async function docBlob(type) {
  await finishPending();
  if (type === 'image/vnd.adobe.photoshop') return new Blob([writePSD()], { type });
  return canvasToBlob(wmApplyExport(flattenCanvas(type === 'image/jpeg' ? '#fff' : null)), type, 0.92);
}
// Open from Files and ?drive=<id> are sources of the one intake (app/intake.js): a tab opened from a Drive file
// remembers its record (CUR.driveId), so Save writes back to that same file.
function openFromDrive(place) {
  return TlbxIntake.fromDrive({ to: 'imageeditor', mode: place ? 'add' : 'new', title: tr(place ? 'imageeditor.io.place_from_drive' : 'imageeditor.io.open_from_drive') });
}
/** File ▸ Save (Ctrl+S): writes the layered PSD back to the linked Drive file, or asks for a folder the first time. */
async function saveDrive() {
  if (!hub()) return savePSD();
  const H = hub(), blob = await docBlob('image/vnd.adobe.photoshop'), name = safeName() + '.psd';
  // A tab opened from a PSD Image Editor could not keep whole (rec.psdLost, io/files.js) asks once: a copy, or replace it.
  const pick = CUR.driveId && CUR.psdLost ? await askLossySave() : 'replace';
  if (!pick) return;
  if (pick === 'copy' || !CUR.driveId) { const id = await H.saveToDrive(blob, name, { from: 'imageeditor' }); if (!id) return; CUR.driveId = id; }
  else { if (!(await H.update(CUR.driveId, { blob, name, type: blob.type }))) await H.put(blob, { id: CUR.driveId, name, from: 'imageeditor' }); toast(tr('imageeditor.io.saved_to_drive', { name })); }
  CUR.psdLost = null;
  D.dirty = false; emit('docname');
}
/** Save a copy (a new Drive file, which the tab then saves to) or Replace the original; null when cancelled. */
function askLossySave() {
  return new Promise((res) => {
    let pick = null;
    TlbxUI.dialog({ title: tr('imageeditor.io.lossy_title'), body: tr('imageeditor.io.lossy_body', { what: psdLostText(CUR.psdLost) }),
      buttons: [{ label: tr('menu.cancel') }, { label: tr('imageeditor.io.lossy_replace'), danger: true, act: () => { pick = 'replace'; } },
        { label: tr('imageeditor.io.lossy_copy'), primary: true, act: () => { pick = 'copy'; } }],
      onClose: () => res(pick) });
  });
}
async function saveToDrive() {
  if (!hub()) return;
  await hub().put(await docBlob('image/png'), { name: safeName() + '.png', from: 'imageeditor' });
  toast(tr('imageeditor.io.saved_png_drive'));
}
/** The "Send to" submenu: one row per app that opens PNGs, plus a PSD copy into Files. */
function sendToMenu() {
  if (!hub()) return [{ label: tr('imageeditor.io.no_drive'), cmdId: 'ps.file-send-to-tlbx-drive-is-not-available-here', act: () => {}, en: () => false }];
  const rows = hub().sendMenuItems(() => docBlob('image/png'), () => safeName() + '.png', 'image/png');
  return rows.concat(['-', { label: tr('imageeditor.io.save_png_drive'), act: () => saveToDrive() }]);
}
/** Called once at boot: announce ourselves and open a file another app sent here (through the intake). */
async function hubBoot() {
  if (hub()) hub().register('imageeditor');
  const got = await TlbxIntake.launch({ to: 'imageeditor', mode: 'new' });
  return !!(got && got.added.length);
}
// Convert… in the header (shared/convert/provided.js): the open image, flattened, as PNG.
addEventListener('tlbx:convert-files', (e) => e.detail.provide(async () => (CUR ? [{ name: safeName() + '.png', blob: await docBlob('image/png') }] : null)));
