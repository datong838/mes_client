/**
 * MRP-MES 桌面壳预加载脚本（contextIsolation=true / nodeIntegration=false）。
 *
 * 只暴露白名单方法：renderer 通过 window.mesDesktop 调用，
 * 通道名与主进程 ipc-contract.ts 保持一致（此处内联是为了让预加载脚本保持单文件，
 * 在沙箱/非沙箱环境下都能直接加载）。
 */
// @ts-ignore electron 由桌面运行时注入，仓库未安装 electron 依赖时忽略类型解析错误
import { contextBridge, ipcRenderer } from 'electron';

const CHANNELS = {
  ping: 'mes:shell:ping',
  getInfo: 'mes:shell:get-info',
  openExternal: 'mes:shell:open-external',
  windowControl: 'mes:shell:window-control',
} as const;

const SHELL_VERSION = '1.0.0';

type WindowAction = 'minimize' | 'maximize' | 'unmaximize' | 'close';

interface ShellSuccess<T> {
  ok: true;
  data: T;
}

interface ShellFailure {
  ok: false;
  code: string;
  message: string;
}

type ShellResult<T> = ShellSuccess<T> | ShellFailure;

interface PingResult {
  requestId: string;
  pong: true;
  shell: 'desktop';
  version: string;
  timestamp: number;
}

interface ShellInfo {
  name: string;
  version: string;
  shellVersion: string;
  platform: string;
  arch: string;
  versions: Record<string, string>;
  startedAt: number;
}

interface OpenExternalResult {
  url: string;
  opened: true;
}

interface WindowControlResult {
  action: WindowAction;
  applied: true;
}

interface DesktopShellApi {
  readonly shellVersion: string;
  readonly platform: string;
  ping(requestId?: string): Promise<ShellResult<PingResult>>;
  getInfo(): Promise<ShellResult<ShellInfo>>;
  openExternal(url: string): Promise<ShellResult<OpenExternalResult>>;
  window: {
    minimize(): Promise<ShellResult<WindowControlResult>>;
    maximize(): Promise<ShellResult<WindowControlResult>>;
    unmaximize(): Promise<ShellResult<WindowControlResult>>;
    close(): Promise<ShellResult<WindowControlResult>>;
  };
}

function invoke<T>(channel: string, payload?: unknown): Promise<ShellResult<T>> {
  return ipcRenderer.invoke(channel, payload) as Promise<ShellResult<T>>;
}

function runtimePlatform(): string {
  const proc = (globalThis as { process?: { platform?: string } }).process;
  return proc?.platform ?? 'unknown';
}

function windowAction(action: WindowAction): Promise<ShellResult<WindowControlResult>> {
  return invoke<WindowControlResult>(CHANNELS.windowControl, { action });
}

const api: DesktopShellApi = {
  shellVersion: SHELL_VERSION,
  platform: runtimePlatform(),
  ping: (requestId = '') => invoke<PingResult>(CHANNELS.ping, { requestId }),
  getInfo: () => invoke<ShellInfo>(CHANNELS.getInfo, {}),
  openExternal: (url: string) => invoke<OpenExternalResult>(CHANNELS.openExternal, { url }),
  window: {
    minimize: () => windowAction('minimize'),
    maximize: () => windowAction('maximize'),
    unmaximize: () => windowAction('unmaximize'),
    close: () => windowAction('close'),
  },
};

contextBridge.exposeInMainWorld('mesDesktop', Object.freeze(api));
