import { describe, it, expect, vi } from 'vitest';
import {
  createObservationHandler,
  createObservationService,
  createObservationRepo,
  validateCreateInput,
  ObservationError,
  type HttpClient,
  type ApiEnvelope,
  type ObservationItem,
  type CreateObservationInput,
} from './actualObservation.js';

function makeItem(over: Partial<ObservationItem> = {}): ObservationItem {
  return {
    id: 'obs-1',
    shift: 'A',
    area: '一号线',
    observer: '张三',
    observedAt: '2024-05-01T08:00:00.000Z',
    content: '设备巡检正常',
    riskLevel: 'low',
    handoverNote: '无异常',
    ...over,
  };
}

function makeInput(over: Partial<CreateObservationInput> = {}): CreateObservationInput {
  return {
    shift: 'A',
    area: '一号线',
    observer: '张三',
    observedAt: '2024-05-01T08:00:00.000Z',
    content: '设备巡检正常',
    riskLevel: 'low',
    handoverNote: '无异常',
    requestId: 'req-1',
    ...over,
  };
}

function makeHttp(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(async <T>(): Promise<ApiEnvelope<T>> => ({
      code: 0,
      message: 'ok',
      data: [makeItem()] as unknown as T,
    })),
    post: vi.fn(async <T>(_path: string, body: unknown): Promise<ApiEnvelope<T>> => {
      const input = body as CreateObservationInput;
      return {
        code: 0,
        message: 'ok',
        data: makeItem({ id: `obs-${input.requestId}`, area: input.area }) as unknown as T,
      };
    }),
    ...overrides,
  } as unknown as HttpClient;
}

describe('actualObservation handler', () => {
  it('正常路径：合法入参创建记录并返回结果', async () => {
    const http = makeHttp();
    const handler = createObservationHandler(
      createObservationService(createObservationRepo(http)),
    );
    const created = await handler.create(makeInput());
    expect(created.id).toBe('obs-req-1');
    expect(created.area).toBe('一号线');
    expect(http.post).toHaveBeenCalledTimes(1);
  });

  it('参数非法：班次非法抛出 INVALID_SHIFT', () => {
    expect(() => validateCreateInput({ ...makeInput(), shift: 'Z' })).toThrowError(
      ObservationError,
    );
    try {
      validateCreateInput({ ...makeInput(), shift: 'Z' });
    } catch (err) {
      expect(err).toBeInstanceOf(ObservationError);
      expect((err as ObservationError).code).toBe('INVALID_SHIFT');
    }
  });

  it('参数非法：内容为空抛出 INVALID_CONTENT', () => {
    try {
      validateCreateInput({ ...makeInput(), content: '   ' });
      throw new Error('should not reach');
    } catch (err) {
      expect(err).toBeInstanceOf(ObservationError);
      expect((err as ObservationError).code).toBe('INVALID_CONTENT');
    }
  });

  it('重复提交（幂等）：相同 requestId 只调用一次 repo', async () => {
    const http = makeHttp();
    const handler = createObservationHandler(
      createObservationService(createObservationRepo(http)),
    );
    const input = makeInput({ requestId: 'dup-1' });
    const first = await handler.create(input);
    const second = await handler.create(input);
    expect(first.id).toBe(second.id);
    expect(http.post).toHaveBeenCalledTimes(1);
  });

  it('list 正常路径返回数组', async () => {
    const http = makeHttp();
    const handler = createObservationHandler(
      createObservationService(createObservationRepo(http)),
    );
    const list = await handler.list();
    expect(Array.isArray(list)).toBe(true);
    expect(list.length).toBe(1);
  });
});
