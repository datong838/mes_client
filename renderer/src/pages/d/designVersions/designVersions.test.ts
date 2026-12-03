import { describe, it, expect, vi } from 'vitest';
import {
  cleanProductCode,
  createHttpPmVersionApi,
  fileState,
  normalizeRow,
  versionKindLabel,
  VIEWS,
} from './designVersions.js';

/** 服务端 page/designVersions 的真实一行（默认排模号记录） */
const serverRow = {
  id: ':XD-01-0444:normalPmno',
  productCode: ':XD-01-0444',
  version: 'normalPmno',
  isDefault: true,
  customerCode: '01',
  customerName: '皇田存货',
  customerProduct: '封盖式边条',
  customerPartNo: '26113A0****-01AA',
  fixLength: 713,
  bestLength: 3000,
  weight: 0.321,
  material: '6063',
  heatTreat: 'T6',
  cutFlag: 0,
  status: 'ACTIVE',
  wlPmCount: 0,
  hasPmFile: false,
  hasChangeFile: false,
};

describe('normalizeRow', () => {
  it('真实一行原样映射', () => {
    const r = normalizeRow(serverRow);
    expect(r.productCode).toBe(':XD-01-0444');
    expect(r.version).toBe('normalPmno');
    expect(r.isDefault).toBe(true);
    expect(r.customerName).toBe('皇田存货');
    expect(r.fixLength).toBe(713);
    expect(r.wlPmCount).toBe(0);
  });

  it('缺字段给安全默认，不抛错', () => {
    const r = normalizeRow({ productCode: 'X' });
    expect(r.version).toBe('');
    expect(r.fixLength).toBe(0);
    expect(r.status).toBe('ACTIVE');
    expect(r.id).toBe('X:');
  });

  it('id 缺失时用 productCode:version 兜底', () => {
    expect(normalizeRow({ productCode: 'XD-1', version: '0101' }).id).toBe('XD-1:0101');
  });
});

describe('cleanProductCode', () => {
  it('去掉前导冒号（老库两种导入写法留下的）', () => {
    expect(cleanProductCode(':XD-01-0444')).toBe('XD-01-0444');
    expect(cleanProductCode('::XD-1')).toBe('XD-1');
    expect(cleanProductCode('XD-01-0001')).toBe('XD-01-0001');
    expect(cleanProductCode('')).toBe('');
  });
});

describe('versionKindLabel', () => {
  it('默认 vs 具体排模号', () => {
    expect(versionKindLabel(true)).toBe('默认');
    expect(versionKindLabel(false)).toBe('具体排模号');
  });
});

describe('fileState', () => {
  it('四种组合', () => {
    expect(fileState({ hasPmFile: true, hasChangeFile: true })).toBe('型材文件 + 变更文件');
    expect(fileState({ hasPmFile: true, hasChangeFile: false })).toBe('仅型材文件');
    expect(fileState({ hasPmFile: false, hasChangeFile: true })).toBe('仅变更文件');
    expect(fileState({ hasPmFile: false, hasChangeFile: false })).toBe('无附件');
  });
});

describe('VIEWS', () => {
  it('四个视图与后端 view 参数一致', () => {
    expect(VIEWS.map((v) => v.key)).toEqual(['all', 'pm-only', 'multi', 'stopped']);
  });
});

describe('createHttpPmVersionApi', () => {
  it('分页/view/关键词都带上，summary 透传', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [serverRow],
        total: 1430,
        page: 1,
        pageSize: 20,
        summary: {
          rows: 1430,
          products: 905,
          realPmRows: 525,
          multiPmProducts: 155,
          stoppedRows: 143,
          rowsWithFile: 0,
        },
        filters: { view: 'all', keyword: null },
      }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const api = createHttpPmVersionApi('');
    const res = await api.list({ page: 2, pageSize: 20, view: 'pm-only', keyword: 'XD-01 0444' });
    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain('/api/tnet/page/designVersions?');
    expect(url).toContain('view=pm-only');
    expect(url).toContain('page=2');
    expect(url).toContain('keyword=XD-01+0444');
    expect(res.summary.products).toBe(905);
    expect(res.summary.rowsWithFile).toBe(0);
    vi.unstubAllGlobals();
  });

  it('HTTP 非 200 抛错，不当空列表', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500, json: async () => ({}) }));
    const api = createHttpPmVersionApi('');
    await expect(api.list({ page: 1, pageSize: 20, view: 'all' })).rejects.toThrow('HTTP 500');
    vi.unstubAllGlobals();
  });
});
