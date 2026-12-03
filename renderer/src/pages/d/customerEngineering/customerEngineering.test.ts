import { describe, expect, it, vi } from 'vitest';
import {
  cleanCode,
  createHttpEngApi,
  customerLabel,
  fileSummary,
  missingParts,
  normalizeRow,
  VIEWS,
} from './customerEngineering.js';

/** 服务端 customer-engineering 的真实一行 */
const serverRow = {
  id: ':XD-01-0444',
  materialCode: ':XD-01-0444',
  materialName: '封盖式边条',
  customerCode: '01',
  customerName: '皇田存货',
  customerFullName: '昆山皇田汽车配件工业有限公司',
  productName: '封盖式边条',
  productCode: '26113A0****-01AA',
  customerMoldNo: '26113A0****-01AA',
  moldSize: '',
  material: '6063',
  color: '坯料',
  filmThickness: 0.45,
  produceLength: 713.2,
  fixLength: 713,
  firstDevice: '001',
  secondDevice: '',
  state: '1',
  updatedAt: '2025-09-15',
  files: { pdf: false, picture: true, cutting: false, voucher: false },
};

describe('normalizeRow', () => {
  it('真实一行原样映射，附件布尔值保留', () => {
    const r = normalizeRow(serverRow);
    expect(r.materialCode).toBe(':XD-01-0444');
    expect(r.customerName).toBe('皇田存货');
    expect(r.productName).toBe('封盖式边条');
    expect(r.customerMoldNo).toBe('26113A0****-01AA');
    expect(r.files.picture).toBe(true);
    expect(r.files.pdf).toBe(false);
    expect(r.fixLength).toBe(713);
  });

  it('日期截到 10 位，缺 files 时全 false', () => {
    const r = normalizeRow({ materialCode: 'X', updatedAt: '2025-09-15 12:00:00' });
    expect(r.updatedAt).toBe('2025-09-15');
    expect(r.files).toEqual({ pdf: false, picture: false, cutting: false, voucher: false });
  });
});

describe('cleanCode', () => {
  it('去掉型材型号的前导冒号', () => {
    expect(cleanCode(':XD-01-0444')).toBe('XD-01-0444');
    expect(cleanCode('XD-01-0001')).toBe('XD-01-0001');
  });
});

describe('customerLabel', () => {
  it('优先简称，其次代码，都没有给明确提示', () => {
    expect(customerLabel({ customerName: '皇田存货', customerCode: '01' })).toBe('皇田存货');
    expect(customerLabel({ customerName: '', customerCode: '01' })).toBe('01');
    expect(customerLabel({ customerName: '', customerCode: '' })).toBe('（未关联客户）');
  });
});

describe('fileSummary', () => {
  it('只列有的那几类', () => {
    expect(fileSummary({ pdf: true, picture: true, cutting: false, voucher: false })).toBe('PDF / 图片');
    expect(fileSummary({ pdf: false, picture: false, cutting: true, voucher: true })).toBe('切割 / 凭证');
    expect(fileSummary({ pdf: false, picture: false, cutting: false, voucher: false })).toBe('无');
  });
});

describe('missingParts', () => {
  it('三项齐全 → 空数组', () => {
    expect(
      missingParts({
        customerMoldNo: 'M1',
        firstDevice: '001',
        files: { pdf: true, picture: false, cutting: false, voucher: false },
      }),
    ).toEqual([]);
  });

  it('缺哪项报哪项，顺序固定', () => {
    expect(
      missingParts({
        customerMoldNo: '',
        firstDevice: '',
        files: { pdf: false, picture: true, cutting: false, voucher: false },
      }),
    ).toEqual(['客户模具编号', '首选设备', '产品PDF']);
  });
});

describe('VIEWS', () => {
  it('四个视图与后端 view 一致', () => {
    expect(VIEWS.map((v) => v.key)).toEqual(['all', 'no-mold', 'no-pdf', 'no-device']);
  });
});

describe('createHttpEngApi', () => {
  it('分页/view/关键词/客户代码都带上，summary 与客户列表透传', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [serverRow],
        total: 905,
        page: 1,
        pageSize: 20,
        summary: {
          products: 905,
          customers: 36,
          withMoldNo: 693,
          withPdf: 638,
          withPicture: 842,
          withCutting: 421,
          withDevice: 887,
        },
        customers: [{ code: '01', name: '皇田存货' }],
        filters: { view: 'no-mold', keyword: null, customerCode: '01' },
      }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const api = createHttpEngApi('');
    const res = await api.list({
      page: 2,
      pageSize: 20,
      view: 'no-mold',
      keyword: '边条',
      customerCode: '01',
    });
    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain('/api/tnet/customer-engineering?');
    expect(url).toContain('view=no-mold');
    expect(url).toContain('customerCode=01');
    expect(url).toContain('keyword=');
    expect(res.summary.withMoldNo).toBe(693);
    expect(res.customers[0].name).toBe('皇田存货');
    vi.unstubAllGlobals();
  });

  it('HTTP 非 200 抛错', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500, json: async () => ({}) }));
    const api = createHttpEngApi('');
    await expect(api.list({ page: 1, pageSize: 20, view: 'all' })).rejects.toThrow('HTTP 500');
    vi.unstubAllGlobals();
  });
});
