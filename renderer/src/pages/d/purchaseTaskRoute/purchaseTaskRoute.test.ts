import { describe, expect, it } from 'vitest';
import {
  PurchaseTaskRouteError,
  PurchaseTaskRouteService,
  nextStepCode,
  validatePurchaseTaskId,
  validateRequestId,
  validateStepCode,
  type HttpRequest,
  type HttpTransport,
} from './purchaseTaskRoute.js';

const BASE_VIEW = {
  purchaseTaskId: 'TASK-0001',
  purchaseDemandId: 'DEMAND-0001',
  supplierQuotationId: 'QUOTE-0001',
  currentStepCode: 'purchase_order',
  steps: [
    { code: 'demand', name: '采购需求', status: 'done' },
    { code: 'quotation', name: '供应商报价', status: 'done' },
    { code: 'purchase_order', name: '采购下单', status: 'active' },
    { code: 'receipt', name: '收货', status: 'pending' },
  ],
} as const;

describe('purchaseTaskRoute service', () => {
  it('正常路径：加载路由并按节点顺序推进到收货', async () => {
    const calls: HttpRequest[] = [];
    const transport: HttpTransport = async (request) => {
      calls.push(request);
      if (request.method === 'GET') {
        return { status: 200, body: { data: BASE_VIEW } };
      }
      return { status: 200, body: { data: { ...BASE_VIEW, currentStepCode: 'receipt' } } };
    };
    const service = new PurchaseTaskRouteService(transport);

    const loaded = await service.load('TASK-0001');
    expect(loaded.purchaseTaskId).toBe('TASK-0001');
    expect(loaded.purchaseDemandId).toBe('DEMAND-0001');
    expect(loaded.steps).toHaveLength(4);
    expect(nextStepCode(loaded)).toBe('receipt');

    const advanced = await service.advance({
      purchaseTaskId: loaded.purchaseTaskId,
      targetStepCode: 'receipt',
      requestId: 'req-normal-0001',
    });
    expect(advanced.duplicated).toBe(false);
    expect(advanced.view.currentStepCode).toBe('receipt');
    expect(nextStepCode(advanced.view)).toBeNull();
    expect(calls).toHaveLength(2);
    expect(calls[1]?.method).toBe('POST');
  });

  it('参数非法：空/格式错误的 taskId、stepCode、requestId 返回 VALIDATION_ERROR', async () => {
    let transportCalls = 0;
    const service = new PurchaseTaskRouteService(async () => {
      transportCalls += 1;
      return { status: 200, body: { data: BASE_VIEW } };
    });

    expect(() => validatePurchaseTaskId('')).toThrowError(PurchaseTaskRouteError);
    expect(() => validatePurchaseTaskId('bad id!')).toThrowError(PurchaseTaskRouteError);
    expect(() => validateStepCode('bad step!')).toThrowError(PurchaseTaskRouteError);
    expect(() => validateRequestId('short')).toThrowError(PurchaseTaskRouteError);

    await expect(service.load('bad id!')).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(
      service.advance({ purchaseTaskId: 'TASK-0001', targetStepCode: '' }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(
      service.advance({
        purchaseTaskId: 'TASK-0001',
        targetStepCode: 'receipt',
        requestId: 'x',
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    expect(transportCalls).toBe(0);
  });

  it('重复提交：相同 requestId 只发一次 POST，第二次返回 duplicated', async () => {
    let postCount = 0;
    const transport: HttpTransport = async (request) => {
      if (request.method === 'POST') {
        postCount += 1;
      }
      return { status: 200, body: { data: { ...BASE_VIEW, currentStepCode: 'receipt' } } };
    };
    const service = new PurchaseTaskRouteService(transport);
    const input = {
      purchaseTaskId: 'TASK-0001',
      targetStepCode: 'receipt',
      requestId: 'req-idempotent-1',
    } as const;

    const first = await service.advance(input);
    const second = await service.advance(input);

    expect(postCount).toBe(1);
    expect(first.duplicated).toBe(false);
    expect(second.duplicated).toBe(true);
    expect(second.requestId).toBe('req-idempotent-1');
    expect(second.view.currentStepCode).toBe('receipt');
  });

  it('响应非法/服务端错误：抛 INVALID_RESPONSE、SERVER_ERROR、NOT_FOUND', async () => {
    const invalidService = new PurchaseTaskRouteService(async () => ({
      status: 200,
      body: {
        data: {
          purchaseTaskId: 'TASK-0001',
          purchaseDemandId: 'DEMAND-0001',
          supplierQuotationId: null,
          currentStepCode: 'demand',
          steps: [],
        },
      },
    }));
    await expect(invalidService.load('TASK-0001')).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });

    const failingService = new PurchaseTaskRouteService(async () => ({ status: 503, body: null }));
    await expect(failingService.load('TASK-0001')).rejects.toMatchObject({ code: 'SERVER_ERROR' });

    const notFoundService = new PurchaseTaskRouteService(async () => ({ status: 404, body: null }));
    await expect(notFoundService.load('TASK-0001')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
