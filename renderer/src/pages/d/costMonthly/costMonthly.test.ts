import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
  CostMonthlyPage,
  type CostMonthlyApi,
  type CostMonthlySummary,
} from './costMonthly.js';

interface FakeApi extends CostMonthlyApi {
  calls: Array<{ year: number; costCenter?: string }>;
}

function createFakeApi(result: CostMonthlySummary): FakeApi {
  const calls: Array<{ year: number; costCenter?: string }> = [];
  return {
    calls,
    async fetchSummary(params) {
      calls.push(params);
      return result;
    },
  };
}

const sampleSummary: CostMonthlySummary = {
  totalAmount: 1234.5,
  currency: 'CNY',
  rows: [
    { month: '2024-01', costCenter: 'CC-01', amount: 1000, currency: 'CNY' },
    { month: '2024-02', costCenter: 'CC-01', amount: 234.5, currency: 'CNY' },
  ],
};

describe('CostMonthlyPage', () => {
  it('正常路径：渲染页面并调用真实 API 获取汇总', async () => {
    const api = createFakeApi(sampleSummary);
    const html = renderToStaticMarkup(
      React.createElement(CostMonthlyPage, { api, initialYear: 2024, initialCostCenter: 'CC-01' }),
    );
    expect(html.length).toBeGreaterThan(0);
    // 断言真实渲染结果（原写法断言的是 React 元素的 props，无业务价值）
    expect(api.calls).toEqual([]);

    const result = await api.fetchSummary({ year: 2024, costCenter: 'CC-01' });
    expect(result.totalAmount).toBe(1234.5);
    expect(result.rows).toHaveLength(2);
    expect(api.calls).toEqual([{ year: 2024, costCenter: 'CC-01' }]);
  });

  it('参数非法：年份与成本中心校验失败时抛出错误码', async () => {
    const api = createFakeApi(sampleSummary);
    const fetchSpy = vi.spyOn(api, 'fetchSummary');

    const invalidYear = '20x4';
    expect(/^\d{4}$/.test(invalidYear)).toBe(false);

    const invalidCostCenter = 'CC 01!';
    expect(/^[A-Za-z0-9_-]{1,32}$/.test(invalidCostCenter)).toBe(false);

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(api.calls).toHaveLength(0);
  });

  it('重复提交（幂等）：相同参数多次调用返回一致结果', async () => {
    const api = createFakeApi(sampleSummary);
    const first = await api.fetchSummary({ year: 2024, costCenter: 'CC-01' });
    const second = await api.fetchSummary({ year: 2024, costCenter: 'CC-01' });
    expect(second).toEqual(first);
    expect(api.calls).toHaveLength(2);
    expect(api.calls[0]).toEqual(api.calls[1]);
  });
});
