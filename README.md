# git-agents-cli

[![npm version](https://img.shields.io/npm/v/git-agents-cli.svg?style=flat&logo=npm)](https://www.npmjs.com/package/git-agents-cli)
[![npm downloads](https://img.shields.io/npm/dm/git-agents-cli.svg?style=flat&logo=npm)](https://www.npmjs.com/package/git-agents-cli)
[![Node.js](https://img.shields.io/node/v/git-agents-cli?style=flat&logo=nodedotjs)](https://www.npmjs.com/package/git-agents-cli)
[![Build Status](https://img.shields.io/github/actions/workflow/status/code-ba/git-agents-cli/publish.yml?style=flat&branch=main&logo=github)](https://github.com/code-ba/git-agents-cli/actions/workflows/publish.yml)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg?style=flat&logo=opensourceinitiative)](https://opensource.org/licenses/Apache-2.0)

把 AI 提交、Git 索引清理和 GPG 密钥管理集成到 Git 命令行。

## 安装

请在源码仓库之外运行以下命令。源码仓库内运行 `npx git-agents-cli` 可能会优先使用本地入口。

```sh
npx git-agents-cli
```

如果已全局安装 `@git-ai/cli`，安装时会询问是否卸载。确认后会先卸载它，再继续安装。拒绝则退出。

## 常用命令

| 命令               | 用途                                                                          |
| ------------------ | ----------------------------------------------------------------------------- |
| `git ai --init`    | 交互配置模型服务地址、API Key 和模型。                                        |
| `git ai -m`        | 生成提交信息并提交，提交后停止。                                              |
| `git ai`           | 生成提交信息并提交，随后执行 `git fetch`、`git merge` 和 `git push`。         |
| `git clear`        | 列出已被 Git 跟踪且匹配 `.gitignore` 的文件。确认后从索引移除，保留本地文件。 |
| `git gpg --list`   | 查看本机 GPG 密钥。                                                           |
| `git gpg --create` | 创建 GPG 密钥。                                                               |
| `git agent`        | 预留命令，需要 Node.js 22 或更高版本，功能尚未开放。                          |

在 Git 仓库中运行 `git ai` 和 `git clear`。可用 `git ai -h`、`git gpg -h` 查看完整选项。只想提交已暂存的文件且跳过远程同步时，使用 `git ai --noAdd -m`。

## 后端版本

`git ai`、`git clear` 和 `git gpg` 分别使用 [git-ai](https://github.com/code-ba/git-ai) 仓库发布的 `@git-ai/core`、`@git-ai/clean` 和 `@git-ai/gpg`。这三个包由 `git-agents-cli` 安装到自己的目录中。

| `git-agents-cli` 版本 | 后端版本                                              |
| --------------------- | ----------------------------------------------------- |
| `0.x`、`1.x`          | `1.x`                                                 |
| `2.x` 及以后          | 同一主版本，例如 `3.x` 使用 `3.x`，`4.x` 使用 `4.x`。 |

三个后端都需要在 npm 上有匹配主版本的发行版。缺少匹配版本时，安装会报错。

## 本地开发

```sh
git clone https://github.com/code-ba/git-agents-cli.git
cd git-agents-cli
git config --local core.hooksPath .husky
npm install
npm run build
npm run lint
npm run format
node bin/index.cjs
```

每个新克隆先设置一次钩子路径。提交时如果项目依赖缺失，请先运行 `npm install`。

## 许可证

Apache-2.0
