import { existsSync, mkdirSync, readFileSync } from 'fs';
import { execSync, spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const packageNames = ['@git-ai/core', '@git-ai/clean', '@git-ai/gpg'];
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const cliMajor = Number(version.split('.')[0]);
const backendMajor = Math.max(1, cliMajor);
const backendRoot = fileURLToPath(new URL('../.git-ai-backends/', import.meta.url));

const findEntry = (name) => {
  try {
    const directory = path.join(backendRoot, 'node_modules', ...name.split('/'));
    const pkg = JSON.parse(readFileSync(path.join(directory, 'package.json'), 'utf8'));
    if (pkg.name !== name || Number(pkg.version.split('.')[0]) !== backendMajor) return null;

    const bin = typeof pkg.bin === 'string' ? pkg.bin : Object.values(pkg.bin ?? {})[0];
    const entry = path.join(directory, bin || pkg.main || 'dist/index.mjs');
    return existsSync(entry) ? entry : null;
  } catch (error) {
    return null;
  }
};

export const installBackends = () => {
  if (!Number.isSafeInteger(cliMajor) || cliMajor < 0) {
    throw new Error(`Invalid git-agents-cli version: ${version}`);
  }
  if (packageNames.every((name) => findEntry(name))) return;

  mkdirSync(backendRoot, { recursive: true });
  const specs = packageNames.map((name) => `${name}@${backendMajor}`).join(' ');
  execSync(`npm install --prefix . --no-global --no-bin-links --no-save ${specs}`, {
    cwd: backendRoot,
    stdio: 'inherit',
  });
  if (packageNames.some((name) => !findEntry(name))) {
    throw new Error(`git-ai ${backendMajor}.x backend installation is incomplete`);
  }
};

export const runPackage = async (name, args = []) => {
  installBackends();
  const entry = findEntry(name);
  if (!entry) throw new Error(`Cannot find ${name}@${backendMajor}`);

  await new Promise<void>((resolve, reject) => {
    const child = spawn(process.execPath, [entry, ...args], { stdio: 'inherit' });
    child.once('error', reject);
    child.once('exit', (code) => {
      process.exitCode = code ?? 1;
      resolve();
    });
  });
};
