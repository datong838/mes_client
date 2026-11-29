import { describe, it, expect, vi } from 'vitest';
import {
  createMobileInspectionService,
  createIdempotencyGuard,
  generateRequestId,
  validateSubmitPayload,
  MobileInspectionError,
  MobileInspectionErrorCode,
  type HttpClient,
  type ApiResponse,
  type InspectionPoint,
  type SubmitResultResponse,
} from './mobileInspection.js';

function makeHttp(overrides?: Partial<Record<keyof HttpClient, unknown>>): HttpClient {
  const points: InspectionPoint[] = [
    { id: 'P-001', name: '一号点位', code: 'C001', location: 'A 区', status: 'pending' },
  ];
  const base: HttpClient = {
    get: vi.fn(async <T,>(): Promise<ApiResponse<T>> => {
      return { code: 0, message: 'ok', data: { points } as unknown as T };
    }),
    post: vi.fn(async <T,>(): Promise<ApiResponse<T>> => {
      const data: SubmitResultResponse = {
        recordId: 'R-1',
        pointId: 'P-001',
        accepted: true,
      } as unknown as SubmitResultResponse;
      return { code: 0, message: 'ok', data: data as unknown as T };
    }),
  } as unknown as HttpClient;
  return { ...base, ...overrides } as unknown as HttpClient;
}

describe('mobileInspection service', () => {
  it('正常路径：加载点位并提交结果', async () => {
    const http = makeHttp();
    const service = createMobileInspectionService(http);

    const points = await service.loadPoints();
    expect(points).toHaveLength(1);
    expect(points[0]?.id).toBe('P-001');

    const res = await service.submitResult({
      pointId: 'P-001',
      result: 'pass',
      remark: '外观正常',
      clientRequestId: 'req_abcdefgh',
    });
    expect(res.accepted).toBe(true);
    expect(res.recordId).toBe('R-1');
    expect(http.post).toHaveBeenCalledTimes(1);
  });

  it('参数非法：pointId / result / remark / clientRequestId 校验抛错', async () => {
    const service = createMobileInspectionService(makeHttp());

    await expect(
      service.submitResult({
        pointId: '',
        result: 'pass',
        remark: '',
        clientRequestId: 'req_abcdefgh',
      }),
    ).rejects.toMatchObject({ code: MobileInspectionErrorCode.INVALID_POINT_ID });

    await expect(
      service.submitResult({
        pointId: 'P-001',
        result: 'unknown' as unknown as 'pass',
        remark: '',
        clientRequestId: 'req_abcdefgh',
      }),
    ).rejects.toMatchObject({ code: MobileInspectionErrorCode.INVALID_RESULT });

    await expect(
      service.submitResult({
        pointId: 'P-001',
        result: 'pass',
        remark: 'x'.repeat(201),
        clientRequestId: 'req_abcdefgh',
      }),
    ).rejects.toMatchObject({ code: MobileInspectionErrorCode.INVALID_REMARK });

    await expect(
      service.submitResult({
        pointId: 'P-001',
        result: 'pass',
        remark: '',
        clientRequestId: 'short',
      }),
    ).rejects.toMatchObject({ code: MobileInspectionErrorCode.INVALID_REQUEST_ID });

    expect(() => validateSubmitPayload(null as unknown as never)).toThrow(MobileInspectionError);
  });

  it('重复提交（幂等）：相同 clientRequestId 被本地守卫拦截', async () => {
    const guard = createIdempotencyGuard();
    const requestId = generateRequestId();

    expect(guard.has(requestId)).toBe(false);
    guard.mark(requestId);
    expect(guard.has(requestId)).toBe(true);

    // 模拟页面逻辑：已存在则不再调用 API
    const http = makeHttp();
    const service = createMobileInspectionService(http);
    const payload = {
      pointId: 'P-001',
      result: 'pass' as const,
      remark: '',
      clientRequestId: requestId,
    };

    if (!guard.has(payload.clientRequestId)) {
      await service.submitResult(payload);
    }
    expect(http.post).not.toHaveBeenCalled();

    guard.clear();
    expect(guard.has(requestId)).toBe(false);
  });

  it('API 失败：非 0 code 抛 API_FAILED', async () => {
    const http = makeHttp({
      get: vi.fn(async <T,>(): Promise<ApiResponse<T>> => {
        return { code: 500, message: 'boom', data: null as unknown as T };
      }),
    });
    const service = createMobileInspectionService(http);
    await expect(service.loadPoints()).rejects.toMatchObject({
      code: MobileInspectionErrorCode.API_FAILED,
    });
  });
});
