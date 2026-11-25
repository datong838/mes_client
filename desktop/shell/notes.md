# desktop shell（T-D1-shell）

- `main.ts`：Electron 主进程，启动单实例、创建主窗口、注册 `mes:shell:*` IPC。
  分层：`registerHandler`（入参校验 + 错误码收敛）→ `PingService` / `collectShellInfo` / `controlWindow`（业务）→ electron API（系统能力）。
- `preload.ts`：`contextBridge` 暴露受限的 `window.mesDesktop`（ping / getInfo / openExternal / window 控制），保持单文件以便沙箱加载。
- `ipc-contract.ts`：纯逻辑契约与校验（无 electron / node 依赖），错误码 `E_INVALID_ARGUMENT | E_UNSUPPORTED_SCHEME | E_WINDOW_NOT_FOUND | E_INTERNAL`。
- `electron-builder.yml`：产物布局 `dist/main.js` + `dist/preload.js` + `dist/renderer/**`，win/nsis、mac/dmg、linux/AppImage。

环境变量：`MES_RENDERER_URL`（开发态渲染层地址）、`MES_PRELOAD_PATH`（预加载脚本路径覆盖）。
