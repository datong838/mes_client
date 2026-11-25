# 端（client/）

**物理隔离原则**：这里只放跑在客户机器上的东西，**不含任何云端代码、不含 Docker**。

## 现实约束（2026-11-24 确认）

- 客户现场**以 Windows 为主**（车间终端多为 Win10 x64），macOS 为辅；
- 终端常无管理员权限 → 安装包按"当前用户"安装（`nsis.perMachine: false`）；
- 车间网络差/常离线 → 更新走三级水合（flag / 资源包 / 安装包差分），云永远兼容 N-2 版端；
- 端不装 Docker、不跑数据库，所有状态以云端为准，本地只做缓存与离线队列。

## 交叉打包的真实约束

在 **Mac 上打 Windows 安装包需要 wine**（electron-builder 的 nsis 依赖它），不可靠。
所以正式出包放在 CI：

| 目标 | 构建机 | 产物 |
|---|---|---|
| Windows x64 | GitHub Actions `windows-latest` | `.exe`（nsis）+ blockmap |
| macOS arm64/x64 | GitHub Actions `macos-latest` | `.dmg` |

本机 Mac 只用于开发调试与出 dmg；win 包由 CI 出。

## 结构

```
client/
├── package.json           # 独立安装单元（自己的 lockfile）
├── pnpm-workspace.yaml
├── desktop/               # Electron 壳 + electron-builder.yml
└── plugins/               # 打印 / 扫码 / 称重（独立小包更新）
```
