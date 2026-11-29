import { describe, expect, it, vi } from 'vitest';
import {
  MultiWindowDraftError,
  createDraftService,
  createInitialState,
  multiWindowReducer,
  parseDraftListResponse,
  validateLoadInput,
  type ApiClient,
  type MultiWindowState,
  type QuoteDraftListResponse,
} from './multiWindowDraft.js';

function makeDraftList(): QuoteDraftListResponse {
  return {
    total: 1,
    items: [
      {
        id: 'draft-1',
        title: '华东区报价草稿',
        customer: '上海某某科技有限公司',
        status: 'draft',
        updatedAt: '2024-05-01T10:00:00Z',
        lines: [
          {
            id: 'line-1',
            sku: 'SKU-001',
            name: '标准服务包',
            quantity: 2,
            unitPrice: 199.5,
            currency: 'CNY',
          },
        ],
      },
    ],
  };
}

function makeClient(payload: unknown): ApiClient {
  return {
    get: vi.fn(async () => payload),
  } as unknown as ApiClient;
}

describe('validateLoadInput', () => {
  it('accepts a valid input and applies defaults', () => {
    const normalized = validateLoadInput({ windowId: 'win-1' });
    expect(normalized).toEqual({ windowId: 'win-1', page: 1, pageSize: 20 });
  });

  it('rejects an invalid windowId', () => {
    expect(() => validateLoadInput({ windowId: 'bad id!' })).toThrowError(
      MultiWindowDraftError,
    );
    try {
      validateLoadInput({ windowId: '' });
    } catch (err) {
      expect(err).toBeInstanceOf(MultiWindowDraftError);
      expect((err as MultiWindowDraftError).code).toBe('INVALID_ARGUMENT');
    }
  });

  it('rejects an out-of-range pageSize', () => {
    expect(() => validateLoadInput({ windowId: 'win-1', pageSize: 0 })).toThrowError(
      /pageSize/,
    );
    expect(() => validateLoadInput({ windowId: 'win-1', pageSize: 101 })).toThrowError(
      /pageSize/,
    );
  });
});

describe('parseDraftListResponse', () => {
  it('parses a well-formed response', () => {
    const parsed = parseDraftListResponse(makeDraftList());
    expect(parsed.total).toBe(1);
    expect(parsed.items[0]?.lines[0]?.sku).toBe('SKU-001');
  });

  it('rejects a malformed response', () => {
    expect(() => parseDraftListResponse({ items: 'nope', total: 0 })).toThrowError(
      MultiWindowDraftError,
    );
    expect(() => parseDraftListResponse(null)).toThrowError(MultiWindowDraftError);
  });

  it('rejects an invalid draft status', () => {
    const bad = {
      total: 1,
      items: [
        {
          id: 'draft-1',
          title: 't',
          customer: 'c',
          status: 'unknown',
          updatedAt: 'now',
          lines: [],
        },
      ],
    };
    expect(() => parseDraftListResponse(bad)).toThrowError(/status/);
  });
});

describe('createDraftService', () => {
  it('loads drafts from the real API path', async () => {
    const client = makeClient(makeDraftList());
    const service = createDraftService(client);
    const result = await service.loadDrafts({ windowId: 'win-1', page: 2, pageSize: 10 });
    expect(result.total).toBe(1);
    expect(client.get).toHaveBeenCalledTimes(1);
    const calledPath = (client.get as unknown as { mock: { calls: unknown[][] } }).mock
      .calls[0]?.[0];
    expect(calledPath).toBe(
      '/tnet/page/quote-drafts?windowId=win-1&page=2&pageSize=10',
    );
  });

  it('rejects invalid input before calling the API', async () => {
    const client = makeClient(makeDraftList());
    const service = createDraftService(client);
    await expect(service.loadDrafts({ windowId: '!!' })).rejects.toMatchObject({
      code: 'INVALID_ARGUMENT',
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('wraps transport failures as NETWORK_ERROR', async () => {
    const client: ApiClient = {
      get: vi.fn(async () => {
        throw new Error('socket hang up');
      }),
    };
    const service = createDraftService(client);
    await expect(service.loadDrafts({ windowId: 'win-1' })).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
  });
});

describe('multiWindowReducer', () => {
  it('switches the active window and keeps per-window state', () => {
    const initial = createInitialState('win-1');
    const switched = multiWindowReducer(initial, { type: 'switch', windowId: 'win-2' });
    expect(switched.activeWindowId).toBe('win-2');
    expect(switched.windows['win-1']).toBeDefined();
    expect(switched.windows['win-2']?.status).toBe('idle');
  });

  it('ignores stale responses from an older request sequence', () => {
    let state: MultiWindowState = createInitialState('win-1');
    state = multiWindowReducer(state, { type: 'loadStart', windowId: 'win-1', seq: 1 });
    state = multiWindowReducer(state, { type: 'loadStart', windowId: 'win-1', seq: 2 });
    state = multiWindowReducer(state, {
      type: 'loadSuccess',
      windowId: 'win-1',
      seq: 1,
      data: makeDraftList(),
    });
    expect(state.windows['win-1']?.status).toBe('loading');
    expect(state.windows['win-1']?.data).toBeNull();
  });

  it('is idempotent for repeated identical success dispatches', () => {
    let state: MultiWindowState = createInitialState('win-1');
    state = multiWindowReducer(state, { type: 'loadStart', windowId: 'win-1', seq: 1 });
    const data = makeDraftList();
    state = multiWindowReducer(state, { type: 'loadSuccess', windowId: 'win-1', seq: 1, data });
    const once = state;
    state = multiWindowReducer(state, { type: 'loadSuccess', windowId: 'win-1', seq: 1, data });
    expect(state.windows['win-1']?.status).toBe('ready');
    expect(state.windows['win-1']?.data).toEqual(once.windows['win-1']?.data);
  });
});
