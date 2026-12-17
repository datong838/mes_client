import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pager, usePagedRows } from '../../../components/Pager.js';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * D.page.masterImports —— 主数据导入批次
 *
 * 2026-12-02 以老库为准改造（接线台账 §6.4）：
 *   服务端 `POST page/masterImports/draft` 要 **{ type, rows[] }**（rows 必须是真实数据行，
 *   空数组直接 400），`POST page/masterImports/retirement` 要 **{ entityType, entityCode, reason }**
 *   （entityType ∈ device/mold/material/employee/position，且实体必须真实存在）。
 *   原页面的 {masterType, source, rowCount} / {id, reason} 两个签名与服务端不符 → 按服务端改：
 *   导入 = 选类型 + 粘贴数据行（每行一个 JSON）；退役 = 选实体类型 + 实体编码 + 原因。
 */

/**
 * 「来源表」列显示业务名称，不暴露物理表名。
 * 列本身保留（业务人员需要知道数据从哪个导入区来），只是文案不写 temp_xxx。
 */
function sourceLabel(raw: unknown): string {
  const key = String(raw ?? '').trim();
  const map: Record<string, string> = {
    temp_order: '订单导入暂存',
    tempMjxx: '模具导入暂存',
    temp_store: '库存导入暂存',
    temp_sbxx: '设备导入暂存',
  };
  return map[key] || key || '—';
}

export interface MasterImportRow {
  id: string;
  batchNo: string;
  masterType: string;
  source: string;
  rowCount: number;
  // 服务端 temp_* 暂存批次的真实状态是 staged；页面原枚举按设计稿写 draft…failed。
  // 按真实值扩展，不把 staged 谎称 draft（接线台账 2026-12-02）。
  status: 'draft' | 'staged' | 'validating' | 'applied' | 'retired' | 'failed';
  // 服务端无更新时间字段 → null，页面显示「—」
  updatedAt: string | null;
}

export type ImportType = 'order' | 'mold' | 'store' | 'device';
export type RetirementEntityType = 'device' | 'mold' | 'material' | 'employee' | 'position';

export interface MasterImportDraftInput {
  type: ImportType;
  rows: Array<Record<string, unknown>>;
}

export interface MasterRetirementInput {
  entityType: RetirementEntityType;
  entityCode: string;
  reason: string;
}

export interface MasterImportApi {
  list(): Promise<MasterImportRow[]>;
  createDraft(input: MasterImportDraftInput): Promise<MasterImportRow>;
  applyRetirement(input: MasterRetirementInput): Promise<MasterImportRow>;
}

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready'; rows: MasterImportRow[] }
  | { kind: 'error'; code: string; message: string };

/**
 * 页面入参：可直接给业务 api，也可只给 http 客户端（路由层统一注入的就是后者）。
 * 只给客户端时用本文件末尾的 createHttpMasterImportApi 建一层——
 * 否则 api.list 不存在，页面永远停在 E_LIST_FAILED: api.list is not a function。
 */
export interface MasterImportsPageProps {
  api?: MasterImportApi;
  client?: unknown;
  http?: unknown;
  baseUrl?: string;
}

export interface HttpClientLike {
  get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

/** 用统一的 http 客户端（get/post）实现业务 api */
export function createMasterImportApiFromHttp(http: HttpClientLike): MasterImportApi {
  const toRow = (r: Record<string, unknown>): MasterImportRow => ({
    id: String(r.draftId ?? r.retirementId ?? r.id ?? ''),
    batchNo: String(r.draftId ?? r.retirementId ?? r.id ?? ''),
    masterType: String(r.label ?? r.type ?? r.entityType ?? ''),
    source: String(r.table ?? r.entityCode ?? ''),
    rowCount: typeof r.rowCount === 'number' ? r.rowCount : Number(r.rowCount ?? 0),
    status: String(r.status ?? 'staged') as MasterImportRow['status'],
    updatedAt: r.createdAt == null ? null : String(r.createdAt),
  });
  return {
    async list(): Promise<MasterImportRow[]> {
      const data = await http.get<Record<string, unknown>>('/api/tnet/page/masterImports');
      const raw = Array.isArray(data?.['items']) ? (data['items'] as Array<Record<string, unknown>>) : [];
      return raw.map((r) => toRow({ ...r, updatedAt: null }));
    },
    async createDraft(input: MasterImportDraftInput): Promise<MasterImportRow> {
      if (!Array.isArray(input.rows) || input.rows.length === 0) {
        throw new Error('导入草稿不能为空（服务端要求 rows 非空）');
      }
      const data = await http.post<Record<string, unknown>>('/api/tnet/page/masterImports/draft', {
        type: input.type,
        rows: input.rows,
      });
      return toRow({ status: 'draft', ...data });
    },
    async applyRetirement(input: MasterRetirementInput): Promise<MasterImportRow> {
      const invalid = validateRetirementInput(input);
      if (invalid) throw new Error(invalid);
      const data = await http.post<Record<string, unknown>>('/api/tnet/page/masterImports/retirement', {
        entityType: input.entityType,
        entityCode: input.entityCode,
        reason: input.reason,
      });
      return toRow({ ...data, status: 'retired' });
    },
  };
}

export const IMPORT_TYPES: ReadonlyArray<{ value: ImportType; label: string }> = [
  { value: 'order', label: '订单导入' },
  { value: 'mold', label: '模具信息导入模具台账' },
  { value: 'store', label: '库存导入' },
  { value: 'device', label: '设备导入' },
];

export const RETIREMENT_ENTITIES: ReadonlyArray<{ value: RetirementEntityType; label: string }> = [
  { value: 'device', label: '设备设备台账' },
  { value: 'mold', label: '模具模具使用记录' },
  { value: 'material', label: '物料型材' },
  { value: 'employee', label: '员工' },
  { value: 'position', label: '岗位（pubStorePosition）' },
];

/** 每行一个 JSON 对象；空行忽略。解析失败返回错误码，不做静默丢弃。 */
export function parseRows(text: string): { ok: true; rows: Array<Record<string, unknown>> } | { ok: false; code: string } {
  const rows: Array<Record<string, unknown>> = [];
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  for (const line of lines) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(line);
    } catch {
      return { ok: false, code: 'E_INVALID_ROW_JSON' };
    }
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, code: 'E_INVALID_ROW_JSON' };
    }
    rows.push(parsed as Record<string, unknown>);
  }
  if (rows.length === 0) return { ok: false, code: 'E_EMPTY_ROWS' };
  return { ok: true, rows };
}

export function validateRetirementInput(input: { entityType: string; entityCode: string; reason: string }): string | null {
  if (!RETIREMENT_ENTITIES.some((e) => e.value === input.entityType)) {
    return 'E_INVALID_ENTITY_TYPE';
  }
  if (!input.entityCode || input.entityCode.trim().length === 0) {
    return 'E_INVALID_ENTITY_CODE';
  }
  if (!input.reason || input.reason.trim().length < 4) {
    return 'E_INVALID_REASON';
  }
  return null;
}

export function MasterImportsPage(props: MasterImportsPageProps): React.ReactElement {
  const api = useMemo<MasterImportApi>(() => {
    if (props.api && typeof props.api.list === 'function') {
      return props.api;
    }
    const http = (props.client ?? props.http) as HttpClientLike | undefined;
    if (http && typeof http.get === 'function') {
      return createMasterImportApiFromHttp(http);
    }
    return createHttpMasterImportApi({ baseUrl: props.baseUrl ?? '' });
  }, [props.api, props.client, props.http, props.baseUrl]);
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [importType, setImportType] = useState<ImportType>('order');
  const [rowsText, setRowsText] = useState<string>('');
  const [entityType, setEntityType] = useState<RetirementEntityType>('device');
  const [entityCode, setEntityCode] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [message, setMessage] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);

  const reload = useCallback(async (): Promise<void> => {
    setState({ kind: 'loading' });
    try {
      const rows = await api.list();
      setState({ kind: 'ready', rows });
    } catch (err) {
      setState({ kind: 'error', code: 'E_LIST_FAILED', message: err instanceof Error ? err.message : '加载失败' });
    }
  }, [api]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const rows = useMemo<MasterImportRow[]>(() => (state.kind === 'ready' ? state.rows : []), [state]);
  const pagedRows = usePagedRows(rows, 20);
  const summary = useMemo(() => ({
    total: rows.length,
    staged: rows.filter((r) => r.status === 'staged').length,
    rows: rows.reduce((acc, r) => acc + r.rowCount, 0),
  }), [rows]);

  const onCreateDraft = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      const parsed = parseRows(rowsText);
      if (!parsed.ok) {
        setFormError(parsed.code);
        return;
      }
      setFormError(null);
      setBusy(true);
      setMessage('');
      try {
        const created = await api.createDraft({ type: importType, rows: parsed.rows });
        setRowsText('');
        setMessage(`已创建导入草稿 ${created.batchNo || created.id}（${created.rowCount} 行，状态 ${created.status}）`);
        await reload();
      } catch (err) {
        setFormError(`E_CREATE_FAILED: ${err instanceof Error ? err.message : 'unknown error'}`);
      } finally {
        setBusy(false);
      }
    },
    [api, importType, reload, rowsText],
  );

  const onApplyRetirement = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      const invalid = validateRetirementInput({ entityType, entityCode, reason });
      if (invalid) {
        setFormError(invalid);
        return;
      }
      setFormError(null);
      setBusy(true);
      setMessage('');
      try {
        const created = await api.applyRetirement({ entityType, entityCode: entityCode.trim(), reason: reason.trim() });
        setEntityCode('');
        setReason('');
        setMessage(`已提交退役申请 ${created.id}`);
        await reload();
      } catch (err) {
        setFormError(`E_RETIRE_FAILED: ${err instanceof Error ? err.message : 'unknown error'}`);
      } finally {
        setBusy(false);
      }
    },
    [api, entityCode, entityType, reason, reload],
  );

  return (
    <section data-testid="page-master-imports">

      <ProtoPage
        eyebrow="MD-00 / 主数据导入与退役"
        title="主数据导入与退役"
        hint={
          <>
            四个导入源对应现有数据 temp_* 暂存表，行数是暂存表实际行数。
            导入草稿与退役申请写入本系统记录，现有数据不动——导入是「检疫」，不是「覆盖」。
          </>
        }
        tabs={[
          { label: '主数据导入（本步骤）', path: '/master/imports', current: true },
          { label: '产品版本对照', path: '/master/version-comparison' },
          { label: '报价单台账', path: '/quotation/ledger' },
          { label: '全部页面', path: '/pages' },
        ]}
        stepLabel={{ title: '主数据链', note: '暂存 → 检疫 → 导入 → 版本对照 → 退役' }}
        steps={[
          { title: '暂存登记', owner: '数据岗', state: 'current' },
          { title: '导入检疫', owner: '数据岗' },
          { title: '写入本系统记录', owner: '数据岗' },
          { title: '版本对照', owner: '工程' },
          { title: '退役处置', owner: '数据岗' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '暂存批次', value: `${summary.total} 个` },
              { label: '已暂存', value: summary.staged },
              { label: '合计', value: `${summary.rows} 行` },
            ]}
          />
        }
      >
      <ProtoSection title="新建导入草稿" bleed={false} lead="把现有数据暂存行导进本系统记录。服务端要求每行一个 JSON、rows 非空——空批次会被拒，这是检疫第一道。导入只写本系统记录，现有数据不动。">
      <form className="page-master-imports__draft" onSubmit={onCreateDraft} data-testid="draft-form">
        <label>
          导入类型
          <select
            value={importType}
            onChange={(e) => setImportType(e.target.value as ImportType)}
            data-testid="import-type"
          >
            {IMPORT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </label>
        <label>
          数据行（每行一个 JSON，服务端要求 rows 非空）
          <textarea
            value={rowsText}
            onChange={(e) => setRowsText(e.target.value)}
            rows={5}
            placeholder='{"wfddbh":"2023010001","khddbh":"XS-230131"}'
            data-testid="rows-input"
          />
        </label>
        <button type="submit" disabled={busy} data-testid="create-draft">创建草稿</button>
      </form>
      </ProtoSection>

      <ProtoSection title="主数据退役" bleed={false} lead="停用一条主数据要写清原因（至少 4 个字符）。退役是留痕动作：这份数据以后不再被引用，但历史记录不删。">
      <form className="page-master-imports__retire" onSubmit={onApplyRetirement} data-testid="retire-form">
        <label>
          实体类型
          <select
            value={entityType}
            onChange={(e) => setEntityType(e.target.value as RetirementEntityType)}
            data-testid="retire-entity-type"
          >
            {RETIREMENT_ENTITIES.map((e) => (
              <option key={e.value} value={e.value}>{e.label}</option>
            ))}
          </select>
        </label>
        <label>
          实体编码
          <input value={entityCode} onChange={(e) => setEntityCode(e.target.value)} data-testid="retire-entity-code" />
        </label>
        <label>
          退役原因
          <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="至少 4 个字符" data-testid="retire-reason" />
        </label>
        <button type="submit" disabled={busy} data-testid="apply-retirement">提交退役</button>
      </form>
      </ProtoSection>

      {formError ? (
        <p className="page-master-imports__error" role="alert" data-testid="form-error">{formError}</p>
      ) : null}
      {message ? <p className="page-master-imports__message" data-testid="page-message">{message}</p> : null}

      {state.kind === 'loading' ? <p data-testid="loading">加载中…</p> : null}
      {state.kind === 'error' ? (
        <p className="page-master-imports__error" role="alert" data-testid="load-error">
          {state.code}: {state.message}
        </p>
      ) : null}

      {state.kind === 'ready' ? (
        <ProtoSection
          title="导入批次台账"
          meta={`${summary.total} 个`}
          lead="四个导入源的行数就是暂存表实际行数。批次状态说的是「导到哪一步」，不是「数据对不对」——对错要看检疫结论。"
        >
        <div className="table-scroll">
        <table className="page-master-imports__table" data-testid="batch-table">
          <thead>
            <tr>
              <th>来源标识</th>
              <th>主数据类型</th>
              <th>来源表</th>
              <th>行数</th>
              <th>状态</th>
              <th>更新时间（现有数据没有）</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={6} data-testid="empty">暂无批次</td></tr>
            ) : (
              pagedRows.visible.map((r) => (
                <tr key={r.id} data-testid={`row-${r.id}`}>
                  <td>{r.batchNo}</td>
                  <td>{r.masterType}</td>
                  <td>{sourceLabel(r.source)}</td>
                  <td>{r.rowCount}</td>
                  <td>{statusLabel(r.status)}</td>
                  <td>{r.updatedAt ?? '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>
        <Pager
          page={pagedRows.page}
          pages={pagedRows.pages}
          onChange={pagedRows.setPage}
          total={pagedRows.total}
          size={pagedRows.size}
          label="导入批次分页"
        />
        </ProtoSection>
      ) : null}
      </ProtoPage>
    </section>
  );
}

export default MasterImportsPage;

// ── 真服务接线（GET page/masterImports + POST draft / retirement）──────────────
// 字段映射（接线台账 2026-12-02）：
//   batchNo ← id；masterType ← label；source ← table；status 原样（staged）；updatedAt ← null
export interface HttpMasterImportApiOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

export function createHttpMasterImportApi(options: HttpMasterImportApiOptions): MasterImportApi {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl.replace(/\/+$/, '');

  async function call(path: string, init?: RequestInit): Promise<unknown> {
    let res: Response;
    try { res = await fetchImpl(`${baseUrl}${path}`, init); }
    catch (err) { throw new Error(`网络请求失败：${err instanceof Error ? err.message : String(err)}`); }
    let body: unknown;
    try { body = await res.json(); } catch { throw new Error('响应不是合法 JSON'); }
    const o = (body ?? {}) as Record<string, unknown>;
    if (typeof o.code === 'number') {
      if (o.code !== 0) throw new Error(String(o.message ?? `业务错误码 ${o.code}`));
      return o.data;
    }
    if (!res.ok) throw new Error(String(o.message ?? `服务端错误：HTTP ${res.status}`));
    return body;
  }

  const toRow = (r: Record<string, unknown>): MasterImportRow => ({
    id: String(r.draftId ?? r.retirementId ?? r.id ?? ''),
    batchNo: String(r.draftId ?? r.retirementId ?? r.id ?? ''),
    masterType: String(r.label ?? r.type ?? r.entityType ?? ''),
    source: String(r.table ?? r.entityCode ?? ''),
    rowCount: typeof r.rowCount === 'number' ? r.rowCount : Number(r.rowCount ?? 0),
    status: (String(r.status ?? 'staged') as MasterImportRow['status']),
    updatedAt: r.createdAt == null ? null : String(r.createdAt),
  });

  return {
    async list(): Promise<MasterImportRow[]> {
      const data = await call('/api/tnet/page/masterImports') as Record<string, unknown>;
      const raw = Array.isArray(data.items) ? data.items as Array<Record<string, unknown>> : [];
      return raw.map((r) => ({
        id: String(r.id ?? ''),
        batchNo: String(r.id ?? ''),
        masterType: String(r.label ?? r.type ?? ''),
        source: String(r.table ?? ''),
        rowCount: typeof r.rowCount === 'number' ? r.rowCount : Number(r.rowCount ?? 0),
        status: (String(r.status ?? 'staged') as MasterImportRow['status']),
        updatedAt: null,
      }));
    },
    async createDraft(input: MasterImportDraftInput): Promise<MasterImportRow> {
      if (!Array.isArray(input.rows) || input.rows.length === 0) {
        throw new Error('导入草稿不能为空（服务端要求 rows 非空）');
      }
      const data = await call('/api/tnet/page/masterImports/draft', {
        method: 'POST', headers: { 'content-type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ type: input.type, rows: input.rows }),
      }) as Record<string, unknown>;
      return toRow({ status: 'draft', ...data });
    },
    async applyRetirement(input: MasterRetirementInput): Promise<MasterImportRow> {
      const invalid = validateRetirementInput(input);
      if (invalid) throw new Error(invalid);
      const data = await call('/api/tnet/page/masterImports/retirement', {
        method: 'POST', headers: { 'content-type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ entityType: input.entityType, entityCode: input.entityCode, reason: input.reason }),
      }) as Record<string, unknown>;
      return toRow({ ...data, status: 'retired' });
    },
  };
}
