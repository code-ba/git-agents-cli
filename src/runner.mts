import { existsSync, readFileSync, rmSync, rmdirSync } from 'fs';
import { execSync, spawn } from 'child_process';
import readline from 'readline';
import path from 'path';

let globalRoot;
const getGlobalRoot = () => {
  if (!globalRoot) {
    // stderr 一并忽略，避免 npm 的配置警告混进输出
    globalRoot = execSync('npm root -g', {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  }
  return globalRoot;
};

const getGlobalPkgDir = (pkgName) => path.join(getGlobalRoot(), ...pkgName.split('/'));
const getGlobalManifestPath = (pkgName) => path.join(getGlobalPkgDir(pkgName), 'package.json');

// 读取全局安装包的 package.json；目录存在但 manifest 缺失/损坏（如安装中断留下的空目录）时返回 null
const readManifest = (pkgName) => {
  try {
    return JSON.parse(readFileSync(getGlobalManifestPath(pkgName), 'utf8'));
  } catch (error) {
    return null;
  }
};

const isGloballyInstalled = (pkgName) => readManifest(pkgName) !== null;

// 清理损坏的残留目录（存在但 package.json 缺失/损坏），为重装让路；清理失败不阻塞后续安装
const cleanupBrokenInstall = (pkgName) => {
  const pkgDir = getGlobalPkgDir(pkgName);
  try {
    if (!existsSync(pkgDir)) return;
    if (typeof rmSync === 'function') {
      rmSync(pkgDir, { recursive: true, force: true });
    } else {
      // Node < 14.14 回退
      rmdirSync(pkgDir, { recursive: true });
    }
  } catch (error) {
    // 忽略：npm install -g 覆盖安装通常也能修复残留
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
    rl.question(`${message}（y/n，默认 y）：`, (answer) => {
      rl.close();
      resolve(!answer || answer.trim().toLowerCase() === 'y');
    });
  });

const installGlobal = (pkgName) => {
  // 全局安装（命令用数组拼接，语义与 npm install -g 一致）
  execSync(['npm', 'install', '-g', pkgName].join(' '), { stdio: 'inherit' });
};

// 读取已安装包的入口文件并用子进程运行，不依赖它的 bin 名（避免与转发 bin 同名冲突）
const runInstalled = (pkgName, args) => {
  const pkgDir = getGlobalPkgDir(pkgName);
  const pkg = readManifest(pkgName);
  if (!pkg) {
    console.error(
      `${pkgName} 全局安装异常（package.json 缺失或损坏），请手动修复：\n` +
        `  1. 清理残留后重装：npm uninstall -g ${pkgName} && npm install -g ${pkgName}\n` +
        `  2. 或从源码链接：在 ${pkgName} 源码包目录执行 npm link`
    );
    process.exit(1);
  }
  const bin = typeof pkg.bin === 'string' ? pkg.bin : pkg.bin && pkg.bin[Object.keys(pkg.bin)[0]];
  const entry = path.join(pkgDir, bin || pkg.main || 'dist/index.mjs');
  const child = spawn(process.execPath, [entry, ...args], { stdio: 'inherit' });
  child.on('close', (code) => {
    process.exit(code || 0);
  });
};

// 运行指定包：全局未装或残留损坏则清理后提示安装（默认 y，n 不装），已装或装好后运行并透传参数
export const runPackage = async (pkgName, args = []) => {
  if (!isGloballyInstalled(pkgName)) {
    const hasResidue = existsSync(getGlobalPkgDir(pkgName));
    const confirmed = await promptYesNo(
      hasResidue
        ? `检测到 ${pkgName} 全局安装缺失或损坏，需要重新安装`
        : `首次运行需要安装 ${pkgName}`
    );
    if (!confirmed) {
      console.error(`未安装 ${pkgName}，该命令不可用`);
      process.exit(1);
    }
    cleanupBrokenInstall(pkgName);
    try {
      installGlobal(pkgName);
    } catch (error) {
      console.error(`安装 ${pkgName} 失败：${error && error.message ? error.message : error}`);
      process.exit(1);
    }
  }
  runInstalled(pkgName, args);
};
