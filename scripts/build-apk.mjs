/**
 * Builds the APK members will install.
 *
 * Signed release build when `android/keystore.properties` exists, debug
 * otherwise — and it says loudly which one it made, because the difference
 * matters more than it looks. Android identifies an app by its signature: a
 * phone that installed the debug APK will *refuse* the release one, and the
 * member has to uninstall first. Handing round debug builds and switching
 * later means asking 250 families to uninstall and reinstall.
 *
 * Assumes the web build and `cap sync` have already run — `npm run mobile:apk`
 * chains all of it in order.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const androidDir = join(root, 'android');

const signed = existsSync(join(androidDir, 'keystore.properties'));
const task = signed ? 'assembleRelease' : 'assembleDebug';
const outputPath = signed
  ? join(androidDir, 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk')
  : join(androidDir, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');

if (!signed) {
  console.warn([
    '',
    '  No android/keystore.properties — building a DEBUG apk.',
    '',
    '  Fine for trying on your own phone. Do not circulate it: a phone that',
    '  installs a debug build cannot later accept a signed one without',
    '  uninstalling first. Create the keystore before sharing anything.',
    '',
  ].join('\n'));
}

const gradlew = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';

try {
  execFileSync(gradlew, [task, '--no-daemon'], {
    cwd: androidDir,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
} catch {
  console.error('\nGradle failed. If it says "invalid source release: 21",');
  console.error('install Android Studio — Capacitor 8 needs Java 21 and it bundles one.\n');
  process.exit(1);
}

if (!existsSync(outputPath)) {
  console.error(`\nBuild reported success but no APK at ${outputPath}\n`);
  process.exit(1);
}

const mb = (statSync(outputPath).size / (1024 * 1024)).toFixed(1);
console.log(`\n${signed ? 'Signed' : 'Debug'} APK: ${outputPath} (${mb} MB)`);
console.log('Next: npm run mobile:publish\n');
