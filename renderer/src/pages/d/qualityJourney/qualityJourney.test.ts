import { describe, expect, it, vi } from 'vitest';
import {
  QualityJourneyError,
  QualityJourneyErrorCode,
  buildIdempotencyKey,
  createQualityJourneyService,
  summarizeLots,
  validateCloseQualityCase,
  validatePrepareConsumerSelection,
  validateSubmitInspectionResult,
  type IncomingLot,
  type TypedHttpClient,
} from './qualityJourney.js';

function createFakeClient(
  handler: (options: { method?: string; path: string; body?: unknown }) => { status: number; data: unknown },
): TypedHttpClient {
  return {
    async request<T>(options: { method?: string; path: string; body?: unknown }) {
      const res = handler(options);
      return { status: res.status, data: res.data as T };
    },
  };
}

const sampleLots: IncomingLot[] = [
  {
    lotId: 'LOT-1',
    lotNo: 'LOT-2024-001',
    supplierName: '供应商A',
    materialName: '钢材',
    receivedQty: 100,
    inspectionResult: 'PASS',
    dispositionStatus: 'OPEN',
    receivedAt: '2024-01-01T00:00:00Z',
  },
  {
    lotId: 'LOT-2',
    lotNo: 'LOT-2024-002',
    supplierName: '供应商B',
    materialName: '铝材',
    receivedQty: 50,
    inspectionResult: 'FAIL',
    dispositionStatus: 'CLOSED',
    receivedAt: '2024-01-02T00:00:00Z',
  },
];

describe('qualityJourney service - 正常路径', () => {
  it('加载来料批次列表', async () => {
    const client = createFakeClient((options) => {
      expect(options.method).toBe('GET');
      expect(options.path).toBe('/api/quality/incoming-lots');
      return { status: 200, data: { items: sampleLots, total: sampleLots.length } };
    });
    const service = createQualityJourneyService(client);
    const lots = await service.listIncomingLots();
    expect(lots).toHaveLength(2);
    expect(lots[0]?.lotNo).toBe('LOT-2024-001');
  });

  it('提交检验结果并返回 ack', async () => {
    const client = createFakeClient((options) => {
      expect(options.method).toBe('POST');
      expect(options.path).toBe('/api/inspection/submit-result');
      return { status: 200, data: { ok: true, id: 'INS-1' } };
    });
    const service = createQualityJourneyService(client);
    const ack = await service.submitInspectionResult({ lotId: 'LOT-1', result: 'PASS', inspectedQty: 10 });
    expect(ack.ok).toBe(true);
    expect(ack.id).toBe('INS-1');
  });

  it('准备消费者选择与关闭案例走真 API 路径', async () => {
    const paths: string[] = [];
    const client = createFakeClient((options) => {
      paths.push(options.path);
      return { status: 200, data: { ok: true } };
    });
    const service = createQualityJourneyService(client);
    await service.prepareConsumerSelection({ lotId: 'LOT-1', consumerGroup: 'g1', sampleSize: 5 });
    await service.closeQualityCase({ lotId: 'LOT-1', caseId: 'CASE-1', resolution: '退货' });
    expect(paths).toEqual(['/api/quality/consumer-selection/prepare', '/api/quality-case/close']);
  });

  it('summarizeLots 统计正确', () => {
    const summary = summarizeLots(sampleLots);
    expect(summary).toEqual({ total: 2, pending: 1, closed: 1, failed: 1 });
  });
});

describe('qualityJourney - 参数非法', () => {
  it('lotId 为空抛 INVALID_LOT_ID', () => {
    expect(() => validateSubmitInspectionResult({ lotId: '', result: 'PASS', inspectedQty: 1 })).toThrowError(
      QualityJourneyError,
    );
    try {
      validateSubmitInspectionResult({ lotId: '', result: 'PASS', inspectedQty: 1 });
    } catch (e) {
      expect((e as QualityJourneyError).code).toBe(QualityJourneyErrorCode.INVALID_LOT_ID);
    }
  });

  it('检验结果非法抛 INVALID_RESULT', () => {
    try {
      validateSubmitInspectionResult({
        lotId: 'LOT-1',
        result: 'UNKNOWN' as unknown as 'PASS',
        inspectedQty: 1,
      });
      throw new Error('should not reach');
    } catch (e) {
      expect((e as QualityJourneyError).code).toBe(QualityJourneyErrorCode.INVALID_RESULT);
    }
  });

  it('数量非正整数抛 INVALID_QTY', () => {
    try {
      validatePrepareConsumerSelection({ lotId: 'LOT-1', consumerGroup: 'g', sampleSize: 0 });
      throw new Error('should not reach');
    } catch (e) {
      expect((e as QualityJourneyError).code).toBe(QualityJourneyErrorCode.INVALID_QTY);
    }
  });

  it('关闭案例缺少 caseId / resolution 抛对应错误码', () => {
    try {
      validateCloseQualityCase({ lotId: 'LOT-1', caseId: '', resolution: 'ok' });
      throw new Error('should not reach');
    } catch (e) {
      expect((e as QualityJourneyError).code).toBe(QualityJourneyErrorCode.INVALID_CASE_ID);
    }
    try {
      validateCloseQualityCase({ lotId: 'LOT-1', caseId: 'CASE-1', resolution: '   ' });
      throw new Error('should not reach');
    } catch (e) {
      expect((e as QualityJourneyError).code).toBe(QualityJourneyErrorCode.INVALID_RESOLUTION);
    }
  });

  it('API 非 2xx 抛 API_FAILURE', async () => {
    const client = createFakeClient(() => ({ status: 500, data: {} }));
    const service = createQualityJourneyService(client);
    await expect(service.listIncomingLots()).rejects.toMatchObject({
      code: QualityJourneyErrorCode.API_FAILURE,
    });
  });
});

describe('qualityJourney - 重复提交（幂等）', () => {
  it('相同检验结果重复提交被拦截', async () => {
    const requestSpy = vi.fn(() => ({ status: 200, data: { ok: true } }));
    const client = createFakeClient(requestSpy);
    const service = createQualityJourneyService(client);
    await service.submitInspectionResult({ lotId: 'LOT-1', result: 'PASS', inspectedQty: 10 });
    await expect(
      service.submitInspectionResult({ lotId: 'LOT-1', result: 'PASS', inspectedQty: 10 }),
    ).rejects.toMatchObject({ code: QualityJourneyErrorCode.DUPLICATE_SUBMISSION });
    expect(requestSpy).toHaveBeenCalledTimes(1);
  });

  it('相同消费者选择重复提交被拦截', async () => {
    const client = createFakeClient(() => ({ status: 200, data: { ok: true } }));
    const service = createQualityJourneyService(client);
    await service.prepareConsumerSelection({ lotId: 'LOT-1', consumerGroup: 'g1', sampleSize: 5 });
    await expect(
      service.prepareConsumerSelection({ lotId: 'LOT-1', consumerGroup: 'g1', sampleSize: 5 }),
    ).rejects.toMatchObject({ code: QualityJourneyErrorCode.DUPLICATE_SUBMISSION });
  });

  it('相同关闭案例重复提交被拦截，不同参数可再次提交', async () => {
    const client = createFakeClient(() => ({ status: 200, data: { ok: true } }));
    const service = createQualityJourneyService(client);
    await service.closeQualityCase({ lotId: 'LOT-1', caseId: 'CASE-1', resolution: '退货' });
    await expect(
      service.closeQualityCase({ lotId: 'LOT-1', caseId: 'CASE-1', resolution: '退货' }),
    ).rejects.toMatchObject({ code: QualityJourneyErrorCode.DUPLICATE_SUBMISSION });
    const ack = await service.closeQualityCase({ lotId: 'LOT-1', caseId: 'CASE-1', resolution: '让步接收' });
    expect(ack.ok).toBe(true);
  });

  it('幂等键对字段顺序不敏感', () => {
    const a = buildIdempotencyKey('k', { a: 1, b: 2 });
    const b = buildIdempotencyKey('k', { b: 2, a: 1 });
    expect(a).toBe(b);
  });
});
