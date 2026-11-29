import { describe, expect, it, vi } from 'vitest';
import {
  fetchShiftTaskProgress,
  formatProgress,
  ShiftTaskProgressError,
  ShiftTaskProgressErrorCode,
  validateQuery,
  validateResponse,
  type ApiClient,
  type ShiftTaskProgressResponse,
} from './shiftTaskProgress.js';

function makeClient(payload: unknown): ApiClient {
  return {
    get: vi.fn(async () => payload),
  } as unknown as ApiClient;
}

const validPayload: ShiftTaskProgressResponse = {
  items: [
    {
      taskId: 't-1',
      taskName: '上料',
      shiftName: '甲班',
      assignee: '张三',
      status: 'in_progress',
      progress: 42,
      plannedQty: 100,
      completedQty: 42,
      updatedAt: '2024-05-01T08:00:00Z',
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
};

describe('shiftTaskProgress - 正常路径', () => {
  it('validateQuery 填充默认分页', () => {
    const q = validateQuery({});
    expect(q.page).toBe(1);
    expect(q.pageSize).toBe(20);
  });

  it('fetchShiftTaskProgress 调用真 API 路径并返回校验后的数据', async () => {
    const client = makeClient(validPayload);
    const resp = await fetchShiftTaskProgress(client, { shiftName: '甲班' });
    expect(resp.items).toHaveLength(1);
    expect(resp.items[0]?.taskName).toBe('上料');
    expect(client.get).toHaveBeenCalledWith('/api/tnet/page/shiftTaskProgress', {
      shiftName: '甲班',
      status: undefined,
      page: 1,
      pageSize: 20,
    });
  });

  it('formatProgress 截断并格式化', () => {
    expect(formatProgress(42.4)).toBe('42%');
    expect(formatProgress(150)).toBe('100%');
    expect(formatProgress(-5)).toBe('0%');
  });
});

describe('shiftTaskProgress - 参数非法', () => {
  it('page 非法抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ page: 0 })).toThrowError(ShiftTaskProgressError);
    try {
      validateQuery({ page: 0 });
    } catch (err) {
      expect((err as ShiftTaskProgressError).code).toBe(
        ShiftTaskProgressErrorCode.INVALID_QUERY,
      );
    }
  });

  it('status 非法抛 INVALID_QUERY', () => {
    expect(() =>
      validateQuery({ status: 'unknown' as unknown as 'pending' }),
    ).toThrowError(/status 非法/);
  });

  it('响应结构非法抛 INVALID_RESPONSE', () => {
    expect(() => validateResponse({ items: 'bad' })).toThrowError(ShiftTaskProgressError);
    expect(() => validateResponse(null)).toThrowError(/响应不是对象/);
  });
});

describe('shiftTaskProgress - 重复提交（幂等）', () => {
  it('相同查询重复调用返回一致结果且不产生副作用', async () => {
    const client = makeClient(validPayload);
    const first = await fetchShiftTaskProgress(client, { shiftName: '甲班', page: 1 });
    const second = await fetchShiftTaskProgress(client, { shiftName: '甲班', page: 1 });
    expect(second).toEqual(first);
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it('重复提交非法参数均稳定抛同一错误码', () => {
    const codes: string[] = [];
    for (let i = 0; i < 2; i += 1) {
      try {
        validateQuery({ pageSize: 999 });
      } catch (err) {
        codes.push((err as ShiftTaskProgressError).code);
      }
    }
    expect(codes).toEqual([
      ShiftTaskProgressErrorCode.INVALID_QUERY,
      ShiftTaskProgressErrorCode.INVALID_QUERY,
    ]);
  });

  it('API 失败重复调用均抛 FETCH_FAILED', async () => {
    const failing: ApiClient = {
      get: vi.fn(async () => {
        throw new Error('network down');
      }),
    };
    await expect(fetchShiftTaskProgress(failing, {})).rejects.toMatchObject({
      code: ShiftTaskProgressErrorCode.FETCH_FAILED,
    });
    await expect(fetchShiftTaskProgress(failing, {})).rejects.toMatchObject({
      code: ShiftTaskProgressErrorCode.FETCH_FAILED,
    });
  });
});
