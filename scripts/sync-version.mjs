/**
 * Copies the version from package.json into the Android project.
 *
 * Two numbers have to agree for direct distribution to work at all:
 *
 *   versionName  what a member reads — "1.2.0"
 *   versionCode  an integer Android *requires* to increase on every build.
 *                Install an APK with a code equal to or lower than the one on
 *                the phone and Android refuses it, with an error that says
 *                nothing useful.
 *
 * Keeping both in package.json and writing them out here means one edit per
 * release instead of three files that drift.
 *
 *   node scripts/sync-version.mjs          bump the build number
 *   node scripts/sync-version.mjs --keep   same version, rebuild
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkgPath = join(root, 'package.json');
const gradlePath = join(root, 'android', 'app', 'build.gradle');

const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
const keep = process.argv.includes('--keep');

const current = Number(pkg.androidVersionCode || 0);
const next = keep ? Math.max(1, current) : current + 1;

pkg.androidVersionCode = next;
writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);

let gradle = readFileSync(gradlePath, 'utf8');
const before = gradle;
gradle = gradle
  .replace(/versionCode\s+\d+/, `versionCode ${next}`)
  .replace(/versionName\s+"[^"]*"/, `versionName "${pkg.version}"`);

if (gradle === before) {
  console.error('Could not find versionCode/versionName in android/app/build.gradle.');
  process.exit(1);
}
writeFileSync(gradlePath, gradle);

// Read back by vite.config.js so the running app knows its own build number
// and can compare itself against the published one.
process.stdout.write(`version ${pkg.version}, build ${next}\n`);
