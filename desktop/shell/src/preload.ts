/**
 * Electron preload script for the MES live client shell.
 *
 * Contract with T-D1-shell: exposes a minimal, typed bridge on
 * window.mesShell. No Node APIs leak into the renderer.
 */

import { contextBridge, ipcRenderer } from "electron";

export interface MesShellBridge {
  /** Shell version reported by the main process. */
  getVersion(): Promise<string>;
  /** Renderer URL the shell was launched against. */
  getRendererUrl(): Promise<string>;
}

const bridge: MesShellBridge = {
  getVersion: () => ipcRenderer.invoke("mes:shell:version") as Promise<string>,
  getRendererUrl: () => ipcRenderer.invoke("mes:shell:renderer-url") as Promise<string>,
};

contextBridge.exposeInMainWorld("mesShell", bridge);
