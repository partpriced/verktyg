/* Archive Extractor: the sample archive for "Try it with a sample": a ZIP made in the page (core/zip-write.js) with folders,
 * three painted photos (shared/samples/samples.js), a packing list, a budget as CSV and a README, so a first visit sees
 * the tree, the previews and the extract buttons work on a real ZIP. Sample content is not translated (like every
 * sample document). Classic script; sets window.TlbxUnzip.sample: () → Promise<File[]>. */
(function (g) {
  'use strict';
  const U = (g.TlbxUnzip = g.TlbxUnzip || {});
  const TEXTS = {   // i18n-ignore: sample content
    'Sample trip/README.md': '# Sample trip\n\nA sample archive made in your browser by Archive Extractor.\nOpen the folders, look at the photos and notes, then extract what you need.\n',
    'Sample trip/Notes/Packing list.txt': 'Passport\nCharger\nRain jacket\nWalking shoes\nSunscreen\nA good book\n',
    'Sample trip/Notes/Budget.csv': 'Item,Cost\nTrain,84\nHostel (3 nights),126\nFood,90\nMuseum,18\n',
  };
  async function sample() {
    const w = U.zipWrite.create(), when = Date.now() - 3 * 86400000;
    await w.add({ name: 'Sample trip/', dir: true, time: when });
    for (const [name, body] of Object.entries(TEXTS)) await w.add({ name, data: body, time: when });
    const photos = g.TlbxSamples ? await g.TlbxSamples.photos(3, { width: 960, height: 640 }) : [];
    for (const p of photos) await w.add({ name: 'Sample trip/Photos/' + p.name, data: p, time: when });
    return [new File([w.finish('Made by Archive Extractor')], 'Sample trip.zip', { type: 'application/zip', lastModified: when })];   // i18n-ignore: sample content
  }
  U.sample = sample;
})(window);
