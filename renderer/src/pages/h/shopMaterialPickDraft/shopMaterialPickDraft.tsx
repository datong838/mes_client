import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * H.page.shopMaterialPickDraft —— 现场领料草稿页面
 *
 * 分层说明（单文件内实现）：
 *  - handler: 入参校验 + 编排（validateDraftInput / submitDraft）
 *  - service: 业务规则（buildDraftPayload / mergeDraftLine）
 *  - repo:    数据访问（httpRepo，接真 API，不 mock）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface MaterialPickLine {
  /** 物料编码 */
  materialCode: string;
  /** 物料名称 */
  materialName: string;
  /** 领料数量（> 0） */
  quantity: number;
  /** 单位 */
  unit: string;
  /** 备注 */
  remark?: string;
}

export interface MaterialPickDraft {
  /** 草稿唯一键（幂等键） */
  draftId: string;
  /** 工单号 */
  workOrderNo: string;
  /** 领料人 */
  picker: string;
  /** 领料明细 */
  lines: MaterialPickLine[];
  /** 状态 */
  status: 'DRAFT' | 'SUBMITTED';
  /** 更新时间（ISO） */
  updatedAt: string;
}

export interface ApiError {
  code: string;
  message: string;
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ErrorCodes = {
  INVALID_WORK_ORDER: 'E_INVALID_WORK_ORDER',
  INVALID_PICKER: 'E_INVALID_PICKER',
  EMPTY_LINES: 'E_EMPTY_LINES',
  INVALID_LINE: 'E_INVALID_LINE',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  NETWORK: 'E_NETWORK',
  SERVER: 'E_SERVER',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

// ---------------------------------------------------------------------------
// repo 层：类型化 HTTP 客户端（接真 API）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(url: string): Promise<T>;
  post<T>(url: string, body: unknown): Promise<T>;
}

/** 默认使用全局 fetch 构造的客户端；测试可注入。 */
export function createFetchClient(baseUrl: string): HttpClient {
  const join = (url: string): string =>
    url.startsWith('http') ? url : `${baseUrl.replace(/\/$/, '')}/${url.replace(/^\//, '')}`;

  return {
    async get<T>(url: string): Promise<T> {
      const res = await fetch(join(url), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return (await res.json()) as T;
    },
    async post<T>(url: string, body: unknown): Promise<T> {
      const res = await fetch(join(url), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return (await res.json()) as T;
    },
  };
}

export interface DraftRepo {
  fetchDraft(draftId: string): Promise<MaterialPickDraft>;
  saveDraft(draft: MaterialPickDraft): Promise<MaterialPickDraft>;
  submitDraft(draft: MaterialPickDraft): Promise<MaterialPickDraft>;
}

export function createDraftRepo(client: HttpClient): DraftRepo {
  return {
    fetchDraft(draftId: string): Promise<MaterialPickDraft> {
      return client.get<MaterialPickDraft>(`/api/tnet/shop-material-pick-drafts/${encodeURIComponent(draftId)}`);
    },
    saveDraft(draft: MaterialPickDraft): Promise<MaterialPickDraft> {
      return client.post<MaterialPickDraft>('/api/tnet/shop-material-pick-drafts', draft);
    },
    submitDraft(draft: MaterialPickDraft): Promise<MaterialPickDraft> {
      return client.post<MaterialPickDraft>('/api/tnet/shop-material-pick-drafts/submit', draft);
    },
  };
}

// ---------------------------------------------------------------------------
// service 层：业务规则
// ---------------------------------------------------------------------------

export interface DraftInput {
  draftId: string;
  workOrderNo: string;
  picker: string;
  lines: MaterialPickLine[];
}

export function validateDraftInput(input: DraftInput): ApiError | null {
  if (!input.draftId || input.draftId.trim().length === 0) {
    return { code: ErrorCodes.INVALID_WORK_ORDER, message: 'draftId 不能为空' };
  }
  if (!input.workOrderNo || input.workOrderNo.trim().length === 0) {
    return { code: ErrorCodes.INVALID_WORK_ORDER, message: '工单号不能为空' };
  }
  if (!input.picker || input.picker.trim().length === 0) {
    return { code: ErrorCodes.INVALID_PICKER, message: '领料人不能为空' };
  }
  if (!Array.isArray(input.lines) || input.lines.length === 0) {
    return { code: ErrorCodes.EMPTY_LINES, message: '领料明细不能为空' };
  }
  for (const line of input.lines) {
    if (!line.materialCode || line.materialCode.trim().length === 0) {
      return { code: ErrorCodes.INVALID_LINE, message: '物料编码不能为空' };
    }
    if (!Number.isFinite(line.quantity) || line.quantity <= 0) {
      return { code: ErrorCodes.INVALID_LINE, message: `物料 ${line.materialCode} 数量必须大于 0` };
    }
  }
  return null;
}

export function buildDraftPayload(input: DraftInput, now: string = new Date().toISOString()): MaterialPickDraft {
  return {
    draftId: input.draftId.trim(),
    workOrderNo: input.workOrderNo.trim(),
    picker: input.picker.trim(),
    lines: input.lines.map((l) => ({
      materialCode: l.materialCode.trim(),
      materialName: l.materialName,
      quantity: l.quantity,
      unit: l.unit,
      ...(l.remark ? { remark: l.remark } : {}),
    })),
    status: 'DRAFT',
    updatedAt: now,
  };
}

/** 合并明细：同物料编码累加数量（幂等合并）。 */
export function mergeDraftLine(lines: MaterialPickLine[], next: MaterialPickLine): MaterialPickLine[] {
  const idx = lines.findIndex((l) => l.materialCode === next.materialCode);
  if (idx < 0) {
    return [...lines, next];
  }
  const merged = [...lines];
  const cur = merged[idx]!;
  merged[idx] = { ...cur, quantity: cur.quantity + next.quantity };
  return merged;
}

// ---------------------------------------------------------------------------
// handler 层：编排 + 幂等
// ---------------------------------------------------------------------------

export interface SubmitState {
  submitted: boolean;
  draft: MaterialPickDraft | null;
}

export async function submitDraft(
  repo: DraftRepo,
  input: DraftInput,
  state: SubmitState,
): Promise<ApiResult<MaterialPickDraft>> {
  const invalid = validateDraftInput(input);
  if (invalid) {
    return { ok: false, error: invalid };
  }
  if (state.submitted && state.draft && state.draft.draftId === input.draftId) {
    return { ok: false, error: { code: ErrorCodes.DUPLICATE_SUBMIT, message: '该草稿已提交，请勿重复提交' } };
  }
  const payload = buildDraftPayload(input);
  try {
    const saved = await repo.submitDraft(payload);
    state.submitted = true;
    state.draft = saved;
    return { ok: true, data: saved };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: { code: ErrorCodes.NETWORK, message } };
  }
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface ShopMaterialPickDraftPageProps {
  /** 注入的 repo（默认由 fetch 客户端构造） */
  repo?: DraftRepo;
  /** 初始草稿 id */
  initialDraftId?: string;
  /** API base url */
  baseUrl?: string;
}

const DEFAULT_BASE_URL = '/api';

export function ShopMaterialPickDraftPage(props: ShopMaterialPickDraftPageProps): React.ReactElement {
  const repo = useMemo<DraftRepo>(() => {
    if (props.repo) return props.repo;
    return createDraftRepo(createFetchClient(props.baseUrl ?? DEFAULT_BASE_URL));
  }, [props.repo, props.baseUrl]);

  const [draftId] = useState<string>(props.initialDraftId ?? `draft-${Date.now()}`);
  const [workOrderNo, setWorkOrderNo] = useState<string>('');
  const [picker, setPicker] = useState<string>('');
  const [lines, setLines] = useState<MaterialPickLine[]>([]);
  const [materialCode, setMaterialCode] = useState<string>('');
  const [materialName, setMaterialName] = useState<string>('');
  const [quantity, setQuantity] = useState<string>('1');
  const [unit, setUnit] = useState<string>('PCS');
  const [message, setMessage] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const submitStateRef = React.useRef<SubmitState>({ submitted: false, draft: null });

  useEffect(() => {
    let cancelled = false;
    repo
      .fetchDraft(draftId)
      .then((draft) => {
        if (cancelled) return;
        setWorkOrderNo(draft.workOrderNo);
        setPicker(draft.picker);
        setLines(draft.lines);
      })
      .catch(() => {
        // 草稿不存在时忽略，保持空白新建态
      });
    return () => {
      cancelled = true;
    };
  }, [repo, draftId]);

  const handleAddLine = useCallback((): void => {
    setError('');
    const qty = Number(quantity);
    if (!materialCode.trim()) {
      setError('物料编码不能为空');
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      setError('数量必须大于 0');
      return;
    }
    const next: MaterialPickLine = {
      materialCode: materialCode.trim(),
      materialName: materialName.trim() || materialCode.trim(),
      quantity: qty,
      unit: unit.trim() || 'PCS',
    };
    setLines((prev) => mergeDraftLine(prev, next));
    setMaterialCode('');
    setMaterialName('');
    setQuantity('1');
  }, [materialCode, materialName, quantity, unit]);

  const handleSubmit = useCallback(async (): Promise<void> => {
    setError('');
    setMessage('');
    setSubmitting(true);
    const result = await submitDraft(
      repo,
      { draftId, workOrderNo, picker, lines },
      submitStateRef.current,
    );
    setSubmitting(false);
    if (result.ok) {
      setMessage(`草稿已提交：${result.data.draftId}`);
    } else {
      setError(`${result.error.code}: ${result.error.message}`);
    }
  }, [repo, draftId, workOrderNo, picker, lines]);

  return (
    <div className="page-shop-material-pick-draft" data-testid="shop-material-pick-draft-page">
      <header className="page-header">
        <h1>现场领料草稿</h1>
        <span className="draft-id">草稿号：{draftId}</span>
      </header>

      <section className="draft-form">
        <label>
          工单号
          <input
            data-testid="input-work-order"
            value={workOrderNo}
            onChange={(e) => setWorkOrderNo(e.target.value)}
            placeholder="请输入工单号"
          />
        </label>
        <label>
          领料人
          <input
            data-testid="input-picker"
            value={picker}
            onChange={(e) => setPicker(e.target.value)}
            placeholder="请输入领料人"
          />
        </label>
      </section>

      <section className="line-editor">
        <label>
          物料编码
          <input
            data-testid="input-material-code"
            value={materialCode}
            onChange={(e) => setMaterialCode(e.target.value)}
          />
        </label>
        <label>
          物料名称
          <input
            data-testid="input-material-name"
            value={materialName}
            onChange={(e) => setMaterialName(e.target.value)}
          />
        </label>
        <label>
          数量
          <input
            data-testid="input-quantity"
            type="number"
            min="0"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
        </label>
        <label>
          单位
          <input data-testid="input-unit" value={unit} onChange={(e) => setUnit(e.target.value)} />
        </label>
        <button type="button" data-testid="btn-add-line" onClick={handleAddLine}>
          添加明细
        </button>
      </section>

      <table className="line-table" data-testid="line-table">
        <thead>
          <tr>
            <th>物料编码</th>
            <th>物料名称</th>
            <th>数量</th>
            <th>单位</th>
          </tr>
        </thead>
        <tbody>
          {lines.length === 0 ? (
            <tr>
              <td colSpan={4}>暂无明细</td>
            </tr>
          ) : (
            lines.map((line) => (
              <tr key={line.materialCode}>
                <td>{line.materialCode}</td>
                <td>{line.materialName}</td>
                <td>{line.quantity}</td>
                <td>{line.unit}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <footer className="actions">
        <button type="button" data-testid="btn-submit" disabled={submitting} onClick={() => void handleSubmit()}>
          {submitting ? '提交中…' : '提交草稿'}
        </button>
      </footer>

      {message ? (
        <p className="message" data-testid="msg-success">
          {message}
        </p>
      ) : null}
      {error ? (
        <p className="error" data-testid="msg-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export default ShopMaterialPickDraftPage;
