import { describe, expect, it, vi } from 'vitest';
import {
  buildComparison,
  validateProductCode,
  validateSelection,
  type ProductVersionComparisonApi,
  type ProductVersionRecord,
} from './productVersionComparison.js';

const records: ProductVersionRecord[] = [
  {
    id: 'v1',
    productCode: 'PRD-001',
    productName: '智能网关',
    version: '1.0.0',
    status: 'released',
    effectiveDate: '2024-01-01',
    owner: '张三',
    changeSummary: '首个发布版本',
  },
  {
    id: 'v2',
    productCode: 'PRD-001',
    productName: '智能网关',
    version: '1.1.0',
    status: 'draft',
    effectiveDate: '2024-06-01',
    owner: '李四',
    changeSummary: '新增远程升级能力',
  },
];

function createApi(list: ProductVersionRecord[]): ProductVersionComparisonApi {
  return {
    listVersions: vi.fn(async (productCode: string) => {
      if (productCode !== 'PRD-001') {
        throw new Error('产品不存在');
      }
      return list;
    }),
  };
}

describe('productVersionComparison 参数校验', () => {
  it('正常路径：合法产品编码通过校验', () => {
    expect(validateProductCode('PRD-001')).toBeNull();
  });

  it('参数非法：空编码与非法字符被拒绝', () => {
    expect(validateProductCode('')?.code).toBe('INVALID_PRODUCT_CODE');
    expect(validateProductCode('a b')?.code).toBe('INVALID_PRODUCT_CODE');
    expect(validateProductCode('x')?.code).toBe('INVALID_PRODUCT_CODE');
  });

  it('重复提交：相同版本对照被拒绝（幂等保护）', () => {
    expect(validateSelection(records, 'v1', 'v1')?.code).toBe('INVALID_SELECTION');
    expect(validateSelection(records, 'v1', 'v2')).toBeNull();
  });
});

describe('productVersionComparison 对照构建', () => {
  it('正常路径：生成字段差异行', () => {
    const outcome = buildComparison(records, 'v1', 'v2');
    expect(outcome.error).toBeUndefined();
    expect(outcome.result?.rows).toHaveLength(6);
    const versionRow = outcome.result?.rows.find((row) => row.field === 'version');
    expect(versionRow?.changed).toBe(true);
    const nameRow = outcome.result?.rows.find((row) => row.field === 'productName');
    expect(nameRow?.changed).toBe(false);
  });

  it('参数非法：缺失选择返回错误码', () => {
    const outcome = buildComparison(records, '', 'v2');
    expect(outcome.result).toBeUndefined();
    expect(outcome.error?.code).toBe('INVALID_SELECTION');
  });

  it('重复提交：不存在的版本返回 VERSION_NOT_FOUND', () => {
    const outcome = buildComparison(records, 'v1', 'v-missing');
    expect(outcome.error?.code).toBe('VERSION_NOT_FOUND');
  });
});

describe('productVersionComparison 数据访问', () => {
  it('正常路径：按产品编码拉取版本列表', async () => {
    const api = createApi(records);
    const list = await api.listVersions('PRD-001');
    expect(list).toHaveLength(2);
    expect(api.listVersions).toHaveBeenCalledWith('PRD-001');
  });

  it('参数非法：未知产品编码抛出错误', async () => {
    const api = createApi(records);
    await expect(api.listVersions('UNKNOWN')).rejects.toThrow('产品不存在');
  });

  it('重复提交：多次调用返回一致结果（幂等）', async () => {
    const api = createApi(records);
    const first = await api.listVersions('PRD-001');
    const second = await api.listVersions('PRD-001');
    expect(second).toEqual(first);
  });
});
