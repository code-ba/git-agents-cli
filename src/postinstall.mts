import { readFileSync } from 'fs';
import { execSync } from 'child_process';
import readline from 'readline';
import path from 'path';
import { fileURLToPath } from 'url';
import { installBackends } from './runner.mjs';

const OTHER_PACKAGE = '@git-ai/cli';

let globalRoot;
const getGlobalRoot = () => {
  if (!globalRoot) {
    // stderr 一并忽略，避免 npm 的配置警告混进安装输出
    globalRoot = execSync('npm root -g', {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  }
  return globalRoot;
};

// 仅全局安装（本包位于 npm root -g 之下）时执行检测，本地与 CI 安装直接跳过
const isGlobalInstall = () => {
  try {
    const pkgDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
    const relative = path.relative(getGlobalRoot(), pkgDir);
    return (
      relative !== '' &&
      relative !== '..' &&
      !relative.startsWith(`..${path.sep}`) &&
      !path.isAbsolute(relative)
    );
  } catch (error) {
    return false;
  }
};

const isGloballyInstalled = (pkgName) => {
  try {
    const manifest = path.join(getGlobalRoot(), ...pkgName.split('/'), 'package.json');
    return JSON.parse(readFileSync(manifest, 'utf8')).name === pkgName;
  } catch (error) {
    return false;
  }
};

// y/n 确认，默认 y；stdin 不是 TTY（如 CI）时等同 n
const promptYesNo = (message) =>
  new Promise((resolve) => {
    if (!process.stdin.isTTY) {
      resolve(false);
      return;
    }
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.once('close', () => resolve(false));
    rl.question(`${message}（y/n，默认 y）：`, (answer) => {
      resolve(answer === '' || answer.trim().toLowerCase() === 'y');
      rl.close();
    });
  });

const uninstallGlobal = (pkgName) => {
  // 卸载对方包（命令用数组拼接）
  execSync(['npm', 'uninstall', '-g', pkgName].join(' '), { stdio: 'inherit' });
};

const main = async () => {
  if (!isGlobalInstall()) return;
  if (isGloballyInstalled(OTHER_PACKAGE)) {
    const confirmed = await promptYesNo(
      `检测到已安装旧版本 ${OTHER_PACKAGE}，按 Enter 将使用新版本并卸载旧版本`
    );
    if (!confirmed) {
      throw new Error(`已取消安装：未同意卸载全局包 ${OTHER_PACKAGE}`);
    }
    uninstallGlobal(OTHER_PACKAGE);
  }
  installBackends();
};

main().catch((error) => {
  console.error(error && error.message ? error.message : error);
  process.exitCode = 1;
});
