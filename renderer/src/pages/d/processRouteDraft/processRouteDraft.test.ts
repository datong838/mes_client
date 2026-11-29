import { describe, expect, it, vi } from 'vitest';
import {
  createProcessRouteDraftHandler,
  createProcessRouteDraftRepo,
  draftKey,
  validateCreateInput,
  type CreateProcessRouteDraftInput,
  type HttpClient,
  type ProcessRouteDraft,
  type ProcessRouteDraftRepo,
} from './processRouteDraft.js';

function makeDraft(input: CreateProcessRouteDraftInput): ProcessRouteDraft {
  return {
    id: `draft-${input.routeCode}`,
    routeCode: input.routeCode,
    routeName: input.routeName,
    status: 'draft',
    steps: input.steps,
    updatedAt: '2024-01-01T00:00:00.000Z',
  };
}

function makeRepo(): ProcessRouteDraftRepo {
  const store: ProcessRouteDraft[] = [];
  return {
    async list() {
      return store.slice();
    },
    async create(input: CreateProcessRouteDraftInput) {
      const key = draftKey(input);
      if (store.some((d) => draftKey(d) === key)) {
        throw new Error('409 duplicate routeCode');
      }
      const created = makeDraft(input);
      store.push(created);
      return created;
    },
  } as unknown as ProcessRouteDraftRepo;
}

const validInput: CreateProcessRouteDraftInput = {
  routeCode: 'ROUTE_A01',
  routeName: '主装配路线',
  steps: [
    { opNo: 'OP10', name: '下料', workCenter: 'WC01', standardMinutes: 5 },
    { opNo: 'OP20', name: '装配', workCenter: 'WC02', standardMinutes: 12 },
  ],
};

describe('processRouteDraft handler', () => {
  it('正常路径：创建草稿并可在列表中查询', async () => {
    const handler = createProcessRouteDraftHandler(makeRepo());
    const created = await handler.create(validInput);
    expect(created.ok).toBe(true);
    if (created.ok) {
      expect(created.value.routeCode).toBe('ROUTE_A01');
      expect(created.value.steps).toHaveLength(2);
    }
    const list = await handler.load();
    expect(list.ok).toBe(true);
    if (list.ok) {
      expect(list.value).toHaveLength(1);
    }
  });

  it('参数非法：返回 E_INVALID_INPUT 且不落库', async () => {
    const handler = createProcessRouteDraftHandler(makeRepo());
    const bad = await handler.create({
      routeCode: 'bad code!',
      routeName: '',
      steps: [],
    });
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(bad.error.code).toBe('E_INVALID_INPUT');
    }
    const list = await handler.load();
    if (list.ok) {
      expect(list.value).toHaveLength(0);
    }
  });

  it('重复提交（幂等）：同一 routeCode 返回 E_DUPLICATE_ROUTE_CODE', async () => {
    const handler = createProcessRouteDraftHandler(makeRepo());
    const first = await handler.create(validInput);
    expect(first.ok).toBe(true);
    const second = await handler.create(validInput);
    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(second.error.code).toBe('E_DUPLICATE_ROUTE_CODE');
    }
    const list = await handler.load();
    if (list.ok) {
      expect(list.value).toHaveLength(1);
    }
  });
});

describe('validateCreateInput', () => {
  it('合法入参返回 null', () => {
    expect(validateCreateInput(validInput)).toBeNull();
  });

  it('工序号重复返回 E_INVALID_INPUT', () => {
    const err = validateCreateInput({
      ...validInput,
      steps: [
        { opNo: 'OP10', name: 'a', workCenter: 'WC', standardMinutes: 1 },
        { opNo: 'OP10', name: 'b', workCenter: 'WC', standardMinutes: 1 },
      ],
    });
    expect(err?.code).toBe('E_INVALID_INPUT');
  });

  it('标准工时非正数返回 E_INVALID_INPUT', () => {
    const err = validateCreateInput({
      ...validInput,
      steps: [{ opNo: 'OP10', name: 'a', workCenter: 'WC', standardMinutes: 0 }],
    });
    expect(err?.code).toBe('E_INVALID_INPUT');
  });
});

describe('createProcessRouteDraftRepo', () => {
  it('通过 HTTP 客户端调用真 API 路径', async () => {
    const get = vi.fn(async () => ({ items: [makeDraft(validInput)] }));
    const post = vi.fn(async () => makeDraft(validInput));
    const http: HttpClient = { get, post } as unknown as HttpClient;
    const repo = createProcessRouteDraftRepo(http, '/api/tnet/page/processRouteDraft');

    const items = await repo.list();
    expect(items).toHaveLength(1);
    expect(get).toHaveBeenCalledWith('/api/tnet/page/processRouteDraft');

    const created = await repo.create(validInput);
    expect(created.routeCode).toBe('ROUTE_A01');
    expect(post).toHaveBeenCalledWith('/api/tnet/page/processRouteDraft', validInput);
  });

  it('HTTP 失败时 handler 返回 E_NETWORK', async () => {
    const http: HttpClient = {
      async get() {
        throw new Error('network down');
      },
      async post() {
        throw new Error('network down');
      },
    };
    const handler = createProcessRouteDraftHandler(
      createProcessRouteDraftRepo(http),
    );
    const res = await handler.load();
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('E_NETWORK');
    }
  });

  it('draftKey 归一化大小写与空白', () => {
    expect(draftKey({ ...validInput, routeCode: ' route_a01 ' })).toBe('ROUTE_A01');
  });
});
