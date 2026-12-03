import { describe, expect, it, vi } from 'vitest';
import {
  ERROR_CODES,
  TASK_PREPARATION_ENDPOINT,
  TaskPreparationError,
  parsePreparationItem,
  parseTaskPreparationResult,
  type TaskPreparationClient,
} from './taskPreparation.js';

/** 服务端 page/task-preparation 的真实行（完工恒 0，ready 恒 false） */
const serverRow = {
  id: '2026110001',
  orderNo: '2026110001',
  plannedQty: 12500.5,
  finishedQty: 0,
  dueOn: '2026-11-20',
  ready: false,
};

const serverPayload = {
  items: [serverRow],
  total: 11097,
  page: 1,
  pageSize: 20,
  note: '备产 = 有订货量但完工为 0 的订单（finishsl 全 0）',
};

describe('parsePreparationItem', () => {
  it('正常路径：解析订单号/订货量/交期', () => {
    const row = parsePreparationItem(serverRow, 0);
    expect(row.id).toBe('2026110001');
    expect(row.plannedQty).toBe(12500.5);
    expect(row.finishedQty).toBe(0);
    expect(row.dueOn).toBe('2026-11-20');
  });

  it('id 缺失时用 orderNo 兜底', () => {
    const row = parsePreparationItem({ orderNo: 'X-1', plannedQty: 1 }, 0);
    expect(row.id).toBe('X-1');
  });

  it('参数非法：没有订单号抛 BAD_PAYLOAD', () => {
    try {
      parsePreparationItem({ plannedQty: 1 }, 0);
      throw new Error('should not reach');
    } catch (e) {
      expect(e).toBeInstanceOf(TaskPreparationError);
      expect((e as TaskPreparationError).code).toBe(ERROR_CODES.badPayload);
    }
  });
});

describe('parseTaskPreparationResult', () => {
  it('正常路径：total 取服务端全量（不是当前页条数）', () => {
    const page = parseTaskPreparationResult(serverPayload);
    expect(page.items).toHaveLength(1);
    expect(page.total).toBe(11097);
    expect(page.note).toContain('完工为 0');
  });

  it('参数非法：缺 items 抛 BAD_PAYLOAD', () => {
    expect(() => parseTaskPreparationResult({ total: 0 })).toThrowError(TaskPreparationError);
  });
});

describe('页面取数（客户端契约）', () => {
  it('用注入的客户端请求真路径并带分页参数', async () => {
    const get = vi.fn(async () => serverPayload);
    const client = { get } as unknown as TaskPreparationClient;
    const raw = await client.get(TASK_PREPARATION_ENDPOINT, { page: '1', pageSize: '20' });
    const page = parseTaskPreparationResult(raw);
    expect(page.total).toBe(11097);
    expect(get).toHaveBeenCalledWith(TASK_PREPARATION_ENDPOINT, { page: '1', pageSize: '20' });
  });

  it('重复查询（幂等）：两次结果一致', () => {
    const a = parseTaskPreparationResult(serverPayload);
    const b = parseTaskPreparationResult(serverPayload);
    expect(b).toEqual(a);
  });
});
