import { execSync } from 'child_process';
import { existsSync, readFileSync } from 'fs';
import path from 'path';
import readline from 'readline';
import { fileURLToPath } from 'url';

const OTHER_PACKAGE = '@git-ai/cli';
const packageDir = fileURLToPath(new URL('..', import.meta.url));

const getGlobalRoot = () =>
  execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();

export const isGlobalInstall = (globalRoot = getGlobalRoot()) =>
  path.relative(path.join(globalRoot, 'git-agents-cli'), packageDir) === '';

const promptYesNo = (message: string) =>
  new Promise<boolean>((resolve) => {
    if (!process.stdin.isTTY) {
      resolve(false);
      return;
    }
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.once('close', () => resolve(false));
    rl.question(`${message}（y/n，默认 y）：`, (answer) => {
      resolve(answer.trim() === '' || answer.trim().toLowerCase() === 'y');
      rl.close();
    });
  });

export const installGlobal = async () => {
  try {
    const globalRoot = getGlobalRoot();
    if (isGlobalInstall(globalRoot)) return false;

    const { version } = JSON.parse(readFileSync(path.join(packageDir, 'package.json'), 'utf8'));
    if (
      typeof version !== 'string' ||
      !/^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/.test(version)
    ) {
      throw new Error('无法识别 git-agents-cli 的安装版本');
    }

    const otherManifest = path.join(globalRoot, ...OTHER_PACKAGE.split('/'), 'package.json');
    if (existsSync(otherManifest)) {
      const confirmed = await promptYesNo(`已全局安装 ${OTHER_PACKAGE}，是否卸载并继续安装？`);
      if (!confirmed) {
        console.log(`已取消安装，保留 ${OTHER_PACKAGE}`);
        return true;
      }
      execSync(`npm uninstall -g ${OTHER_PACKAGE}`, { stdio: 'inherit' });
    }

    execSync(`npm install -g git-agents-cli@${version}`, { stdio: 'inherit' });
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
  return true;
};
