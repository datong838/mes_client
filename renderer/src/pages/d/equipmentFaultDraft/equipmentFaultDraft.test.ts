import { describe, expect, it } from 'vitest';
import {
  createFaultDraftRepo,
  createFaultDraftService,
  validateInput,
  type ApiResult,
  type EquipmentFaultDraft,
  type EquipmentFaultDraftInput,
  type FaultDraftRepo,
  type HttpClient,
} from './equipmentFaultDraft.js';

const VALID_INPUT: EquipmentFaultDraftInput = {
  equipmentId: 'EQ-001',
  faultCode: 'F-100',
  description: '主轴异响伴随温升',
  severity: 'high',
  occurredAt: '2024-05-01T08:00:00.000Z',
  reporter: 'alice',
};

function makeDraft(input: EquipmentFaultDraftInput, id: string): EquipmentFaultDraft {
  return {
    ...input,
    id,
    status: 'submitted',
    createdAt: '2024-05-01T08:01:00.000Z',
  };
}

function createMemoryRepo(): FaultDraftRepo {
  const store: EquipmentFaultDraft[] = [];
  let seq = 0;
  return {
    async submitDraft(input: EquipmentFaultDraftInput): Promise<ApiResult<EquipmentFaultDraft>> {
      const duplicate = store.find(
        (item) => item.equipmentId === input.equipmentId && item.faultCode === input.faultCode,
      );
      if (duplicate) {
        return { ok: false, code: 'DUPLICATE_SUBMISSION', message: 'draft already exists' };
      }
      seq += 1;
      const draft = makeDraft(input, `draft-${seq}`);
      store.push(draft);
      return { ok: true, data: draft };
    },
    async listDrafts(): Promise<ApiResult<EquipmentFaultDraft[]>> {
      return { ok: true, data: [...store] };
    },
  };
}

describe('validateInput', () => {
  it('accepts a valid input and trims strings', () => {
    const result = validateInput({ ...VALID_INPUT, equipmentId: '  EQ-001  ' });
    expect(result.ok).toBe(true);
    expect(result.data?.equipmentId).toBe('EQ-001');
  });

  it('rejects invalid input with INVALID_INPUT', () => {
    const result = validateInput({ ...VALID_INPUT, severity: 'urgent' as never });
    expect(result.ok).toBe(false);
    expect(result.code).toBe('INVALID_INPUT');
  });

  it('rejects missing required fields', () => {
    const result = validateInput({ equipmentId: 'EQ-001' });
    expect(result.ok).toBe(false);
    expect(result.code).toBe('INVALID_INPUT');
  });
});

describe('createFaultDraftService', () => {
  it('submits a valid draft through the repo', async () => {
    const service = createFaultDraftService(createMemoryRepo());
    const result = await service.submit(VALID_INPUT);
    expect(result.ok).toBe(true);
    expect(result.data?.faultCode).toBe('F-100');
    const listed = await service.list();
    expect(listed.ok).toBe(true);
    expect(listed.data).toHaveLength(1);
  });

  it('returns INVALID_INPUT for invalid payload without hitting repo', async () => {
    let called = 0;
    const repo: FaultDraftRepo = {
      async submitDraft(): Promise<ApiResult<EquipmentFaultDraft>> {
        called += 1;
        return { ok: true };
      },
      async listDrafts(): Promise<ApiResult<EquipmentFaultDraft[]>> {
        return { ok: true, data: [] };
      },
    };
    const service = createFaultDraftService(repo);
    const result = await service.submit({ ...VALID_INPUT, reporter: '' });
    expect(result.ok).toBe(false);
    expect(result.code).toBe('INVALID_INPUT');
    expect(called).toBe(0);
  });

  it('is idempotent on duplicate submission', async () => {
    const service = createFaultDraftService(createMemoryRepo());
    const first = await service.submit(VALID_INPUT);
    const second = await service.submit(VALID_INPUT);
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(false);
    expect(second.code).toBe('DUPLICATE_SUBMISSION');
    const listed = await service.list();
    expect(listed.data).toHaveLength(1);
  });
});

describe('createFaultDraftRepo', () => {
  it('posts to the drafts endpoint with the payload', async () => {
    const calls: Array<{ path: string; body: unknown }> = [];
    const http: HttpClient = {
      async post<T>(path: string, body: unknown): Promise<ApiResult<T>> {
        calls.push({ path, body });
        return { ok: true, data: makeDraft(VALID_INPUT, 'draft-1') as unknown as T };
      },
      async get<T>(): Promise<ApiResult<T>> {
        return { ok: true, data: [] as unknown as T };
      },
    };
    const repo = createFaultDraftRepo(http);
    const result = await repo.submitDraft(VALID_INPUT);
    expect(result.ok).toBe(true);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.path).toBe('/api/tnet/equipment/fault-draft');
    expect(calls[0]?.body).toEqual(VALID_INPUT);
  });

  it('propagates server errors from the http client', async () => {
    const http: HttpClient = {
      async post<T>(): Promise<ApiResult<T>> {
        return { ok: false, code: 'SERVER_ERROR', message: 'boom' };
      },
      async get<T>(): Promise<ApiResult<T>> {
        return { ok: false, code: 'NETWORK_ERROR', message: 'offline' };
      },
    };
    const repo = createFaultDraftRepo(http);
    const submit = await repo.submitDraft(VALID_INPUT);
    expect(submit.ok).toBe(false);
    expect(submit.code).toBe('SERVER_ERROR');
    const list = await repo.listDrafts();
    expect(list.ok).toBe(false);
    expect(list.code).toBe('NETWORK_ERROR');
  });

  it('lists drafts via GET', async () => {
    const http: HttpClient = {
      async post<T>(): Promise<ApiResult<T>> {
        return { ok: false, code: 'SERVER_ERROR' };
      },
      async get<T>(path: string): Promise<ApiResult<T>> {
        expect(path).toBe('/api/tnet/equipment/fault-draft');
        return { ok: true, data: [makeDraft(VALID_INPUT, 'draft-1')] as unknown as T };
      },
    };
    const repo = createFaultDraftRepo(http);
    const result = await repo.listDrafts();
    expect(result.ok).toBe(true);
    expect(result.data).toHaveLength(1);
  });
});
