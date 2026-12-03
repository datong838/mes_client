import { describe, expect, it, vi } from 'vitest';
import {
  buildIssues,
  createHttpTaxComparisonApi,
  taxLabelOf,
  type TaxComparisonSummary,
  type TaxFlagGroup,
} from './taxComparison.js';

const realSummary: TaxComparisonSummary = {
  lineCount: 74,
  orderCount: 13,
  customerCount: 11,
  pricePeriodSetRows: 0,
  componentFeeRows: 0,
  draftRows: 2,
};

const realGroups: TaxFlagGroup[] = [
  { taxFlag: '0', taxLabel: '不含税', lineCount: 26, feeTotal: 181.84, feeAvg: 6.994, feeMin: 2, feeMax: 12.067 },
  { taxFlag: '1', taxLabel: '含税', lineCount: 48, feeTotal: 371.92, feeAvg: 7.748, feeMin: 3.3, feeMax: 36.499 },
];

describe('taxLabelOf', () => {
  it('只有 0/1 两态，空值和未知都给未标', () => {
    expect(taxLabelOf('0')).toBe('不含税');
    expect(taxLabelOf('1')).toBe('含税');
    expect(taxLabelOf('')).toBe('未标');
    expect(taxLabelOf('9')).toBe('未标');
  });
});

describe('buildIssues', () => {
  it('真实画像：价期未设 + 分项未拆 → 两条 warn，含税混标与待审 → 两条 info', () => {
    const issues = buildIssues(realSummary, realGroups);
    expect(issues.map((i) => i.key)).toEqual(['price-period', 'component-fee', 'mixed-tax', 'draft']);
    expect(issues.filter((i) => i.severity === 'warn')).toHaveLength(2);
    expect(issues[2].text).toContain('含税 48 行');
    expect(issues[2].text).toContain('不含税 26 行');
  });

  it('没有数据时不硬造问题', () => {
    const issues = buildIssues(
      { lineCount: 0, orderCount: 0, customerCount: 0, pricePeriodSetRows: 0, componentFeeRows: 0, draftRows: 0 },
      [],
    );
    expect(issues).toEqual([]);
  });

  it('只有含税一种标记时不报混标', () => {
    const issues = buildIssues(
      { ...realSummary, draftRows: 0 },
      [{ taxFlag: '1', taxLabel: '含税', lineCount: 5, feeTotal: 10, feeAvg: 2, feeMin: 1, feeMax: 3 }],
    );
    expect(issues.some((i) => i.key === 'mixed-tax')).toBe(false);
  });

  it('价期已设、分项已拆时不报这两条 warn', () => {
    const issues = buildIssues(
      { ...realSummary, pricePeriodSetRows: 74, componentFeeRows: 74, draftRows: 0 },
      realGroups,
    );
    expect(issues.map((i) => i.key)).toEqual(['mixed-tax']);
  });
});

describe('createHttpTaxComparisonApi', () => {
  it('不传物料时不带查询串', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ items: [], summary: realSummary, duplicateSkus: [], filters: { sku: null }, total: 0 }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const api = createHttpTaxComparisonApi('');
    await api.load();
    expect(fetchMock).toHaveBeenCalledWith('/api/tnet/quotation/tax-comparison', expect.any(Object));
    vi.unstubAllGlobals();
  });

  it('物料代码做 URL 编码，避免特殊字符打断查询', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ items: [], summary: realSummary, duplicateSkus: [], filters: { sku: 'XD 03' }, total: 0 }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const api = createHttpTaxComparisonApi('');
    await api.load('XD 03');
    expect(fetchMock.mock.calls[0][0]).toBe('/api/tnet/quotation/tax-comparison?sku=XD%2003');
    vi.unstubAllGlobals();
  });

  it('HTTP 非 200 直接抛错，不当成空数据', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500, json: async () => ({}) }));
    const api = createHttpTaxComparisonApi('');
    await expect(api.load()).rejects.toThrow('HTTP 500');
    vi.unstubAllGlobals();
  });
});
