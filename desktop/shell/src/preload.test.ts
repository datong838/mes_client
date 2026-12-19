import { describe, expect, it, vi } from "vitest";

const invoke = vi.fn();
const exposeInMainWorld = vi.fn();

vi.mock("electron", () => ({
  contextBridge: { exposeInMainWorld },
  ipcRenderer: { invoke },
}));

describe("preload bridge", () => {
  it("exposes a mesShell bridge with the expected methods", async () => {
    invoke.mockResolvedValueOnce("1.2.3");
    await import("./preload.js");

    expect(exposeInMainWorld).toHaveBeenCalledTimes(1);
    const [key, bridge] = exposeInMainWorld.mock.calls[0] as [string, Record<string, unknown>];
    expect(key).toBe("mesShell");
    expect(typeof bridge.getVersion).toBe("function");
    expect(typeof bridge.getRendererUrl).toBe("function");

    const version = await (bridge.getVersion as () => Promise<string>)();
    expect(version).toBe("1.2.3");
    expect(invoke).toHaveBeenCalledWith("mes:shell:version");
  });

  it("rejects when the main process rejects the IPC call", async () => {
    vi.resetModules();
    invoke.mockReset();
    invoke.mockRejectedValueOnce(new Error("no handler"));
    await import("./preload.js");

    const [, bridge] = exposeInMainWorld.mock.calls[0] as [string, Record<string, unknown>];
    await expect((bridge.getRendererUrl as () => Promise<string>)()).rejects.toThrow("no handler");
  });

  it("is idempotent: repeated calls reuse the same bridge shape", async () => {
    vi.resetModules();
    invoke.mockReset();
    invoke.mockResolvedValue("http://localhost:5173/");
    await import("./preload.js");

    const [, bridge] = exposeInMainWorld.mock.calls[0] as [string, Record<string, unknown>];
    const first = await (bridge.getRendererUrl as () => Promise<string>)();
    const second = await (bridge.getRendererUrl as () => Promise<string>)();
    expect(first).toBe(second);
    expect(invoke).toHaveBeenCalledTimes(2);
  });
});
