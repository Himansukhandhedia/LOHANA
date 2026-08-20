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
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { homedir } from 'node:os';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const androidDir = join(root, 'android');

/**
 * A JDK the build can actually use, chosen by version.
 *
 * The build is squeezed from both sides and a single guessed path satisfies
 * neither reliably:
 *
 *   at least 21   Capacitor compiles with `sourceCompatibility 21`, and a
 *                 javac older than that stops with "invalid source release: 21"
 *   at most 24    Gradle 8.14 cannot run on Java 25 — it starts, then dies
 *                 compiling its own build scripts with "Unsupported class file
 *                 major version 69"
 *
 * Android Studio bundles a JDK, but which one depends on the Studio release:
 * this project's machine had Java 25 in it, which is above the ceiling. So
 * every JDK that can be found is read and the newest usable one is taken.
 *
 * `JAVA_HOME_OVERRIDE` wins over all of it, for a machine none of this fits.
 */
const MIN_JAVA = 21;
const MAX_JAVA = 24;

const javaVersionOf = (home) => {
  // Every JDK ships a `release` file with JAVA_VERSION="21.0.5" or similar.
  // Reading it is far cheaper than launching each candidate to ask.
  try {
    const release = readFileSync(join(home, 'release'), 'utf8');
    const match = release.match(/JAVA_VERSION="?(\d+)/);
    return match ? Number(match[1]) : null;
  } catch {
    return null;
  }
};

const candidateHomes = () => {
  const roots = [
    join(homedir(), '.jdks'),
    join(homedir(), '.gradle', 'jdks'),
    join('C:', 'Program Files', 'Java'),
    join('C:', 'Program Files', 'Eclipse Adoptium'),
    join('C:', 'Program Files', 'Microsoft'),
    join('C:', 'Program Files', 'Amazon Corretto'),
    join('C:', 'Program Files', 'Zulu'),
    '/Library/Java/JavaVirtualMachines',
    '/usr/lib/jvm',
  ];

  const found = [];
  for (const root of roots) {
    if (!existsSync(root)) continue;
    for (const entry of readdirSync(root)) {
      const home = join(root, entry);
      // macOS nests the real home a few levels down.
      for (const candidate of [home, join(home, 'Contents', 'Home')]) {
        if (existsSync(join(candidate, 'bin'))) found.push(candidate);
      }
    }
  }

  // Android Studio's own, wherever it landed.
  for (const studio of [
    join('C:', 'Program Files', 'Android', 'Android Studio', 'jbr'),
    join(process.env.LOCALAPPDATA || '', 'Programs', 'Android Studio', 'jbr'),
    '/Applications/Android Studio.app/Contents/jbr/Contents/Home',
    '/opt/android-studio/jbr',
    join(homedir(), 'android-studio', 'jbr'),
  ]) {
    if (studio && existsSync(join(studio, 'bin'))) found.push(studio);
  }

  return found;
};

/** The newest JDK inside the usable window, or null with everything found. */
const pickJdk = () => {
  const all = candidateHomes()
    .map(home => ({ home, version: javaVersionOf(home) }))
    .filter(j => j.version);

  const usable = all
    .filter(j => j.version >= MIN_JAVA && j.version <= MAX_JAVA)
    .sort((a, b) => b.version - a.version);

  return { chosen: usable[0] || null, all };
};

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

// An absolute, quoted path. `cwd` does not put the wrapper on the command
// search path, so a bare `gradlew.bat` is simply not found — and the shell
// reports that as "not recognized as an internal or external command", which
// reads like a missing install rather than a missing path. Quoted because the
// project may sit under a directory with a space in its name.
const gradlew = process.platform === 'win32'
  ? JSON.stringify(join(androidDir, 'gradlew.bat'))
  : join(androidDir, 'gradlew');

const { chosen, all } = pickJdk();
const javaHome = process.env.JAVA_HOME_OVERRIDE || chosen?.home;

if (javaHome) {
  console.log(`Java:   ${javaHome}${chosen ? ` (${chosen.version})` : ''}`);
} else {
  console.error([
    '',
    `  No usable JDK found. This build needs Java ${MIN_JAVA}-${MAX_JAVA}:`,
    `    at least ${MIN_JAVA}  Capacitor compiles against it`,
    `    at most  ${MAX_JAVA}  Gradle 8.14 cannot run on Java 25`,
    '',
    all.length
      ? `  Found: ${all.map(j => `Java ${j.version} at ${j.home}`).join('\n         ')}`
      : '  Found: nothing.',
    '',
    '  In Android Studio: Settings -> Build, Execution, Deployment ->',
    '  Build Tools -> Gradle -> Gradle JDK -> Download JDK -> version 21.',
    '',
  ].join('\n'));
  process.exit(1);
}

try {
  execFileSync(gradlew, [task, '--no-daemon'], {
    cwd: androidDir,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: javaHome ? { ...process.env, JAVA_HOME: javaHome } : process.env,
  });
} catch {
  console.error('\nGradle failed.');
  console.error('  "invalid source release: 21"          the JDK is older than 21');
  console.error('  "Unsupported class file major version" the JDK is newer than 24\n');
  process.exit(1);
}

if (!existsSync(outputPath)) {
  console.error(`\nBuild reported success but no APK at ${outputPath}\n`);
  process.exit(1);
}

const mb = (statSync(outputPath).size / (1024 * 1024)).toFixed(1);
console.log(`\n${signed ? 'Signed' : 'Debug'} APK: ${outputPath} (${mb} MB)`);
console.log('Next: npm run mobile:publish\n');
