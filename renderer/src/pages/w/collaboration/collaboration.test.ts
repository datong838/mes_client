import { describe, it, expect, vi } from 'vitest';
import {
  CollaborationRepo,
  CollaborationApiError,
  validateCreateInput,
  groupByStatus,
  type CollaborationTask,
  type TypedHttpClient,
  type CreateCollaborationInput,
} from './collaboration.js';

function makeTask(overrides: Partial<CollaborationTask> = {}): CollaborationTask {
  return {
    id: 't-1',
    title: '对账协同',
    fromRole: 'finance',
    toRole: 'warehouse',
    status: 'pending',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeClient(overrides: Partial<Record<keyof TypedHttpClient, unknown>> = {}): TypedHttpClient {
  return {
    get: vi.fn(async () => ({ items: [] })),
    post: vi.fn(async () => ({ task: makeTask() })),
    ...overrides,
  } as unknown as TypedHttpClient;
}

describe('validateCreateInput', () => {
  it('正常路径：合法入参通过校验', () => {
    const result = validateCreateInput({
      title: '对账协同',
      fromRole: 'finance',
      toRole: 'warehouse',
      idempotencyKey: 'finance->warehouse:对账协同',
    });
    expect(result.ok).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('参数非法：空标题与相同岗位被拒绝', () => {
    const result = validateCreateInput({
      title: '   ',
      fromRole: 'finance',
      toRole: 'finance',
      idempotencyKey: '',
    });
    expect(result.ok).toBe(false);
    expect(result.errors.length).toBeGreaterThanOrEqual(3);
  });

  it('重复提交：相同幂等键的入参校验结果稳定', () => {
    const input: CreateCollaborationInput = {
      title: '对账协同',
      fromRole: 'finance',
      toRole: 'warehouse',
      idempotencyKey: 'finance->warehouse:对账协同',
    } as unknown as CreateCollaborationInput;
    expect(validateCreateInput(input)).toEqual(validateCreateInput(input));
  });
});

describe('groupByStatus', () => {
  it('正常路径：按状态分组', () => {
    const grouped = groupByStatus([
      makeTask({ id: 'a', status: 'pending' }),
      makeTask({ id: 'b', status: 'done' }),
      makeTask({ id: 'c', status: 'pending' }),
    ]);
    expect(grouped.pending.map((t) => t.id)).toEqual(['a', 'c']);
    expect(grouped.done.map((t) => t.id)).toEqual(['b']);
    expect(grouped.blocked).toHaveLength(0);
  });

  it('参数非法：未知状态被忽略而不抛错', () => {
    const bad = { ...makeTask({ id: 'x' }), status: 'unknown' as CollaborationTask['status'] };
    const grouped = groupByStatus([bad]);
    expect(grouped.pending).toHaveLength(0);
    expect(grouped.done).toHaveLength(0);
  });

  it('重复提交：重复 id 的任务各自保留（去重由上层负责）', () => {
    const grouped = groupByStatus([makeTask({ id: 'dup' }), makeTask({ id: 'dup' })]);
    expect(grouped.pending).toHaveLength(2);
  });
});

describe('CollaborationRepo', () => {
  it('正常路径：list 调用真 API 并返回任务', async () => {
    const client = makeClient({
      get: vi.fn(async () => ({ items: [makeTask()] })),
    });
    const repo = new CollaborationRepo(client);
    const items = await repo.list('pending');
    expect(items).toHaveLength(1);
    expect(client.get).toHaveBeenCalledWith('/api/tnet/page/collaboration/tasks', { status: 'pending' });
  });

  it('参数非法：create 校验失败抛 E_INVALID_INPUT 且不调用 API', async () => {
    const client = makeClient();
    const repo = new CollaborationRepo(client);
    await expect(
      repo.create({ title: '', fromRole: 'a', toRole: 'a', idempotencyKey: '' }),
    ).rejects.toBeInstanceOf(CollaborationApiError);
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交：相同幂等键返回同一任务（服务端幂等）', async () => {
    const existing = makeTask({ id: 'idem-1' });
    const post = vi.fn(async () => ({ task: existing }));
    const client = makeClient({ post } as unknown as Parameters<typeof makeClient>[0]);
    const repo = new CollaborationRepo(client);
    const input: CreateCollaborationInput = {
      title: '对账协同',
      fromRole: 'finance',
      toRole: 'warehouse',
      idempotencyKey: 'finance->warehouse:对账协同',
    };
    const first = await repo.create(input);
    const second = await repo.create(input);
    expect(first.id).toBe('idem-1');
    expect(second.id).toBe('idem-1');
    expect(post).toHaveBeenCalledTimes(2);
    expect(post).toHaveBeenCalledWith('/api/tnet/page/collaboration/tasks', {
      title: '对账协同',
      fromRole: 'finance',
      toRole: 'warehouse',
      idempotencyKey: 'finance->warehouse:对账协同',
    });
  });
});
