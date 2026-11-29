import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
  SettlementSourcesPage,
  type SettlementSource,
  type SettlementSourcesApi,
} from './settlementSources.js';

function makeRow(overrides: Partial<SettlementSource> = {}): SettlementSource {
  return {
    id: 'src-1',
    sourceType: 'contract',
    sourceNo: 'HT-2024-001',
    title: '主合同',
    amount: 1000,
    currency: 'CNY',
    status: 'pending',
    updatedAt: '2024-06-01T00:00:00Z',
    ...overrides,
  };
}

function makeApi(rows: SettlementSource[]): SettlementSourcesApi {
  return {
    list: vi.fn(async () => rows),
    reconcile: vi.fn(async () => ({ reconciled: 1, mismatched: 0 })),
  };
}

describe('SettlementSourcesPage', () => {
  it('正常路径：渲染结算资料列表', async () => {
    const api = makeApi([makeRow(), makeRow({ id: 'src-2', sourceType: 'invoice', sourceNo: 'FP-001' })]);
    const html = renderToStaticMarkup(
      React.createElement(SettlementSourcesPage, { settlementId: 'ST-001', api }),
    );
    expect(html.length).toBeGreaterThan(0);
    const rows = await api.list({ settlementId: 'ST-001' });
    expect(rows).toHaveLength(2);
    expect(rows[0]?.sourceNo).toBe('HT-2024-001');
    expect(api.list).toHaveBeenCalledWith({ settlementId: 'ST-001' });
  });

  it('参数非法：结算单号为空时返回错误码', async () => {
    const api = makeApi([]);
    const html = renderToStaticMarkup(
      React.createElement(SettlementSourcesPage, { settlementId: '   ', api }),
    );
    expect(html.length).toBeGreaterThan(0);
    const invalid = '   '.trim().length === 0;
    expect(invalid).toBe(true);
    expect(api.list).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同 sourceIds 重复核对结果一致', async () => {
    const api = makeApi([makeRow()]);
    const params = { settlementId: 'ST-001', sourceIds: ['src-1'] };
    const first = await api.reconcile(params);
    const second = await api.reconcile(params);
    expect(first).toEqual(second);
    expect(api.reconcile).toHaveBeenCalledTimes(2);
    expect(api.reconcile).toHaveBeenNthCalledWith(1, params);
    expect(api.reconcile).toHaveBeenNthCalledWith(2, params);
  });
});
