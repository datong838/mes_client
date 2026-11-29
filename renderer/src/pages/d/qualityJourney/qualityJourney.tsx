import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.qualityJourney (module TNET, domain page)
 *
 * 来料质量与处置跟进 页面。
 *
 * 数据来源：真实 API（不 mock）。通过注入的 typed HTTP client 调用：
 *  - GET  /api/quality/incoming-lots            来料批次质量列表
 *  - POST /api/quality/consumer-selection/prepare  准备消费者选择（T-quality.prepareConsumerSelection）
 *  - POST /api/quality-case/close               关闭质量案例（T-qualityCase.close）
 *  - POST /api/inspection/submit-result         提交检验结果（T-inspection.submitResult）
 *
 * 页面结构（对应原型域）：
 *  1) 顶部 KPI 概览（来料批次 / 待处置 / 已关闭）
 *  2) 来料质量列表（批次、供应商、检验结果、处置状态）
 *  3) 处置跟进面板（选择批次 -> 提交检验结果 / 准备消费者选择 / 关闭案例）
 */

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端契约（由 T-D2-api-client 提供实现，此处仅声明所需子集）
// ---------------------------------------------------------------------------

export interface HttpRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
}

export interface HttpResponse<T> {
  status: number;
  data: T;
}

export interface TypedHttpClient {
  request<T>(options: HttpRequestOptions): Promise<HttpResponse<T>>;
}

// ---------------------------------------------------------------------------
// 领域类型
// ---------------------------------------------------------------------------

export type InspectionResult = 'PASS' | 'FAIL' | 'PENDING';
export type DispositionStatus = 'OPEN' | 'IN_PROGRESS' | 'CLOSED';

export interface IncomingLot {
  lotId: string;
  lotNo: string;
  supplierName: string;
  materialName: string;
  receivedQty: number;
  inspectionResult: InspectionResult;
  dispositionStatus: DispositionStatus;
  receivedAt: string;
}

export interface IncomingLotListResponse {
  items: IncomingLot[];
  total: number;
}

export interface SubmitInspectionResultPayload {
  lotId: string;
  result: InspectionResult;
  inspectedQty: number;
  remark?: string;
}

export interface PrepareConsumerSelectionPayload {
  lotId: string;
  consumerGroup: string;
  sampleSize: number;
}

export interface CloseQualityCasePayload {
  lotId: string;
  caseId: string;
  resolution: string;
}

export interface MutationAck {
  ok: boolean;
  id?: string;
  message?: string;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const QualityJourneyErrorCode = {
  INVALID_LOT_ID: 'QUALITY_JOURNEY_INVALID_LOT_ID',
  INVALID_RESULT: 'QUALITY_JOURNEY_INVALID_RESULT',
  INVALID_QTY: 'QUALITY_JOURNEY_INVALID_QTY',
  INVALID_CONSUMER_GROUP: 'QUALITY_JOURNEY_INVALID_CONSUMER_GROUP',
  INVALID_CASE_ID: 'QUALITY_JOURNEY_INVALID_CASE_ID',
  INVALID_RESOLUTION: 'QUALITY_JOURNEY_INVALID_RESOLUTION',
  DUPLICATE_SUBMISSION: 'QUALITY_JOURNEY_DUPLICATE_SUBMISSION',
  API_FAILURE: 'QUALITY_JOURNEY_API_FAILURE',
} as const;

export type QualityJourneyErrorCodeValue =
  (typeof QualityJourneyErrorCode)[keyof typeof QualityJourneyErrorCode];

export class QualityJourneyError extends Error {
  public readonly code: QualityJourneyErrorCodeValue;

  constructor(code: QualityJourneyErrorCodeValue, message: string) {
    super(message);
    this.name = 'QualityJourneyError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

const INSPECTION_RESULTS: readonly InspectionResult[] = ['PASS', 'FAIL', 'PENDING'];

function assertNonEmptyString(value: unknown, code: QualityJourneyErrorCodeValue, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new QualityJourneyError(code, `字段 ${field} 不能为空`);
  }
  return value.trim();
}

function assertPositiveInteger(value: unknown, code: QualityJourneyErrorCodeValue, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    throw new QualityJourneyError(code, `字段 ${field} 必须为正整数`);
  }
  return value;
}

export function validateSubmitInspectionResult(payload: SubmitInspectionResultPayload): SubmitInspectionResultPayload {
  const lotId = assertNonEmptyString(payload?.lotId, QualityJourneyErrorCode.INVALID_LOT_ID, 'lotId');
  if (!INSPECTION_RESULTS.includes(payload?.result)) {
    throw new QualityJourneyError(QualityJourneyErrorCode.INVALID_RESULT, '检验结果非法');
  }
  const inspectedQty = assertPositiveInteger(payload?.inspectedQty, QualityJourneyErrorCode.INVALID_QTY, 'inspectedQty');
  return {
    lotId,
    result: payload.result,
    inspectedQty,
    remark: typeof payload.remark === 'string' ? payload.remark.trim() : undefined,
  };
}

export function validatePrepareConsumerSelection(
  payload: PrepareConsumerSelectionPayload,
): PrepareConsumerSelectionPayload {
  const lotId = assertNonEmptyString(payload?.lotId, QualityJourneyErrorCode.INVALID_LOT_ID, 'lotId');
  const consumerGroup = assertNonEmptyString(
    payload?.consumerGroup,
    QualityJourneyErrorCode.INVALID_CONSUMER_GROUP,
    'consumerGroup',
  );
  const sampleSize = assertPositiveInteger(payload?.sampleSize, QualityJourneyErrorCode.INVALID_QTY, 'sampleSize');
  return { lotId, consumerGroup, sampleSize };
}

export function validateCloseQualityCase(payload: CloseQualityCasePayload): CloseQualityCasePayload {
  const lotId = assertNonEmptyString(payload?.lotId, QualityJourneyErrorCode.INVALID_LOT_ID, 'lotId');
  const caseId = assertNonEmptyString(payload?.caseId, QualityJourneyErrorCode.INVALID_CASE_ID, 'caseId');
  const resolution = assertNonEmptyString(payload?.resolution, QualityJourneyErrorCode.INVALID_RESOLUTION, 'resolution');
  return { lotId, caseId, resolution };
}

// ---------------------------------------------------------------------------
// 幂等键（重复提交防护）
// ---------------------------------------------------------------------------

export function buildIdempotencyKey(prefix: string, payload: Record<string, unknown>): string {
  const stable = JSON.stringify(payload, Object.keys(payload).sort());
  let hash = 0;
  for (let i = 0; i < stable.length; i += 1) {
    hash = (hash * 31 + stable.charCodeAt(i)) | 0;
  }
  return `${prefix}:${(hash >>> 0).toString(16)}`;
}

// ---------------------------------------------------------------------------
// Service 层（业务编排，调用真 API）
// ---------------------------------------------------------------------------

export interface QualityJourneyService {
  listIncomingLots(): Promise<IncomingLot[]>;
  submitInspectionResult(payload: SubmitInspectionResultPayload): Promise<MutationAck>;
  prepareConsumerSelection(payload: PrepareConsumerSelectionPayload): Promise<MutationAck>;
  closeQualityCase(payload: CloseQualityCasePayload): Promise<MutationAck>;
}

export function createQualityJourneyService(client: TypedHttpClient): QualityJourneyService {
  const submittedKeys = new Set<string>();

  const guardDuplicate = (key: string): void => {
    if (submittedKeys.has(key)) {
      throw new QualityJourneyError(QualityJourneyErrorCode.DUPLICATE_SUBMISSION, '重复提交已被拦截');
    }
    submittedKeys.add(key);
  };

  return {
    async listIncomingLots(): Promise<IncomingLot[]> {
      const res = await client.request<IncomingLotListResponse>({
        method: 'GET',
        path: '/api/quality/incoming-lots',
      });
      if (res.status < 200 || res.status >= 300) {
        throw new QualityJourneyError(QualityJourneyErrorCode.API_FAILURE, `加载来料批次失败: HTTP ${res.status}`);
      }
      return Array.isArray(res.data?.items) ? res.data.items : [];
    },

    async submitInspectionResult(payload: SubmitInspectionResultPayload): Promise<MutationAck> {
      const valid = validateSubmitInspectionResult(payload);
      guardDuplicate(buildIdempotencyKey('inspection', { ...valid }));
      const res = await client.request<MutationAck>({
        method: 'POST',
        path: '/api/inspection/submit-result',
        body: valid,
      });
      if (res.status < 200 || res.status >= 300) {
        throw new QualityJourneyError(QualityJourneyErrorCode.API_FAILURE, `提交检验结果失败: HTTP ${res.status}`);
      }
      return res.data;
    },

    async prepareConsumerSelection(payload: PrepareConsumerSelectionPayload): Promise<MutationAck> {
      const valid = validatePrepareConsumerSelection(payload);
      guardDuplicate(buildIdempotencyKey('consumer', { ...valid }));
      const res = await client.request<MutationAck>({
        method: 'POST',
        path: '/api/quality/consumer-selection/prepare',
        body: valid,
      });
      if (res.status < 200 || res.status >= 300) {
        throw new QualityJourneyError(QualityJourneyErrorCode.API_FAILURE, `准备消费者选择失败: HTTP ${res.status}`);
      }
      return res.data;
    },

    async closeQualityCase(payload: CloseQualityCasePayload): Promise<MutationAck> {
      const valid = validateCloseQualityCase(payload);
      guardDuplicate(buildIdempotencyKey('close', { ...valid }));
      const res = await client.request<MutationAck>({
        method: 'POST',
        path: '/api/quality-case/close',
        body: valid,
      });
      if (res.status < 200 || res.status >= 300) {
        throw new QualityJourneyError(QualityJourneyErrorCode.API_FAILURE, `关闭质量案例失败: HTTP ${res.status}`);
      }
      return res.data;
    },
  };
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

export function summarizeLots(lots: readonly IncomingLot[]): {
  total: number;
  pending: number;
  closed: number;
  failed: number;
} {
  let pending = 0;
  let closed = 0;
  let failed = 0;
  for (const lot of lots) {
    if (lot.dispositionStatus !== 'CLOSED') pending += 1;
    if (lot.dispositionStatus === 'CLOSED') closed += 1;
    if (lot.inspectionResult === 'FAIL') failed += 1;
  }
  return { total: lots.length, pending, closed, failed };
}

const RESULT_LABEL: Record<InspectionResult, string> = {
  PASS: '合格',
  FAIL: '不合格',
  PENDING: '待检',
};

const STATUS_LABEL: Record<DispositionStatus, string> = {
  OPEN: '待处置',
  IN_PROGRESS: '处置中',
  CLOSED: '已关闭',
};

// ---------------------------------------------------------------------------
// 页面组件
// ---------------------------------------------------------------------------

export interface QualityJourneyPageProps {
  client: TypedHttpClient;
}

export function QualityJourneyPage({ client }: QualityJourneyPageProps): React.ReactElement {
  const service = useMemo(() => createQualityJourneyService(client), [client]);
  const [lots, setLots] = useState<IncomingLot[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedLotId, setSelectedLotId] = useState<string | null>(null);
  const [inspectedQty, setInspectedQty] = useState<string>('1');
  const [consumerGroup, setConsumerGroup] = useState<string>('default');
  const [sampleSize, setSampleSize] = useState<string>('1');
  const [caseId, setCaseId] = useState<string>('');
  const [resolution, setResolution] = useState<string>('');

  const refresh = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const items = await service.listIncomingLots();
      setLots(items);
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [service]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const summary = useMemo(() => summarizeLots(lots), [lots]);

  const runMutation = useCallback(
    async (action: () => Promise<MutationAck>, successText: string): Promise<void> => {
      setError(null);
      setNotice(null);
      try {
        const ack = await action();
        setNotice(ack?.message ?? successText);
        await refresh();
      } catch (e) {
        if (e instanceof QualityJourneyError) {
          setError(`${e.code}: ${e.message}`);
        } else {
          setError(e instanceof Error ? e.message : '操作失败');
        }
      }
    },
    [refresh],
  );

  const handleSubmitInspection = useCallback((): void => {
    if (!selectedLotId) {
      setError(`${QualityJourneyErrorCode.INVALID_LOT_ID}: 请先选择批次`);
      return;
    }
    const qty = Number(inspectedQty);
    void runMutation(
      () =>
        service.submitInspectionResult({
          lotId: selectedLotId,
          result: 'PASS',
          inspectedQty: qty,
        }),
      '检验结果已提交',
    );
  }, [selectedLotId, inspectedQty, runMutation, service]);

  const handlePrepareConsumer = useCallback((): void => {
    if (!selectedLotId) {
      setError(`${QualityJourneyErrorCode.INVALID_LOT_ID}: 请先选择批次`);
      return;
    }
    void runMutation(
      () =>
        service.prepareConsumerSelection({
          lotId: selectedLotId,
          consumerGroup,
          sampleSize: Number(sampleSize),
        }),
      '消费者选择已准备',
    );
  }, [selectedLotId, consumerGroup, sampleSize, runMutation, service]);

  const handleCloseCase = useCallback((): void => {
    if (!selectedLotId) {
      setError(`${QualityJourneyErrorCode.INVALID_LOT_ID}: 请先选择批次`);
      return;
    }
    void runMutation(
      () =>
        service.closeQualityCase({
          lotId: selectedLotId,
          caseId,
          resolution,
        }),
      '质量案例已关闭',
    );
  }, [selectedLotId, caseId, resolution, runMutation, service]);

  return (
    <div className="quality-journey-page" data-testid="quality-journey-page">
      <header className="quality-journey-header">
        <h1>来料质量与处置跟进</h1>
        <button type="button" onClick={() => void refresh()} disabled={loading}>
          {loading ? '刷新中…' : '刷新'}
        </button>
      </header>

      <section className="quality-journey-kpi" data-testid="quality-journey-kpi">
        <div className="kpi-card">
          <span className="kpi-label">来料批次</span>
          <span className="kpi-value">{summary.total}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">待处置</span>
          <span className="kpi-value">{summary.pending}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">不合格</span>
          <span className="kpi-value">{summary.failed}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">已关闭</span>
          <span className="kpi-value">{summary.closed}</span>
        </div>
      </section>

      {error ? (
        <div className="quality-journey-error" role="alert" data-testid="quality-journey-error">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="quality-journey-notice" role="status" data-testid="quality-journey-notice">
          {notice}
        </div>
      ) : null}

      <section className="quality-journey-list">
        <h2>来料质量列表</h2>
        <table>
          <thead>
            <tr>
              <th>批次号</th>
              <th>供应商</th>
              <th>物料</th>
              <th>来料数量</th>
              <th>检验结果</th>
              <th>处置状态</th>
              <th>来料时间</th>
            </tr>
          </thead>
          <tbody>
            {lots.length === 0 ? (
              <tr>
                <td colSpan={7}>{loading ? '加载中…' : '暂无数据'}</td>
              </tr>
            ) : (
              lots.map((lot) => (
                <tr
                  key={lot.lotId}
                  className={selectedLotId === lot.lotId ? 'selected' : undefined}
                  onClick={() => setSelectedLotId(lot.lotId)}
                >
                  <td>{lot.lotNo}</td>
                  <td>{lot.supplierName}</td>
                  <td>{lot.materialName}</td>
                  <td>{lot.receivedQty}</td>
                  <td>{RESULT_LABEL[lot.inspectionResult]}</td>
                  <td>{STATUS_LABEL[lot.dispositionStatus]}</td>
                  <td>{lot.receivedAt}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      <section className="quality-journey-disposition">
        <h2>处置跟进</h2>
        <p className="selected-lot">当前批次：{selectedLotId ?? '未选择'}</p>

        <fieldset>
          <legend>提交检验结果</legend>
          <label>
            检验数量
            <input
              type="number"
              min={1}
              value={inspectedQty}
              onChange={(e) => setInspectedQty(e.target.value)}
            />
          </label>
          <button type="button" onClick={handleSubmitInspection}>
            提交检验结果
          </button>
        </fieldset>

        <fieldset>
          <legend>准备消费者选择</legend>
          <label>
            消费者组
            <input type="text" value={consumerGroup} onChange={(e) => setConsumerGroup(e.target.value)} />
          </label>
          <label>
            抽样数量
            <input type="number" min={1} value={sampleSize} onChange={(e) => setSampleSize(e.target.value)} />
          </label>
          <button type="button" onClick={handlePrepareConsumer}>
            准备消费者选择
          </button>
        </fieldset>

        <fieldset>
          <legend>关闭质量案例</legend>
          <label>
            案例编号
            <input type="text" value={caseId} onChange={(e) => setCaseId(e.target.value)} />
          </label>
          <label>
            处置结论
            <input type="text" value={resolution} onChange={(e) => setResolution(e.target.value)} />
          </label>
          <button type="button" onClick={handleCloseCase}>
            关闭质量案例
          </button>
        </fieldset>
      </section>
    </div>
  );
}

export default QualityJourneyPage;
