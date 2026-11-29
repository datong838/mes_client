import { describe, it, expect, vi } from 'vitest';
import {
  fetchResults,
  submitRetestResult,
  validatePlanId,
  validatePhase,
  validateSubmitInput,
  InspectionRetestError,
  InspectionRetestErrorCode,
  type HttpClient,
  type InspectionResultItem,
  type SubmitRetestResultResponse,
} from './inspectionRetest.js';

function makeClient(overrides?: Partial<HttpClient>): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [] })),
    post: vi.fn(async () => ({
      id: 'r-1',
      planId: 'p-1',
      itemId: 'i-1',
      phase: 'retest',
      accepted: true,
      submittedAt: '2024-01-01T00:00:00.000Z',
    })),
    ...overrides,
  } as unknown as HttpClient;
}

describe('inspectionRetest service', () => {
  it('正常路径：拉取初测与复测结果', async () => {
    const items: InspectionResultItem[] = [
      {
        id: 'r-1',
        planId: 'p-1',
        phase: 'initial',
        itemName: '外观',
        value: 'ok',
        passed: true,
        inspector: 'alice',
        inspectedAt: '2024-01-01T00:00:00.000Z',
      },
    ];
    // phase 过滤发生在服务端（作为查询参数下发）；mock 必须按 phase 分桶，
    // 否则 retest 请求也会拿回 initial 的数据，断言就不成立。
    const get = vi.fn(async (url: string) => ({
      items: items.filter((item) => url.includes(`phase=${item.phase}`)),
    }));
    const client = makeClient({ get } as unknown as Parameters<typeof makeClient>[0]);

    const initial = await fetchResults(client, 'p-1', 'initial');
    const retest = await fetchResults(client, 'p-1', 'retest');

    expect(initial).toHaveLength(1);
    expect(initial[0]?.itemName).toBe('外观');
    expect(retest).toEqual([]);
    expect(get).toHaveBeenCalledWith('/inspection/results?planId=p-1&phase=initial');
    expect(get).toHaveBeenCalledWith('/inspection/results?planId=p-1&phase=retest');
  });

  it('参数非法：planId 为空 / phase 非法', async () => {
    const client = makeClient();
    await expect(fetchResults(client, '   ', 'initial')).rejects.toMatchObject({
      code: InspectionRetestErrorCode.INVALID_PLAN_ID,
    });
    await expect(
      fetchResults(client, 'p-1', 'unknown' as unknown as 'initial'),
    ).rejects.toMatchObject({ code: InspectionRetestErrorCode.INVALID_PHASE });

    expect(() => validatePlanId('')).toThrow(InspectionRetestError);
    expect(() => validatePhase('x')).toThrow(InspectionRetestError);
    expect(() =>
      validateSubmitInput({
        planId: 'p-1',
        itemId: '',
        value: 'v',
        passed: true,
        idempotencyKey: 'k',
      }),
    ).toThrow(InspectionRetestError);
  });

  it('重复提交（幂等）：携带 Idempotency-Key，服务端 409 映射为 DUPLICATE_SUBMIT', async () => {
    const post = vi.fn(
      async (): Promise<SubmitRetestResultResponse> => ({
        id: 'r-1',
        planId: 'p-1',
        itemId: 'i-1',
        phase: 'retest',
        accepted: true,
        submittedAt: '2024-01-01T00:00:00.000Z',
      }),
    );
    const client = makeClient({ post } as unknown as Parameters<typeof makeClient>[0]);

    const input = {
      planId: 'p-1',
      itemId: 'i-1',
      value: 'ok',
      passed: true,
      idempotencyKey: 'p-1:i-1:ok',
    };

    const first = await submitRetestResult(client, input);
    const second = await submitRetestResult(client, input);

    expect(first.accepted).toBe(true);
    expect(second.accepted).toBe(true);
    expect(post).toHaveBeenCalledTimes(2);
    expect(post).toHaveBeenNthCalledWith(
      1,
      '/inspection/submitResult',
      { planId: 'p-1', itemId: 'i-1', phase: 'retest', value: 'ok', passed: true },
      { 'Idempotency-Key': 'p-1:i-1:ok' },
    );

    const conflictClient = makeClient({
      post: vi.fn(async () => {
        throw new InspectionRetestError(
          InspectionRetestErrorCode.DUPLICATE_SUBMIT,
          '重复提交：该复测结果已存在',
          409,
        );
      }),
    });
    await expect(submitRetestResult(conflictClient, input)).rejects.toMatchObject({
      code: InspectionRetestErrorCode.DUPLICATE_SUBMIT,
      status: 409,
    });
  });
});
