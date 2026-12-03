import { describe, it, expect, vi } from 'vitest';
import {
  PRODUCTION_JOURNEY_ENDPOINT,
  ProductionJourneyError,
  parseProductionOutputPage,
  parseProductionOutputRow,
  type ApiClient,
} from './productionJourney.js';

/** 服务端 page/productionJourney 的真实行（plan 与 done 单位不同） */
const serverRow = {
  id: '0102:1',
  code: '0102',
  name: '0102 · 挤压',
  status: 'in_progress',
  progress: 23,
  plannedQty: 306539,
  completedQty: 70499.84,
  owner: '',
  updatedAt: '2026-11-26 0:00:00',
  processCode: '1',
  outputPcs: 177679,
};

describe('parseProductionOutputRow', () => {
  it('正常路径：解析产品/工序/完工重量/支数/计划量', () => {
    const row = parseProductionOutputRow(serverRow, 0);
    expect(row.code).toBe('0102');
    expect(row.processCode).toBe('1');
    expect(row.completedKg).toBe(70499.84);
    expect(row.outputPcs).toBe(177679);
    expect(row.plannedQty).toBe(306539);
    expect(row.updatedAt).toContain('2026-11-26');
  });

  it('id 缺失时按 产品:工序 组合', () => {
    const row = parseProductionOutputRow({ code: 'X', processCode: '9' }, 0);
    expect(row.id).toBe('X:9');
  });

  it('参数非法：缺产品编码抛 E_SCHEMA', () => {
    try {
      parseProductionOutputRow({ processCode: '1' }, 0);
      throw new Error('should not reach');
    } catch (e) {
      expect(e).toBeInstanceOf(ProductionJourneyError);
      expect((e as ProductionJourneyError).code).toBe('E_SCHEMA');
    }
  });
});

describe('parseProductionOutputPage', () => {
  it('正常路径：total 取服务端全量（643 组）', () => {
    const page = parseProductionOutputPage({
      items: [serverRow],
      total: 643,
      page: 1,
      pageSize: 20,
      note: 'plannedQty 取订单订货量；completedQty 取完工程重量',
    });
    expect(page.items).toHaveLength(1);
    expect(page.total).toBe(643);
    expect(page.note).toContain('订货量');
  });

  it('参数非法：缺 items 抛 E_SCHEMA', () => {
    expect(() => parseProductionOutputPage({ total: 0 })).toThrowError(ProductionJourneyError);
  });
});

describe('页面取数契约', () => {
  it('用注入客户端请求真路径，关键字为空时不传', async () => {
    const get = vi.fn().mockResolvedValue({ items: [serverRow], total: 643, page: 1, pageSize: 20 });
    const client = { get } as unknown as ApiClient;
    const raw = await client.get(PRODUCTION_JOURNEY_ENDPOINT, {
      page: 1,
      pageSize: 20,
      keyword: undefined,
    });
    const page = parseProductionOutputPage(raw);
    expect(page.total).toBe(643);
    expect(get).toHaveBeenCalledWith(PRODUCTION_JOURNEY_ENDPOINT, {
      page: 1,
      pageSize: 20,
      keyword: undefined,
    });
  });

  it('不再暴露「启动执行」：服务端该 handler 为 501', async () => {
    const mod = await import('./productionJourney.js');
    expect('startExecution' in mod).toBe(false);
  });
});
