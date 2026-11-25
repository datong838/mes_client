/**
 * MRP-MES 桌面壳主进程（TNET / desktop 域，API: D1.shell）
 *
 * 分层：
 *  - handler：registerIpcHandlers 负责入参校验（见 ipc-contract.ts）与错误码收敛；
 *  - service：PingService / collectShellInfo / controlWindow 承担业务编排；
 *  - 系统能力（app / BrowserWindow / shell）只在本文件内被调用，renderer 不可直达。
 */
// @ts-ignore electron 由桌面运行时注入，仓库未安装 electron 依赖时忽略类型解析错误
import { app, BrowserWindow, ipcMain, shell } from 'electron';
// @ts-ignore node 内建模块的类型由运行时提供
import * as path from 'node:path';

import {
  PingService,
  SHELL_CHANNELS,
  SHELL_VERSION,
  ShellError,
  fail,
  ok,
  parseOpenExternalRequest,
  parseWindowControlRequest,
} from './ipc-contract.js';
import type {
  OpenExternalResponse,
  ShellInfoResponse,
  ShellResult,
  WindowAction,
  WindowControlResponse,
} from './ipc-contract.js';

const APP_USER_MODEL_ID = 'com.mrpmes.desktop';
const RENDERER_ENTRY = ['dist', 'renderer', 'index.html'] as const;
const STARTED_AT = Date.now();

interface NodeProcessLike {
  readonly env?: Record<string, string | undefined>;
  readonly versions?: Record<string, string | undefined>;
  readonly platform?: string;
  readonly arch?: string;
}

interface ConsoleLike {
  error?: (...args: unknown[]) => void;
}

function runtimeProcess(): NodeProcessLike {
  return (globalThis as { process?: NodeProcessLike }).process ?? {};
}

function logError(message: string, detail?: unknown): void {
  const consoleLike = (globalThis as { console?: ConsoleLike }).console;
  consoleLike?.error?.(`[shell] ${message}`, detail);
}

function readEnv(key: string): string | undefined {
  const value = runtimeProcess().env?.[key];
  if (value === undefined) {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}

let mainWindow: InstanceType<typeof BrowserWindow> | null = null;

const pingService = new PingService();

function resolvePreloadPath(): string {
  return readEnv('MES_PRELOAD_PATH') ?? path.join(app.getAppPath(), 'dist', 'preload.js');
}

function resolveRendererTarget(): { kind: 'url'; value: string } | { kind: 'file'; value: string } {
  const devServerUrl = readEnv('MES_RENDERER_URL');
  if (devServerUrl !== undefined) {
    return { kind: 'url', value: devServerUrl };
  }
  return { kind: 'file', value: path.join(app.getAppPath(), ...RENDERER_ENTRY) };
}

function createMainWindow(): InstanceType<typeof BrowserWindow> {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 720,
    show: false,
    backgroundColor: '#0b1f33',
    title: 'MRP MES',
    webPreferences: {
      preload: resolvePreloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webSecurity: true,
    },
  });

  win.once('ready-to-show', () => {
    win.show();
  });

  win.on('closed', () => {
    if (mainWindow === win) {
      mainWindow = null;
    }
  });

  const target = resolveRendererTarget();
  const loaded = target.kind === 'url' ? win.loadURL(target.value) : win.loadFile(target.value);
  void Promise.resolve(loaded).catch((error: unknown) => {
    logError(`renderer 加载失败: ${target.value}`, error);
  });

  return win;
}

async function collectShellInfo(): Promise<ShellInfoResponse> {
  const proc = runtimeProcess();
  const versions = proc.versions ?? {};
  return {
    name: app.getName(),
    version: app.getVersion(),
    shellVersion: SHELL_VERSION,
    platform: proc.platform ?? 'unknown',
    arch: proc.arch ?? 'unknown',
    versions: {
      electron: versions.electron ?? 'unknown',
      chrome: versions.chrome ?? 'unknown',
      node: versions.node ?? 'unknown',
    },
    startedAt: STARTED_AT,
  };
}

function controlWindow(action: WindowAction): WindowControlResponse {
  const target = mainWindow;
  if (target === null) {
    throw new ShellError('E_WINDOW_NOT_FOUND', '主窗口尚未创建或已关闭');
  }
  switch (action) {
    case 'minimize':
      target.minimize();
      break;
    case 'maximize':
      target.maximize();
      break;
    case 'unmaximize':
      target.unmaximize();
      break;
    case 'close':
      target.close();
      break;
    default: {
      const exhaustive: never = action;
      throw new ShellError('E_INVALID_ARGUMENT', `不支持的窗口操作: ${String(exhaustive)}`);
    }
  }
  return { action, applied: true };
}

type IpcHandler<T> = (payload: unknown) => Promise<ShellResult<T>> | ShellResult<T>;

/** handler 壳：统一 try/catch，把 ShellError 转为错误码返回，异常不外泄给 renderer */
function registerHandler<T>(channel: string, handler: IpcHandler<T>): void {
  ipcMain.handle(
    channel,
    async (_event: unknown, payload: unknown): Promise<ShellResult<T>> => {
      try {
        return await handler(payload);
      } catch (error) {
        if (error instanceof ShellError) {
          logError(`通道 ${channel} 入参校验失败`, error.message);
          return fail(error.code, error.message);
        }
        logError(`通道 ${channel} 执行异常`, error);
        return fail('E_INTERNAL', error instanceof Error ? error.message : '未知错误');
      }
    },
  );
}

function registerIpcHandlers(): void {
  registerHandler(SHELL_CHANNELS.ping, (payload: unknown) => pingService.handle(payload));

  registerHandler<ShellInfoResponse>(SHELL_CHANNELS.getInfo, async () =>
    ok<ShellInfoResponse>(await collectShellInfo()),
  );

  registerHandler<OpenExternalResponse>(SHELL_CHANNELS.openExternal, async (payload: unknown) => {
    const { url } = parseOpenExternalRequest(payload);
    await shell.openExternal(url);
    return ok<OpenExternalResponse>({ url, opened: true });
  });

  registerHandler<WindowControlResponse>(SHELL_CHANNELS.windowControl, (payload: unknown) => {
    const { action } = parseWindowControlRequest(payload);
    return ok<WindowControlResponse>(controlWindow(action));
  });
}

function bootstrap(): void {
  const hasSingleInstanceLock = app.requestSingleInstanceLock();
  if (!hasSingleInstanceLock) {
    app.quit();
    return;
  }

  app.on('second-instance', () => {
    const target = mainWindow;
    if (target === null) {
      return;
    }
    if (target.isMinimized()) {
      target.restore();
    }
    target.focus();
  });

  app.on('web-contents-created', (_event, contents) => {
    contents.setWindowOpenHandler(() => ({ action: 'deny' }));
    contents.on('will-navigate', (event, url) => {
      const devServerUrl = readEnv('MES_RENDERER_URL');
      if (devServerUrl !== undefined && url.startsWith(devServerUrl)) {
        return;
      }
      event.preventDefault();
      logError(`已拦截非法页面跳转: ${url}`);
    });
  });

  app.on('window-all-closed', () => {
    if (runtimeProcess().platform !== 'darwin') {
      app.quit();
    }
  });

  app.on('activate', () => {
    if (mainWindow === null) {
      mainWindow = createMainWindow();
    }
  });

  app
    .whenReady()
    .then(() => {
      app.setAppUserModelId(APP_USER_MODEL_ID);
      registerIpcHandlers();
      mainWindow = createMainWindow();
    })
    .catch((error: unknown) => {
      logError('主进程启动失败', error);
      app.quit();
    });
}

bootstrap();
