import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.equipmentFaultDraft
 * 设备故障草稿页面：录入设备故障草稿、校验、提交（接真 API，不 mock）。
 * 分层：handler(校验+编排) / service(业务) / repo(数据访问) 在本文件内实现。
 */

export interface EquipmentFaultDraftInput {
  equipmentId: string;
  faultCode: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  occurredAt: string;
  reporter: string;
}

export interface EquipmentFaultDraft extends EquipmentFaultDraftInput {
  id: string;
  status: 'draft' | 'submitted';
  createdAt: string;
}

export type ApiErrorCode =
  | 'INVALID_INPUT'
  | 'DUPLICATE_SUBMISSION'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export interface ApiResult<T> {
  ok: boolean;
  code?: ApiErrorCode;
  message?: string;
  data?: T;
}

export interface HttpClient {
  post<T>(path: string, body: unknown): Promise<ApiResult<T>>;
  get<T>(path: string): Promise<ApiResult<T>>;
}

const API_BASE = '/api/tnet/equipment/fault-draft';

/** 默认 HTTP 客户端：走真实 fetch，不 mock。 */
export function createFetchHttpClient(baseUrl: string = ''): HttpClient {
  async function request<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<ApiResult<T>> {
    try {
      const res = await fetch(`${baseUrl}${path}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const text = await res.text();
      let parsed: unknown = undefined;
      if (text) {
        try {
          parsed = JSON.parse(text);
        } catch {
          parsed = undefined;
        }
      }
      if (!res.ok) {
        const payload = (parsed ?? {}) as { code?: ApiErrorCode; message?: string };
        return {
          ok: false,
          code: payload.code ?? (res.status === 409 ? 'DUPLICATE_SUBMISSION' : 'SERVER_ERROR'),
          message: payload.message ?? `HTTP ${res.status}`,
        };
      }
      return { ok: true, data: parsed as T };
    } catch (err) {
      return { ok: false, code: 'NETWORK_ERROR', message: (err as Error).message };
    }
  }
  return {
    post: (path, body) => request('POST', path, body),
    get: (path) => request('GET', path),
  };
}

/** handler 层：入参校验，返回错误码。 */
export function validateInput(input: Partial<EquipmentFaultDraftInput>): ApiResult<EquipmentFaultDraftInput> {
  const errors: string[] = [];
  if (!input.equipmentId || typeof input.equipmentId !== 'string' || input.equipmentId.trim() === '') {
    errors.push('equipmentId 不能为空');
  }
  if (!input.faultCode || typeof input.faultCode !== 'string' || input.faultCode.trim() === '') {
    errors.push('faultCode 不能为空');
  }
  if (!input.description || typeof input.description !== 'string' || input.description.trim().length < 5) {
    errors.push('description 至少 5 个字符');
  }
  const severities = ['low', 'medium', 'high', 'critical'];
  if (!input.severity || !severities.includes(input.severity)) {
    errors.push('severity 非法');
  }
  if (!input.occurredAt || Number.isNaN(Date.parse(input.occurredAt))) {
    errors.push('occurredAt 非法');
  }
  if (!input.reporter || typeof input.reporter !== 'string' || input.reporter.trim() === '') {
    errors.push('reporter 不能为空');
  }
  if (errors.length > 0) {
    return { ok: false, code: 'INVALID_INPUT', message: errors.join('; ') };
  }
  return {
    ok: true,
    data: {
      equipmentId: input.equipmentId!.trim(),
      faultCode: input.faultCode!.trim(),
      description: input.description!.trim(),
      severity: input.severity as EquipmentFaultDraftInput['severity'],
      occurredAt: input.occurredAt!,
      reporter: input.reporter!.trim(),
    },
  };
}

/** repo 层：数据访问。 */
export interface FaultDraftRepo {
  submitDraft(input: EquipmentFaultDraftInput): Promise<ApiResult<EquipmentFaultDraft>>;
  listDrafts(): Promise<ApiResult<EquipmentFaultDraft[]>>;
}

export function createFaultDraftRepo(http: HttpClient): FaultDraftRepo {
  return {
    submitDraft: (input) => http.post<EquipmentFaultDraft>(API_BASE, input),
    listDrafts: () => http.get<EquipmentFaultDraft[]>(API_BASE),
  };
}

/** service 层：业务编排 + 幂等去重。 */
export interface FaultDraftService {
  submit(input: Partial<EquipmentFaultDraftInput>): Promise<ApiResult<EquipmentFaultDraft>>;
  list(): Promise<ApiResult<EquipmentFaultDraft[]>>;
}

export function createFaultDraftService(repo: FaultDraftRepo): FaultDraftService {
  const submittedKeys = new Set<string>();
  const keyOf = (i: EquipmentFaultDraftInput): string =>
    `${i.equipmentId}|${i.faultCode}|${i.occurredAt}`;
  return {
    async submit(input) {
      const validated = validateInput(input);
      if (!validated.ok || !validated.data) {
        return { ok: false, code: validated.code ?? 'INVALID_INPUT', message: validated.message };
      }
      const key = keyOf(validated.data);
      if (submittedKeys.has(key)) {
        return { ok: false, code: 'DUPLICATE_SUBMISSION', message: '该故障草稿已提交' };
      }
      const result = await repo.submitDraft(validated.data);
      if (result.ok) {
        submittedKeys.add(key);
      }
      return result;
    },
    list() {
      return repo.listDrafts();
    },
  };
}

const emptyForm: EquipmentFaultDraftInput = {
  equipmentId: '',
  faultCode: '',
  description: '',
  severity: 'medium',
  occurredAt: new Date().toISOString().slice(0, 16),
  reporter: '',
};

export interface EquipmentFaultDraftPageProps {
  service?: FaultDraftService;
}

export function EquipmentFaultDraftPage({ service }: EquipmentFaultDraftPageProps): JSX.Element {
  const svc = useMemo<FaultDraftService>(() => {
    if (service) return service;
    return createFaultDraftService(createFaultDraftRepo(createFetchHttpClient()));
  }, [service]);

  const [form, setForm] = useState<EquipmentFaultDraftInput>(emptyForm);
  const [drafts, setDrafts] = useState<EquipmentFaultDraft[]>([]);
  const [message, setMessage] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  const refresh = useCallback(async () => {
    const res = await svc.list();
    if (res.ok && res.data) {
      setDrafts(res.data);
    }
  }, [svc]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const onChange = (field: keyof EquipmentFaultDraftInput, value: string): void => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const onSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    setMessage('');
    setError('');
    setLoading(true);
    const res = await svc.submit(form);
    setLoading(false);
    if (res.ok) {
      setMessage('故障草稿提交成功');
      setForm(emptyForm);
      await refresh();
    } else {
      setError(`${res.code ?? 'ERROR'}: ${res.message ?? '提交失败'}`);
    }
  };

  return (
    <div className="equipment-fault-draft-page" data-testid="equipment-fault-draft-page">
      <h1>设备故障草稿</h1>
      <form onSubmit={(e) => void onSubmit(e)} data-testid="fault-draft-form">
        <div>
          <label htmlFor="equipmentId">设备编号</label>
          <input
            id="equipmentId"
            value={form.equipmentId}
            onChange={(e) => onChange('equipmentId', e.target.value)}
            placeholder="EQ-0001"
          />
        </div>
        <div>
          <label htmlFor="faultCode">故障代码</label>
          <input
            id="faultCode"
            value={form.faultCode}
            onChange={(e) => onChange('faultCode', e.target.value)}
            placeholder="F-100"
          />
        </div>
        <div>
          <label htmlFor="description">故障描述</label>
          <textarea
            id="description"
            value={form.description}
            onChange={(e) => onChange('description', e.target.value)}
            placeholder="描述故障现象"
          />
        </div>
        <div>
          <label htmlFor="severity">严重程度</label>
          <select
            id="severity"
            value={form.severity}
            onChange={(e) => onChange('severity', e.target.value)}
          >
            <option value="low">低</option>
            <option value="medium">中</option>
            <option value="high">高</option>
            <option value="critical">严重</option>
          </select>
        </div>
        <div>
          <label htmlFor="occurredAt">发生时间</label>
          <input
            id="occurredAt"
            type="datetime-local"
            value={form.occurredAt}
            onChange={(e) => onChange('occurredAt', e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="reporter">上报人</label>
          <input
            id="reporter"
            value={form.reporter}
            onChange={(e) => onChange('reporter', e.target.value)}
            placeholder="填写真实姓名"
          />
        </div>
        <button type="submit" disabled={loading}>
          {loading ? '提交中…' : '提交草稿'}
        </button>
      </form>
      {message ? <p data-testid="success-message">{message}</p> : null}
      {error ? <p data-testid="error-message">{error}</p> : null}
      <section>
        <h2>已提交草稿</h2>
        <ul data-testid="draft-list">
          {drafts.map((d) => (
            <li key={d.id}>
              {d.equipmentId} / {d.faultCode} / {d.severity} / {d.status}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default EquipmentFaultDraftPage;
