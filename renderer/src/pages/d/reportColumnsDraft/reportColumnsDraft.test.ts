import { describe, expect, it, vi } from 'vitest';
import {
  REPORT_COLUMNS_ENDPOINT,
  REPORT_TABS,
  labeledCount,
  sortColumns,
  type HttpClient,
  type ReportColumn,
} from './reportColumnsDraft.js';

function col(over: Partial<ReportColumn> = {}): ReportColumn {
  return {
    id: over.column ?? 'c1',
    column: over.column ?? 'c1',
    order: over.order ?? 1,
    visible: true,
    label: '',
    desc: '',
    sample: '',
    ...over,
  };
}

describe('字段清单基础逻辑', () => {
  it('按 order 升序排序，不改原数组', () => {
    const src = [col({ column: 'c3', order: 3 }), col({ column: 'c1', order: 1 })];
    const sorted = sortColumns(src);
    expect(sorted.map((c) => c.column)).toEqual(['c1', 'c3']);
    expect(src[0].column).toBe('c3');
  });

  it('有中文含义的列数只数 label 非空 —— 这是字典覆盖度，不是列数', () => {
    const list = [
      col({ column: 'a', label: '交期' }),
      col({ column: 'b', label: '' }),
      col({ column: 'c', label: '数量' }),
    ];
    expect(labeledCount(list)).toBe(2);
    expect(list.length).toBe(3);
  });

  it('三张表的 reportId 与老库表名对应关系固定', () => {
    expect(REPORT_TABS.map((t) => t.id)).toEqual(['default', 'purchase', 'production']);
    expect(REPORT_TABS.find((t) => t.id === 'purchase')?.table).toBe('cljhcgdml');
    expect(REPORT_TABS.find((t) => t.id === 'production')?.table).toBe('produceFinishDetails');
  });

  it('请求走 /api/tnet/page/reportColumnsDraft?reportId=...', async () => {
    const calls: Array<Record<string, unknown> | undefined> = [];
    const client = {
      get: vi.fn(async (_path: string, query?: Record<string, string | number | boolean>) => {
        calls.push(query);
        return { reportId: 'purchase', table: 'cljhcgdml', items: [], total: 0, draft: null, source: '' };
      }),
      post: vi.fn(),
    } as unknown as HttpClient;

    await client.get(REPORT_COLUMNS_ENDPOINT, { reportId: 'purchase' });
    expect(calls[0]).toEqual({ reportId: 'purchase' });
    expect(REPORT_COLUMNS_ENDPOINT).toBe('/api/tnet/page/reportColumnsDraft');
  });
});
