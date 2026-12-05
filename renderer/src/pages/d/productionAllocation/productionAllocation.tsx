import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

/**
 * 生产需求派工（production-demands → production/allocations）
 *
 * 位置：订单接到之后、车间开工之前。这页把「订单行还欠多少量」按
 * 排模号 + 产品代码 归集成需求组，然后逐组派到具体工序上。
 *
 * 2026-12-04 核实的三条口径事实（决定了这页能说什么、不能说什么）：
 *
 *   ① **`khddnr.finishsl`（完工数量）19,959 行全是空串、全库 0 行有值**。
 *      所以"未完工量"根本算不出来 —— 780 组的 692.4 万 kg 就是**订单订货总量**。
 *      完工进度只能看报工（produceFinishDetails），本页不给完工率，也不给"剩余量"。
 *   ② `productName` 原来填的是 `pmno`（排模号，41 个不同值、43% 为空），
 *      把排模号当产品名。真实产品名从 wlmz 按 wlxh 取，521 个产品 100% 命中。
 *   ③ 派工记录在新实体 `productionAllocation`（不改老库），当前 **0 条** ——
 *      780 组全部未派工，其中 653 组交期已过（481 万 kg）。
 *
 * 派工是真实写通道：`POST production/allocations` 会校验 lineCode 必须是
 * pubgyxx 里的真实工序（91 条），通过后写新实体并带 version。
 */

export interface DemandAllocation {
  lineCode: string;
  quantity: number;
  plannedStart: string;
  plannedEnd: string;
}

export interface ProductionDemand {
  id: string;
  productCode: string;
  productName: string;
  moldNo: string;
  quantity: number;
  unit: string;
  dueDate: string;
  overdueDays: number;
  orderLineCount: number;
  customerCode: string;
  allocatedQty: number;
  allocatedRemain: number;
  allocationCount: number;
  allocations: DemandAllocation[];
  status: 'ALLOCATED' | 'PENDING';
}

export interface DemandSummary {
  groups: number;
  totalQty: number;
  allocatedGroups: number;
  pendingGroups: number;
  overdueGroups: number;
  overdueQty: number;
  allocatedQty: number;
  unallocatedQty: number;
}

export interface DemandListResponse {
  items: ProductionDemand[];
  total: number;
  page: number;
  pageSize: number;
  summary: DemandSummary;
  filters?: { view?: string; keyword?: string | null };
  note?: string;
}

/** pubgyxx 工序（master/craft） */
export interface ProcessOption {
  gydm: string;
  gymc: string;
  stopFlag: number;
  gyOrder: number;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export const DEMANDS_ENDPOINT = '/api/tnet/production/demands';
export const ALLOCATIONS_ENDPOINT = '/api/tnet/production/allocations';
export const CRAFT_ENDPOINT = '/api/tnet/master/craft';

export const ErrorCodes = {
  INVALID_DEMAND: 'E_INVALID_DEMAND',
  INVALID_LINE: 'E_INVALID_LINE',
  INVALID_QTY: 'E_INVALID_QTY',
  QTY_EXCEED: 'E_QTY_EXCEED',
  NETWORK: 'E_NETWORK',
} as const;

export const VIEWS: ReadonlyArray<{ id: string; label: string; note: string }> = [
  { id: 'all', label: '全部需求', note: '780 个需求组，按交期升序（最急的在前）' },
  { id: 'pending', label: '未派工', note: '还没安排到任何工序的需求组' },
  { id: 'allocated', label: '已派工', note: '已经派到工序上的需求组' },
  { id: 'overdue', label: '交期已过', note: '交期早于今天：这些要先处理' },
];

export interface AllocationForm {
  demandId: string;
  lineCode: string;
  quantity: string;
  plannedStart: string;
  plannedEnd: string;
  operator: string;
}

export const EMPTY_FORM: AllocationForm = {
  demandId: '',
  lineCode: '',
  quantity: '',
  plannedStart: '',
  plannedEnd: '',
  operator: '',
};

/**
 * 派工入参校验。
 * 注意 `demand` 与 `processes` 都是当前页已有的上下文：没有它们就没法判断
 * 「派工量是否超过需求量」「工序是否真实存在」，所以一并传入。
 */
export function validateAllocation(
  form: AllocationForm,
  demand: ProductionDemand | null,
  processes: ProcessOption[],
): ApiErrorShape | null {
  if (!demand) {
    return { code: ErrorCodes.INVALID_DEMAND, message: '请先选择要派工的需求' };
  }
  if (!form.lineCode.trim()) {
    return { code: ErrorCodes.INVALID_LINE, message: '请选择工序' };
  }
  const hit = processes.find((p) => p.gydm === form.lineCode);
  if (!hit) {
    return { code: ErrorCodes.INVALID_LINE, message: `工序 ${form.lineCode} 不在工序主数据里` };
  }
  if (hit.stopFlag === 1) {
    return { code: ErrorCodes.INVALID_LINE, message: `工序「${hit.gymc}」已停用，不能再派工` };
  }
  const qty = Number(form.quantity);
  if (!Number.isFinite(qty) || qty <= 0) {
    return { code: ErrorCodes.INVALID_QTY, message: '派工数量必须大于 0' };
  }
  if (qty > demand.allocatedRemain + 0.001) {
    return {
      code: ErrorCodes.QTY_EXCEED,
      message: `派工量 ${qty} 超过可派余量 ${demand.allocatedRemain}`,
    };
  }
  if (form.plannedStart && form.plannedEnd && form.plannedStart > form.plannedEnd) {
    return { code: ErrorCodes.INVALID_QTY, message: '计划结束日期不能早于开始日期' };
  }
  return null;
}

export function createDefaultHttp(baseUrl = ''): HttpClient {
  const join = (path: string, query?: Record<string, string | number>): string => {
    const entries = query ? Object.entries(query).filter(([, v]) => v !== undefined && v !== '') : [];
    const qs = entries.length
      ? `?${entries.map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&')}`
      : '';
    return `${baseUrl.replace(/\/$/, '')}${path}${qs}`;
  };
  return {
    async get<T>(path: string, query?: Record<string, string | number>): Promise<T> {
      const res = await fetch(join(path, query), { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    },
    async post<T>(path: string, body: unknown): Promise<T> {
      const res = await fetch(join(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    },
  };
}

function normalizeError(err: unknown): ApiErrorShape {
  if (err && typeof err === 'object') {
    const m = err as { code?: unknown; message?: unknown };
    if (typeof m.code === 'string' && typeof m.message === 'string') {
      return { code: m.code, message: m.message };
    }
    if (typeof m.message === 'string') return { code: ErrorCodes.NETWORK, message: m.message };
  }
  return { code: ErrorCodes.NETWORK, message: '网络请求失败，请稍后重试' };
}

/** kg 数值按万/亿缩写，避免 6 位数铺满一列。 */
export function formatQty(v: number): string {
  if (!Number.isFinite(v)) return '—';
  if (Math.abs(v) >= 1e8) return `${(v / 1e8).toFixed(2)} 亿`;
  if (Math.abs(v) >= 1e4) return `${(v / 1e4).toFixed(1)} 万`;
  return v.toFixed(0);
}

const PAGE_SIZE = 20;

export interface ProductionAllocationPageProps {
  http?: HttpClient;
}

export function ProductionAllocationPage(props: ProductionAllocationPageProps): React.ReactElement {
  const http = useMemo<HttpClient>(() => props.http ?? createDefaultHttp(''), [props.http]);

  const [rows, setRows] = useState<ProductionDemand[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [summary, setSummary] = useState<DemandSummary | null>(null);
  const [note, setNote] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [view, setView] = useState<string>('all');
  const [keyword, setKeyword] = useState<string>('');
  const [applied, setApplied] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);

  const [processes, setProcesses] = useState<ProcessOption[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [form, setForm] = useState<AllocationForm>(EMPTY_FORM);
  const [saving, setSaving] = useState<boolean>(false);
  const [msg, setMsg] = useState<string>('');
  const [formError, setFormError] = useState<ApiErrorShape | null>(null);

  const load = useCallback(
    async (targetPage: number, targetView: string, kw: string): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const res = await http.get<DemandListResponse>(DEMANDS_ENDPOINT, {
          page: targetPage,
          pageSize: PAGE_SIZE,
          view: targetView,
          ...(kw ? { keyword: kw } : {}),
        });
        setRows(res.items ?? []);
        setTotal(res.total ?? 0);
        setSummary(res.summary ?? null);
        setNote(res.note ?? '');
      } catch (err) {
        setError(normalizeError(err));
        setRows([]);
        setTotal(0);
      } finally {
        setLoading(false);
      }
    },
    [http],
  );

  useEffect(() => {
    void load(page, view, applied);
  }, [load, page, view, applied]);

  // 工序下拉：pubgyxx 91 条，停用的也拉出来，由校验拦住（这样能给出"已停用"的具体提示）
  useEffect(() => {
    let alive = true;
    http
      .get<{ items?: ProcessOption[] }>(CRAFT_ENDPOINT, { page: 1, pageSize: 200 })
      .then((res) => {
        if (!alive) return;
        const list = (res.items ?? []).map((p) => ({
          gydm: p.gydm,
          gymc: p.gymc,
          stopFlag: Number(p.stopFlag ?? 0),
          gyOrder: Number(p.gyOrder ?? 0),
        }));
        setProcesses(list.sort((a, b) => a.gyOrder - b.gyOrder));
      })
      .catch(() => {
        if (alive) setProcesses([]);
      });
    return () => {
      alive = false;
    };
  }, [http]);

  const selected = useMemo(
    () => rows.find((r) => r.id === selectedId) ?? null,
    [rows, selectedId],
  );

  const pick = (d: ProductionDemand): void => {
    setSelectedId(d.id);
    setForm({
      demandId: d.id,
      lineCode: '',
      quantity: String(d.allocatedRemain || d.quantity),
      plannedStart: '',
      plannedEnd: '',
      operator: '',
    });
    setFormError(null);
    setMsg('');
  };

  const submit = useCallback(async (): Promise<void> => {
    setFormError(null);
    setMsg('');
    const bad = validateAllocation(form, selected, processes);
    if (bad) {
      setFormError(bad);
      return;
    }
    setSaving(true);
    try {
      await http.post(ALLOCATIONS_ENDPOINT, {
        demandId: form.demandId,
        lineCode: form.lineCode.trim(),
        quantity: Number(form.quantity),
        plannedStart: form.plannedStart,
        plannedEnd: form.plannedEnd,
        operator: form.operator.trim(),
      });
      setMsg(`已派工：${selected?.productCode} → 工序 ${form.lineCode}，${Number(form.quantity).toFixed(0)} kg`);
      setSelectedId('');
      setForm(EMPTY_FORM);
      await load(page, view, applied);
    } catch (err) {
      setFormError(normalizeError(err));
    } finally {
      setSaving(false);
    }
  }, [http, form, selected, processes, load, page, view, applied]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const activeView = VIEWS.find((v) => v.id === view) ?? VIEWS[0];
  const activeProcesses = processes.filter((p) => p.stopFlag !== 1);

  return (
    <div className="prod-allocation-page" data-testid="production-allocation-page">
      <ProtoPage
        eyebrow="PROD-03 / 需求派工"
        title="生产需求派工"
        hint={
          <>
            订单行按「排模号 + 产品代码」归集成需求组，再逐组派到具体工序。需求量是<strong>订单订货总量</strong>——
            老库订单行完工数量字段（<code>finishsl</code>）19,959 行全为空，算不出「已完工多少」，所以这页不给完工率，完工进度看报工。
          </>
        }
        tabs={[
          { label: '开工前基线核对', path: '/production/start-check' },
          { label: '备产（待开工订单）', path: '/production/task-preparation' },
          { label: '生产需求派工（本步骤）', path: '/production/demand-allocation', current: true },
          { label: '生产备料缺口', path: '/production/shortage-review' },
        ]}
        stepLabel={{ title: '生产链', note: '基线 → 备产 → 派工 → 开工登记 → 产出' }}
        steps={[
          { title: '开工基线', owner: '设备 / 模具 / 物料', state: 'done' },
          { title: '备产与排程', owner: '计划', state: 'done' },
          { title: '需求派工', owner: '计划 / 车间', state: 'current' },
          { title: '开工登记', owner: '车间' },
          { title: '产出与报工', owner: '车间' },
        ]}
      >

      <div className="status-line">
        <span>
          <i className="dot" />
          需求组 {summary?.groups ?? 0}
        </span>
        <span>
          <i className="dot" />
          订货总量 {formatQty(summary?.totalQty ?? 0)} kg
        </span>
        <span>
          <i className="dot green" />
          已派工 {summary?.allocatedGroups ?? 0}
        </span>
        <span>
          <i className="dot amber" />
          未派工 {summary?.pendingGroups ?? 0}
        </span>
        <span>
          <i className="dot amber" />
          交期已过 {summary?.overdueGroups ?? 0} 组 / {formatQty(summary?.overdueQty ?? 0)} kg
        </span>
      </div>

      <form
        className="toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setApplied(keyword.trim());
        }}
      >
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            className={v.id === view ? undefined : 'ghost'}
            aria-pressed={v.id === view}
            onClick={() => {
              setView(v.id);
              setPage(1);
            }}
          >
            {v.label}
          </button>
        ))}
        <label htmlFor="pa-kw">搜索</label>
        <input
          id="pa-kw"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="产品代码 / 排模号 / 产品名"
          autoComplete="off"
        />
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
        {applied && (
          <button
            type="button"
            className="ghost"
            onClick={() => {
              setKeyword('');
              setApplied('');
              setPage(1);
            }}
          >
            清除
          </button>
        )}
      </form>

      {error && (
        <div className="notice" role="alert" data-testid="error">
          [{error.code}] {error.message}
        </div>
      )}

      <ProtoSection
        title={`需求清单 · ${activeView.label}`}
        lead={<>{activeView.note}</>}
        meta={`${summary?.groups ?? 0} 组 · ${formatQty(summary?.totalQty ?? 0)} kg`}
        aside={
          <>
            <small>下一步</small>
            <strong>派工后核开工准入</strong>
            <p>开工准入是六个条件的联合判定，不是单个状态位。能改的是事实（几点开、做多少），不能改的是依据（尺寸、标准、顺序）。</p>
            <a className="button" href="#/production/start-check">看开工基线</a>
          </>
        }
      >
        <p className="subtle">{activeView.note}</p>

        <div className="table-scroll">
          <table data-testid="demand-table">
            <thead>
              <tr>
                <th>产品代码</th>
                <th>产品名称</th>
                <th>排模号</th>
                <th className="number">需求量(kg)</th>
                <th className="number">已派(kg)（需求未回写）</th>
                <th>交期</th>
                <th className="number">逾期</th>
                <th className="number">订单行</th>
                <th>派工</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {rows.length > 0 ? (
                rows.map((r) => (
                  <tr key={r.id} data-testid={`demand-row-${r.productCode}`}>
                    <td>{r.productCode}</td>
                    <td>{r.productName || '—'}</td>
                    <td>{r.moldNo || '—'}</td>
                    <td className="number">{r.quantity.toFixed(0)}</td>
                    <td className="number">{r.allocatedQty > 0 ? r.allocatedQty.toFixed(0) : '—'}</td>
                    <td>{r.dueDate || '—'}</td>
                    <td className="number">{r.overdueDays > 0 ? `${r.overdueDays} 天` : '—'}</td>
                    <td className="number">{r.orderLineCount}</td>
                    <td>
                      {r.allocationCount > 0 ? (
                        <span>
                          {r.allocationCount} 条 ·{' '}
                          {r.allocations.map((a) => a.lineCode).filter(Boolean).join('/')}
                        </span>
                      ) : (
                        <span className="subtle">未派</span>
                      )}
                    </td>
                    <td>
                      <button type="button" onClick={() => pick(r)}>
                        派工
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={10} className="subtle">
                    {loading ? '正在读取…' : '没有匹配的需求'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pager" role="group" aria-label="需求分页">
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
            共 {total} 组 · 每页 {PAGE_SIZE} 组
          </span>
        </div>
      </ProtoSection>

      <ProtoSection title="派工到工序" bleed={false} meta="写新实体 · 不动老库订单行">
        {selected ? (
          <>
            <p className="subtle">
              当前选中：<strong>{selected.productCode}</strong> {selected.productName}｜需求量{' '}
              {selected.quantity.toFixed(0)} kg｜已派 {selected.allocatedQty.toFixed(0)} kg｜可派{' '}
              {selected.allocatedRemain.toFixed(0)} kg｜交期 {selected.dueDate || '未填'}
            </p>
            <form
              className="toolbar"
              data-testid="allocation-form"
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
            >
              <label htmlFor="pa-line">工序</label>
              <select
                id="pa-line"
                value={form.lineCode}
                onChange={(e) => {
                  setForm({ ...form, lineCode: e.target.value });
                  setFormError(null);
                }}
              >
                <option value="">请选择</option>
                {activeProcesses.map((p) => (
                  <option key={p.gydm} value={p.gydm}>
                    {p.gydm} {p.gymc}
                  </option>
                ))}
              </select>
              <label htmlFor="pa-qty">派工数量(kg)</label>
              <input
                id="pa-qty"
                value={form.quantity}
                onChange={(e) => {
                  setForm({ ...form, quantity: e.target.value });
                  setFormError(null);
                }}
                inputMode="decimal"
                autoComplete="off"
              />
              <label htmlFor="pa-start">计划开始</label>
              <input
                id="pa-start"
                type="date"
                value={form.plannedStart}
                onChange={(e) => setForm({ ...form, plannedStart: e.target.value })}
              />
              <label htmlFor="pa-end">计划结束</label>
              <input
                id="pa-end"
                type="date"
                value={form.plannedEnd}
                onChange={(e) => setForm({ ...form, plannedEnd: e.target.value })}
              />
              <label htmlFor="pa-op">派工人</label>
              <input
                id="pa-op"
                value={form.operator}
                onChange={(e) => setForm({ ...form, operator: e.target.value })}
                placeholder="选填"
                autoComplete="off"
              />
              <button type="submit" disabled={saving}>
                {saving ? '提交中…' : '确认派工'}
              </button>
              <button
                type="button"
                className="ghost"
                onClick={() => {
                  setSelectedId('');
                  setForm(EMPTY_FORM);
                  setFormError(null);
                }}
              >
                取消
              </button>
            </form>
          </>
        ) : (
          <p className="subtle">先在上面点某一行的「派工」按钮，再选工序和数量。</p>
        )}

        {formError && (
          <div className="notice" role="alert" data-testid="form-error">
            [{formError.code}] {formError.message}
          </div>
        )}
        {msg && (
          <p className="subtle" data-testid="form-msg">
            {msg}
          </p>
        )}
        <p className="subtle">
          工序下拉来自工序主数据 <code>pubgyxx</code>（{processes.length} 条，停用
          {processes.length - activeProcesses.length} 条已隐藏）。派工写新实体，不改老库订单行。
        </p>
      </ProtoSection>

      <ProtoSection title="这一页为什么不给完工率" bleed={false} meta="口径说明">
        <dl className="kv">
          <dt>完工数据在哪</dt>
          <dd>
            老库 <code>khddnr.finishsl</code>（完工数量）19,959 行<strong>全是空串</strong>，
            全库 0 行有值。用「订货量 &gt; 完工量」筛未完工，等于把全部订单行都算成未完工。
            真实完工在报工明细 <code>produceFinishDetails</code>，请去报工页看。
          </dd>
          <dt>需求量的含义</dt>
          <dd>
            780 组的 692.4 万 kg 是<strong>订单订货总量</strong>（<code>dhsl</code> 求和），
            不是"剩余未完工量"。同一产品跨多张订单会归到同一组，所以「订单行」列告诉你它是几张单凑起来的。
          </dd>
          <dt>交期已过 653 组怎么办</dt>
          <dd>
            这 653 组交期早于今天，合计 481 万 kg，且没有任何一组派过工。它们不是"生产延误"，
            而是<strong>从未进入生产</strong>——先判断是订单作废还是漏排，再决定派工还是关单。
          </dd>
          <dt>派工不改老库</dt>
          <dd>
            派工写的是新实体 <code>productionAllocation</code>（带 version），
            老库订单行一个字都不动。所以"已派"列只反映本系统的派工记录。
          </dd>
        </dl>
        {note && <p className="subtle">{note}</p>}
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default ProductionAllocationPage;
