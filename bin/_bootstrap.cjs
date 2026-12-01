#! /usr/bin/env node
const path = require('path');
const { existsSync } = require('fs');
const { pathToFileURL } = require('url');

const MIN_NODE_VERSION = '12.20.0';

const parseVersion = (version = '') =>
  version
    .replace(/^v/, '')
    .split('.')
    .map((part) => Number(part || 0));

const isVersionLessThan = (current, target) => {
  const currentParts = parseVersion(current);
  const targetParts = parseVersion(target);
  for (let i = 0; i < Math.max(currentParts.length, targetParts.length); i += 1) {
    const currentPart = currentParts[i] || 0;
    const targetPart = targetParts[i] || 0;
    if (currentPart < targetPart) return true;
    if (currentPart > targetPart) return false;
  }
  return false;
};

const notifyNodeVersion = () => {
  const currentVersion = process.version;
  if (isVersionLessThan(process.versions.node, MIN_NODE_VERSION)) {
    console.error(
      `当前 Node.js 版本为 ${currentVersion}，请升级至 ${MIN_NODE_VERSION} 或更高版本后再使用。`
    );
    return false;
  }
  return true;
};

// 各 bin 共用：Node 版本检查 + 动态加载 dist 下对应入口
const run = async (distFile) => {
  const entryPath = path.resolve(__dirname, '../dist', distFile);
  if (!existsSync(entryPath)) {
    console.error(`缺少构建产物 dist/${distFile}。`);
    console.error('如果你在源码仓库中，请先运行 npm install 和 npm run build。');
    console.error('如果你要安装 npm 发布版，请在源码仓库之外运行 npx git-agents-cli。');
    process.exitCode = 1;
    return;
  }
  const entryUrl = pathToFileURL(entryPath);
  const { default: lib } = await import(entryUrl.href);
  await lib(process.argv.slice(2));
};

if (!notifyNodeVersion()) {
  process.exit(1);
}

module.exports = { run };
