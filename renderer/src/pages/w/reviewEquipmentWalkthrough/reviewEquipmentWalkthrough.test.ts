import { describe, expect, it, vi } from 'vitest';
import {
  createReviewEquipmentWalkthroughService,
  ReviewEquipmentWalkthroughError,
  validateReviewInput,
  type EquipmentWalkthroughItem,
  type ReviewEquipmentWalkthroughApi,
} from './reviewEquipmentWalkthrough.js';

function makeItem(overrides: Partial<EquipmentWalkthroughItem> = {}): EquipmentWalkthroughItem {
  return {
    id: 'eq-1',
    equipmentCode: 'EQ-001',
    equipmentName: '数控机床',
    commissioningId: 'COM-1',
    maintenanceId: 'MNT-1',
    status: 'pending',
    assignee: '张三',
    updatedAt: '2024-05-01T10:00:00Z',
    note: '待审核',
    ...overrides,
  };
}

function makeApi(): ReviewEquipmentWalkthroughApi {
  return {
    list: vi.fn(async () => [makeItem()]),
    review: vi.fn(async (id: string, decision: 'approve' | 'reject', comment: string) =>
      makeItem({ id, status: decision === 'approve' ? 'done' : 'in_progress', note: comment }),
    ),
  };
}

describe('reviewEquipmentWalkthrough service', () => {
  it('正常路径：加载列表并提交审核', async () => {
    const api = makeApi();
    const service = createReviewEquipmentWalkthroughService(api);
    const list = await service.load();
    expect(list).toHaveLength(1);
    expect(list[0]?.equipmentCode).toBe('EQ-001');

    const updated = await service.review({ id: 'eq-1', decision: 'approve', comment: '  同意  ' });
    expect(updated.status).toBe('done');
    expect(updated.note).toBe('同意');
    expect(api.review).toHaveBeenCalledWith('eq-1', 'approve', '同意');
  });

  it('参数非法：空 ID / 非法结论 / 空意见均抛错', () => {
    expect(() => validateReviewInput({ id: '', decision: 'approve', comment: 'ok' })).toThrowError(
      ReviewEquipmentWalkthroughError,
    );
    expect(() =>
      validateReviewInput({ id: 'eq-1', decision: 'bad' as unknown as 'approve', comment: 'ok' }),
    ).toThrowError(ReviewEquipmentWalkthroughError);
    expect(() => validateReviewInput({ id: 'eq-1', decision: 'reject', comment: '   ' })).toThrowError(
      ReviewEquipmentWalkthroughError,
    );
  });

  it('重复提交：相同记录相同结论幂等拦截', async () => {
    const api = makeApi();
    const service = createReviewEquipmentWalkthroughService(api);
    await service.review({ id: 'eq-1', decision: 'approve', comment: '同意' });
    await expect(
      service.review({ id: 'eq-1', decision: 'approve', comment: '再次同意' }),
    ).rejects.toMatchObject({ code: 'DUPLICATE_REVIEW' });
    expect(api.review).toHaveBeenCalledTimes(1);
  });

  it('API 异常：包装为 API_ERROR', async () => {
    const api: ReviewEquipmentWalkthroughApi = {
      list: vi.fn(async () => {
        throw new Error('network down');
      }),
      review: vi.fn(async () => makeItem()),
    };
    const service = createReviewEquipmentWalkthroughService(api);
    await expect(service.load()).rejects.toMatchObject({ code: 'API_ERROR' });
  });
});
