import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-workReport —— 填写本次报工 页面
 *
 * 依赖约定：
 *  - T-D2-api-client：类型化 HTTP 客户端接真 API（通过注入的 apiClient 使用，不 mock）
 *  - T-D1-shell：desktop shell 提供 window.tnetApi（可选，用于默认客户端）
 *  - T-F1-workbench-home：workbench-home 框架（页面以独立组件形式挂载）
 */

export interface WorkReportApiClient {
  get<T>(path: string, query?: Record<string, string | number | boolean | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export interface WorkOrderOption {
  id: string;
  code: string;
  name: string;
}

export interface WorkReportRecord {
  id: string;
  workOrderId: string;
  workOrderCode: string;
  quantity: number;
  hours: number;
  remark: string;
  reportedAt: string;
}

export interface WorkReportFormValues {
  workOrderId: string;
  quantity: string;
  hours: string;
  remark: string;
}

export type WorkReportErrorCode =
  | 'E_VALIDATION'
  | 'E_DUPLICATE'
  | 'E_NETWORK'
  | 'E_SERVER';

export interface WorkReportError {
  code: WorkReportErrorCode;
  message: string;
}

export interface WorkReportPageProps {
  /** 类型化 HTTP 客户端（接真 API）。未提供时尝试从 window.tnetApi 获取。 */
  apiClient?: WorkReportApiClient;
  /** 报工提交成功回调 */
  onSubmitted?: (record: WorkReportRecord) => void;
}

export const WORK_ORDER_LIST_PATH = '/api/tnet/work-orders';
export const WORK_REPORT_SUBMIT_PATH = '/api/tnet/work-reports';

export const EMPTY_FORM: WorkReportFormValues = {
  workOrderId: '',
  quantity: '',
  hours: '',
  remark: '',
};

interface TnetWindowApi {
  get<T>(path: string, query?: Record<string, string | number | boolean | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

// 这里不再 declare global：warehouseMobileReceiving.tsx 已把 window.tnetApi 声明为
// TnetBridge，全局声明必须完全一致，两处不同会报 TS2717。改为按本页形态局部断言。
function readTnetApi(): TnetWindowApi | undefined {
  return (globalThis as unknown as { tnetApi?: TnetWindowApi }).tnetApi;
}

function resolveDefaultClient(): WorkReportApiClient | undefined {
  const bridge = readTnetApi();
  if (bridge) {
    return bridge;
  }
  return undefined;
}

/** 入参校验：返回错误信息，合法返回 null */
export function validateForm(values: WorkReportFormValues): WorkReportError | null {
  if (!values.workOrderId || values.workOrderId.trim() === '') {
    return { code: 'E_VALIDATION', message: '请选择工单' };
  }
  const quantity = Number(values.quantity);
  if (!Number.isFinite(quantity) || quantity <= 0 || !Number.isInteger(quantity)) {
    return { code: 'E_VALIDATION', message: '报工数量必须为正整数' };
  }
  const hours = Number(values.hours);
  if (!Number.isFinite(hours) || hours <= 0) {
    return { code: 'E_VALIDATION', message: '工时必须为大于 0 的数字' };
  }
  if (values.remark.length > 200) {
    return { code: 'E_VALIDATION', message: '备注不能超过 200 字' };
  }
  return null;
}

/** 幂等键：同一工单 + 数量 + 工时 + 备注 视为同一次提交 */
export function buildIdempotencyKey(values: WorkReportFormValues): string {
  return [values.workOrderId.trim(), values.quantity.trim(), values.hours.trim(), values.remark.trim()].join('|');
}

export function WorkReportPage(props: WorkReportPageProps): React.ReactElement {
  const client = props.apiClient ?? resolveDefaultClient();
  const [workOrders, setWorkOrders] = useState<WorkOrderOption[]>([]);
  const [form, setForm] = useState<WorkReportFormValues>(EMPTY_FORM);
  const [error, setError] = useState<WorkReportError | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [lastRecord, setLastRecord] = useState<WorkReportRecord | null>(null);
  const [loadingOrders, setLoadingOrders] = useState<boolean>(false);
  const [submittedKeys, setSubmittedKeys] = useState<Record<string, true>>({});

  useEffect(() => {
    let cancelled = false;
    if (!client) {
      setError({ code: 'E_NETWORK', message: 'API 客户端未初始化' });
      return;
    }
    setLoadingOrders(true);
    client
      .get<WorkOrderOption[]>(WORK_ORDER_LIST_PATH)
      .then((list) => {
        if (!cancelled) {
          setWorkOrders(Array.isArray(list) ? list : []);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError({ code: 'E_NETWORK', message: `工单加载失败：${String(err)}` });
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingOrders(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [client]);

  const updateField = useCallback(<K extends keyof WorkReportFormValues>(key: K, value: WorkReportFormValues[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (submitting) {
        return;
      }
      const validationError = validateForm(form);
      if (validationError) {
        setError(validationError);
        return;
      }
      if (!client) {
        setError({ code: 'E_NETWORK', message: 'API 客户端未初始化' });
        return;
      }
      const key = buildIdempotencyKey(form);
      if (submittedKeys[key]) {
        setError({ code: 'E_DUPLICATE', message: '该报工已提交，请勿重复提交' });
        return;
      }
      setSubmitting(true);
      setError(null);
      try {
        const record = await client.post<WorkReportRecord>(WORK_REPORT_SUBMIT_PATH, {
          workOrderId: form.workOrderId.trim(),
          quantity: Number(form.quantity),
          hours: Number(form.hours),
          remark: form.remark.trim(),
          idempotencyKey: key,
        });
        setSubmittedKeys((prev) => ({ ...prev, [key]: true }));
        setLastRecord(record);
        setForm(EMPTY_FORM);
        props.onSubmitted?.(record);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        if (message.includes('DUPLICATE') || message.includes('409')) {
          setError({ code: 'E_DUPLICATE', message: '服务端判定重复报工' });
        } else {
          setError({ code: 'E_SERVER', message: `提交失败：${message}` });
        }
      } finally {
        setSubmitting(false);
      }
    },
    [client, form, props, submittedKeys, submitting],
  );

  const selectedOrder = useMemo(
    () => workOrders.find((o) => o.id === form.workOrderId) ?? null,
    [form.workOrderId, workOrders],
  );

  return (
    <div className="tnet-page tnet-work-report" data-testid="work-report-page">
      <header className="tnet-page__header">
        <h1>填写本次报工</h1>
        <p className="tnet-page__subtitle">选择工单，填写数量与工时后提交。</p>
      </header>

      {error ? (
        <div className="tnet-alert tnet-alert--error" role="alert" data-testid="work-report-error">
          <span className="tnet-alert__code">[{error.code}]</span> {error.message}
        </div>
      ) : null}

      <form className="tnet-form" onSubmit={handleSubmit} data-testid="work-report-form">
        <div className="tnet-form__row">
          <label htmlFor="workOrderId">工单</label>
          <select
            id="workOrderId"
            name="workOrderId"
            value={form.workOrderId}
            disabled={loadingOrders || submitting}
            onChange={(e) => updateField('workOrderId', e.target.value)}
          >
            <option value="">{loadingOrders ? '加载中…' : '请选择工单'}</option>
            {workOrders.map((order) => (
              <option key={order.id} value={order.id}>
                {order.code} - {order.name}
              </option>
            ))}
          </select>
        </div>

        <div className="tnet-form__row">
          <label htmlFor="quantity">报工数量</label>
          <input
            id="quantity"
            name="quantity"
            type="number"
            min={1}
            step={1}
            value={form.quantity}
            disabled={submitting}
            onChange={(e) => updateField('quantity', e.target.value)}
          />
        </div>

        <div className="tnet-form__row">
          <label htmlFor="hours">工时（小时）</label>
          <input
            id="hours"
            name="hours"
            type="number"
            min={0.1}
            step={0.1}
            value={form.hours}
            disabled={submitting}
            onChange={(e) => updateField('hours', e.target.value)}
          />
        </div>

        <div className="tnet-form__row">
          <label htmlFor="remark">备注</label>
          <textarea
            id="remark"
            name="remark"
            rows={3}
            maxLength={200}
            value={form.remark}
            disabled={submitting}
            onChange={(e) => updateField('remark', e.target.value)}
          />
        </div>

        <div className="tnet-form__actions">
          <button type="submit" disabled={submitting || loadingOrders} data-testid="work-report-submit">
            {submitting ? '提交中…' : '提交报工'}
          </button>
        </div>
      </form>

      {selectedOrder ? (
        <section className="tnet-summary" data-testid="work-report-summary">
          <h2>本次报工摘要</h2>
          <dl>
            <dt>工单</dt>
            <dd>
              {selectedOrder.code} - {selectedOrder.name}
            </dd>
            <dt>数量</dt>
            <dd>{form.quantity || '-'}</dd>
            <dt>工时</dt>
            <dd>{form.hours || '-'}</dd>
          </dl>
        </section>
      ) : null}

      {lastRecord ? (
        <section className="tnet-result" data-testid="work-report-result">
          <h2>提交成功</h2>
          <p>
            报工单号：{lastRecord.id}，工单：{lastRecord.workOrderCode}，数量：{lastRecord.quantity}，工时：{lastRecord.hours}
          </p>
        </section>
      ) : null}
    </div>
  );
}

export default WorkReportPage;
