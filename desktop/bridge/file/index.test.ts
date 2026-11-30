import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  FILE_IPC_CHANNELS,
  fileBridge,
  registerFileBridgeIpc,
  type FileBridgeResult,
  type IpcMainLike,
} from './index.js';

let workDir: string;

beforeEach(async () => {
  workDir = await fs.mkdtemp(join(tmpdir(), 'tnet-file-'));
});

afterEach(async () => {
  await fs.rm(workDir, { recursive: true, force: true });
});

function expectOk<T>(result: FileBridgeResult<T>): T {
  if (!result.ok) {
    throw new Error(`expected ok result, got ${result.code}: ${result.message}`);
  }
  return result.data;
}

function createFakeIpc(): {
  ipc: IpcMainLike;
  invoke(channel: string, payload: unknown): Promise<unknown>;
} {
  const handlers = new Map<string, (event: unknown, payload: unknown) => Promise<unknown>>();
  const ipc: IpcMainLike = {
    handle(channel, listener) {
      handlers.set(channel, listener);
    },
  };
  return {
    ipc,
    async invoke(channel, payload) {
      const handler = handlers.get(channel);
      if (!handler) {
        throw new Error(`no handler registered for ${channel}`);
      }
      return handler({}, payload);
    },
  };
}

describe('fileBridge read/write', () => {
  it('writes then reads a utf8 file', async () => {
    const path = join(workDir, 'nested', 'hello.txt');
    const written = expectOk(await fileBridge.writeFile({ path, content: 'hello tnet' }));
    expect(written.path).toBe(path);
    expect(written.bytesWritten).toBe(Buffer.byteLength('hello tnet'));
    expect(written.created).toBe(true);

    const read = expectOk(await fileBridge.readFile({ path }));
    expect(read.content).toBe('hello tnet');
    expect(read.encoding).toBe('utf8');
    expect(read.size).toBe(Buffer.byteLength('hello tnet'));
  });

  it('rejects invalid input with INVALID_INPUT', async () => {
    const emptyPath = await fileBridge.readFile({ path: '' });
    expect(emptyPath.ok).toBe(false);
    if (!emptyPath.ok) {
      expect(emptyPath.code).toBe('INVALID_INPUT');
    }

    const badEncoding = await fileBridge.writeFile({
      path: join(workDir, 'x.txt'),
      content: 'x',
      encoding: 'latin1' as unknown as 'utf8',
    });
    expect(badEncoding.ok).toBe(false);
    if (!badEncoding.ok) {
      expect(badEncoding.code).toBe('INVALID_INPUT');
    }
  });

  it('is idempotent on repeated writes and honours overwrite=false', async () => {
    const path = join(workDir, 'dup.txt');
    const first = expectOk(await fileBridge.writeFile({ path, content: 'v1' }));
    expect(first.created).toBe(true);

    const second = expectOk(await fileBridge.writeFile({ path, content: 'v1' }));
    expect(second.created).toBe(false);
    expect(second.bytesWritten).toBe(Buffer.byteLength('v1'));

    const blocked = await fileBridge.writeFile({ path, content: 'v2', overwrite: false });
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) {
      expect(blocked.code).toBe('ALREADY_EXISTS');
    }

    const read = expectOk(await fileBridge.readFile({ path }));
    expect(read.content).toBe('v1');
  });
});

describe('fileBridge import/export', () => {
  it('imports and exports files', async () => {
    const source = join(workDir, 'src.txt');
    await fs.writeFile(source, 'payload');

    const imported = expectOk(
      await fileBridge.importFile({ sourcePath: source, targetPath: join(workDir, 'in', 'a.txt') }),
    );
    expect(imported.bytesCopied).toBe(Buffer.byteLength('payload'));

    const exported = expectOk(
      await fileBridge.exportFile({ sourcePath: source, targetPath: join(workDir, 'out', 'b.txt') }),
    );
    expect(exported.bytesCopied).toBe(Buffer.byteLength('payload'));
  });

  it('rejects invalid transfer input', async () => {
    const bad = await fileBridge.importFile({ sourcePath: '', targetPath: join(workDir, 'x') });
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(bad.code).toBe('INVALID_INPUT');
    }

    const missing = await fileBridge.exportFile({
      sourcePath: join(workDir, 'missing.txt'),
      targetPath: join(workDir, 'y.txt'),
    });
    expect(missing.ok).toBe(false);
    if (!missing.ok) {
      expect(missing.code).toBe('NOT_FOUND');
    }
  });

  it('is idempotent on repeated import with overwrite=false', async () => {
    const source = join(workDir, 'src2.txt');
    const target = join(workDir, 'dst2.txt');
    await fs.writeFile(source, 'abc');

    const first = expectOk(await fileBridge.importFile({ sourcePath: source, targetPath: target }));
    expect(first.bytesCopied).toBe(3);

    const second = await fileBridge.importFile({ sourcePath: source, targetPath: target });
    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(second.code).toBe('ALREADY_EXISTS');
    }

    const third = expectOk(
      await fileBridge.importFile({ sourcePath: source, targetPath: target, overwrite: true }),
    );
    expect(third.bytesCopied).toBe(3);
  });
});

describe('registerFileBridgeIpc', () => {
  it('registers all channels and dispatches valid payloads', async () => {
    const { ipc, invoke } = createFakeIpc();
    registerFileBridgeIpc(ipc);

    const path = join(workDir, 'ipc.txt');
    const writeResult = await invoke(FILE_IPC_CHANNELS.writeFile, { path, content: 'ipc' });
    expect((writeResult as { ok: boolean }).ok).toBe(true);

    const readResult = (await invoke(FILE_IPC_CHANNELS.readFile, { path })) as FileBridgeResult<{
      content: string;
    }>;
    expect(readResult.ok).toBe(true);
    if (readResult.ok) {
      expect(readResult.data.content).toBe('ipc');
    }
  });

  it('returns INVALID_INPUT for malformed payloads', async () => {
    const { ipc, invoke } = createFakeIpc();
    registerFileBridgeIpc(ipc);

    const result = (await invoke(FILE_IPC_CHANNELS.readFile, { path: 42 })) as FileBridgeResult<unknown>;
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('INVALID_INPUT');
    }

    const nullResult = (await invoke(FILE_IPC_CHANNELS.writeFile, null)) as FileBridgeResult<unknown>;
    expect(nullResult.ok).toBe(false);
  });

  it('is idempotent across repeated IPC writes', async () => {
    const { ipc, invoke } = createFakeIpc();
    registerFileBridgeIpc(ipc);

    const path = join(workDir, 'ipc-dup.txt');
    const first = (await invoke(FILE_IPC_CHANNELS.writeFile, { path, content: 'same' })) as FileBridgeResult<{
      created: boolean;
    }>;
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.data.created).toBe(true);
    }

    const second = (await invoke(FILE_IPC_CHANNELS.writeFile, { path, content: 'same' })) as FileBridgeResult<{
      created: boolean;
    }>;
    expect(second.ok).toBe(true);
    if (second.ok) {
      expect(second.data.created).toBe(false);
    }
  });
});
