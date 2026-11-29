import { describe, it, expect, vi } from 'vitest';
import {
  createJourneyService,
  createIdempotentSubmitter,
  buildIdempotencyKey,
  validateEquipmentId,
  validateRecordCommissioning,
  validateAcceptAssignment,
  ValidationError,
  API_PATHS,
  type HttpClient,
  type ApiResult,
  type EquipmentFaultJourney,
} from './equipmentFaultJourney.js';

function makeHttp(overrides: Partial<Record<keyof HttpClient, unknown>> = {}): HttpClient {
  return {
    get: vi.fn(async <T>(): Promise<ApiResult<T>> => ({ code: 0, message: 'ok', data: undefined as unknown as T })),
    post: vi.fn(async <T>(): Promise<ApiResult<T>> => ({ code: 0, message: 'ok', data: undefined as unknown as T })),
    ...overrides,
  } as unknown as HttpClient;
}

const sampleJourney: EquipmentFaultJourney = {
  equipmentId: 'EQ-001',
  equipmentName: '注塑机 A',
  faultCode: 'F-1001',
  status: 'dispatched',
  nodes: [
    { id: 'n1', stage: 'reported', title: '故障上报', operator: '张三', occurredAt: '2024-05-01T08:00:00Z' },
    { id: 'n2', stage: 'dispatched', title: '派工', operator: '李四', occurredAt: '2024-05-01T09:00:00Z' },
  ],
} as unknown as EquipmentFaultJourney;

describe('equipmentFaultJourney service', () => {
  it('正常路径：加载旅程并返回数据', async () => {
    const http = makeHttp({
      get: vi.fn(async <T>(): Promise<ApiResult<T>> => ({ code: 0, message: 'ok', data: sampleJourney as unknown as T })),
    });
    const service = createJourneyService(http);
    const data = await service.loadJourney('EQ-001');
    expect(data.equipmentId).toBe('EQ-001');
    expect(data.nodes).toHaveLength(2);
    expect(http.get).toHaveBeenCalledWith(API_PATHS.journey, { equipmentId: 'EQ-001' });
  });

  it('参数非法：设备编号为空时抛出校验错误', async () => {
    const http = makeHttp();
    const service = createJourneyService(http);
    await expect(service.loadJourney('   ')).rejects.toBeInstanceOf(ValidationError);
    await expect(service.loadJourney('   ')).rejects.toMatchObject({ code: 'E_PARAM_EQUIPMENT_ID_REQUIRED' });
    expect(http.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同 key 只触发一次真实请求', async () => {
    const post = vi.fn(async <T>(): Promise<ApiResult<T>> => ({
      code: 0,
      message: 'ok',
      data: { nodeId: 'n3' } as unknown as T,
    }));
    const http = makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]);
    const service = createJourneyService(http);
    const submit = createIdempotentSubmitter();
    const key = buildIdempotencyKey('recordCommissioning', 'EQ-001', 'F-1001');

    const payload = { equipmentId: 'EQ-001', faultCode: 'F-1001', commissioningResult: 'pass' as const };
    const [a, b] = await Promise.all([
      submit(key, () => service.recordCommissioning(payload)),
      submit(key, () => service.recordCommissioning(payload)),
    ]);
    expect(a.nodeId).toBe('n3');
    expect(b.nodeId).toBe('n3');
    expect(post).toHaveBeenCalledTimes(1);
  });
});

describe('validation helpers', () => {
  it('正常路径：合法参数通过校验并 trim', () => {
    expect(validateEquipmentId(' EQ-001 ')).toBe('EQ-001');
    expect(
      validateRecordCommissioning({ equipmentId: 'EQ-001', faultCode: ' F-1 ', commissioningResult: 'fail' }),
    ).toEqual({ equipmentId: 'EQ-001', faultCode: 'F-1', commissioningResult: 'fail', remark: undefined });
    expect(
      validateAcceptAssignment({ equipmentId: 'EQ-001', assignmentId: 'A-1', acceptedBy: '王五' }),
    ).toEqual({ equipmentId: 'EQ-001', assignmentId: 'A-1', acceptedBy: '王五' });
  });

  it('参数非法：调试结果非法 / 派工单号缺失', () => {
    expect(() =>
      validateRecordCommissioning({
        equipmentId: 'EQ-001',
        faultCode: 'F-1',
        commissioningResult: 'unknown' as unknown as 'pass',
      }),
    ).toThrowError(ValidationError);
    expect(() => validateAcceptAssignment({ equipmentId: 'EQ-001', assignmentId: '', acceptedBy: '王五' })).toThrowError(
      /派工单号不能为空/,
    );
  });

  it('重复提交（幂等）：acceptAssignment 相同 key 复用首次结果', async () => {
    const post = vi.fn(async <T>(): Promise<ApiResult<T>> => ({
      code: 0,
      message: 'ok',
      data: { nodeId: 'n4' } as unknown as T,
    }));
    const http = makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]);
    const service = createJourneyService(http);
    const submit = createIdempotentSubmitter();
    const key = buildIdempotencyKey('acceptAssignment', 'EQ-001', 'A-1');
    const payload = { equipmentId: 'EQ-001', assignmentId: 'A-1', acceptedBy: '王五' };

    await submit(key, () => service.acceptAssignment(payload));
    await submit(key, () => service.acceptAssignment(payload));
    expect(post).toHaveBeenCalledTimes(1);
  });
});
