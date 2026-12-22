import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * M.page.mobileRepairDraft —— 填写维修记录（移动端页面）
 *
 * 分层说明（单文件内实现）：
 *  - handler: 入参校验 + 编排（validateDraft / submitDraft）
 *  - service: 业务规则（buildPayload / 幂等键生成）
 *  - repo:    数据访问（通过类型化 HTTP 客户端接真 API）
 */

/* ------------------------------------------------------------------ */
/* 类型定义                                                            */
/* ------------------------------------------------------------------ */

export interface RepairDraftInput {
  /** 设备编号 */
  deviceNo: string;
  /** 故障描述 */
  faultDesc: string;
  /** 维修措施 */
  repairAction: string;
  /** 维修人 */
  repairer: string;
  /** 维修时间（ISO 字符串） */
  repairTime: string;
}

export interface RepairDraftRecord extends RepairDraftInput {
  id: string;
  /** 幂等键，用于重复提交去重 */
  requestId: string;
  status: 'draft' | 'submitted';
  createdAt: string;
}

export type ApiErrorCode =
  | 'INVALID_PARAM'
  | 'DUPLICATE_SUBMIT'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export interface ApiError {
  code: ApiErrorCode;
  message: string;
}

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ApiError };

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现） */
export interface HttpClient {
  post<TReq, TRes>(path: string, body: TReq): Promise<TRes>;
  get<TRes>(path: string): Promise<TRes>;
}

/* ------------------------------------------------------------------ */
/* handler: 入参校验                                                   */
/* ------------------------------------------------------------------ */

export const REPAIR_DRAFT_ENDPOINT = '/api/tnet/page/mobileRepairDraft';

export function validateDraft(input: Partial<RepairDraftInput>): ApiResult<RepairDraftInput> {
  const deviceNo = (input.deviceNo ?? '').trim();
  const faultDesc = (input.faultDesc ?? '').trim();
  const repairAction = (input.repairAction ?? '').trim();
  const repairer = (input.repairer ?? '').trim();
  const repairTime = (input.repairTime ?? '').trim();

  if (deviceNo.length === 0) {
    return { ok: false, error: { code: 'INVALID_PARAM', message: '设备编号不能为空' } };
  }
  if (deviceNo.length > 64) {
    return { ok: false, error: { code: 'INVALID_PARAM', message: '设备编号长度不能超过 64' } };
  }
  if (faultDesc.length === 0) {
    return { ok: false, error: { code: 'INVALID_PARAM', message: '故障描述不能为空' } };
  }
  if (faultDesc.length > 500) {
    return { ok: false, error: { code: 'INVALID_PARAM', message: '故障描述长度不能超过 500' } };
  }
  if (repairAction.length === 0) {
    return { ok: false, error: { code: 'INVALID_PARAM', message: '维修措施不能为空' } };
  }
  if (repairer.length === 0) {
    return { ok: false, error: { code: 'INVALID_PARAM', message: '维修人不能为空' } };
  }
  if (Number.isNaN(Date.parse(repairTime))) {
    return { ok: false, error: { code: 'INVALID_PARAM', message: '维修时间格式非法' } };
  }

  return {
    ok: true,
    data: { deviceNo, faultDesc, repairAction, repairer, repairTime },
  };
}

/* ------------------------------------------------------------------ */
/* service: 业务规则                                                   */
/* ------------------------------------------------------------------ */

export function buildRequestId(input: RepairDraftInput): string {
  // 稳定幂等键：同一份内容重复提交得到同一个 key
  return [input.deviceNo, input.repairer, input.repairTime, input.faultDesc].join('|');
}

export function buildPayload(input: RepairDraftInput): RepairDraftInput & { requestId: string } {
  return { ...input, requestId: buildRequestId(input) };
}

/* ------------------------------------------------------------------ */
/* repo: 数据访问（真 API）                                            */
/* ------------------------------------------------------------------ */

export async function submitRepairDraft(
  client: HttpClient,
  input: Partial<RepairDraftInput>,
): Promise<ApiResult<RepairDraftRecord>> {
  const validated = validateDraft(input);
  if (!validated.ok) {
    return validated;
  }

  const payload = buildPayload(validated.data);

  try {
    const res = await client.post<
      RepairDraftInput & { requestId: string },
      { code: string; message?: string; data?: RepairDraftRecord }
    >(REPAIR_DRAFT_ENDPOINT, payload);

    if (res.code === 'DUPLICATE_SUBMIT') {
      return { ok: false, error: { code: 'DUPLICATE_SUBMIT', message: res.message ?? '重复提交' } };
    }
    if (res.code !== 'OK' || !res.data) {
      return {
        ok: false,
        error: { code: 'SERVER_ERROR', message: res.message ?? '服务端返回异常' },
      };
    }
    return { ok: true, data: res.data };
  } catch (err) {
    const message = err instanceof Error ? err.message : '网络异常';
    return { ok: false, error: { code: 'NETWORK_ERROR', message } };
  }
}

/* ------------------------------------------------------------------ */
/* UI 组件                                                             */
/* ------------------------------------------------------------------ */

export interface MobileRepairDraftProps {
  client: HttpClient;
  /** 初始值（可选） */
  initial?: Partial<RepairDraftInput>;
  /** 提交成功回调 */
  onSubmitted?: (record: RepairDraftRecord) => void;
}

const EMPTY_FORM: RepairDraftInput = {
  deviceNo: '',
  faultDesc: '',
  repairAction: '',
  repairer: '',
  repairTime: '',
};

export function MobileRepairDraft(props: MobileRepairDraftProps): React.ReactElement {
  const { client, initial, onSubmitted } = props;

  const [form, setForm] = useState<RepairDraftInput>(() => ({
    ...EMPTY_FORM,
    ...initial,
    repairTime: initial?.repairTime ?? new Date().toISOString(),
  }));
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [success, setSuccess] = useState<RepairDraftRecord | null>(null);

  const requestId = useMemo(() => {
    const v = validateDraft(form);
    return v.ok ? buildRequestId(v.data) : '';
  }, [form]);

  const update = useCallback(<K extends keyof RepairDraftInput>(key: K, value: RepairDraftInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError(null);
    setSuccess(null);
  }, []);

  const handleSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (submitting) {
        return;
      }
      setSubmitting(true);
      setError(null);
      setSuccess(null);
      const result = await submitRepairDraft(client, form);
      setSubmitting(false);
      if (result.ok) {
        setSuccess(result.data);
        onSubmitted?.(result.data);
      } else {
        setError(result.error);
      }
    },
    [client, form, onSubmitted, submitting],
  );

  useEffect(() => {
    // 页面探活标记
    if (typeof document !== 'undefined') {
      document.body.setAttribute('data-page', 'm.mobileRepairDraft');
    }
  }, []);

  return (
    <div className="m-page m-mobile-repair-draft" data-testid="mobile-repair-draft">
      <header className="m-page__header">
        <h1>填写维修记录</h1>
      </header>

      <form className="m-form" onSubmit={handleSubmit} noValidate>
        <label className="m-field">
          <span>设备编号</span>
          <input
            name="deviceNo"
            value={form.deviceNo}
            onChange={(e) => update('deviceNo', e.target.value)}
            placeholder="请输入设备编号"
          />
        </label>

        <label className="m-field">
          <span>故障描述</span>
          <textarea
            name="faultDesc"
            value={form.faultDesc}
            onChange={(e) => update('faultDesc', e.target.value)}
            placeholder="请描述故障现象"
            rows={3}
          />
        </label>

        <label className="m-field">
          <span>维修措施</span>
          <textarea
            name="repairAction"
            value={form.repairAction}
            onChange={(e) => update('repairAction', e.target.value)}
            placeholder="请填写维修措施"
            rows={3}
          />
        </label>

        <label className="m-field">
          <span>维修人</span>
          <input
            name="repairer"
            value={form.repairer}
            onChange={(e) => update('repairer', e.target.value)}
            placeholder="请输入维修人"
          />
        </label>

        <label className="m-field">
          <span>维修时间</span>
          <input
            name="repairTime"
            type="datetime-local"
            value={toLocalInput(form.repairTime)}
            onChange={(e) => update('repairTime', fromLocalInput(e.target.value))}
          />
        </label>

        {error ? (
          <div className="m-alert m-alert--error" role="alert" data-testid="error">
            [{error.code}] {error.message}
          </div>
        ) : null}

        {success ? (
          <div className="m-alert m-alert--success" role="status" data-testid="success">
            已提交，记录号：{success.id}
          </div>
        ) : null}

        <button type="submit" className="m-btn m-btn--primary" disabled={submitting}>
          {submitting ? '提交中…' : '提交维修记录'}
        </button>

        <div className="m-hint" data-testid="request-id">
          受理编号：{requestId || '待生成'}
        </div>
      </form>
    </div>
  );
}

function toLocalInput(iso: string): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) {
    return '';
  }
  const d = new Date(t);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalInput(value: string): string {
  const t = Date.parse(value);
  return Number.isNaN(t) ? value : new Date(t).toISOString();
}

export default MobileRepairDraft;
