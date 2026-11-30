import { promises as fs } from 'node:fs';
import { dirname } from 'node:path';

export type FileErrorCode =
  | 'INVALID_INPUT'
  | 'NOT_FOUND'
  | 'ALREADY_EXISTS'
  | 'PERMISSION_DENIED'
  | 'IO_ERROR';

export interface FileBridgeError {
  ok: false;
  code: FileErrorCode;
  message: string;
}

export interface FileBridgeSuccess<T> {
  ok: true;
  data: T;
}

export type FileBridgeResult<T> = FileBridgeSuccess<T> | FileBridgeError;

export interface ReadFileInput {
  path: string;
  encoding?: 'utf8' | 'base64';
}

export interface ReadFileOutput {
  path: string;
  content: string;
  encoding: 'utf8' | 'base64';
  size: number;
}

export interface WriteFileInput {
  path: string;
  content: string;
  encoding?: 'utf8' | 'base64';
  overwrite?: boolean;
}

export interface WriteFileOutput {
  path: string;
  bytesWritten: number;
  created: boolean;
}

export interface ImportFileInput {
  sourcePath: string;
  targetPath: string;
  overwrite?: boolean;
}

export interface ImportFileOutput {
  sourcePath: string;
  targetPath: string;
  bytesCopied: number;
}

export interface ExportFileInput {
  sourcePath: string;
  targetPath: string;
  overwrite?: boolean;
}

export interface ExportFileOutput {
  sourcePath: string;
  targetPath: string;
  bytesCopied: number;
}

export interface FileBridge {
  readFile(input: ReadFileInput): Promise<FileBridgeResult<ReadFileOutput>>;
  writeFile(input: WriteFileInput): Promise<FileBridgeResult<WriteFileOutput>>;
  importFile(input: ImportFileInput): Promise<FileBridgeResult<ImportFileOutput>>;
  exportFile(input: ExportFileInput): Promise<FileBridgeResult<ExportFileOutput>>;
}

export interface IpcMainLike {
  handle(
    channel: string,
    listener: (event: unknown, payload: unknown) => Promise<unknown>,
  ): void;
}

export const FILE_IPC_CHANNELS = {
  readFile: 'tnet:file:readFile',
  writeFile: 'tnet:file:writeFile',
  importFile: 'tnet:file:importFile',
  exportFile: 'tnet:file:exportFile',
} as const;

type Encoding = 'utf8' | 'base64';

function fail(code: FileErrorCode, message: string): FileBridgeError {
  return { ok: false, code, message };
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function isEncoding(value: unknown): value is Encoding {
  return value === 'utf8' || value === 'base64';
}

function isOptionalBoolean(value: unknown): value is boolean | undefined {
  return value === undefined || typeof value === 'boolean';
}

function mapNodeError(err: unknown): FileBridgeError {
  const code = (err as { code?: unknown } | null)?.code;
  const message = err instanceof Error ? err.message : String(err);
  if (code === 'ENOENT') {
    return fail('NOT_FOUND', message);
  }
  if (code === 'EEXIST') {
    return fail('ALREADY_EXISTS', message);
  }
  if (code === 'EACCES' || code === 'EPERM') {
    return fail('PERMISSION_DENIED', message);
  }
  return fail('IO_ERROR', message);
}

async function pathExists(path: string): Promise<boolean> {
  try {
    await fs.access(path);
    return true;
  } catch {
    return false;
  }
}

async function readFileImpl(input: ReadFileInput): Promise<FileBridgeResult<ReadFileOutput>> {
  if (input == null || typeof input !== 'object') {
    return fail('INVALID_INPUT', 'input must be an object');
  }
  if (!isNonEmptyString(input.path)) {
    return fail('INVALID_INPUT', 'path must be a non-empty string');
  }
  if (input.encoding !== undefined && !isEncoding(input.encoding)) {
    return fail('INVALID_INPUT', 'encoding must be utf8 or base64');
  }
  const encoding: Encoding = input.encoding ?? 'utf8';
  try {
    const buffer = await fs.readFile(input.path);
    const content = buffer.toString(encoding === 'base64' ? 'base64' : 'utf8');
    return {
      ok: true,
      data: { path: input.path, content, encoding, size: buffer.byteLength },
    };
  } catch (err) {
    return mapNodeError(err);
  }
}

async function writeFileImpl(input: WriteFileInput): Promise<FileBridgeResult<WriteFileOutput>> {
  if (input == null || typeof input !== 'object') {
    return fail('INVALID_INPUT', 'input must be an object');
  }
  if (!isNonEmptyString(input.path)) {
    return fail('INVALID_INPUT', 'path must be a non-empty string');
  }
  if (typeof input.content !== 'string') {
    return fail('INVALID_INPUT', 'content must be a string');
  }
  if (input.encoding !== undefined && !isEncoding(input.encoding)) {
    return fail('INVALID_INPUT', 'encoding must be utf8 or base64');
  }
  if (!isOptionalBoolean(input.overwrite)) {
    return fail('INVALID_INPUT', 'overwrite must be a boolean');
  }
  const encoding: Encoding = input.encoding ?? 'utf8';
  const overwrite = input.overwrite ?? true;
  try {
    const existed = await pathExists(input.path);
    if (existed && !overwrite) {
      return fail('ALREADY_EXISTS', `file already exists: ${input.path}`);
    }
    const buffer = Buffer.from(input.content, encoding === 'base64' ? 'base64' : 'utf8');
    await fs.mkdir(dirname(input.path), { recursive: true });
    await fs.writeFile(input.path, buffer);
    return {
      ok: true,
      data: { path: input.path, bytesWritten: buffer.byteLength, created: !existed },
    };
  } catch (err) {
    return mapNodeError(err);
  }
}

async function copyFileImpl(
  sourcePath: string,
  targetPath: string,
  overwrite: boolean,
): Promise<FileBridgeResult<{ bytesCopied: number }>> {
  try {
    const sourceExists = await pathExists(sourcePath);
    if (!sourceExists) {
      return fail('NOT_FOUND', `source file not found: ${sourcePath}`);
    }
    const targetExists = await pathExists(targetPath);
    if (targetExists && !overwrite) {
      return fail('ALREADY_EXISTS', `target file already exists: ${targetPath}`);
    }
    await fs.mkdir(dirname(targetPath), { recursive: true });
    await fs.copyFile(sourcePath, targetPath);
    const stat = await fs.stat(targetPath);
    return { ok: true, data: { bytesCopied: stat.size } };
  } catch (err) {
    return mapNodeError(err);
  }
}

async function importFileImpl(input: ImportFileInput): Promise<FileBridgeResult<ImportFileOutput>> {
  if (input == null || typeof input !== 'object') {
    return fail('INVALID_INPUT', 'input must be an object');
  }
  if (!isNonEmptyString(input.sourcePath)) {
    return fail('INVALID_INPUT', 'sourcePath must be a non-empty string');
  }
  if (!isNonEmptyString(input.targetPath)) {
    return fail('INVALID_INPUT', 'targetPath must be a non-empty string');
  }
  if (!isOptionalBoolean(input.overwrite)) {
    return fail('INVALID_INPUT', 'overwrite must be a boolean');
  }
  const overwrite = input.overwrite ?? false;
  const copied = await copyFileImpl(input.sourcePath, input.targetPath, overwrite);
  if (!copied.ok) {
    return copied;
  }
  return {
    ok: true,
    data: {
      sourcePath: input.sourcePath,
      targetPath: input.targetPath,
      bytesCopied: copied.data.bytesCopied,
    },
  };
}

async function exportFileImpl(input: ExportFileInput): Promise<FileBridgeResult<ExportFileOutput>> {
  if (input == null || typeof input !== 'object') {
    return fail('INVALID_INPUT', 'input must be an object');
  }
  if (!isNonEmptyString(input.sourcePath)) {
    return fail('INVALID_INPUT', 'sourcePath must be a non-empty string');
  }
  if (!isNonEmptyString(input.targetPath)) {
    return fail('INVALID_INPUT', 'targetPath must be a non-empty string');
  }
  if (!isOptionalBoolean(input.overwrite)) {
    return fail('INVALID_INPUT', 'overwrite must be a boolean');
  }
  const overwrite = input.overwrite ?? false;
  const copied = await copyFileImpl(input.sourcePath, input.targetPath, overwrite);
  if (!copied.ok) {
    return copied;
  }
  return {
    ok: true,
    data: {
      sourcePath: input.sourcePath,
      targetPath: input.targetPath,
      bytesCopied: copied.data.bytesCopied,
    },
  };
}

export const fileBridge: FileBridge = {
  readFile: readFileImpl,
  writeFile: writeFileImpl,
  importFile: importFileImpl,
  exportFile: exportFileImpl,
};

function toRecord(payload: unknown): Record<string, unknown> | null {
  if (payload == null || typeof payload !== 'object') {
    return null;
  }
  return payload as Record<string, unknown>;
}

function asReadFileInput(payload: unknown): ReadFileInput | null {
  const record = toRecord(payload);
  if (record === null) {
    return null;
  }
  const path = record['path'];
  const encoding = record['encoding'];
  if (!isNonEmptyString(path)) {
    return null;
  }
  if (encoding !== undefined && !isEncoding(encoding)) {
    return null;
  }
  const input: ReadFileInput = { path };
  if (encoding !== undefined) {
    input.encoding = encoding;
  }
  return input;
}

function asWriteFileInput(payload: unknown): WriteFileInput | null {
  const record = toRecord(payload);
  if (record === null) {
    return null;
  }
  const path = record['path'];
  const content = record['content'];
  const encoding = record['encoding'];
  const overwrite = record['overwrite'];
  if (!isNonEmptyString(path) || typeof content !== 'string') {
    return null;
  }
  if (encoding !== undefined && !isEncoding(encoding)) {
    return null;
  }
  if (!isOptionalBoolean(overwrite)) {
    return null;
  }
  const input: WriteFileInput = { path, content };
  if (encoding !== undefined) {
    input.encoding = encoding;
  }
  if (overwrite !== undefined) {
    input.overwrite = overwrite;
  }
  return input;
}

function asTransferInput(payload: unknown): ImportFileInput | null {
  const record = toRecord(payload);
  if (record === null) {
    return null;
  }
  const sourcePath = record['sourcePath'];
  const targetPath = record['targetPath'];
  const overwrite = record['overwrite'];
  if (!isNonEmptyString(sourcePath) || !isNonEmptyString(targetPath)) {
    return null;
  }
  if (!isOptionalBoolean(overwrite)) {
    return null;
  }
  const input: ImportFileInput = { sourcePath, targetPath };
  if (overwrite !== undefined) {
    input.overwrite = overwrite;
  }
  return input;
}

export function registerFileBridgeIpc(ipcMain: IpcMainLike): void {
  ipcMain.handle(FILE_IPC_CHANNELS.readFile, async (_event: unknown, payload: unknown) => {
    const input = asReadFileInput(payload);
    if (input === null) {
      return fail('INVALID_INPUT', 'invalid readFile payload');
    }
    return fileBridge.readFile(input);
  });

  ipcMain.handle(FILE_IPC_CHANNELS.writeFile, async (_event: unknown, payload: unknown) => {
    const input = asWriteFileInput(payload);
    if (input === null) {
      return fail('INVALID_INPUT', 'invalid writeFile payload');
    }
    return fileBridge.writeFile(input);
  });

  ipcMain.handle(FILE_IPC_CHANNELS.importFile, async (_event: unknown, payload: unknown) => {
    const input = asTransferInput(payload);
    if (input === null) {
      return fail('INVALID_INPUT', 'invalid importFile payload');
    }
    return fileBridge.importFile(input);
  });

  ipcMain.handle(FILE_IPC_CHANNELS.exportFile, async (_event: unknown, payload: unknown) => {
    const input = asTransferInput(payload);
    if (input === null) {
      return fail('INVALID_INPUT', 'invalid exportFile payload');
    }
    return fileBridge.exportFile(input);
  });
}
