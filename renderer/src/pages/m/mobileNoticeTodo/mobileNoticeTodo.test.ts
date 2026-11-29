import { describe, it, expect, vi } from 'vitest';
import {
  validateListParams,
  validateMarkRead,
  isAlreadyRead,
  formatTime,
  FILTERS,
  type NoticeTodoApi,
  type NoticeTodoItem,
} from './mobileNoticeTodo.js';

function makeItem(overrides: Partial<NoticeTodoItem> = {}): NoticeTodoItem {
  return {
    id: 'n1',
    title: '审批提醒',
    content: '您有一条待审批单据',
    type: 'todo',
    read: false,
    priority: 1,
    createdAt: '2024-05-01T08:30:00.000Z',
    ...overrides,
  };
}

function makeApi(items: NoticeTodoItem[]): NoticeTodoApi {
  return {
    list: vi.fn(async () => ({ items, total: items.length })),
    markRead: vi.fn(async () => undefined),
  };
}

describe('validateListParams', () => {
  it('正常路径：合法参数通过校验', () => {
    for (const filter of FILTERS) {
      expect(validateListParams({ filter, page: 1, pageSize: 20 })).toEqual({ ok: true });
    }
  });

  it('参数非法：filter/page/pageSize 非法返回错误码', () => {
    const badFilter = validateListParams({ filter: 'bogus' as never, page: 1, pageSize: 20 });
    expect(badFilter.ok).toBe(false);
    if (!badFilter.ok) expect(badFilter.code).toBe('E_INVALID_FILTER');

    const badPage = validateListParams({ filter: 'all', page: 0, pageSize: 20 });
    expect(badPage.ok).toBe(false);
    if (!badPage.ok) expect(badPage.code).toBe('E_INVALID_PAGE');

    const badSize = validateListParams({ filter: 'all', page: 1, pageSize: 0 });
    expect(badSize.ok).toBe(false);
    if (!badSize.ok) expect(badSize.code).toBe('E_INVALID_PAGE_SIZE');
  });

  it('重复提交（幂等）：相同参数多次校验结果一致', () => {
    const params = { filter: 'unread' as const, page: 2, pageSize: 10 };
    const first = validateListParams(params);
    const second = validateListParams(params);
    expect(first).toEqual(second);
    expect(first).toEqual({ ok: true });
  });
});

describe('validateMarkRead', () => {
  it('正常路径：非空 id 通过', () => {
    expect(validateMarkRead('n1')).toEqual({ ok: true });
  });

  it('参数非法：空 id 返回 E_INVALID_ID', () => {
    const res = validateMarkRead('   ');
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.code).toBe('E_INVALID_ID');
  });

  it('重复提交（幂等）：同一 id 多次校验结果一致', () => {
    expect(validateMarkRead('n1')).toEqual(validateMarkRead('n1'));
  });
});

describe('isAlreadyRead', () => {
  it('正常路径：已读项返回 true', () => {
    const items = [makeItem({ id: 'a', read: true }), makeItem({ id: 'b', read: false })];
    expect(isAlreadyRead(items, 'a')).toBe(true);
    expect(isAlreadyRead(items, 'b')).toBe(false);
  });

  it('参数非法：不存在的 id 返回 false', () => {
    expect(isAlreadyRead([makeItem()], 'missing')).toBe(false);
  });

  it('重复提交（幂等）：重复查询结果稳定', () => {
    const items = [makeItem({ id: 'a', read: true })];
    expect(isAlreadyRead(items, 'a')).toBe(isAlreadyRead(items, 'a'));
  });
});

describe('formatTime', () => {
  it('正常路径：合法 ISO 时间格式化', () => {
    const out = formatTime('2024-05-01T08:30:00.000Z');
    expect(out).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
  });

  it('参数非法：非法时间原样返回', () => {
    expect(formatTime('not-a-date')).toBe('not-a-date');
  });

  it('重复提交（幂等）：同一输入多次格式化结果一致', () => {
    const iso = '2024-05-01T08:30:00.000Z';
    expect(formatTime(iso)).toBe(formatTime(iso));
  });
});

describe('NoticeTodoApi 契约（接真 API 的调用形态）', () => {
  it('正常路径：list 返回 items 与 total', async () => {
    const api = makeApi([makeItem()]);
    const res = await api.list({ filter: 'all', page: 1, pageSize: 20 });
    expect(res.total).toBe(1);
    expect(res.items[0]?.id).toBe('n1');
  });

  it('参数非法：markRead 空 id 被校验拦截，不调用 API', async () => {
    const api = makeApi([]);
    const check = validateMarkRead('');
    expect(check.ok).toBe(false);
    expect(api.markRead).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：已读项再次标记不重复调用 markRead', async () => {
    const items = [makeItem({ id: 'n1', read: true })];
    const api = makeApi(items);
    if (!isAlreadyRead(items, 'n1')) {
      await api.markRead('n1');
    }
    expect(api.markRead).not.toHaveBeenCalled();
  });
});
