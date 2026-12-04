import { describe, expect, it, vi } from 'vitest';
import {
  PLANNING_READINESS_PATH,
  PlanningReadinessValidationError,
  loadPlanningReadiness,
  summarize,
  validateQuery,
  validateResponse,
  type ApiClientLike,
  type PlanningReadinessResponse,
  type ReadinessItem,
} from './planningReadiness.js';

// overrides 必须是 Partial<ReadinessItem>：写成 Record<string,string> 会把 material
// 等枚举字段冲成宽泛 string，赋值给 ReadinessItem 就失败。
function makeItem(id: string, overrides: Partial<ReadinessItem> = {}): ReadinessItem {
  return {
    id,
    line: 'L1',
    workOrder: `WO-${id}`,
    material: 'ready',
    tooling: 'ready',
    staffing: 'ready',
    process: 'ready',
    quality: 'ready',
    updatedAt: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}

function makeClient(payload: unknown): ApiClientLike {
  return {
    get: vi.fn(async () => payload),
  } as unknown as ApiClientLike;
}

describe('planningReadiness', () => {
  it('正常路径：加载并校验生产准备数据', async () => {
    const payload: PlanningReadinessResponse = {
      items: [makeItem('1'), makeItem('2', { material: 'blocked' })],
      generatedAt: '2024-01-01T00:00:00Z',
    };
    const client = makeClient(payload);
    const data = await loadPlanningReadiness(client, { line: 'L1' });
    expect(data.items).toHaveLength(2);
    expect(data.items[1]?.material).toBe('blocked');
    expect(client.get).toHaveBeenCalledWith(PLANNING_READINESS_PATH, { query: { line: 'L1' } });

    const summary = summarize(data.items);
    expect(summary).toEqual({ total: 2, ready: 1, partial: 0, blocked: 1 });
  });

  it('参数非法：line 为空字符串时抛出校验错误', async () => {
    expect(() => validateQuery({ line: '   ' })).toThrow(PlanningReadinessValidationError);
    try {
      validateQuery({ line: 123 });
      throw new Error('should not reach');
    } catch (err) {
      expect(err).toBeInstanceOf(PlanningReadinessValidationError);
      expect((err as PlanningReadinessValidationError).code).toBe('E_INVALID_LINE');
    }

    const client = makeClient({ items: [], generatedAt: 'x' });
    await expect(loadPlanningReadiness(client, { line: '' })).rejects.toBeInstanceOf(
      PlanningReadinessValidationError,
    );
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同入参多次调用返回一致结果且不产生副作用', async () => {
    const payload: PlanningReadinessResponse = {
      items: [makeItem('1')],
      generatedAt: '2024-01-01T00:00:00Z',
    };
    const client = makeClient(payload);
    const first = await loadPlanningReadiness(client, { line: 'L1' });
    const second = await loadPlanningReadiness(client, { line: 'L1' });
    expect(second).toEqual(first);
    expect(client.get).toHaveBeenCalledTimes(2);
    expect(client.get).toHaveBeenNthCalledWith(1, PLANNING_READINESS_PATH, { query: { line: 'L1' } });
    expect(client.get).toHaveBeenNthCalledWith(2, PLANNING_READINESS_PATH, { query: { line: 'L1' } });
  });

  it('响应非法：结构不符时抛出 E_INVALID_RESPONSE', () => {
    expect(() => validateResponse(null)).toThrow(PlanningReadinessValidationError);
    expect(() => validateResponse({ items: 'nope', generatedAt: 'x' })).toThrow(
      PlanningReadinessValidationError,
    );
    // 2026-12-04：unknown / no_data 已是后端真实合法状态（见 ReadinessStatus 注释），
    // 这里改用真正非法的取值验证校验仍然生效。
    expect(() => validateResponse({ items: [makeItem('1', { material: 'bogus' as unknown as ReadinessItem['material'] })], generatedAt: 'x' })).toThrow(
      PlanningReadinessValidationError,
    );
  });
});
