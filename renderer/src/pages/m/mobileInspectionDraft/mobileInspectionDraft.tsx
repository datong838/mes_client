import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-M-mobileInspectionDraft
 * 移动端「填写样品测量草稿」页面。
 *
 * 依赖：
 *  - T-D2-api-client：类型化 HTTP 客户端（通过注入的 apiClient 使用，接真 API，不 mock）
 *  - T-M1-shell：移动端 shell（页面作为 shell 的子路由渲染）
 *  - T-F1-workbench-home：工作台首页入口
 *  - T-quality.prepareConsumerSelection：准备消费者选择（草稿初始化数据来源）
 *  - T-inspection.submitResult：提交检验结果
 */

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端契约（来自 T-D2-api-client）
// ---------------------------------------------------------------------------

export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

export interface ApiClient {
  get<T>(path: string, params?: Record<string, string | number | boolean>): Promise<ApiResponse<T>>;
  post<T>(path: string, body?: unknown): Promise<ApiResponse<T>>;
}

// ---------------------------------------------------------------------------
// 上游接口数据契约
// ---------------------------------------------------------------------------

/** T-quality.prepareConsumerSelection 返回的草稿准备数据 */
export interface PrepareConsumerSelectionResult {
  draftId: string;
  inspectionNo: string;
  sampleName: string;
  sampleCode: string;
  consumerName: string;
  consumerPhone: string;
  items: MeasurementItem[];
}

export interface MeasurementItem {
  itemId: string;
  itemName: string;
  unit: string;
  /** 参考标准值，可为空 */
  standardValue: string | null;
}

/** T-inspection.submitResult 提交载荷 */
export interface SubmitInspectionResultPayload {
  draftId: string;
  measurements: Array<{
    itemId: string;
    value: string;
  }>;
}

export interface SubmitInspectionResultResult {
  resultId: string;
  submittedAt: string;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const MobileInspectionDraftErrorCode = {
  INVALID_DRAFT_ID: 'MOBILE_INSPECTION_DRAFT_INVALID_DRAFT_ID',
  INVALID_MEASUREMENT: 'MOBILE_INSPECTION_DRAFT_INVALID_MEASUREMENT',
  DUPLICATE_SUBMIT: 'MOBILE_INSPECTION_DRAFT_DUPLICATE_SUBMIT',
  API_FAILED: 'MOBILE_INSPECTION_DRAFT_API_FAILED',
} as const;

export type MobileInspectionDraftErrorCodeType =
  (typeof MobileInspectionDraftErrorCode)[keyof typeof MobileInspectionDraftErrorCode];

export class MobileInspectionDraftError extends Error {
  public readonly code: MobileInspectionDraftErrorCodeType;

  constructor(code: MobileInspectionDraftErrorCodeType, message: string) {
    super(message);
    this.name = 'MobileInspectionDraftError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验
// ---------------------------------------------------------------------------

export function validateDraftId(draftId: string): void {
  if (typeof draftId !== 'string' || draftId.trim().length === 0) {
    throw new MobileInspectionDraftError(
      MobileInspectionDraftErrorCode.INVALID_DRAFT_ID,
      'draftId 不能为空',
    );
  }
}

export function validateMeasurements(
  items: MeasurementItem[],
  values: Record<string, string>,
): void {
  if (!Array.isArray(items) || items.length === 0) {
    throw new MobileInspectionDraftError(
      MobileInspectionDraftErrorCode.INVALID_MEASUREMENT,
      '测量项不能为空',
    );
  }
  for (const item of items) {
    const raw = values[item.itemId];
    if (typeof raw !== 'string' || raw.trim().length === 0) {
      throw new MobileInspectionDraftError(
        MobileInspectionDraftErrorCode.INVALID_MEASUREMENT,
        `测量项「${item.itemName}」未填写`,
      );
    }
    const num = Number(raw);
    if (!Number.isFinite(num)) {
      throw new MobileInspectionDraftError(
        MobileInspectionDraftErrorCode.INVALID_MEASUREMENT,
        `测量项「${item.itemName}」必须为数字`,
      );
    }
  }
}

// ---------------------------------------------------------------------------
// Service 层：业务编排（接真 API）
// ---------------------------------------------------------------------------

export interface MobileInspectionDraftService {
  loadDraft(draftId: string): Promise<PrepareConsumerSelectionResult>;
  submitDraft(
    draftId: string,
    items: MeasurementItem[],
    values: Record<string, string>,
  ): Promise<SubmitInspectionResultResult>;
}

export function createMobileInspectionDraftService(api: ApiClient): MobileInspectionDraftService {
  return {
    async loadDraft(draftId: string): Promise<PrepareConsumerSelectionResult> {
      validateDraftId(draftId);
      const res = await api.get<PrepareConsumerSelectionResult>(
        '/quality/prepareConsumerSelection',
        { draftId },
      );
      if (res.code !== 0) {
        throw new MobileInspectionDraftError(
          MobileInspectionDraftErrorCode.API_FAILED,
          res.message || '加载草稿失败',
        );
      }
      return res.data;
    },

    async submitDraft(
      draftId: string,
      items: MeasurementItem[],
      values: Record<string, string>,
    ): Promise<SubmitInspectionResultResult> {
      validateDraftId(draftId);
      validateMeasurements(items, values);
      const payload: SubmitInspectionResultPayload = {
        draftId,
        measurements: items.map((item) => ({
          itemId: item.itemId,
          value: values[item.itemId]!.trim(),
        })),
      };
      const res = await api.post<SubmitInspectionResultResult>(
        '/inspection/submitResult',
        payload,
      );
      if (res.code !== 0) {
        throw new MobileInspectionDraftError(
          MobileInspectionDraftErrorCode.API_FAILED,
          res.message || '提交检验结果失败',
        );
      }
      return res.data;
    },
  };
}

// ---------------------------------------------------------------------------
// 幂等守卫：同一 draftId 提交成功后不再重复提交
// ---------------------------------------------------------------------------

export class SubmitIdempotencyGuard {
  private readonly submitted = new Set<string>();

  public isSubmitted(draftId: string): boolean {
    return this.submitted.has(draftId);
  }

  public markSubmitted(draftId: string): void {
    this.submitted.add(draftId);
  }

  public assertNotSubmitted(draftId: string): void {
    if (this.submitted.has(draftId)) {
      throw new MobileInspectionDraftError(
        MobileInspectionDraftErrorCode.DUPLICATE_SUBMIT,
        '该草稿已提交，请勿重复提交',
      );
    }
  }
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface MobileInspectionDraftPageProps {
  apiClient: ApiClient;
  draftId: string;
  /** 提交成功回调（供 shell 路由跳转） */
  onSubmitted?: (result: SubmitInspectionResultResult) => void;
}

export function MobileInspectionDraftPage(
  props: MobileInspectionDraftPageProps,
): React.ReactElement {
  const { apiClient, draftId, onSubmitted } = props;

  const service = useMemo(() => createMobileInspectionDraftService(apiClient), [apiClient]);
  const guard = useMemo(() => new SubmitIdempotencyGuard(), []);

  const [draft, setDraft] = useState<PrepareConsumerSelectionResult | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    service
      .loadDraft(draftId)
      .then((data) => {
        if (cancelled) {
          return;
        }
        setDraft(data);
        const initial: Record<string, string> = {};
        for (const item of data.items) {
          initial[item.itemId] = '';
        }
        setValues(initial);
      })
      .catch((err: unknown) => {
        if (cancelled) {
          return;
        }
        setError(err instanceof Error ? err.message : '加载草稿失败');
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [service, draftId]);

  const handleChange = useCallback((itemId: string, value: string) => {
    setValues((prev) => ({ ...prev, [itemId]: value }));
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!draft) {
      return;
    }
    setError(null);
    setSuccessMessage(null);
    try {
      guard.assertNotSubmitted(draft.draftId);
      setSubmitting(true);
      const result = await service.submitDraft(draft.draftId, draft.items, values);
      guard.markSubmitted(draft.draftId);
      setSuccessMessage(`提交成功，结果编号：${result.resultId}`);
      if (onSubmitted) {
        onSubmitted(result);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '提交失败');
    } finally {
      setSubmitting(false);
    }
  }, [draft, guard, onSubmitted, service, values]);

  if (loading) {
    return (
      <div className="m-inspection-draft m-inspection-draft--loading" data-testid="draft-loading">
        加载中…
      </div>
    );
  }

  if (error && !draft) {
    return (
      <div className="m-inspection-draft m-inspection-draft--error" data-testid="draft-error">
        {error}
      </div>
    );
  }

  if (!draft) {
    return (
      <div className="m-inspection-draft m-inspection-draft--empty" data-testid="draft-empty">
        暂无草稿数据
      </div>
    );
  }

  return (
    <div className="m-inspection-draft" data-testid="mobile-inspection-draft">
      <header className="m-inspection-draft__header">
        <h1 className="m-inspection-draft__title">填写样品测量草稿</h1>
        <div className="m-inspection-draft__meta">
          <span data-testid="draft-inspection-no">检验单号：{draft.inspectionNo}</span>
          <span data-testid="draft-sample">
            样品：{draft.sampleName}（{draft.sampleCode}）
          </span>
          <span data-testid="draft-consumer">
            消费者：{draft.consumerName} / {draft.consumerPhone}
          </span>
        </div>
      </header>

      <section className="m-inspection-draft__items">
        {draft.items.map((item) => (
          <div className="m-inspection-draft__item" key={item.itemId}>
            <label className="m-inspection-draft__label" htmlFor={`item-${item.itemId}`}>
              {item.itemName}
              {item.standardValue !== null ? (
                <span className="m-inspection-draft__standard">
                  （标准：{item.standardValue}{item.unit}）
                </span>
              ) : null}
            </label>
            <div className="m-inspection-draft__input-wrap">
              <input
                id={`item-${item.itemId}`}
                className="m-inspection-draft__input"
                data-testid={`measurement-input-${item.itemId}`}
                type="text"
                inputMode="decimal"
                value={values[item.itemId] ?? ''}
                onChange={(e) => handleChange(item.itemId, e.target.value)}
                placeholder={`请输入测量值（${item.unit}）`}
                disabled={submitting || guard.isSubmitted(draft.draftId)}
              />
              <span className="m-inspection-draft__unit">{item.unit}</span>
            </div>
          </div>
        ))}
      </section>

      {error ? (
        <div className="m-inspection-draft__error" data-testid="draft-submit-error">
          {error}
        </div>
      ) : null}

      {successMessage ? (
        <div className="m-inspection-draft__success" data-testid="draft-submit-success">
          {successMessage}
        </div>
      ) : null}

      <footer className="m-inspection-draft__footer">
        <button
          type="button"
          className="m-inspection-draft__submit"
          data-testid="draft-submit-button"
          onClick={handleSubmit}
          disabled={submitting || guard.isSubmitted(draft.draftId)}
        >
          {submitting ? '提交中…' : '提交测量结果'}
        </button>
      </footer>
    </div>
  );
}

export default MobileInspectionDraftPage;
