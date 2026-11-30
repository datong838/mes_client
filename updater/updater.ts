import { createHash } from 'node:crypto';
import { EventEmitter } from 'node:events';

export type UpdateChannel = 'stable' | 'beta' | 'nightly';

export interface UpdateManifest {
  version: string;
  channel: UpdateChannel;
  url: string;
  sha256: string;
  size: number;
  releasedAt: string;
  notes?: string;
}

export interface UpdateState {
  currentVersion: string;
  channel: UpdateChannel;
  status: 'idle' | 'checking' | 'available' | 'downloading' | 'ready' | 'error';
  available?: UpdateManifest;
  progress: number;
  error?: string;
}

export type FetchLike = (url: string) => Promise<{ ok: boolean; status: number; text: () => Promise<string> }>;

export interface UpdaterDeps {
  fetchImpl?: FetchLike;
  now?: () => number;
  downloadImpl?: (url: string) => Promise<Uint8Array>;
}

export interface UpdaterOptions {
  currentVersion: string;
  channel?: UpdateChannel;
  feedUrl: string;
  deps?: UpdaterDeps;
}

export type UpdaterErrorCode =
  | 'INVALID_OPTIONS'
  | 'INVALID_MANIFEST'
  | 'FETCH_FAILED'
  | 'CHECKSUM_MISMATCH'
  | 'DOWNLOAD_FAILED'
  | 'NOT_READY';

export class UpdaterError extends Error {
  readonly code: UpdaterErrorCode;
  constructor(code: UpdaterErrorCode, message: string) {
    super(message);
    this.name = 'UpdaterError';
    this.code = code;
  }
}

const CHANNELS: readonly UpdateChannel[] = ['stable', 'beta', 'nightly'];
const VERSION_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const SHA256_RE = /^[0-9a-f]{64}$/;

function isChannel(value: unknown): value is UpdateChannel {
  return typeof value === 'string' && (CHANNELS as readonly string[]).includes(value);
}

function compareVersions(a: string, b: string): number {
  const parse = (v: string): number[] => {
    const core = v.split('-')[0] ?? v;
    return core.split('.').map((p) => {
      const n = Number.parseInt(p, 10);
      return Number.isFinite(n) ? n : 0;
    });
  };
  const pa = parse(a);
  const pb = parse(b);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i += 1) {
    const x = pa[i] ?? 0;
    const y = pb[i] ?? 0;
    if (x > y) return 1;
    if (x < y) return -1;
  }
  const aPre = a.includes('-');
  const bPre = b.includes('-');
  if (aPre && !bPre) return -1;
  if (!aPre && bPre) return 1;
  return 0;
}

function validateManifest(raw: unknown): UpdateManifest {
  if (raw == null || typeof raw !== 'object') {
    throw new UpdaterError('INVALID_MANIFEST', 'manifest must be an object');
  }
  const obj = raw as Record<string, unknown>;
  const version = obj['version'];
  const channel = obj['channel'];
  const url = obj['url'];
  const sha256 = obj['sha256'];
  const size = obj['size'];
  const releasedAt = obj['releasedAt'];
  const notes = obj['notes'];
  if (typeof version !== 'string' || !VERSION_RE.test(version)) {
    throw new UpdaterError('INVALID_MANIFEST', 'invalid version');
  }
  if (!isChannel(channel)) {
    throw new UpdaterError('INVALID_MANIFEST', 'invalid channel');
  }
  if (typeof url !== 'string' || url.length === 0) {
    throw new UpdaterError('INVALID_MANIFEST', 'invalid url');
  }
  if (typeof sha256 !== 'string' || !SHA256_RE.test(sha256)) {
    throw new UpdaterError('INVALID_MANIFEST', 'invalid sha256');
  }
  if (typeof size !== 'number' || !Number.isFinite(size) || size <= 0) {
    throw new UpdaterError('INVALID_MANIFEST', 'invalid size');
  }
  if (typeof releasedAt !== 'string' || Number.isNaN(Date.parse(releasedAt))) {
    throw new UpdaterError('INVALID_MANIFEST', 'invalid releasedAt');
  }
  const manifest: UpdateManifest = {
    version,
    channel,
    url,
    sha256,
    size,
    releasedAt,
  };
  if (typeof notes === 'string') {
    manifest.notes = notes;
  }
  return manifest;
}

export class Updater extends EventEmitter {
  private readonly currentVersion: string;
  private readonly channel: UpdateChannel;
  private readonly feedUrl: string;
  private readonly fetchImpl: FetchLike;
  private readonly downloadImpl: (url: string) => Promise<Uint8Array>;
  private state: UpdateState;
  private downloaded: Uint8Array | null = null;

  constructor(options: UpdaterOptions) {
    super();
    if (options == null || typeof options !== 'object') {
      throw new UpdaterError('INVALID_OPTIONS', 'options required');
    }
    if (typeof options.currentVersion !== 'string' || !VERSION_RE.test(options.currentVersion)) {
      throw new UpdaterError('INVALID_OPTIONS', 'invalid currentVersion');
    }
    if (typeof options.feedUrl !== 'string' || options.feedUrl.length === 0) {
      throw new UpdaterError('INVALID_OPTIONS', 'invalid feedUrl');
    }
    const channel: UpdateChannel = options.channel === undefined ? 'stable' : options.channel;
    if (!isChannel(channel)) {
      throw new UpdaterError('INVALID_OPTIONS', 'invalid channel');
    }
    const deps: UpdaterDeps = options.deps ?? {};
    const fetchImpl: FetchLike =
      deps.fetchImpl ??
      ((url: string) => fetch(url) as unknown as Promise<{ ok: boolean; status: number; text: () => Promise<string> }>);
    const downloadImpl: (url: string) => Promise<Uint8Array> =
      deps.downloadImpl ??
      (async (url: string): Promise<Uint8Array> => {
        const res = await fetch(url);
        if (!res.ok) {
          throw new UpdaterError('DOWNLOAD_FAILED', `download failed: ${res.status}`);
        }
        const buf = await res.arrayBuffer();
        return new Uint8Array(buf);
      });
    this.currentVersion = options.currentVersion;
    this.channel = channel;
    this.feedUrl = options.feedUrl;
    this.fetchImpl = fetchImpl;
    this.downloadImpl = downloadImpl;
    this.state = {
      currentVersion: this.currentVersion,
      channel: this.channel,
      status: 'idle',
      progress: 0,
    };
  }

  getState(): UpdateState {
    return { ...this.state };
  }

  private setState(patch: Partial<UpdateState>): void {
    this.state = { ...this.state, ...patch };
    this.emit('state', this.getState());
  }

  async checkForUpdates(): Promise<UpdateState> {
    this.setState({ status: 'checking', error: undefined, progress: 0 });
    let manifest: UpdateManifest;
    try {
      const res = await this.fetchImpl(this.feedUrl);
      if (!res.ok) {
        throw new UpdaterError('FETCH_FAILED', `feed responded ${res.status}`);
      }
      const text = await res.text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        throw new UpdaterError('INVALID_MANIFEST', 'feed is not valid JSON');
      }
      manifest = validateManifest(parsed);
    } catch (err) {
      const code: UpdaterErrorCode = err instanceof UpdaterError ? err.code : 'FETCH_FAILED';
      const message = err instanceof Error ? err.message : 'unknown error';
      this.setState({ status: 'error', error: `${code}: ${message}` });
      throw err instanceof UpdaterError ? err : new UpdaterError(code, message);
    }

    if (manifest.channel !== this.channel) {
      this.setState({ status: 'idle', available: undefined });
      return this.getState();
    }
    if (compareVersions(manifest.version, this.currentVersion) <= 0) {
      this.setState({ status: 'idle', available: undefined });
      return this.getState();
    }
    this.setState({ status: 'available', available: manifest, progress: 0 });
    return this.getState();
  }

  async download(): Promise<UpdateState> {
    const manifest = this.state.available;
    if (manifest === undefined) {
      throw new UpdaterError('NOT_READY', 'no available update to download');
    }
    this.setState({ status: 'downloading', progress: 0, error: undefined });
    let bytes: Uint8Array;
    try {
      bytes = await this.downloadImpl(manifest.url);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'unknown error';
      this.setState({ status: 'error', error: `DOWNLOAD_FAILED: ${message}` });
      throw new UpdaterError('DOWNLOAD_FAILED', message);
    }
    const digest = createHash('sha256').update(bytes).digest('hex');
    if (digest !== manifest.sha256) {
      this.setState({ status: 'error', error: 'CHECKSUM_MISMATCH' });
      throw new UpdaterError('CHECKSUM_MISMATCH', 'downloaded payload checksum mismatch');
    }
    this.downloaded = bytes;
    this.setState({ status: 'ready', progress: 1 });
    return this.getState();
  }

  getDownloadedPayload(): Uint8Array {
    if (this.downloaded === null) {
      throw new UpdaterError('NOT_READY', 'no downloaded payload available');
    }
    return this.downloaded;
  }
}

export function createUpdater(options: UpdaterOptions): Updater {
  return new Updater(options);
}
