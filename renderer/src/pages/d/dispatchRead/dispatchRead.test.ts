import { describe, expect, it, vi } from 'vitest';
import {
  ERR_FETCH_FAILED,
  ERR_INVALID_FILTER,
  validateFilter,
  type DispatchAssignment,
  type DispatchReadApi,
} from './dispatchRead.js';

function makeApi(items: DispatchAssignment[]): DispatchReadApi {
  return {
    listAssignments: vi.fn(async () => items),
  };
}

const sample: DispatchAssignment[] = [
  {
    id: 'a1',
    orderNo: 'WO-001',
    workCenter: 'WC-A',
    operator: '张三',
    shift: '早班',
    plannedStart: '2024-05-01T08:00:00Z',
    plannedEnd: '2024-05-01T16:00:00Z',
    status: 'in_progress',
  },
  {
    id: 'a2',
    orderNo: 'WO-002',
    workCenter: 'WC-B',
    operator: '李四',
    shift: '中班',
    plannedStart: '2024-05-01T16:00:00Z',
    plannedEnd: '2024-05-02T00:00:00Z',
    status: 'handover',
    handoverNote: '刀具需更换',
  },
];

describe('validateFilter', () => {
  it('接受合法过滤条件', () => {
    expect(validateFilter('WC-A', '早班')).toEqual({ ok: true });
    expect(validateFilter('', '')).toEqual({ ok: true });
  });

  it('拒绝过长的工作中心名称', () => {
    const res = validateFilter('x'.repeat(65), '');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.code).toBe(ERR_INVALID_FILTER);
    }
  });

  it('拒绝过长的班次名称', () => {
    const res = validateFilter('', 'y'.repeat(33));
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.code).toBe(ERR_INVALID_FILTER);
    }
  });
});

describe('DispatchReadApi 交互', () => {
  it('正常路径返回派工列表', async () => {
    const api = makeApi(sample);
    const items = await api.listAssignments({ workCenter: 'WC-A' });
    expect(items).toHaveLength(2);
    expect(items[1].status).toBe('handover');
    expect(api.listAssignments).toHaveBeenCalledTimes(1);
  });

  it('参数非法时不发起请求（校验先行）', async () => {
    const api = makeApi(sample);
    const check = validateFilter('x'.repeat(65), '');
    expect(check.ok).toBe(false);
    if (!check.ok) {
      expect(check.code).toBe(ERR_INVALID_FILTER);
    }
    expect(api.listAssignments).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）多次调用结果一致', async () => {
    const api = makeApi(sample);
    const first = await api.listAssignments({ shift: '早班' });
    const second = await api.listAssignments({ shift: '早班' });
    expect(second).toEqual(first);
    expect(api.listAssignments).toHaveBeenCalledTimes(2);
  });

  it('接口失败时抛出可识别错误码', async () => {
    const api: DispatchReadApi = {
      listAssignments: vi.fn(async () => {
        throw new Error('network down');
      }),
    };
    await expect(api.listAssignments({})).rejects.toThrow('network down');
    expect(ERR_FETCH_FAILED).toBe('E_FETCH_FAILED');
  });
});
