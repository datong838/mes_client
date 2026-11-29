import { describe, expect, it, vi } from 'vitest';
import {
  SyncError,
  SyncErrorCode,
  buildIdempotencyKey,
  createSyncRepo,
  loadQueue,
  mergeReceipts,
  submitSync,
  summarize,
  validateSubmitSyncInput,
  type HttpClient,
  type SubmitSyncInput,
  type SyncQueueResponse,
  type SyncTask,
} from './deviceSync.js';

function makeHttp(overrides: Partial<Record<keyof HttpClient, unknown>> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ tasks: [], receipts: [] })),
    post: vi.fn(async () => ({
      task: {
        id: 't-1',
        deviceId: 'dev-001',
        deviceName: '网关设备 001',
        payload: '{"online":true}',
        status: 'pending',
        attempts: 0,
        updatedAt: '2024-01-01T00:00:00.000Z',
      },
      duplicated: false,
    })),
    ...overrides,
  } as unknown as HttpClient;
}

const validInput: SubmitSyncInput = {
  deviceId: 'dev-001',
  deviceName: '网关设备 001',
  payload: '{"online":true}',
  idempotencyKey: 'sync:dev-001:abcd1234',
};

describe('validateSubmitSyncInput', () => {
  it('正常路径：合法入参不抛错', () => {
    expect(() => validateSubmitSyncInput(validInput)).not.toThrow();
  });

  it('参数非法：deviceId 不合法抛 INVALID_DEVICE_ID', () => {
    expect(() => validateSubmitSyncInput({ ...validInput, deviceId: 'x' })).toThrowError(
      SyncError,
    );
    try {
      validateSubmitSyncInput({ ...validInput, deviceId: 'x' });
    } catch (err) {
      expect((err as SyncError).code).toBe(SyncErrorCode.INVALID_DEVICE_ID);
    }
  });

  it('参数非法：payload 为空抛 INVALID_PAYLOAD', () => {
    try {
      validateSubmitSyncInput({ ...validInput, payload: '   ' });
      throw new Error('should have thrown');
    } catch (err) {
      expect((err as SyncError).code).toBe(SyncErrorCode.INVALID_PAYLOAD);
    }
  });
});

describe('submitSync', () => {
  it('正常路径：调用 repo 并返回任务', async () => {
    const http = makeHttp();
    const repo = createSyncRepo(http);
    const result = await submitSync(repo, validInput);
    expect(result.task.id).toBe('t-1');
    expect(http.post).toHaveBeenCalledTimes(1);
  });

  it('参数非法：不调用 HTTP 直接抛错', async () => {
    const http = makeHttp();
    const repo = createSyncRepo(http);
    await expect(submitSync(repo, { ...validInput, idempotencyKey: 'bad' })).rejects.toThrow(
      SyncError,
    );
    expect(http.post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：同一载荷生成同一幂等键，重复提交返回 duplicated', async () => {
    const key1 = buildIdempotencyKey(validInput.deviceId, validInput.payload);
    const key2 = buildIdempotencyKey(validInput.deviceId, validInput.payload);
    expect(key1).toBe(key2);

    const post = vi
      .fn()
      .mockResolvedValueOnce({
        task: {
          id: 't-1',
          deviceId: validInput.deviceId,
          deviceName: validInput.deviceName,
          payload: validInput.payload,
          status: 'pending',
          attempts: 0,
          updatedAt: '2024-01-01T00:00:00.000Z',
        },
        duplicated: false,
      })
      .mockResolvedValueOnce({
        task: {
          id: 't-1',
          deviceId: validInput.deviceId,
          deviceName: validInput.deviceName,
          payload: validInput.payload,
          status: 'pending',
          attempts: 0,
          updatedAt: '2024-01-01T00:00:00.000Z',
        },
        duplicated: true,
      });
    const repo = createSyncRepo(makeHttp({ post }));
    const first = await submitSync(repo, { ...validInput, idempotencyKey: key1 });
    const second = await submitSync(repo, { ...validInput, idempotencyKey: key2 });
    expect(first.duplicated).toBe(false);
    expect(second.duplicated).toBe(true);
    expect(second.task.id).toBe(first.task.id);
  });
});

describe('loadQueue / mergeReceipts / summarize', () => {
  const baseTask: SyncTask = {
    id: 't-1',
    deviceId: 'dev-001',
    deviceName: '网关设备 001',
    payload: '{}',
    status: 'pending',
    attempts: 1,
    updatedAt: '2024-01-01T00:00:00.000Z',
  };

  it('正常路径：回执合并后状态更新', async () => {
    const response: SyncQueueResponse = {
      tasks: [baseTask],
      receipts: [
        { taskId: 't-1', code: 0, message: 'ok', receivedAt: '2024-01-01T00:01:00.000Z' },
      ],
    } as unknown as SyncQueueResponse;
    const repo = createSyncRepo(makeHttp({ get: vi.fn(async () => response) } as unknown as Parameters<typeof makeHttp>[0]));
    const tasks = await loadQueue(repo);
    expect(tasks[0]?.status).toBe('success');
    expect(tasks[0]?.receipt?.code).toBe(0);
  });

  it('参数非法：响应格式非法抛 BAD_RESPONSE', async () => {
    const repo = createSyncRepo(
      makeHttp({ get: vi.fn(async () => ({ tasks: null }) as unknown as SyncQueueResponse) }),
    );
    await expect(loadQueue(repo)).rejects.toMatchObject({
      code: SyncErrorCode.BAD_RESPONSE,
    });
  });

  it('重复提交（幂等）：重复回执只保留最后一条且统计正确', () => {
    const merged = mergeReceipts(
      [baseTask],
      [
        { taskId: 't-1', code: 1, message: 'fail', receivedAt: '2024-01-01T00:01:00.000Z' },
        { taskId: 't-1', code: 0, message: 'ok', receivedAt: '2024-01-01T00:02:00.000Z' },
      ],
    );
    expect(merged[0]?.status).toBe('success');
    expect(merged[0]?.receipt?.message).toBe('ok');
    const stats = summarize(merged);
    expect(stats.success).toBe(1);
    expect(stats.pending).toBe(0);
  });
});
