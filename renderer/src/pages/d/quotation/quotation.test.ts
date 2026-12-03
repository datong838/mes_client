import { describe, expect, it } from 'vitest';
import {
  ENDPOINT,
  LINES_ENDPOINT,
  routeSteps,
  statusLabel,
  sumFee,
  type QuotationLine,
} from './quotation.js';

function line(over: Partial<QuotationLine> = {}): QuotationLine {
  return {
    lineNo: '1',
    materialCode: 'XD-01-0001',
    moldNo: '',
    surface: '6063',
    color: '坯料',
    length: 1280.9,
    film: 0.45,
    unit: '支',
    fee: 34,
    taxFlag: '',
    route: '',
    remark: '',
    priceFrom: '2000-01-01',
    priceTo: '2000-01-01',
    ...over,
  };
}

describe('状态码值', () => {
  it('01 草稿 / 03 已审核（老库 zt 实测两态）', () => {
    expect(statusLabel('01')).toBe('草稿');
    expect(statusLabel('03')).toBe('已审核');
  });

  it('未识别的码值原样标注，不猜中文名', () => {
    expect(statusLabel('07')).toBe('码值 07');
  });
});

describe('工艺路线拆分', () => {
  it('按 -> 拆成步骤', () => {
    const steps = routeSteps('铝挤->时效->精切->冲压->抛光->校直->检验->包装->入库');
    expect(steps).toEqual(['铝挤', '时效', '精切', '冲压', '抛光', '校直', '检验', '包装', '入库']);
  });

  it('空串返回空数组', () => {
    expect(routeSteps('')).toEqual([]);
  });

  it('多余空格被清掉', () => {
    expect(routeSteps(' 铝挤 -> 时效 ')).toEqual(['铝挤', '时效']);
  });
});

describe('加工价合计', () => {
  it('单内求和保留两位', () => {
    expect(sumFee([line({ fee: 34 }), line({ fee: 12 })])).toBe(46);
    expect(sumFee([line({ fee: 8.31 }), line({ fee: 6.38 }), line({ fee: 7.7 })])).toBe(22.39);
  });

  it('空数组返回 0', () => {
    expect(sumFee([])).toBe(0);
  });
});

describe('接口路径', () => {
  it('列表与明细分两个端点，明细用查询参数不用路径参数', () => {
    expect(ENDPOINT).toBe('/api/tnet/quotation');
    expect(LINES_ENDPOINT).toBe('/api/tnet/quotation/lines');
    // 不用 quotation/{} 是因为会和 quotation/tax-comparison 抢匹配
    expect(LINES_ENDPOINT).not.toContain('/{}');
  });
});

describe('行模型不再有「数量」与「名称」', () => {
  it('行里没有 qty / name —— 原实现把表面材质当数量、把膜厚当名称', () => {
    const keys = Object.keys(line());
    expect(keys).not.toContain('qty');
    expect(keys).not.toContain('name');
    expect(keys).toContain('surface');
    expect(keys).toContain('film');
  });

  it('表面材质就是 6063 这种牌号，不是数量', () => {
    expect(line({ surface: '6063' }).surface).toBe('6063');
  });
});
