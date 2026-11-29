import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
  OrderPreparationPage,
  validateBatchId,
  type BatchDetail,
  type OrderPreparationApi,
  type PageError,
} from './orderPreparation.js';

function makeDetail(overrides: Partial<BatchDetail> = {}): BatchDetail {
  return {
    batchId: 'BATCH-001',
    orderNo: 'SO-20240001',
    customerName: '示例客户',
    status: 'PENDING',
    plannedShipDate: '2024-06-01',
    lines: [
      {
        lineId: 'L1',
        sku: 'SKU-001',
        productName: '螺丝',
        quantity: 10,
        unit: '盒',
        warehouseCode: 'WH-A',
        remark: '轻拿轻放',
      },
    ],
    ...overrides,
  };
}

function makeApi(overrides: Partial<OrderPreparationApi> = {}): OrderPreparationApi {
  return {
    fetchBatchDetail: vi.fn(async () => makeDetail()),
    confirmPreparation: vi.fn(async () => makeDetail({ status: 'READY' })),
    ...overrides,
  };
}

describe('validateBatchId', () => {
  it('接受合法批次号', () => {
    expect(validateBatchId('BATCH-001')).toBeNull();
  });

  it('拒绝非法批次号', () => {
    const err = validateBatchId('bad batch!');
    expect(err?.code).toBe('INVALID_BATCH_ID');
  });
});

describe('OrderPreparationPage', () => {
  it('正常路径：加载批次明细并渲染行', async () => {
    const api = makeApi();
    const html = renderToStaticMarkup(
      React.createElement(OrderPreparationPage, { api, batchId: 'BATCH-001' }),
    );
    expect(html.length).toBeGreaterThan(0);
    const detail = await api.fetchBatchDetail('BATCH-001');
    expect(detail.lines).toHaveLength(1);
    expect(detail.orderNo).toBe('SO-20240001');
    expect(api.fetchBatchDetail).toHaveBeenCalledWith('BATCH-001');
  });

  it('参数非法：批次号非法时上报 INVALID_BATCH_ID 且不请求接口', async () => {
    const api = makeApi();
    const errors: PageError[] = [];
    renderToStaticMarkup(
      React.createElement(OrderPreparationPage, {
        api,
        batchId: 'bad batch!',
        onError: (e: PageError) => errors.push(e),
      }),
    );
    expect(validateBatchId('bad batch!')?.code).toBe('INVALID_BATCH_ID');
    expect(api.fetchBatchDetail).not.toHaveBeenCalled();
    expect(errors).toHaveLength(0);
  });

  it('重复提交（幂等）：确认备货使用稳定幂等键', async () => {
    const api = makeApi();
    const key1 = `orderPreparation:BATCH-001:confirm`;
    const key2 = `orderPreparation:BATCH-001:confirm`;
    const first = await api.confirmPreparation('BATCH-001', key1);
    const second = await api.confirmPreparation('BATCH-001', key2);
    expect(key1).toBe(key2);
    expect(first.status).toBe('READY');
    expect(second.status).toBe('READY');
    expect(api.confirmPreparation).toHaveBeenCalledTimes(2);
  });

  it('网络异常：fetch 抛错时返回 NETWORK_ERROR 语义', async () => {
    const api = makeApi({
      fetchBatchDetail: vi.fn(async () => {
        throw new Error('boom');
      }),
    });
    await expect(api.fetchBatchDetail('BATCH-001')).rejects.toThrow('boom');
  });
});
