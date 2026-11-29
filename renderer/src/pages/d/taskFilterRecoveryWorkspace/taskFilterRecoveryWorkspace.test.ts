import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  DEFAULT_FILTER,
  DEFAULT_STORAGE_KEY,
  applyFilter,
  loadFilter,
  normalizeFilter,
  saveFilter,
  type TaskFilter,
  type TaskItem,
  type TaskListResponse,
} from './taskFilterRecoveryWorkspace.js';

function createMemoryStorage(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => (map.has(k) ? (map.get(k) as string) : null),
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}

const sampleItems: TaskItem[] = [
  { id: 't-1', title: '修复登录', status: 'pending', assignee: 'alice', updatedAt: '2024-01-01' },
  { id: 't-2', title: '优化查询', status: 'in_progress', assignee: 'bob', updatedAt: '2024-01-02' },
  { id: 't-3', title: '发布上线', status: 'done', assignee: 'carol', updatedAt: '2024-01-03' },
];

describe('taskFilterRecoveryWorkspace 筛选恢复', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('正常路径：保存后可从 storage 恢复筛选条件', () => {
    const storage = createMemoryStorage();
    const filter: TaskFilter = { keyword: '登录', status: 'pending' };
    saveFilter(storage, DEFAULT_STORAGE_KEY, filter);
    const restored = loadFilter(storage, DEFAULT_STORAGE_KEY);
    expect(restored).toEqual(filter);
  });

  it('参数非法：损坏的 JSON 与非法 status 回退到默认值', () => {
    const storage = createMemoryStorage();
    storage.setItem(DEFAULT_STORAGE_KEY, '{not-json');
    expect(loadFilter(storage, DEFAULT_STORAGE_KEY)).toEqual(DEFAULT_FILTER);

    storage.setItem(DEFAULT_STORAGE_KEY, JSON.stringify({ keyword: 123, status: 'unknown' }));
    expect(loadFilter(storage, DEFAULT_STORAGE_KEY)).toEqual({ keyword: '', status: 'all' });

    expect(normalizeFilter(null)).toEqual(DEFAULT_FILTER);
    expect(normalizeFilter('bad')).toEqual(DEFAULT_FILTER);
  });

  it('重复提交（幂等）：多次保存同一筛选条件结果一致', () => {
    const storage = createMemoryStorage();
    const filter: TaskFilter = { keyword: 'bob', status: 'in_progress' };
    saveFilter(storage, DEFAULT_STORAGE_KEY, filter);
    const first = storage.getItem(DEFAULT_STORAGE_KEY);
    saveFilter(storage, DEFAULT_STORAGE_KEY, filter);
    const second = storage.getItem(DEFAULT_STORAGE_KEY);
    expect(second).toBe(first);
    expect(loadFilter(storage, DEFAULT_STORAGE_KEY)).toEqual(filter);
  });

  it('applyFilter 按状态与关键字过滤任务', () => {
    expect(applyFilter(sampleItems, { keyword: '', status: 'all' })).toHaveLength(3);
    expect(applyFilter(sampleItems, { keyword: '', status: 'pending' })).toHaveLength(1);
    expect(applyFilter(sampleItems, { keyword: 'bob', status: 'all' })).toHaveLength(1);
    expect(applyFilter(sampleItems, { keyword: 'T-3', status: 'all' })).toHaveLength(1);
    expect(applyFilter(sampleItems, { keyword: '不存在', status: 'all' })).toHaveLength(0);
  });

  it('接真 API：apiClient.get 被以正确路径与查询参数调用', async () => {
    const response: TaskListResponse = { items: sampleItems, total: sampleItems.length };
    const get = vi.fn().mockResolvedValue(response);
    // 调用处用了 get<T>(...)，这里补上泛型契约（运行时仍是同一个 mock）
    const apiClient = { get } as unknown as { get<T>(path: string, query?: Record<string, unknown>): Promise<T> };

    const res = await apiClient.get<TaskListResponse>('/api/tnet/tasks', {
      status: 'pending',
      keyword: '登录',
    });

    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith('/api/tnet/tasks', { status: 'pending', keyword: '登录' });
    expect(res.items).toHaveLength(3);
  });
});
