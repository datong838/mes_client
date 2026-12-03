import { describe, expect, it, vi } from 'vitest';
import {
  buildComparison,
  flattenVersions,
  validateProductCode,
  validateSelection,
  COMPARISON_FIELDS,
  type ProductVersionComparisonApi,
  type ProductVersionRecord,
} from './productVersionComparison.js';

/**
 * 2026-12-02 契约变更（接线台账 §6.4）：版本 = 排模号（wlPmNo.pmNO），
 * 对照维度改为真实工艺参数（bestTccd/fixLength/surThickness/heatTreat/lenErrScope/cutFlag/stopFlag）；
 * 老库没有"发布状态/生效日期/负责人/变更说明"，全部删除。
 */

const records: ProductVersionRecord[] = [
  {
    id: 'XD-01-0001|normalPmno',
    productCode: 'XD-01-0001',
    productName: 'RK124A(CH011)内管',
    version: 'normalPmno',
    moldCode: '',
    materialType: '0804',
    bestTccd: 2500,
    fixLength: 900,
    surThickness: null,
    heatTreat: 'T6',
    lenErrScope: '±0.5',
    cutFlag: 0,
    stopFlag: null,
  },
  {
    id: 'XD-01-0001|pm2',
    productCode: 'XD-01-0001',
    productName: 'RK124A(CH011)内管',
    version: 'pm2',
    moldCode: '',
    materialType: '0804',
    bestTccd: 2600,
    fixLength: 900,
    surThickness: null,
    heatTreat: 'T5',
    lenErrScope: '±0.5',
    cutFlag: 0,
    stopFlag: null,
  },
];

function createApi(list: ProductVersionRecord[]): ProductVersionComparisonApi {
  return {
    listVersions: vi.fn(async (productCode: string) => {
      if (productCode !== 'XD-01-0001') throw new Error('物料不存在');
      return list;
    }),
  };
}

describe('参数校验', () => {
  it('正常路径：合法物料编码通过（含前导冒号的脏数据）', () => {
    expect(validateProductCode('XD-01-0001')).toBeNull();
    expect(validateProductCode(':XD-01-0444')).toBeNull();
  });

  it('参数非法：空编码、含空格、单字符被拒绝', () => {
    expect(validateProductCode('')?.code).toBe('INVALID_PRODUCT_CODE');
    expect(validateProductCode('a b')?.code).toBe('INVALID_PRODUCT_CODE');
    expect(validateProductCode('x')?.code).toBe('INVALID_PRODUCT_CODE');
  });

  it('重复提交：相同版本对照被拒绝', () => {
    expect(validateSelection(records, records[0].id, records[0].id)?.code).toBe('INVALID_SELECTION');
    expect(validateSelection(records, records[0].id, records[1].id)).toBeNull();
  });
});

describe('对照构建', () => {
  it('正常路径：按真实工艺字段生成差异行', () => {
    const outcome = buildComparison(records, records[0].id, records[1].id);
    expect(outcome.error).toBeUndefined();
    expect(outcome.result?.rows).toHaveLength(COMPARISON_FIELDS.length);
    const bestRow = outcome.result?.rows.find((r) => r.field === 'bestTccd');
    expect(bestRow?.changed).toBe(true);
    const lenRow = outcome.result?.rows.find((r) => r.field === 'fixLength');
    expect(lenRow?.changed).toBe(false);
    const nameRow = outcome.result?.rows.find((r) => r.field === 'productName');
    expect(nameRow?.changed).toBe(false);
  });

  it('参数非法：缺失选择返回 INVALID_SELECTION', () => {
    expect(buildComparison(records, '', records[1].id).error?.code).toBe('INVALID_SELECTION');
  });

  it('参数非法：不存在的版本返回 VERSION_NOT_FOUND', () => {
    expect(buildComparison(records, records[0].id, 'missing').error?.code).toBe('VERSION_NOT_FOUND');
  });

  it('空值显示为「—」而不是 undefined', () => {
    const outcome = buildComparison(records, records[0].id, records[1].id);
    const surRow = outcome.result?.rows.find((r) => r.field === 'surThickness');
    expect(surRow?.left).toBe('—');
  });
});

describe('flattenVersions（versions[] 摊平）', () => {
  it('一个物料多个排模号 → 多行；无版本 → 仍保留一行空版本', () => {
    const flat = flattenVersions([
      {
        id: 'M1', materialCode: 'M1', materialName: '物料1', moldCode: 'MJ1', materialType: '0804',
        versions: [
          { pmNo: 'pm1', bestTccd: 2500, fixLength: 900, heatTreat: 'T6' },
          { pmNo: 'pm2', bestTccd: 2600, fixLength: 910, heatTreat: 'T5' },
        ],
      },
      { id: 'M2', materialCode: 'M2', materialName: '物料2', versions: [] },
    ]);
    expect(flat).toHaveLength(3);
    expect(flat[0].id).toBe('M1|pm1');
    expect(flat[1].version).toBe('pm2');
    expect(flat[2].version).toBe('');
    expect(flat[2].productCode).toBe('M2');
  });
});

describe('数据访问', () => {
  it('正常路径：按物料编码拉取版本列表', async () => {
    const api = createApi(records);
    const list = await api.listVersions('XD-01-0001');
    expect(list).toHaveLength(2);
    expect(api.listVersions).toHaveBeenCalledWith('XD-01-0001');
  });

  it('参数非法：未知物料抛错', async () => {
    const api = createApi(records);
    await expect(api.listVersions('UNKNOWN')).rejects.toThrow('物料不存在');
  });

  it('重复提交：多次调用返回一致结果（幂等）', async () => {
    const api = createApi(records);
    expect(await api.listVersions('XD-01-0001')).toEqual(await api.listVersions('XD-01-0001'));
  });
});
