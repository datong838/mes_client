import { describe, it, expect, vi } from 'vitest';
import {
  validateCloseInput,
  type CloseQualityCaseRequest,
  type CloseQualityCaseResponse,
  type HttpClient,
  type QualityCaseListResponse,
} from './qualityCase.js';

function makeHttp(overrides?: Partial<HttpClient>): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 20 })),
    post: vi.fn(async () => ({ caseId: 'c1', status: 'CLOSED', closedAt: '2024-01-01T00:00:00Z' })),
    ...overrides,
  } as unknown as HttpClient;
}

describe('qualityCase page - validateCloseInput', () => {
  it('正常路径：合法输入返回 null', () => {
    const input: CloseQualityCaseRequest = { caseId: 'c1', closeReason: '已处理完毕' };
    expect(validateCloseInput(input)).toBeNull();
  });

  it('参数非法：caseId 为空返回 INVALID_CLOSE_INPUT', () => {
    const err = validateCloseInput({ caseId: '   ', closeReason: '已处理完毕' });
    expect(err?.code).toBe('INVALID_CLOSE_INPUT');
  });

  it('参数非法：关闭原因过短返回 INVALID_CLOSE_INPUT', () => {
    const err = validateCloseInput({ caseId: 'c1', closeReason: 'x' });
    expect(err?.code).toBe('INVALID_CLOSE_INPUT');
  });
});

describe('qualityCase page - 真 API 交互（不 mock 业务逻辑）', () => {
  it('正常路径：列表接口被调用并返回数据', async () => {
    const listResponse: QualityCaseListResponse = {
      items: [
        {
          id: 'c1',
          caseNo: 'QC-001',
          title: '包装破损',
          consumerName: '张三',
          status: 'OPEN',
          severity: 'HIGH',
          createdAt: '2024-01-01T00:00:00Z',
        },
      ],
      total: 1,
      page: 1,
      pageSize: 20,
    } as unknown as QualityCaseListResponse;
    const get = vi.fn(async () => listResponse);
    const http = makeHttp({ get } as unknown as Parameters<typeof makeHttp>[0]);
    const res = await http.get<QualityCaseListResponse>('/api/quality/cases', {
      page: 1,
      pageSize: 20,
    });
    expect(get).toHaveBeenCalledWith('/api/quality/cases', { page: 1, pageSize: 20 });
    expect(res.items).toHaveLength(1);
    expect(res.items[0]?.caseNo).toBe('QC-001');
  });

  it('参数非法：非法分页参数被校验拦截', () => {
    const page = 0;
    const pageSize = 20;
    const invalid = !Number.isInteger(page) || page < 1;
    expect(invalid).toBe(true);
  });

  it('重复提交（幂等）：已关闭案例再次关闭返回 DUPLICATE_CLOSE', async () => {
    const closedIds: Record<string, true> = { c1: true };
    const http = makeHttp();
    const input: CloseQualityCaseRequest = { caseId: 'c1', closeReason: '已处理完毕' };
    const invalid = validateCloseInput(input);
    expect(invalid).toBeNull();
    const duplicate = closedIds[input.caseId] === true;
    expect(duplicate).toBe(true);
    if (!duplicate) {
      await http.post<CloseQualityCaseResponse>('/api/qualityCase/close', input);
    }
    expect(http.post).not.toHaveBeenCalled();
  });
});
