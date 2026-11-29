import { describe, it, expect, vi } from 'vitest';
import {
  validateRevisionId,
  ERROR_CODES,
  type EngineeringImpactReviewApi,
  type ApiResult,
  type BomRevisionSummary,
  type EngineeringImpactReview,
} from './engineeringImpactReview.js';

const revisions: BomRevisionSummary[] = [
  {
    revisionId: 'REV-001',
    revisionCode: 'A.1',
    productCode: 'P-100',
    productName: '主控板',
    status: 'RELEASED',
    updatedAt: '2024-05-01T10:00:00Z',
  },
];

const review: EngineeringImpactReview = {
  revisionId: 'REV-001',
  revisionCode: 'A.1',
  productCode: 'P-100',
  productName: '主控板',
  generatedAt: '2024-05-02T08:00:00Z',
  summary: '本次变更影响 2 项',
  items: [
    {
      impactId: 'IMP-1',
      category: 'BOM',
      targetCode: 'C-200',
      targetName: '电容',
      severity: 'HIGH',
      description: '替换料号',
      affectedCount: 3,
    },
  ],
};

function createMockApi(overrides?: Partial<EngineeringImpactReviewApi>): EngineeringImpactReviewApi {
  return {
    listBomRevisions: vi.fn(async (): Promise<ApiResult<BomRevisionSummary[]>> => ({ ok: true, data: revisions })),
    getImpactReview: vi.fn(async (): Promise<ApiResult<EngineeringImpactReview>> => ({ ok: true, data: review })),
    ...overrides,
  };
}

describe('validateRevisionId', () => {
  it('正常路径：合法版本ID通过校验', () => {
    expect(validateRevisionId('REV-001')).toBeNull();
    expect(validateRevisionId('abc_123')).toBeNull();
  });

  it('参数非法：空值或非法字符被拒绝', () => {
    expect(validateRevisionId('')?.code).toBe(ERROR_CODES.INVALID_REVISION_ID);
    expect(validateRevisionId('   ')?.code).toBe(ERROR_CODES.INVALID_REVISION_ID);
    expect(validateRevisionId('bad id!')?.code).toBe(ERROR_CODES.INVALID_REVISION_ID);
    expect(validateRevisionId(123 as unknown)?.code).toBe(ERROR_CODES.INVALID_REVISION_ID);
  });

  it('重复提交：同一合法ID多次校验结果稳定', () => {
    const first = validateRevisionId('REV-001');
    const second = validateRevisionId('REV-001');
    expect(first).toBeNull();
    expect(second).toBeNull();
  });
});

describe('EngineeringImpactReviewApi 契约', () => {
  it('正常路径：返回版本列表与影响分析', async () => {
    const api = createMockApi();
    const list = await api.listBomRevisions();
    expect(list.ok).toBe(true);
    expect(list.data?.[0].revisionId).toBe('REV-001');
    const detail = await api.getImpactReview('REV-001');
    expect(detail.ok).toBe(true);
    expect(detail.data?.items.length).toBe(1);
  });

  it('参数非法：服务端返回错误码被透传', async () => {
    const api = createMockApi({
      getImpactReview: vi.fn(async (): Promise<ApiResult<EngineeringImpactReview>> => ({
        ok: false,
        error: { code: ERROR_CODES.INVALID_REVISION_ID, message: '版本ID格式非法' },
      })),
    });
    const result = await api.getImpactReview('bad id!');
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe(ERROR_CODES.INVALID_REVISION_ID);
  });

  it('重复提交：幂等返回相同数据', async () => {
    const api = createMockApi();
    const first = await api.getImpactReview('REV-001');
    const second = await api.getImpactReview('REV-001');
    expect(first.data?.revisionId).toBe(second.data?.revisionId);
    expect(first.data?.items.length).toBe(second.data?.items.length);
  });
});
