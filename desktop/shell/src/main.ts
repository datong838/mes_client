/**
 * Electron main process for the MES live client shell.
 *
 * Contract with T-D1-shell:
 *   - Reads MES_RENDERER_URL (validated via config.ts) to load the renderer.
 *   - Creates a BrowserWindow that loads the renderer, which exposes #workbench.
 *   - Registers the preload script for IPC.
 */

import { app, BrowserWindow } from "electron";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { ConfigError, resolveConfig, type ShellConfig } from "./config.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow: BrowserWindow | null = null;

function createWindow(config: ShellConfig): BrowserWindow {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    show: false,
    backgroundColor: "#0f1115",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.once("ready-to-show", () => {
    win.show();
  });

  win.webContents.on("did-fail-load", (_event, errorCode, errorDescription, validatedURL) => {
    console.error(
      `[shell] renderer failed to load (${errorCode} ${errorDescription}) url=${validatedURL}`,
    );
  });

  void win.loadURL(config.rendererUrl);
  return win;
}

function bootstrap(): void {
  let config: ShellConfig;
  try {
    config = resolveConfig(process.env);
  } catch (err) {
    if (err instanceof ConfigError) {
      console.error(`[shell] invalid configuration (${err.code}): ${err.message}`);
      app.exit(1);
      return;
    }
    throw err;
  }

  app.whenReady().then(() => {
    mainWindow = createWindow(config);

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        mainWindow = createWindow(config);
      }
    });
  }).catch((err: unknown) => {
    console.error("[shell] failed to start:", err);
    app.exit(1);
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
      app.quit();
    }
  });
}

bootstrap();
