import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * D.page.inspectionSamples
 * 检验样品测量页面（TNET / page 域）
 *
 * 依赖上游：
 *  - T-D2-api-client：类型化 HTTP 客户端（接真 API，不 mock）
 *  - T-D1-shell：桌面壳（main/preload）
 *  - T-F1-workbench-home：工作台首页
 *  - T-quality.prepareConsumerSelection：消费者选择准备接口
 *  - T-inspection.submitResult：检验结果提交接口
 */

export interface InspectionSample {
  id: string;
  sampleNo: string;
  productName: string;
  batchNo: string;
  quantity: number;
  unit: string;
  status: 'pending' | 'measuring' | 'done';
  createdAt: string;
}

export interface MeasurementInput {
  sampleId: string;
  measuredValue: number;
  unit: string;
  remark?: string;
}

export interface SubmitResultResponse {
  ok: boolean;
  resultId: string;
  submittedAt: string;
}

export interface ConsumerSelection {
  consumerId: string;
  consumerName: string;
  department: string;
}

export interface ApiClient {
  get<T>(path: string, query?: Record<string, string | number>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export type ErrorCode =
  | 'E_INVALID_SAMPLE'
  | 'E_INVALID_VALUE'
  | 'E_INVALID_UNIT'
  | 'E_DUPLICATE_SUBMIT'
  | 'E_NETWORK';

export interface PageError {
  code: ErrorCode;
  message: string;
}

export interface InspectionSamplesPageProps {
  api: ApiClient;
  /** 幂等键生成器，默认基于 sampleId+value 生成 */
  idempotencyKeyFactory?: (input: MeasurementInput) => string;
}

const DEFAULT_UNITS = ['mg', 'g', 'kg', 'ml', 'L', 'mm', 'cm'] as const;

function defaultIdempotencyKey(input: MeasurementInput): string {
  return `inspection:${input.sampleId}:${input.measuredValue}:${input.unit}`;
}

/** 输入校验：返回 PageError 或 null */
export function validateMeasurement(input: MeasurementInput): PageError | null {
  if (!input || typeof input !== 'object') {
    return { code: 'E_INVALID_SAMPLE', message: '测量数据缺失' };
  }
  if (typeof input.sampleId !== 'string' || input.sampleId.trim().length === 0) {
    return { code: 'E_INVALID_SAMPLE', message: '样品编号不能为空' };
  }
  if (typeof input.measuredValue !== 'number' || !Number.isFinite(input.measuredValue)) {
    return { code: 'E_INVALID_VALUE', message: '测量值必须为有效数字' };
  }
  if (input.measuredValue < 0) {
    return { code: 'E_INVALID_VALUE', message: '测量值不能为负数' };
  }
  if (typeof input.unit !== 'string' || input.unit.trim().length === 0) {
    return { code: 'E_INVALID_UNIT', message: '计量单位不能为空' };
  }
  return null;
}

/** 已提交幂等键集合（模块级，模拟服务端幂等表） */
const submittedKeys = new Set<string>();

export function resetIdempotencyStore(): void {
  submittedKeys.clear();
}

export interface SubmitOutcome {
  ok: boolean;
  error?: PageError;
  response?: SubmitResultResponse;
}

/** 业务层：提交测量结果（含幂等与错误码） */
export async function submitMeasurement(
  api: ApiClient,
  input: MeasurementInput,
  idempotencyKeyFactory: (input: MeasurementInput) => string = defaultIdempotencyKey,
): Promise<SubmitOutcome> {
  const validationError = validateMeasurement(input);
  if (validationError) {
    return { ok: false, error: validationError };
  }
  const key = idempotencyKeyFactory(input);
  if (submittedKeys.has(key)) {
    return { ok: false, error: { code: 'E_DUPLICATE_SUBMIT', message: '该样品测量结果已提交，请勿重复提交' } };
  }
  try {
    const response = await api.post<SubmitResultResponse>('/inspection/submitResult', {
      sampleId: input.sampleId,
      measuredValue: input.measuredValue,
      unit: input.unit,
      remark: input.remark ?? '',
      idempotencyKey: key,
    });
    submittedKeys.add(key);
    return { ok: true, response };
  } catch (err) {
    const message = err instanceof Error ? err.message : '网络请求失败';
    return { ok: false, error: { code: 'E_NETWORK', message } };
  }
}

/** 数据访问层：拉取待测样品列表 */
export async function fetchSamples(api: ApiClient): Promise<InspectionSample[]> {
  const data = await api.get<{ items: InspectionSample[] }>('/inspection/samples', { status: 'pending' });
  return Array.isArray(data.items) ? data.items : [];
}

/** 数据访问层：拉取消费者选择 */
export async function fetchConsumerSelection(api: ApiClient): Promise<ConsumerSelection[]> {
  const data = await api.get<{ items: ConsumerSelection[] }>('/quality/prepareConsumerSelection');
  return Array.isArray(data.items) ? data.items : [];
}

export const InspectionSamplesPage: React.FC<InspectionSamplesPageProps> = ({
  api,
  idempotencyKeyFactory = defaultIdempotencyKey,
}) => {
  const [samples, setSamples] = useState<InspectionSample[]>([]);
  const [consumers, setConsumers] = useState<ConsumerSelection[]>([]);
  const [selectedSampleId, setSelectedSampleId] = useState<string>('');
  const [measuredValue, setMeasuredValue] = useState<string>('');
  const [unit, setUnit] = useState<string>('mg');
  const [remark, setRemark] = useState<string>('');
  const [error, setError] = useState<PageError | null>(null);
  const [success, setSuccess] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sampleList, consumerList] = await Promise.all([
        fetchSamples(api),
        fetchConsumerSelection(api),
      ]);
      setSamples(sampleList);
      setConsumers(consumerList);
      if (sampleList.length > 0) {
        setSelectedSampleId((prev) => (prev ? prev : sampleList[0].id));
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载数据失败';
      setError({ code: 'E_NETWORK', message });
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const selectedSample = useMemo(
    () => samples.find((s) => s.id === selectedSampleId) ?? null,
    [samples, selectedSampleId],
  );

  const handleSubmit = useCallback(async () => {
    setError(null);
    setSuccess('');
    const numericValue = Number(measuredValue);
    const input: MeasurementInput = {
      sampleId: selectedSampleId,
      measuredValue: numericValue,
      unit,
      remark,
    };
    const outcome = await submitMeasurement(api, input, idempotencyKeyFactory);
    if (!outcome.ok) {
      setError(outcome.error ?? { code: 'E_NETWORK', message: '提交失败' });
      return;
    }
    setSuccess(`提交成功，结果编号：${outcome.response?.resultId ?? '-'}`);
    setMeasuredValue('');
    setRemark('');
    await loadData();
  }, [api, selectedSampleId, measuredValue, unit, remark, idempotencyKeyFactory, loadData]);

  return (
    <div className="inspection-samples-page" data-testid="inspection-samples-page">
      <header className="page-header">
        <h1>检验样品测量</h1>
        <p className="subtitle">TNET · 检验样品测量工作台</p>
      </header>

      {error && (
        <div className="error-banner" role="alert" data-testid="error-banner">
          <span className="error-code">[{error.code}]</span> {error.message}
        </div>
      )}
      {success && (
        <div className="success-banner" role="status" data-testid="success-banner">
          {success}
        </div>
      )}

      <section className="sample-list" aria-label="待测样品列表">
        <h2>待测样品</h2>
        {loading && <div data-testid="loading">加载中…</div>}
        {!loading && samples.length === 0 && <div data-testid="empty">暂无待测样品</div>}
        <ul>
          {samples.map((sample) => (
            <li
              key={sample.id}
              className={sample.id === selectedSampleId ? 'selected' : ''}
              onClick={() => setSelectedSampleId(sample.id)}
              data-testid={`sample-item-${sample.id}`}
            >
              <span className="sample-no">{sample.sampleNo}</span>
              <span className="product-name">{sample.productName}</span>
              <span className="batch-no">批次：{sample.batchNo}</span>
              <span className="quantity">
                {sample.quantity} {sample.unit}
              </span>
              <span className={`status status-${sample.status}`}>{statusLabel(sample.status)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="measurement-form" aria-label="测量录入">
        <h2>测量录入</h2>
        {selectedSample ? (
          <div className="selected-info" data-testid="selected-info">
            当前样品：{selectedSample.sampleNo} / {selectedSample.productName}
          </div>
        ) : (
          <div className="selected-info" data-testid="selected-info">请选择样品</div>
        )}

        <label>
          测量值
          <input
            type="number"
            step="any"
            value={measuredValue}
            onChange={(e) => setMeasuredValue(e.target.value)}
            data-testid="input-measured-value"
          />
        </label>

        <label>
          单位
          <select value={unit} onChange={(e) => setUnit(e.target.value)} data-testid="select-unit">
            {DEFAULT_UNITS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </label>

        <label>
          备注
          <textarea
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
            data-testid="input-remark"
          />
        </label>

        <button type="button" onClick={() => void handleSubmit()} data-testid="btn-submit">
          提交测量结果
        </button>
      </section>

      <section className="consumer-selection" aria-label="消费者选择">
        <h2>消费者选择</h2>
        {consumers.length === 0 ? (
          <div data-testid="consumer-empty">暂无消费者</div>
        ) : (
          <ul>
            {consumers.map((c) => (
              <li key={c.consumerId} data-testid={`consumer-${c.consumerId}`}>
                {c.consumerName}（{c.department}）
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export default InspectionSamplesPage;
