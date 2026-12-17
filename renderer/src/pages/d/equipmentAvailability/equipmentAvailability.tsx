import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

/**
 * 设备台账与部门分布（原「设备可用性」）
 *
 * 这页原来叫「设备可用性」，用 `syzt`（使用状态）+ 未完成报修来判断某台设备能不能用。
 * 2026-12-04 核实后发现这个判断做不出来：
 *
 *   ① `pubsbxx.syzt` **100 行全是 01**，老库没有码值字典 —— 没有"停用"这个状态可读，
 *      "可用性"永远是 true。
 *   ② 原来按 `sbbh` 读主键，但 `sbbh` 只有 83/100 有值，另 17 行的代码只在 `sbdm`
 *      （100/100）。同一台设备两字段值相同，所以统一以 `sbdm` 为主键。
 *   ③ **这 100 行里有 4 家外协厂**：1001 林骏 / 1002 龙翔铝型材 / 1003 凯捷新铝业 /
 *      JD01 俊德（这四行 `bmdm` 为空）。所以"100 台设备"是错的，实际 96 台 + 4 家外协。
 *
 * 真正可用的管理信息在别处，这页就展示这些：
 *   · `bmdm` 部门分布：制造二科(加工) 71 / 制造一科(挤压) 19 / 制造三科(喷涂) 2 /
 *     制造四科(全检) 2 / 生产部 1 / 技术科 1
 *   · `careDays` 保养周期：只有 18 台设了，82 台没设；其中 9999 / 36500 天
 *     （27 年 / 100 年）实为"不保养"的写法
 *   · `pubsbGy` 设备-工序关系：35 条 / 25 台 / 13 个工序 —— 设备本身 `gydm` 是 0/100 空的
 */

export interface EquipmentRow {
  id: string;
  equipmentCode: string;
  equipmentName: string;
  spec: string;
  deptCode: string;
  deptName: string;
  isVendor: boolean;
  careDays: number;
  careStatus: 'set' | 'missing' | 'abnormal';
  processCount: number;
  processes: string[];
  statusRaw: string;
  boughtAt: string;
}

export interface DeptStat {
  code: string;
  name: string;
  count: number;
}

export interface EquipmentSummary {
  rows: number;
  equipment: number;
  vendors: number;
  careSet: number;
  careMissing: number;
  careAbnormal: number;
  processLinks: number;
  processLinkedDevices: number;
  processCount: number;
}

export interface EquipmentListResponse {
  items: EquipmentRow[];
  total: number;
  page: number;
  pageSize: number;
  summary: EquipmentSummary;
  deptStats: DeptStat[];
  careAbnormalItems: Array<{ code: string; name: string; careDays: number }>;
  filters?: { view?: string; keyword?: string | null };
  note?: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export const ENDPOINT = '/api/tnet/page/equipmentAvailability';

export const ErrorCodes = {
  NETWORK: 'E_NETWORK',
} as const;

// P10/F33：note 数字改为 viewNote(summary) 现算（原誊 96/4 快照）。
export const VIEWS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'all', label: '全部' },
  { id: 'equipment', label: '生产设备' },
  { id: 'vendor', label: '外协厂' },
  { id: 'care-missing', label: '未设保养' },
  { id: 'care-abnormal', label: '保养异常' },
];

export function viewNote(id: string, summary: EquipmentSummary | null): string {
  const n = (v: number | undefined | null): string =>
    typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—';
  switch (id) {
    case 'all':
      return `${n(summary?.equipment)} 台设备 + ${n(summary?.vendors)} 家外协厂，按部门与代码排序`;
    case 'equipment':
      return `有归属部门的设备（${n(summary?.equipment)} 台）`;
    case 'vendor':
      return `无部门、名称是厂名的 ${n(summary?.vendors)} 行：林骏 / 龙翔铝型材 / 凯捷新铝业 / 俊德`;
    case 'care-missing':
      return 'careDays 为 0：没有保养周期，也就无法算逾期';
    case 'care-abnormal':
      return 'careDays ≥ 9999 天（27 年 / 100 年），实为"不保养"的写法';
    default:
      return '';
  }
}

/** 保养周期语义：>=9999 天不是"很久保养一次"，而是"不保养"。 */
export function careLabel(row: EquipmentRow): string {
  if (row.careStatus === 'abnormal') return `${row.careDays} 天（实为不保养）`;
  if (row.careStatus === 'missing') return '未设';
  return `${row.careDays} 天`;
}

/** 外协厂判定：无部门 + 名称不像设备。列出以厂名结尾的几种情况便于页面提示。 */
export function looksLikeVendor(name: string): boolean {
  return /(铝业|铝型材|金属|科技|实业|五金|模具)/.test(name);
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

const PAGE_SIZE = 20;

export interface EquipmentAvailabilityPageProps {
  http?: HttpClient;
}

export function EquipmentAvailabilityPage(props: EquipmentAvailabilityPageProps): React.ReactElement {
  const http = useMemo<HttpClient>(() => props.http ?? createDefaultHttp(''), [props.http]);

  const [rows, setRows] = useState<EquipmentRow[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [summary, setSummary] = useState<EquipmentSummary | null>(null);
  const [deptStats, setDeptStats] = useState<DeptStat[]>([]);
  const [abnormal, setAbnormal] = useState<Array<{ code: string; name: string; careDays: number }>>([]);
  const [note, setNote] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [view, setView] = useState<string>('all');
  const [keyword, setKeyword] = useState<string>('');
  const [applied, setApplied] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);

  const load = useCallback(
    async (targetPage: number, targetView: string, kw: string): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const res = await http.get<EquipmentListResponse>(ENDPOINT, {
          page: targetPage,
          pageSize: PAGE_SIZE,
          view: targetView,
          ...(kw ? { keyword: kw } : {}),
        });
        setRows(res.items ?? []);
        setTotal(res.total ?? 0);
        setSummary(res.summary ?? null);
        setDeptStats(res.deptStats ?? []);
        setAbnormal(res.careAbnormalItems ?? []);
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

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const activeView = VIEWS.find((v) => v.id === view) ?? VIEWS[0];
  const maxDept = Math.max(1, ...deptStats.map((d) => d.count));

  return (
    <div className="equipment-ledger-page" data-testid="equipment-availability-page">
      <ProtoPage
        eyebrow="EQ-01 / 设备身份与分布"
        title="设备台账与部门分布"
        hint={
          <>
            设备主数据 <code>设备台账</code> 共 {summary?.rows ?? 0} 行，其中{' '}
            <strong>{summary?.equipment ?? 0} 台是生产设备</strong>、{summary?.vendors ?? 0} 行是外协厂（无部门）。
            这页回答：设备都在哪个科室、有没有保养周期、哪些设备挂了工序。
          </>
        }
        tabs={[
          { label: '设备台账与部门分布（本步骤）', path: '/equipment/ledger', current: true },
          { label: '设备任务路线', path: '/equipment/task-route' },
          { label: '设备保养旅程', path: '/equipment/maintenance-journey' },
        ]}
        stepLabel={{ title: '设备链', note: '身份定义 → 容量池 → 资格 → 维护 → 现场数据' }}
        steps={[
          { title: '身份与定义', owner: '设备', state: 'current' },
          { title: '容量与日历', owner: '设备 / 计划' },
          { title: '投用与资格', owner: '设备 / 质量' },
          { title: '维护与维修', owner: '设备' },
          { title: '现场数据', owner: '车间' },
        ]}
      >

      <div className="status-line">
        <span>
          <i className="dot green" />
          生产设备 {summary?.equipment ?? 0}
        </span>
        <span>
          <i className="dot" />
          外协厂 {summary?.vendors ?? 0}
        </span>
        <span>
          <i className="dot" />
          部门 {deptStats.length} 个
        </span>
        <span>
          <i className="dot amber" />
          未设保养 {summary?.careMissing ?? 0}
        </span>
        <span>
          <i className="dot amber" />
          保养异常 {summary?.careAbnormal ?? 0}
        </span>
        <span>
          <i className="dot" />
          挂工序 {summary?.processLinkedDevices ?? 0} 台 / {summary?.processCount ?? 0} 个工序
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
        <label htmlFor="eq-kw">搜索</label>
        <input
          id="eq-kw"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="设备代码 / 名称"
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

      <ProtoSection title="部门分布" bleed={false} meta="设备在哪个科室">
        <p className="subtle">按 <code>部门代码</code> 统计，只含有部门的 {summary?.equipment ?? 0} 台。</p>
        <div className="table-scroll">
          <table data-testid="dept-table" data-no-pager>
            <thead>
              <tr>
                <th>部门代码</th>
                <th>部门</th>
                <th className="number">设备数</th>
                <th>分布</th>
              </tr>
            </thead>
            <tbody>
              {deptStats.length > 0 ? (
                deptStats.map((d) => (
                  <tr key={d.code}>
                    <td>{d.code}</td>
                    <td>{d.name}</td>
                    <td className="number">{d.count}</td>
                    <td>
                      <span
                        aria-hidden="true"
                        style={{
                          display: 'inline-block',
                          height: 10,
                          width: `${Math.round((d.count / maxDept) * 180)}px`,
                          background: 'var(--accent, #2f6feb)',
                          borderRadius: 2,
                        }}
                      />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="subtle">
                    {loading ? '正在读取…' : '没有部门数据'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {abnormal.length > 0 && (
          <div className="notice">
            保养周期异常 {abnormal.length} 行：
            {abnormal.map((a) => `${a.code} ${a.name}（${a.careDays} 天）`).join('、')}
            —— 9999 天以上不是"很久保养一次"，而是把"不保养"填成了天数。
          </div>
        )}
      </ProtoSection>

      <ProtoSection
        title={`设备清单 · ${activeView.label}`}
        lead={<>设备状态是好几层叠起来的：资料、能力、资格、当前占用、维护计划。<strong>本步效力不代其它状态</strong>——登记了保养计划不代表这台机现在可用。</>}
        meta={`${summary?.equipment ?? 0} 台生产设备`}
        aside={
          <>
            <small>下一步</small>
            <strong>修好了 ≠ 能开 ≠ 空着</strong>
            <p>排程要同时看资料、能力、资格、占用、维护五层；少看一层，排上去就开不了，早会就得重排。</p>
            <a className="button" href="#/equipment/task-route">看设备任务路线</a>
          </>
        }
      >
        <p className="subtle">{viewNote(activeView.id, summary)}</p>

        <div className="table-scroll">
          <table data-testid="equipment-table">
            <thead>
              <tr>
                <th>代码</th>
                <th>名称</th>
                <th>规格</th>
                <th>部门</th>
                <th>保养周期</th>
                <th>挂工序</th>
                <th>状态原值</th>
              </tr>
            </thead>
            <tbody>
              {rows.length > 0 ? (
                rows.map((r) => (
                  <tr key={r.id} data-testid={`equipment-row-${r.equipmentCode}`}>
                    <td>{r.equipmentCode}</td>
                    <td>
                      {r.equipmentName}
                      {r.isVendor && looksLikeVendor(r.equipmentName) && (
                        <span className="subtle">（外协厂）</span>
                      )}
                    </td>
                    <td>{r.spec || '—'}</td>
                    <td>{r.deptName || <span className="subtle">无部门</span>}</td>
                    <td>{careLabel(r)}</td>
                    <td>
                      {r.processCount > 0 ? (
                        <span>
                          {r.processCount} 个（{r.processes.join('/')}）
                        </span>
                      ) : (
                        <span className="subtle">未挂</span>
                      )}
                    </td>
                    <td>{r.statusRaw || '—'}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="subtle">
                    {loading ? '正在读取…' : '没有匹配的设备'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pager" role="group" aria-label="设备分页">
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
            共 {total} 行 · 每页 {PAGE_SIZE} 行
          </span>
        </div>
      </ProtoSection>

      <ProtoSection title="这页为什么不算「可用性」" bleed={false} meta="口径说明">
        <dl className="kv">
          <dt>状态字段没有区分度</dt>
          <dd>
            <code>设备台账</code>（使用状态）<strong>{summary?.rows ?? '—'} 行全是 01</strong>，
            现有数据没有码值字典。没有"停用/维修中"可读，算出来的"可用性"永远是 100%，
            没有管理意义。所以这页不做可用率，只陈列台账事实。
          </dd>
          <dt>设备表里混着外协厂</dt>
          <dd>
            {summary?.rows ?? '—'} 行里有 {summary?.vendors ?? '—'} 行没有部门、名称是厂名：1001 林骏、1002 龙翔铝型材、1003 凯捷新铝业、
            JD01 俊德。它们出现在设备表里，会让"设备总数"虚高 {summary?.vendors ?? '—'} 台，
            按部门统计时也会莫名少 {summary?.vendors ?? '—'} 台。页面把这 {summary?.vendors ?? '—'} 行单独标出来。
          </dd>
          <dt>保养周期多数没设</dt>
          <dd>
            只有 {summary?.careSet ?? '—'} 台填了 <code>保养周期</code>，其余 {summary?.careMissing ?? '—'} 台为 0 —— 没有周期就算不出"该保养了"。
            另外 3 行填的是 9999 / 36500 天（27 年 / 100 年），实质是把"不保养"写成了大数字，
            不能当成正常周期。
          </dd>
          <dt>设备本身不带工序</dt>
          <dd>
            <code>设备台账</code> <strong>0/100 有值</strong>，设备与工序的关系在
            <code>设备工艺</code>（35 条 / 25 台 / 13 个工序）。所以"这台设备能做什么"
            要去 <code>设备工艺</code> 查，不是读设备表。
          </dd>
        </dl>
        {note && <p className="subtle">{note}</p>}
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default EquipmentAvailabilityPage;
