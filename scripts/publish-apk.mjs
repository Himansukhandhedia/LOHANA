/**
 * Puts the built APK where members can download it.
 *
 * Copies it into `public/app/` and writes `public/app/version.json` beside it.
 * The next deploy serves both, and a running app reads the JSON to notice it
 * has fallen behind — the only update mechanism there is without a store.
 *
 *   node scripts/publish-apk.mjs
 *   node scripts/publish-apk.mjs --notes "Event reports added"
 */
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

const notesIndex = process.argv.indexOf('--notes');
const notes = notesIndex > -1 ? (process.argv[notesIndex + 1] || '') : '';

const androidOut = join(root, 'android', 'app', 'build', 'outputs', 'apk');
const releaseApk = join(androidOut, 'release', 'app-release.apk');
const debugApk = join(androidOut, 'debug', 'app-debug.apk');

const source = existsSync(releaseApk) ? releaseApk : debugApk;
if (!existsSync(source)) {
  console.error('No APK found. Run `npm run mobile:apk` first.');
  process.exit(1);
}
if (source === debugApk) {
  console.warn('\n  Publishing a DEBUG apk. Members who install it will have to\n'
    + '  uninstall before they can ever accept a signed build.\n');
}

const publicApp = join(root, 'public', 'app');
mkdirSync(publicApp, { recursive: true });

// The filename carries the version so a member's browser cannot serve them a
// cached copy of last month's build under the same name.
const fileName = `lohana-${pkg.version}.apk`;
const target = join(publicApp, fileName);

// Old builds are removed: they are already in git history if anyone needs one,
// and every stale APK is another few megabytes in every future deploy.
for (const existing of readdirSync(publicApp)) {
  if (existing.endsWith('.apk') && existing !== fileName) {
    unlinkSync(join(publicApp, existing));
    console.log(`removed ${existing}`);
  }
}

copyFileSync(source, target);

const bytes = readFileSync(target);
const sha256 = createHash('sha256').update(bytes).digest('hex');

const release = {
  versionName: pkg.version,
  versionCode: Number(pkg.androidVersionCode || 1),
  apk: `/app/${fileName}`,
  size: statSync(target).size,
  // Published so a cautious member — or the committee — can confirm the file
  // that reached a phone is the file that left the build machine.
  sha256,
  notes,
  released: new Date().toISOString().slice(0, 10),
};

writeFileSync(join(publicApp, 'version.json'), `${JSON.stringify(release, null, 2)}\n`);

console.log(`\npublic/app/${fileName}  (${(release.size / 1048576).toFixed(1)} MB)`);
console.log(`version ${release.versionName}, build ${release.versionCode}`);
console.log(`sha256  ${sha256}`);
console.log('\nCommit and deploy. Members download it from /install.html\n');
