import { describe, it, expect, vi } from 'vitest';
import {
  ErrorCodes,
  IdempotencyRegistry,
  computeAchievementRate,
  createLaborQuotaService,
  validateQuery,
  validateSubmit,
  type HttpClient,
  type LaborQuotaItem,
  type LaborQuotaPage,
} from './laborQuota.js';

function makeItem(over: Partial<LaborQuotaItem> = {}): LaborQuotaItem {
  return {
    id: 'q1',
    employeeId: 'E001',
    employeeName: '张三',
    period: '2024-06',
    quotaHours: 160,
    actualHours: 120,
    updatedAt: '2024-06-30T10:00:00Z',
    ...over,
  };
}

function makeHttp(over: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [makeItem()], total: 1, page: 1, pageSize: 20 } as LaborQuotaPage)),
    post: vi.fn(async () => makeItem()),
    ...over,
  } as unknown as HttpClient;
}

describe('validateQuery', () => {
  it('正常路径：合法查询参数通过校验', () => {
    const r = validateQuery({ period: '2024-06', page: 2, pageSize: 10, keyword: ' 张三 ' });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.period).toBe('2024-06');
      expect(r.data.page).toBe(2);
      expect(r.data.pageSize).toBe(10);
      expect(r.data.keyword).toBe('张三');
    }
  });

  it('参数非法：period 格式错误返回 INVALID_PERIOD', () => {
    const r = validateQuery({ period: '2024-13', page: 1, pageSize: 20 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe(ErrorCodes.INVALID_PERIOD);
  });

  it('参数非法：pageSize 越界返回 INVALID_PAGE', () => {
    const r = validateQuery({ period: '2024-06', page: 1, pageSize: 999 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe(ErrorCodes.INVALID_PAGE);
  });
});

describe('validateSubmit', () => {
  it('正常路径：合法提交参数通过校验', () => {
    const r = validateSubmit({ employeeId: 'E001', period: '2024-06', quotaHours: 160, requestId: 'req-12345678' });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.quotaHours).toBe(160);
  });

  it('参数非法：quotaHours 非正数返回 INVALID_QUOTA', () => {
    const r = validateSubmit({ employeeId: 'E001', period: '2024-06', quotaHours: 0, requestId: 'req-12345678' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe(ErrorCodes.INVALID_QUOTA);
  });

  it('参数非法：requestId 过短返回 INVALID_REQUEST_ID', () => {
    const r = validateSubmit({ employeeId: 'E001', period: '2024-06', quotaHours: 160, requestId: 'x' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe(ErrorCodes.INVALID_REQUEST_ID);
  });
});

describe('createLaborQuotaService.list', () => {
  it('正常路径：调用真 API 并返回分页数据', async () => {
    const http = makeHttp();
    const svc = createLaborQuotaService(http);
    const r = await svc.list({ period: '2024-06', page: 1, pageSize: 20 });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.total).toBe(1);
    expect(http.get).toHaveBeenCalledTimes(1);
  });

  it('参数非法：不发起请求直接返回错误码', async () => {
    const http = makeHttp();
    const svc = createLaborQuotaService(http);
    const r = await svc.list({ period: 'bad', page: 1, pageSize: 20 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe(ErrorCodes.INVALID_PERIOD);
    expect(http.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同 requestId 第二次提交被拒绝', async () => {
    const http = makeHttp();
    const registry = new IdempotencyRegistry();
    const svc = createLaborQuotaService(http, registry);
    const payload = { employeeId: 'E001', period: '2024-06', quotaHours: 160, requestId: 'req-abcdefgh' };
    const first = await svc.submit(payload);
    const second = await svc.submit(payload);
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.error.code).toBe(ErrorCodes.DUPLICATE_SUBMIT);
    expect(http.post).toHaveBeenCalledTimes(1);
  });
});

describe('createLaborQuotaService.submit', () => {
  it('正常路径：提交成功返回定额记录', async () => {
    const http = makeHttp();
    const svc = createLaborQuotaService(http);
    const r = await svc.submit({ employeeId: 'E001', period: '2024-06', quotaHours: 160, requestId: 'req-12345678' });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.employeeId).toBe('E001');
  });

  it('参数非法：employeeId 非法返回 INVALID_EMPLOYEE', async () => {
    const http = makeHttp();
    const svc = createLaborQuotaService(http);
    const r = await svc.submit({ employeeId: '!!', period: '2024-06', quotaHours: 160, requestId: 'req-12345678' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe(ErrorCodes.INVALID_EMPLOYEE);
    expect(http.post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：网络失败后同 requestId 重试仍被幂等拦截', async () => {
    const http = makeHttp({ post: vi.fn(async () => { throw new Error('boom'); }) });
    const svc = createLaborQuotaService(http);
    const payload = { employeeId: 'E001', period: '2024-06', quotaHours: 160, requestId: 'req-retry-001' };
    const first = await svc.submit(payload);
    const second = await svc.submit(payload);
    expect(first.ok).toBe(false);
    if (!first.ok) expect(first.error.code).toBe(ErrorCodes.SERVER);
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.error.code).toBe(ErrorCodes.DUPLICATE_SUBMIT);
  });
});

describe('computeAchievementRate', () => {
  it('正常路径：达成率按百分比保留两位', () => {
    expect(computeAchievementRate({ quotaHours: 160, actualHours: 120 })).toBe(75);
    expect(computeAchievementRate({ quotaHours: 3, actualHours: 1 })).toBe(33.33);
  });

  it('参数非法：quotaHours 为 0 时返回 0 而非 NaN', () => {
    expect(computeAchievementRate({ quotaHours: 0, actualHours: 10 })).toBe(0);
  });

  it('重复提交（幂等）：registry 标记后 has 为 true 且 clear 后复位', () => {
    const reg = new IdempotencyRegistry();
    expect(reg.has('k1')).toBe(false);
    reg.mark('k1');
    expect(reg.has('k1')).toBe(true);
    reg.clear();
    expect(reg.has('k1')).toBe(false);
  });
});
