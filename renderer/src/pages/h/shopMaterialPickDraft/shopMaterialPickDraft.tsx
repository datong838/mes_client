import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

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

/** 台账行：新系统领料草稿（kind=ours）与老库材料出库单（kind=legacy）共用这一形态 */
export interface PickLedgerRow {
  id: string;
  kind: 'ours' | 'legacy';
  draftId: string;
  workOrderNo: string;
  picker: string;
  status: string;
  lineCount: number;
  totalKg: number;
  updatedAt: string;
  /** 老库出库单带行业工序（hygxdm：素材打包/打磨/去毛刺…），新系统草稿没有 */
  processName?: string;
}

export interface PickLedgerPage {
  items: PickLedgerRow[];
  total: number;
  page: number;
  pageSize: number;
  note?: string;
}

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
  /** 台账（新系统草稿 + 老库材料出库单） */
  listDrafts(page: number, pageSize: number): Promise<PickLedgerPage>;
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
    listDrafts(page: number, pageSize: number): Promise<PickLedgerPage> {
      return client.get<PickLedgerPage>(
        `/api/tnet/shop-material-pick-drafts?page=${page}&pageSize=${pageSize}`,
      );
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

/** 台账状态口径：老库出库单是既成事实（已出库）；新系统草稿按自身状态 */
export function ledgerStatusLabel(kind: PickLedgerRow['kind'], status: string): string {
  if (kind === 'legacy') return '已出库';
  if (status === 'submitted') return '已提交';
  if (status === 'draft') return '草稿';
  return status || '—';
}

export function ledgerSourceLabel(kind: PickLedgerRow['kind']): string {
  return kind === 'legacy' ? '老库出库单' : '本系统草稿';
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

// baseUrl 必须为空串：请求路径本身已含 /api/tnet，再拼一次会变成 /api/api/... →
// 服务端 404（本页 2026-12-04 实测踩过，台账一直是"读取失败 HTTP 404"）。
// 空串走相对路径，由 vite 代理或 Electron 主进程转发。
const DEFAULT_BASE_URL = '';

export function ShopMaterialPickDraftPage(props: ShopMaterialPickDraftPageProps): React.ReactElement {
  const repo = useMemo<DraftRepo>(() => {
    if (props.repo) return props.repo;
    return createDraftRepo(createFetchClient(props.baseUrl ?? DEFAULT_BASE_URL));
  }, [props.repo, props.baseUrl]);

  const [draftId, setDraftId] = useState<string>(props.initialDraftId ?? `PICK-${Date.now()}`);
  const [workOrderNo, setWorkOrderNo] = useState<string>('');
  const [picker, setPicker] = useState<string>('');
  const [lines, setLines] = useState<MaterialPickLine[]>([]);
  const [materialCode, setMaterialCode] = useState<string>('');
  const [materialName, setMaterialName] = useState<string>('');
  const [quantity, setQuantity] = useState<string>('1');
  const [unit, setUnit] = useState<string>('kg');
  const [message, setMessage] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const submitStateRef = React.useRef<SubmitState>({ submitted: false, draft: null });

  // 台账
  const [ledger, setLedger] = useState<PickLedgerPage | null>(null);
  const [ledgerError, setLedgerError] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(20);

  const loadLedger = useCallback(
    async (target: number): Promise<void> => {
      try {
        const res = await repo.listDrafts(target, pageSize);
        setLedger(res);
        setLedgerError('');
      } catch (err) {
        setLedger(null);
        setLedgerError(err instanceof Error ? err.message : String(err));
      }
    },
    [repo, pageSize],
  );

  useEffect(() => {
    void loadLedger(page);
  }, [loadLedger, page]);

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
      unit: unit.trim() || 'kg',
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
      setLines([]);
      submitStateRef.current = { submitted: false, draft: null };
      setDraftId(`PICK-${Date.now()}`);
      setPage(1);
      void loadLedger(1);
    } else {
      setError(`${result.error.code}: ${result.error.message}`);
    }
  }, [repo, draftId, workOrderNo, picker, lines, loadLedger]);

  const totalPages = ledger ? Math.max(1, Math.ceil(ledger.total / pageSize)) : 1;
  const totalLines = ledger?.items.reduce((s, r) => s + r.lineCount, 0) ?? 0;
  const totalKg = ledger?.items.reduce((s, r) => s + r.totalKg, 0) ?? 0;
  const oursCount = ledger?.items.filter((r) => r.kind === 'ours').length ?? 0;

  return (
    <div data-testid="shop-material-pick-draft-page">
      <ProtoPage
        eyebrow="WH-03 / 领料出库与余料退库"
        title="现场领料与材料出库"
        hint={
          <>
            车间领料的执行台账：本系统草稿在前，老库出库单按单号聚合在后。领料单号要能反查原单——
            余料退库退回哪张单，就改哪张单的实际耗用。
          </>
        }
        tabs={[
          { label: '领料出库（本步骤）', path: '/more/shop-material-pick', current: true },
          { label: '现场用料', path: '/more/shop-material-use' },
          { label: '材料入库', path: '/stock/receipts' },
          { label: '收发平衡', path: '/stock/flow-balance' },
        ]}
        stepLabel={{ title: '库存链', note: '收 → 存 → 领 → 退 → 发；退料是把成本搬回去' }}
        steps={[
          { title: '收货暂收', owner: '收货岗', state: 'done' },
          { title: '库存分状态', owner: '仓库', state: 'done' },
          { title: '领料出库', owner: '车间 / 仓库', state: 'current' },
          { title: '余料退库', owner: '车间 → 质量 / 仓库' },
          { title: '发货出库', owner: '发运岗' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '领料单', value: `${ledger?.total ?? 0} 张`, tone: 'blue' },
              { label: '本页明细', value: `${totalLines} 行` },
              { label: '本页出库', value: `${totalKg.toFixed(2)} kg`, tone: 'green' },
              {
                label: '本系统草稿',
                value: `${oursCount} 张`,
                tone: oursCount > 0 ? 'plain' : 'amber',
              },
            ]}
          />
        }
      >
        <ProtoSection
          title="领料单台账"
          meta={`共 ${ledger?.total ?? 0} 张 · 本页明细 ${totalLines} 行`}
          lead="按领料单号聚合：本系统草稿在前，老库出库单在后（领用人取 clckdnr.lyrdm 映射姓名、工序取 hygxdm）。批次决定追溯——出了问题要能回到哪一炉、哪一车。"
        >
        {ledgerError && (
          <div className="notice" role="alert">
            台账读取失败：{ledgerError}
          </div>
        )}
        <table data-testid="ledger-table">
          <thead>
            <tr>
              <th>领料单号</th>
              <th>来源</th>
              <th>工单号（领料单无）</th>
              <th>领料人</th>
              <th>工序</th>
              <th className="number">明细行</th>
              <th className="number">重量(kg)</th>
              <th>状态</th>
              <th>最后领用</th>
            </tr>
          </thead>
          <tbody>
            {ledger && ledger.items.length > 0 ? (
              ledger.items.map((r) => (
                <tr key={r.id}>
                  <td>{r.draftId || r.id}</td>
                  <td>{ledgerSourceLabel(r.kind)}</td>
                  <td>{r.workOrderNo || '—'}</td>
                  <td>{r.picker || '—'}</td>
                  <td>{r.processName || '—'}</td>
                  <td className="number">{r.lineCount}</td>
                  <td className="number">{r.totalKg.toFixed(2)}</td>
                  <td>{ledgerStatusLabel(r.kind, r.status)}</td>
                  <td>{r.updatedAt ? r.updatedAt.slice(0, 10) : '—'}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={9} className="subtle">
                  {ledger ? '没有领料记录' : '正在读取…'}
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <div className="pager" role="group" aria-label="领料单分页">
          <button type="button" className="pager-step" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            上一页
          </button>
          <span className="pager-page">
            第 {page} / {totalPages} 页
          </span>
          <button
            type="button"
            className="pager-step"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            下一页
          </button>
          <span className="pager-meta">
            共 {ledger?.total ?? 0} 张 · 每页 {pageSize} 张
          </span>
        </div>
        {ledger?.note && <p className="subtle">{ledger.note}</p>}
        </ProtoSection>

        <ProtoSection
          title="新建领料草稿"
          bleed={false}
          lead={
            <>
              草稿号 <code>{draftId}</code>。提交前服务端会校验物料是否存在于材料主数据（pubclxx），不存在会被拒。
              领料是计划内的用料出库，草稿提交后才成为正式领料依据。
            </>
          }
        >

        <div className="toolbar">
          <label htmlFor="pick-work-order">工单号</label>
          <input
            id="pick-work-order"
            data-testid="input-work-order"
            value={workOrderNo}
            onChange={(e) => setWorkOrderNo(e.target.value)}
            placeholder="请输入工单号"
          />
          <label htmlFor="pick-picker">领料人</label>
          <input
            id="pick-picker"
            data-testid="input-picker"
            value={picker}
            onChange={(e) => setPicker(e.target.value)}
            placeholder="请输入领料人"
          />
        </div>

        <h3>领料明细</h3>
        <div className="toolbar">
          <label htmlFor="pick-material-code">物料编码</label>
          <input
            id="pick-material-code"
            data-testid="input-material-code"
            value={materialCode}
            onChange={(e) => setMaterialCode(e.target.value)}
            placeholder="例如 050831"
          />
          <label htmlFor="pick-material-name">物料名称</label>
          <input
            id="pick-material-name"
            data-testid="input-material-name"
            value={materialName}
            onChange={(e) => setMaterialName(e.target.value)}
          />
          <label htmlFor="pick-quantity">数量</label>
          <input
            id="pick-quantity"
            data-testid="input-quantity"
            type="number"
            min="0"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
          <label htmlFor="pick-unit">单位</label>
          <input id="pick-unit" data-testid="input-unit" value={unit} onChange={(e) => setUnit(e.target.value)} />
          <button type="button" data-testid="btn-add-line" onClick={handleAddLine}>
            添加明细
          </button>
        </div>

        <table className="line-table" data-testid="line-table">
          <thead>
            <tr>
              <th>物料编码</th>
              <th>物料名称</th>
              <th className="number">数量</th>
              <th>单位</th>
            </tr>
          </thead>
          <tbody>
            {lines.length === 0 ? (
              <tr>
                <td colSpan={4} className="subtle">
                  暂无明细
                </td>
              </tr>
            ) : (
              lines.map((line) => (
                <tr key={line.materialCode}>
                  <td>{line.materialCode}</td>
                  <td>{line.materialName}</td>
                  <td className="number">{line.quantity}</td>
                  <td>{line.unit}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className="toolbar">
          <button type="button" data-testid="btn-submit" disabled={submitting} onClick={() => void handleSubmit()}>
            {submitting ? '提交中…' : '提交草稿'}
          </button>
        </div>

        {message ? (
          <p className="notice positive" data-testid="msg-success">
            {message}
          </p>
        ) : null}
        {error ? (
          <p className="notice" data-testid="msg-error" role="alert">
            {error}
          </p>
        ) : null}
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="3 条">
          <p>
            <strong>领料要能反查原单。</strong> 余料退回来记三件事：从哪张单退的、退多少、状态如何（可用 / 待检 / 报废）。退料不是把料搬回去，是把成本搬回去——不记，那张单的成本就虚高。
          </p>
          <p>
            <strong>批次决定追溯。</strong> 一支料一个批次，出了问题要能回到哪一炉、哪一车；单号聚合在前，明细按批次在后。
          </p>
          <p>
            <strong>领料是计划内出库。</strong> 本系统草稿在前、老库出库单在后，两边都按单号聚合在一起看，不混算口径。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default ShopMaterialPickDraftPage;
