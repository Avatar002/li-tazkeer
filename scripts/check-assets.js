// Fails the build when the two bundled alert sounds are missing, so you never ship a silent Adhan by accident.
// Set ALLOW_MISSING_AUDIO=1 to build anyway (the sounds can then be dropped into <install dir>/resources/audio later).
const { existsSync, statSync } = require('node:fs');
const { join } = require('node:path');

const dir = join(__dirname, '..', 'src', 'assets', 'audio');
const required = ['044--.mp3', 'saly-3ala-mo7amad.mp3'];
const missing = required.filter((f) => !existsSync(join(dir, f)) || statSync(join(dir, f)).size === 0);

if (missing.length === 0) {
  console.log('✔ audio assets found:', required.join(', '));
} else if (process.env.ALLOW_MISSING_AUDIO === '1') {
  console.warn(`⚠ building WITHOUT: ${missing.join(', ')} (alerts will be silent until the files are placed in resources/audio)`);
} else {
  console.error(`✖ Missing audio file(s) in src/assets/audio: ${missing.join(', ')}\n  Copy them there and re-run, or set ALLOW_MISSING_AUDIO=1 to build without them.`);
  process.exit(1);
}
