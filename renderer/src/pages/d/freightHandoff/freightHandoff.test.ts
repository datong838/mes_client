import { describe, it, expect, vi } from 'vitest';
import {
  buildHandoffPayload,
  buildIdempotencyKey,
  createHandoffHandler,
  createFreightHandoffRepo,
  HandoffError,
  validateHandoffInput,
  type FreightHandoffRepo,
  type HandoffSubmitInput,
  type HandoffSubmitResult,
  type HttpClient,
} from './freightHandoff.js';

function makeRepo(overrides?: Partial<FreightHandoffRepo>): FreightHandoffRepo {
  return {
    list: vi.fn(async () => ({ items: [], total: 0 })),
    submit: vi.fn(async (input: HandoffSubmitInput, key: string): Promise<HandoffSubmitResult> => ({
      handoffId: 'H-1',
      shipmentNo: input.shipmentNo,
      status: 'HANDED_OFF',
      idempotencyKey: key,
    })),
    ...overrides,
  } as unknown as FreightHandoffRepo;
}

const validInput: HandoffSubmitInput = {
  shipmentNo: 'SHP-20240001',
  carrierName: '顺丰速运',
  freightAmount: 128.5,
  currency: 'CNY',
  remark: ' 加急 ',
};

describe('freightHandoff service', () => {
  it('正常路径：校验通过并规范化 payload', () => {
    expect(() => validateHandoffInput(validInput)).not.toThrow();
    const payload = buildHandoffPayload(validInput);
    expect(payload.shipmentNo).toBe('SHP-20240001');
    expect(payload.carrierName).toBe('顺丰速运');
    expect(payload.freightAmount).toBe(128.5);
    expect(payload.currency).toBe('CNY');
    expect(payload.remark).toBe('加急');
    expect(buildIdempotencyKey(payload)).toContain('SHP-20240001');
  });

  it('参数非法：运单号/金额/币种分别抛对应错误码', () => {
    expect(() => validateHandoffInput({ ...validInput, shipmentNo: 'x' })).toThrowError(HandoffError);
    try {
      validateHandoffInput({ ...validInput, shipmentNo: 'x' });
    } catch (e) {
      expect((e as HandoffError).code).toBe('INVALID_SHIPMENT_NO');
    }
    try {
      validateHandoffInput({ ...validInput, freightAmount: -1 });
    } catch (e) {
      expect((e as HandoffError).code).toBe('INVALID_AMOUNT');
    }
    try {
      validateHandoffInput({ ...validInput, currency: 'cny' });
    } catch (e) {
      expect((e as HandoffError).code).toBe('INVALID_CURRENCY');
    }
  });

  it('重复提交：第二次提交抛 DUPLICATE_SUBMIT 且 repo 只被调用一次', async () => {
    const repo = makeRepo();
    const handler = createHandoffHandler(repo);
    const first = await handler.submit(validInput);
    expect(first.status).toBe('HANDED_OFF');
    await expect(handler.submit(validInput)).rejects.toMatchObject({ code: 'DUPLICATE_SUBMIT' });
    expect(repo.submit).toHaveBeenCalledTimes(1);
  });
});

describe('freightHandoff repo (真实 HTTP 客户端)', () => {
  it('正常路径：list 与 submit 走真实 HTTP 客户端并携带幂等头', async () => {
    const http: HttpClient = {
      get: vi.fn(async () => ({ items: [], total: 0 })),
      post: vi.fn(async () => ({
        handoffId: 'H-9',
        shipmentNo: 'SHP-20240001',
        status: 'HANDED_OFF',
        idempotencyKey: 'k',
      })),
    } as unknown as HttpClient;
    const repo = createFreightHandoffRepo(http);
    const list = await repo.list();
    expect(list.total).toBe(0);
    expect(http.get).toHaveBeenCalledWith('/api/tnet/freight-handoff');

    const res = await repo.submit(validInput, 'idem-1');
    expect(res.handoffId).toBe('H-9');
    expect(http.post).toHaveBeenCalledWith('/api/tnet/freight-handoff', validInput, {
      'Idempotency-Key': 'idem-1',
    });
  });

  it('参数非法：handler 在调用 repo 前拦截非法输入', async () => {
    const repo = makeRepo();
    const handler = createHandoffHandler(repo);
    await expect(handler.submit({ ...validInput, carrierName: '' })).rejects.toMatchObject({
      code: 'INVALID_CARRIER_NAME',
    });
    expect(repo.submit).not.toHaveBeenCalled();
  });

  it('重复提交：不同运单可正常提交，相同运单幂等拦截', async () => {
    const repo = makeRepo();
    const handler = createHandoffHandler(repo);
    await handler.submit(validInput);
    await handler.submit({ ...validInput, shipmentNo: 'SHP-20240002' });
    expect(repo.submit).toHaveBeenCalledTimes(2);
    await expect(handler.submit(validInput)).rejects.toMatchObject({ code: 'DUPLICATE_SUBMIT' });
    expect(repo.submit).toHaveBeenCalledTimes(2);
  });
});
