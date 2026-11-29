import { describe, expect, it } from 'vitest';
import {
  API_PATHS,
  ApiError,
  ERROR_CODES,
  PAGE_ROUTE,
  QualityExceptionJourneyApi,
  createQualityExceptionJourneyPage,
} from './qualityExceptionJourney.js';
import type {
  QualityExceptionJourneyTransport,
  TransportQuery,
  TransportResponse,
} from './qualityExceptionJourney.js';

interface RecordedCall {
  method: 'GET' | 'POST';
  path: string;
  query?: TransportQuery;
  body?: unknown;
}

interface FakeTransportOptions {
  list?: TransportResponse;
  close?: TransportResponse;
}

const DEFAULT_LIST: TransportResponse = {
  status: 200,
  body: { items: [], page: 1, pageSize: 20, total: 0 },
};

const DEFAULT_CLOSE: TransportResponse = {
  status: 200,
  body: { caseId: 'QC-2025-001', status: 'CLOSED', closedAt: '2025-02-01T00:00:00.000Z', alreadyClosed: false },
};

const LIST_BODY = {
  page: 2,
  pageSize: 3,
  total: 7,
  items: [
    {
      id: 'ex-1',
      caseNo: 'QC-2025-001',
      productName: '一次性注射器',
      batchNo: 'B-20250101',
      status: 'OPEN',
      inspector: '张三',
      updatedAt: '2025-01-02T03:04:05.000Z',
      closedAt: null,
    },
    {
      id: 'ex-2',
      caseNo: 'QC-2025-002',
      productName: '输液器',
      batchNo: 'B-20250102',
      status: 'IN_PROGRESS',
      inspector: '李四',
      updatedAt: '2025-01-03T03:04:05.000Z',
      closedAt: null,
    },
    {
      id: 'ex-3',
      caseNo: 'QC-2025-003',
      productName: '无菌敷料',
      batchNo: 'B-20250103',
      status: 'OPEN',
      inspector: '王五',
      updatedAt: '2025-01-04T03:04:05.000Z',
      closedAt: null,
    },
  ],
};

function createFakeTransport(options?: FakeTransportOptions): {
  transport: QualityExceptionJourneyTransport;
  calls: RecordedCall[];
} {
  const calls: RecordedCall[] = [];
  const transport: QualityExceptionJourneyTransport = {
    async get(path: string, query?: TransportQuery): Promise<TransportResponse> {
      calls.push({ method: 'GET', path, query });
      return options?.list ?? DEFAULT_LIST;
    },
    async post(path: string, body: unknown): Promise<TransportResponse> {
      calls.push({ method: 'POST', path, body });
      return options?.close ?? DEFAULT_CLOSE;
    },
  };
  return { transport, calls };
}

describe('qualityExceptionJourney 质量异常处理跟进页面', () => {
  it('正常路径：加载列表、汇总统计并渲染可访问视图', async () => {
    const { transport, calls } = createFakeTransport({ list: { status: 200, body: LIST_BODY } });
    const page = createQualityExceptionJourneyPage(new QualityExceptionJourneyApi(transport));

    const viewModel = await page.load({ page: 2, pageSize: 3, status: 'OPEN' });

    expect(calls).toHaveLength(1);
    const firstCall = calls[0];
    expect(firstCall?.method).toBe('GET');
    expect(firstCall?.path).toBe(API_PATHS.list);
    expect(firstCall?.query).toEqual({ page: 2, pageSize: 3, status: 'OPEN' });

    expect(viewModel.items.map((item) => item.caseNo)).toEqual([
      'QC-2025-001',
      'QC-2025-002',
      'QC-2025-003',
    ]);
    expect(viewModel.summary).toEqual({ total: 7, open: 2, inProgress: 1, closed: 0 });

    const html = page.render(viewModel);
    expect(html).toContain('data-page="' + PAGE_ROUTE + '"');
    expect(html).toContain('质量异常处理跟进');
    expect(html).toContain('QC-2025-001');
    expect(html).toContain('共 7 条');
  });

  it('参数非法：分页/状态不合法时抛 INVALID_QUERY 且不发请求', async () => {
    const { transport, calls } = createFakeTransport();
    const api = new QualityExceptionJourneyApi(transport);

    await expect(api.list({ page: 0, pageSize: 20 })).rejects.toMatchObject({
      code: ERROR_CODES.INVALID_QUERY,
    });
    await expect(api.list({ page: 1, pageSize: 1000 })).rejects.toMatchObject({
      code: ERROR_CODES.INVALID_QUERY,
    });
    await expect(api.list({ page: 1, pageSize: 20, status: 'UNKNOWN' })).rejects.toMatchObject({
      code: ERROR_CODES.INVALID_QUERY,
    });
    await expect(api.list(null)).rejects.toBeInstanceOf(ApiError);

    expect(calls).toHaveLength(0);
  });

  it('参数非法：关闭案例缺少必填字段时抛 INVALID_PAYLOAD', async () => {
    const { transport, calls } = createFakeTransport();
    const api = new QualityExceptionJourneyApi(transport);

    await expect(
      api.closeCase({ caseId: 'QC-2025-001', reason: ' ', operator: '李四', idempotencyKey: 'k-1' }),
    ).rejects.toMatchObject({ code: ERROR_CODES.INVALID_PAYLOAD });

    await expect(
      api.closeCase({ reason: '外观缺陷已整改', operator: '李四', idempotencyKey: 'k-1' }),
    ).rejects.toMatchObject({ code: ERROR_CODES.INVALID_PAYLOAD });

    await expect(
      api.closeCase({ caseId: 'QC-2025-001', reason: '外观缺陷已整改', operator: '李四' }),
    ).rejects.toMatchObject({ code: ERROR_CODES.INVALID_PAYLOAD });

    await expect(api.closeCase('not-an-object')).rejects.toBeInstanceOf(ApiError);

    expect(calls).toHaveLength(0);
  });

  it('重复提交：同一幂等键只请求一次并返回相同结果', async () => {
    const { transport, calls } = createFakeTransport();
    const api = new QualityExceptionJourneyApi(transport);
    const payload = {
      caseId: 'QC-2025-001',
      reason: '外观缺陷已整改',
      operator: '李四',
      idempotencyKey: 'close-QC-2025-001',
    };

    const first = await api.closeCase(payload);
    const second = await api.closeCase(payload);

    expect(calls.filter((call) => call.method === 'POST')).toHaveLength(1);
    expect(second).toEqual(first);
    expect(second.alreadyClosed).toBe(false);
    expect(second.status).toBe('CLOSED');
  });

  it('重复提交：服务端已关闭时折算为幂等成功', async () => {
    const { transport, calls } = createFakeTransport({
      close: {
        status: 409,
        body: {
          code: ERROR_CODES.ALREADY_CLOSED,
          message: '质量案例已关闭',
          closedAt: '2025-02-01T00:00:00.000Z',
        },
      },
    });
    const api = new QualityExceptionJourneyApi(transport);

    const result = await api.closeCase({
      caseId: 'QC-2025-002',
      reason: '重复提交',
      operator: '李四',
      idempotencyKey: 'close-dup',
    });

    expect(calls.filter((call) => call.method === 'POST')).toHaveLength(1);
    expect(result).toEqual({
      caseId: 'QC-2025-002',
      status: 'CLOSED',
      closedAt: '2025-02-01T00:00:00.000Z',
      alreadyClosed: true,
    });
  });
});
