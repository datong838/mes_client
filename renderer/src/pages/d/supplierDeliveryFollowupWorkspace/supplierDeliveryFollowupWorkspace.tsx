import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

/**
 * 采购交期跟进（供应商未到货跟催）
 *
 * 位置：采购下单之后、入库之前。这页回答「哪些采购行该到没到、催了几次、供应商承诺什么时候给」。
 * 上游是采购单明细 `cljhcgdnr`（订货量 cgsl / 收货量 shsl / 需求日 cgqx），
 * 下游是入库单 `clrkdml`。
 *
 * 数据事实（2026-12-04 实测）：
 *   · 未收满行 **688 条 / 74 家供应商**，**全部处于逾期**，最长逾期 **717 天**，
 *     未到量合计 **385,318.73**。
 *   · 逾期分档：0-7 天 15 条、8-30 天 62 条、31-90 天 74 条、**90 天以上 537 条（78%）**。
 *     也就是说这不是"正常在途跟单"，而是**一大批长期僵尸未到货**，先要判断是漏关单还是真缺货。
 *   · 材料名在原表上没有（`cljhcgdnr` 只有规格 `wlgg`），已按 `cldm` 从 `pubclxx.clmc` 补，
 *     补上 8,282/9,209。
 *
 * 写通道：`POST delivery/supplier-followup/{id}/followup`（id 形如 采购单号#行号），
 * 记「承诺交期 + 跟进备注」，带 history（按上限留存）。这是真实写通道，不是摆设。
 */

export interface FollowupItem {
  id: string;
  supplierCode: string;
  supplierName: string;
  nameMissing: boolean;
  poNo: string;
  materialCode: string;
  materialName: string;
  spec: string;
  qty: number;
  receivedQty: number;
  openQty: number;
  unit: string;
  unitPrice: number;
  requiredDate: string;
  promisedDate: string | null;
  lastFollowupAt: string | null;
  lastNote: string | null;
  delayDays: number;
  status: 'overdue' | 'promised' | 'pending';
  source: string;
}

export interface FollowupStats {
  overdue: number;
  promised: number;
  pending: number;
  suppliers: number;
  totalLines: number;
  totalOpenQty: number;
  buckets: { d7: number; d30: number; d90: number; over90: number };
  maxDelayDays: number;
}

export interface FollowupListResult {
  items: FollowupItem[];
  total: number;
  page: number;
  pageSize: number;
  asOf: string;
  stats: FollowupStats;
  supplierOptions: Array<{ code: string; name: string; lines: number }>;
  dirtyDates: number;
  filters?: { status?: string | null; supplierCode?: string | null; keyword?: string | null };
  note?: string;
}

export interface SubmitFollowupResult {
  ok: boolean;
  id: string;
  promisedDate?: string | null;
  followedAt?: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export interface HttpClientLike {
  get<T>(path: string, query?: Record<string, string | number>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export const ENDPOINT = '/api/tnet/delivery/supplier-followup';

export const ErrorCodes = {
  INVALID_ID: 'E_INVALID_ID',
  INVALID_NOTE: 'E_INVALID_NOTE',
  INVALID_DATE: 'E_INVALID_DATE',
  NETWORK: 'E_NETWORK',
} as const;

// P10/F33：note 数字改为 viewNote(stats) 现算（原誊 688 快照）。
export const VIEWS: ReadonlyArray<{ id: string; label: string }> = [
  { id: '', label: '全部未收满' },
  { id: 'overdue', label: '已逾期' },
  { id: 'promised', label: '已承诺' },
  { id: 'pending', label: '未到期' },
];

export function viewNote(id: string, stats: FollowupStats | null): string {
  const n = (v: number | undefined | null): string =>
    typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—';
  switch (id) {
    case '':
      return `${n(stats?.totalLines)} 条采购行收不满（shsl < cgsl），按需求日升序`;
    case 'overdue':
      return '需求日已过且供应商还没给承诺交期';
    case 'promised':
      return '已登记供应商承诺交期，等下一次跟进';
    case 'pending':
      return '需求日还没到';
    default:
      return '';
  }
}

/** 逾期分档语义：超过 90 天基本不是"在途"，要判断是否漏关单。 */
export function delayLevel(days: number): 'ok' | 'warn' | 'danger' | 'stale' {
  if (days <= 0) return 'ok';
  if (days <= 30) return 'warn';
  if (days <= 90) return 'danger';
  return 'stale';
}

export function delayLabel(days: number): string {
  if (days <= 0) return '未到期';
  const lvl = delayLevel(days);
  if (lvl === 'stale') return `${days} 天（僵尸未到货）`;
  return `${days} 天`;
}

/**
 * 本地日期 YYYY-MM-DD。
 * 不能用 toISOString().slice(0,10)：那是 UTC 日期，东八区早上 8 点前会差一天，
 * 导致"今天"被算成昨天、承诺交期校验放行一个已经过去的日期。
 */
export function localToday(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** 跟进登记入参校验：note 必填；承诺交期若填必须 YYYY-MM-DD 且不早于今天。 */
export function validateFollowup(
  id: string,
  note: string,
  promisedDate: string,
  today = localToday(),
): ApiErrorShape | null {
  if (!id || !/^.+#.+$/.test(id)) {
    return { code: ErrorCodes.INVALID_ID, message: '跟进对象 id 需形如 采购单号#行号' };
  }
  if (!note.trim()) {
    return { code: ErrorCodes.INVALID_NOTE, message: '请填写跟进内容（联系了谁、说了什么）' };
  }
  if (note.trim().length > 200) {
    return { code: ErrorCodes.INVALID_NOTE, message: '跟进内容不要超过 200 字' };
  }
  if (promisedDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(promisedDate)) {
      return { code: ErrorCodes.INVALID_DATE, message: '承诺交期格式应为 YYYY-MM-DD' };
    }
    if (promisedDate < today) {
      return { code: ErrorCodes.INVALID_DATE, message: `承诺交期不能早于今天（${today}）` };
    }
  }
  return null;
}

export function createDefaultHttp(baseUrl = ''): HttpClientLike {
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

function fmtQty(v: number): string {
  if (!Number.isFinite(v)) return '—';
  if (Math.abs(v) >= 1e4) return `${(v / 1e4).toFixed(1)} 万`;
  return v.toFixed(2);
}

const PAGE_SIZE = 20;

export interface SupplierDeliveryFollowupWorkspaceProps {
  /** 合并页内渲染：撤掉旧跨页页签与自写采购链，段导航由合并页统一给出 */
  embedded?: boolean;
  http?: HttpClientLike;
  initialSupplierCode?: string;
}

export function SupplierDeliveryFollowupWorkspace(
  props: SupplierDeliveryFollowupWorkspaceProps,
): React.ReactElement {
  const embedded = Boolean(props.embedded);
  const http = useMemo<HttpClientLike>(() => props.http ?? createDefaultHttp(''), [props.http]);

  const [rows, setRows] = useState<FollowupItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [stats, setStats] = useState<FollowupStats | null>(null);
  const [supplierOptions, setSupplierOptions] = useState<Array<{ code: string; name: string; lines: number }>>([]);
  const [asOf, setAsOf] = useState<string>('');
  const [dirtyDates, setDirtyDates] = useState<number>(0);
  const [note, setNote] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [status, setStatus] = useState<string>('');
  const [supplierCode, setSupplierCode] = useState<string>(props.initialSupplierCode ?? '');
  const [keyword, setKeyword] = useState<string>('');
  const [applied, setApplied] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);

  const [target, setTarget] = useState<FollowupItem | null>(null);
  const [formNote, setFormNote] = useState<string>('');
  const [formDate, setFormDate] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [formError, setFormError] = useState<ApiErrorShape | null>(null);
  const [msg, setMsg] = useState<string>('');

  const load = useCallback(
    async (p: number, st: string, sup: string, kw: string): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const res = await http.get<FollowupListResult>(ENDPOINT, {
          page: p,
          pageSize: PAGE_SIZE,
          ...(st ? { status: st } : {}),
          ...(sup ? { supplierCode: sup } : {}),
          ...(kw ? { keyword: kw } : {}),
        });
        setRows(res.items ?? []);
        setTotal(res.total ?? 0);
        setStats(res.stats ?? null);
        setSupplierOptions(res.supplierOptions ?? []);
        setAsOf(res.asOf ?? '');
        setDirtyDates(res.dirtyDates ?? 0);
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
    void load(page, status, supplierCode, applied);
  }, [load, page, status, supplierCode, applied]);

  const openForm = (item: FollowupItem): void => {
    setTarget(item);
    setFormNote('');
    setFormDate(item.promisedDate ?? '');
    setFormError(null);
    setMsg('');
  };

  const submit = useCallback(async (): Promise<void> => {
    if (!target) return;
    setFormError(null);
    setMsg('');
    const bad = validateFollowup(target.id, formNote, formDate);
    if (bad) {
      setFormError(bad);
      return;
    }
    setSaving(true);
    try {
      await http.post<SubmitFollowupResult>(
        `${ENDPOINT}/${encodeURIComponent(target.id)}/followup`,
        { note: formNote.trim(), ...(formDate ? { promisedDate: formDate } : {}) },
      );
      setMsg(`已登记跟进：${target.poNo}#${target.id.split('#')[1]}`);
      setTarget(null);
      await load(page, status, supplierCode, applied);
    } catch (err) {
      setFormError(normalizeError(err));
    } finally {
      setSaving(false);
    }
  }, [http, target, formNote, formDate, load, page, status, supplierCode, applied]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const activeView = VIEWS.find((v) => v.id === status) ?? VIEWS[0];
  const staleRatio = stats && stats.totalLines > 0 ? stats.buckets.over90 / stats.totalLines : 0;

  return (
    <div className="supplier-followup-page" data-testid="supplier-followup-page">
      <ProtoPage
        eyebrow="交期跟进"
        title="采购交期跟进"
        hint={
          <>
            采购行下过单但没收满（收货量 &lt; 订货量）的都在这里，按需求日从早到晚排。
            共 <strong>{stats?.totalLines ?? 0}</strong> 条、{stats?.suppliers ?? 0} 家供应商、未到量合计{' '}
            <strong>{fmtQty(stats?.totalOpenQty ?? 0)}</strong>，基准日 {asOf || '—'}。
          </>
        }
        tabs={embedded ? undefined : [
          { label: '采购单评审', path: '/purchase/order-review' },
          { label: '同物料多供应商比价', path: '/purchase/supplier-comparison' },
          { label: '采购交期跟进（本步骤）', path: '/purchase/delivery-followup', current: true },
          { label: '采购到货跟进', path: '/purchase/journeys' },
        ]}
        stepLabel={embedded ? undefined : { title: '采购链', note: '比价 → 评审批准 → 下单 → 交期跟进 → 到货' }}
        steps={embedded ? undefined : [
          { title: '来价与比价', owner: '采购', state: 'done' },
          { title: '评审批准', owner: '采购 / 财务', state: 'done' },
          { title: '采购下单', owner: '采购', state: 'done' },
          { title: '交期跟进', owner: '采购 / 供应商', state: 'current' },
          { title: '到货收货', owner: '仓库' },
        ]}
      >

      <div className="status-line">
        <span>
          <i className="dot amber" />
          已逾期 {stats?.overdue ?? 0}
        </span>
        <span>
          <i className="dot green" />
          已承诺 {stats?.promised ?? 0}
        </span>
        <span>
          <i className="dot" />
          未到期 {stats?.pending ?? 0}
        </span>
        <span>
          <i className="dot amber" />
          90 天以上 {stats?.buckets.over90 ?? 0}
        </span>
        <span>
          <i className="dot" />
          最长逾期 {stats?.maxDelayDays ?? 0} 天
        </span>
        {dirtyDates > 0 && (
          <span>
            <i className="dot" />
            脏日期剔除 {dirtyDates} 行
          </span>
        )}
      </div>

      {staleRatio >= 0.5 && (
        <div className="notice">
          <strong>{Math.round(staleRatio * 100)}% 的未收满行逾期超过 90 天</strong>
          （{stats?.buckets.over90} / {stats?.totalLines}）。这不是"在途跟单"，
          大部分是历史采购行从未关闭 —— 先判断是漏关单还是真缺货，再决定继续催还是关单。
        </div>
      )}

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
            key={v.id || 'all'}
            type="button"
            className={v.id === status ? undefined : 'ghost'}
            aria-pressed={v.id === status}
            onClick={() => {
              setStatus(v.id);
              setPage(1);
            }}
          >
            {v.label}
          </button>
        ))}
        <label htmlFor="sf-supplier">供应商</label>
        <select
          id="sf-supplier"
          value={supplierCode}
          onChange={(e) => {
            setSupplierCode(e.target.value);
            setPage(1);
          }}
        >
          <option value="">全部供应商</option>
          {supplierOptions.map((s) => (
            <option key={s.code} value={s.code}>
              {s.name || s.code}（{s.lines} 行）
            </option>
          ))}
        </select>
        <label htmlFor="sf-kw">搜索</label>
        <input
          id="sf-kw"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="采购单号 / 物料 / 材料名"
          autoComplete="off"
        />
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
        {(applied || supplierCode || status) && (
          <button
            type="button"
            className="ghost"
            onClick={() => {
              setKeyword('');
              setApplied('');
              setSupplierCode('');
              setStatus('');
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
        title={`未收满清单 · ${activeView.label}`}
        lead={<>{viewNote(activeView.id, stats)}</>}
        meta={`${stats?.totalLines ?? 0} 条未收满`}
        aside={
          <>
            <small>下一步</small>
            <strong>先处理逾期的</strong>
            <p>登记跟进时填的承诺交期不能早于今天——填过去的日期等于承认「承诺了又逾期」，会让状态从「已逾期」变成「已承诺」而掩盖问题。</p>
            <a className="button" href="#/purchase/journeys">看到货跟进</a>
          </>
        }
      >
        <p className="subtle">{viewNote(activeView.id, stats)}</p>

        <div className="table-scroll">
          <table data-testid="followup-table">
            <thead>
              <tr>
                <th>采购单</th>
                <th>供应商</th>
                <th>材料</th>
                <th>规格</th>
                <th className="number">订货</th>
                <th className="number">已收</th>
                <th className="number">未到</th>
                <th>需求日</th>
                <th className="number">逾期</th>
                <th>承诺交期</th>
                <th>最近跟进</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {rows.length > 0 ? (
                rows.map((r) => (
                  <tr key={r.id} data-testid={`followup-row-${r.id}`}>
                    <td>{r.poNo}</td>
                    <td>
                      {r.supplierCode ? (
                        <>
                          {r.supplierName || r.supplierCode}
                          {r.nameMissing && <span className="subtle">（名称查不到）</span>}
                        </>
                      ) : (
                        <span className="subtle">未填供应商</span>
                      )}
                    </td>
                    <td>{r.materialName || <span className="subtle">{r.materialCode}</span>}</td>
                    <td>{r.spec || '—'}</td>
                    <td className="number">
                      {r.qty} {r.unit}
                    </td>
                    <td className="number">{r.receivedQty}</td>
                    <td className="number">
                      <strong>{r.openQty}</strong>
                    </td>
                    <td>{r.requiredDate || '—'}</td>
                    <td className="number">
                      {r.status === 'promised' ? (
                        <span className="subtle">已承诺</span>
                      ) : (
                        delayLabel(r.delayDays)
                      )}
                    </td>
                    <td>{r.promisedDate || <span className="subtle">未承诺</span>}</td>
                    <td>
                      {r.lastFollowupAt ? (
                        <span>
                          {r.lastFollowupAt.slice(0, 10)}
                          {r.lastNote && <span className="subtle"> · {r.lastNote}</span>}
                        </span>
                      ) : (
                        <span className="subtle">从未跟进</span>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className={target?.id === r.id ? undefined : 'ghost'}
                        onClick={() => openForm(r)}
                      >
                        跟进
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={12} className="subtle">
                    {loading ? '正在读取…' : '没有匹配的采购行'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pager" role="group" aria-label="采购行分页">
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
            共 {total} 条 · 每页 {PAGE_SIZE} 条
          </span>
        </div>
      </ProtoSection>

      <ProtoSection title={`登记跟进${target ? ` · ${target.poNo}` : ''}`} bleed={false} meta="写新台账">
        {target ? (
          <>
            <p className="subtle">
              {target.supplierName || target.supplierCode}｜{target.materialName || target.materialCode}{' '}
              {target.spec}｜订货 {target.qty} {target.unit} / 已收 {target.receivedQty} / 未到{' '}
              <strong>{target.openQty}</strong>｜需求日 {target.requiredDate}｜逾期 {target.delayDays} 天
            </p>
            <form
              className="toolbar"
              data-testid="followup-form"
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
            >
              <label htmlFor="sf-note">跟进内容</label>
              <input
                id="sf-note"
                value={formNote}
                onChange={(e) => {
                  setFormNote(e.target.value);
                  setFormError(null);
                }}
                placeholder="例如 电话联系张工，答复本周五发货"
                autoComplete="off"
              />
              <label htmlFor="sf-date">承诺交期</label>
              <input
                id="sf-date"
                type="date"
                value={formDate}
                onChange={(e) => {
                  setFormDate(e.target.value);
                  setFormError(null);
                }}
              />
              <button type="submit" disabled={saving}>
                {saving ? '提交中…' : '保存跟进'}
              </button>
              <button
                type="button"
                className="ghost"
                onClick={() => {
                  setTarget(null);
                  setFormError(null);
                }}
              >
                取消
              </button>
            </form>
          </>
        ) : (
          <p className="subtle">先在上面的清单里点某一行的「跟进」。</p>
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
          跟进记录写本系统记录（带 history，按上限留存），不改现有采购单。
          登记后该行的状态会从「已逾期」变成「已承诺」。
        </p>
      </ProtoSection>

      <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
        <dl className="kv">
          <dt>只列未收满行</dt>
          <dd>
            筛选条件是 <code>shsl &lt; cgsl</code>（收货数量小于采购数量）。
            已收满的行不进这页 —— 它们该去入库台账看。
          </dd>
          <dt>供应商代码取 khdm</dt>
          <dd>
            <code>采购到货明细</code> 在字典里标的是"客户代码"（通用写法），
            但实测绝大多数行是 <code>khlb=02</code>（纯供应商）、少部分是 <code>03</code>（兼有），
            没有一行是纯客户 —— 所以它在采购明细上装的就是供应商。
            <code>工序代码</code>（工序）在采购行上实测全空，不能用。
          </dd>
          <dt>有若干行没填供应商</dt>
          <dd>
            未收满行里有少量 <code>客户编码</code> 为空 —— 不是名字查不到，是采购行本身没填供应商。
            客户主数据 <code>客户档案</code> 的简称/全称覆盖完整，所以只要有代码就一定查得到名字。
            这些行显示「未填供应商」，需要回现有系统补录。
          </dd>
          <dt>材料名是补出来的</dt>
          <dd>
            采购明细只有规格 <code>物料规格</code>（如 125mm、R2*4*8*50 2F），没有材料名称。
            名称按 <code>物料代码</code> 从 <code>物料档案</code> 补，命中 8,282/9,209。
            补不到的显示物料代码，不猜。
          </dd>
          <dt>为什么逾期超 90 天的占比高</dt>
          <dd>
            未收满行里有相当一部分逾期超过 90 天。这说明这批不是"在途货物"，
            而是历史采购行从未关闭或从未到货。先判断是漏关单（应关单）还是真缺货（应继续催），
            不要一上来就逐条打电话。
          </dd>
          <dt>承诺交期不能填过去</dt>
          <dd>
            登记跟进时可以填供应商承诺的交期，但不能早于今天 —— 填一个过去的日期等于承认
            "承诺了但已经又逾期了"，会让状态从"已逾期"变成"已承诺"而掩盖问题。
          </dd>
        </dl>
        {note && <p className="subtle">{note}</p>}
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default SupplierDeliveryFollowupWorkspace;
