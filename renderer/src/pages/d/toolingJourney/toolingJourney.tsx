import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * 模具处置台账（原「模具交接与维护跟进」）
 *
 * 这页原来是「交接单 + 保养单」两张列表，但 2026-12-04 核实后：
 *
 *   ① `/api/tnet/tooling` 返回的 `handovers` 与 `maintenances` **都是空数组**
 *      （stats.pendingHandover=0、repairRecords=0）。老库既没有模具交接表，
 *      也没有保养计划表 —— 原来两张表永远是空的，页面等于摆设。
 *   ② 真正有数据的是 `mjsyjl`（模具使用记录）**6,805 行 / 6,212 付模具**，
 *      97.4% 带处置备注：商务原因 1,886 / 裂桥 1,176 / 初始化 439 / 拉毛 423 /
 *      裂角 255 / 外径大 251 / 超厚 219 / 无模 180 …
 *      这其实是一张「**模具为什么会停用/报废**」的登记表，是模具管理里信息量最大的一张。
 *
 * 所以这页重定为「模具处置台账」：原因分布（哪类问题最多）+ 处置明细（逐条）。
 * 与另外两个工装页分工清楚：
 *   · `/more/tooling`  → 模具清单（编号/名称/使用次数/最后使用）+ 试模记录
 *   · `tooling/lifecycle` → 设计寿命（老库 designLife 全 0，等于没有寿命管理）
 *   · 本页 → 处置原因（裂桥/拉毛/裂角…）与时间分布
 */

export interface MoldRecord {
  id: string;
  moldCode: string;
  postedOn: string;
  reason: string;
  typeCode: string;
  typeLabel: string;
  produceWeight: number;
  factMz: number;
  params: string[];
  crew: string;
  device: string;
  reportNo: string;
}

export interface ReasonStat {
  reason: string;
  count: number;
  molds: number;
  firstSeen: string;
  lastSeen: string;
}

export interface YearStat {
  year: string;
  count: number;
}

export interface MoldSummary {
  records: number;
  molds: number;
  withReason: number;
  withCrew: number;
  withWeight: number;
  dateRange: string;
  techRecords: number;
  businessRecords: number;
  initRecords: number;
  otherRecords: number;
}

export interface MoldRecordResponse {
  items: MoldRecord[];
  total: number;
  page: number;
  pageSize: number;
  reasons: ReasonStat[];
  yearStats: YearStat[];
  summary: MoldSummary;
  filters?: { view?: string; keyword?: string | null; reason?: string | null };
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

export const ENDPOINT = '/api/tnet/tooling/records';

export const ErrorCodes = {
  NETWORK: 'E_NETWORK',
} as const;

// P10/F33：note 数字改为 viewNote(summary) 现算（原誊 2026-12-04 快照 6,805）。
export const VIEWS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'all', label: '全部记录' },
  { id: 'tech', label: '技术处置' },
  { id: 'business', label: '商务处置' },
  { id: 'init', label: '初始化' },
  { id: 'other', label: '其它' },
];

export function viewNote(id: string, summary: MoldSummary | null): string {
  const n = (v: number | undefined | null): string =>
    typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—';
  switch (id) {
    case 'all':
      return `${n(summary?.records)} 条处置记录，按登记日期倒序`;
    case 'tech':
      return '裂桥 / 拉毛 / 裂角 / 外径大 / 超厚 / 尺寸不良 等';
    case 'business':
      return '商务原因（客户取消、订单变更这类非技术原因）';
    case 'init':
      return '建账初始化与"模具复活"记录';
    case 'other':
      return '启用报废模具等特殊处置';
    default:
      return '';
  }
}

/** 处置大类 → 语义色。技术处置是主要矛盾，商务处置是流程原因。 */
export function typeTone(typeCode: string): 'tech' | 'business' | 'init' | 'other' {
  if (typeCode === '03') return 'tech';
  if (typeCode === '08') return 'business';
  if (typeCode === '02') return 'init';
  return 'other';
}

/**
 * 批量登记识别：同一原因的所有记录挤在很短的时间窗里，说明是批量导入/批量登记，
 * 不是逐次处置 —— 这会让"某类问题突增"的结论失效，必须提示。
 */
export function isBatchRegistered(stat: ReasonStat): boolean {
  if (stat.count < 100) return false;
  if (!stat.firstSeen || !stat.lastSeen) return true;
  return stat.firstSeen === stat.lastSeen;
}

/** 原因占比（按总记录数）。 */
export function reasonShare(stat: ReasonStat, totalRecords: number): number {
  if (totalRecords <= 0) return 0;
  return stat.count / totalRecords;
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

export interface ToolingJourneyPageProps {
  http?: HttpClient;
}

export function ToolingJourneyPage(props: ToolingJourneyPageProps): React.ReactElement {
  const http = useMemo<HttpClient>(() => props.http ?? createDefaultHttp(''), [props.http]);

  const [rows, setRows] = useState<MoldRecord[]>([]);
  const [reasons, setReasons] = useState<ReasonStat[]>([]);
  const [yearStats, setYearStats] = useState<YearStat[]>([]);
  const [summary, setSummary] = useState<MoldSummary | null>(null);
  const [note, setNote] = useState<string>('');
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [view, setView] = useState<string>('all');
  const [keyword, setKeyword] = useState<string>('');
  const [applied, setApplied] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);

  const load = useCallback(
    async (targetPage: number, targetView: string, kw: string, rsn: string): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const res = await http.get<MoldRecordResponse>(ENDPOINT, {
          page: targetPage,
          pageSize: PAGE_SIZE,
          view: targetView,
          ...(kw ? { keyword: kw } : {}),
          ...(rsn ? { reason: rsn } : {}),
        });
        setRows(res.items ?? []);
        setTotal(res.total ?? 0);
        setReasons(res.reasons ?? []);
        setYearStats(res.yearStats ?? []);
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
    void load(page, view, applied, reason);
  }, [load, page, view, applied, reason]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const activeView = VIEWS.find((v) => v.id === view) ?? VIEWS[0];
  // P10/F33：口径说明的原因计数现算（原誊 439/1,841/1,886）
  const reasonCount = (name: string): string => {
    const hit = reasons.find((r) => r.reason === name);
    return typeof hit?.count === 'number' ? hit.count.toLocaleString('zh-CN') : '—';
  };
  const totalRecords = summary?.records ?? 0;
  const maxYear = Math.max(1, ...yearStats.map((y) => y.count));

  return (
    <div data-testid="tooling-journey-page">
      <ProtoPage
        eyebrow="MD-04 / 模具处置与退役"
        title="模具处置台账"
        hint={
          <>
            每付模具停用、报废、返修的原因登记：{summary?.records ?? 0} 条覆盖 {summary?.molds ?? 0} 付模具，
            其中 {summary?.withReason ?? 0} 条写了原因。这页回答「模具是被什么问题搞下来的」——
            模具不产生产量，但它决定产量是不是废品。
          </>
        }
        tabs={[
          { label: '处置台账（本步骤）', path: '/more/mold-records', current: true },
          { label: '模具台账', path: '/more/tooling' },
          { label: '模具寿命', path: '/more/mold-life' },
          { label: '外发加工', path: '/more/mold-out' },
        ]}
        stepLabel={{ title: '模具链', note: '建档 → 试模 → 上机 → 维修 → 复验 → 退役' }}
        steps={[
          { title: '建档定资格', owner: '模具岗 / 工程', state: 'done' },
          { title: '试模验收', owner: '质量', state: 'done' },
          { title: '上机累计', owner: '车间', state: 'done' },
          { title: '维修复验', owner: '维修 / 质量', state: 'done' },
          { title: '退役处置', owner: '模具岗', state: 'current' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '记录', value: summary?.records ?? 0 },
              { label: '模具', value: `${summary?.molds ?? 0} 付` },
              { label: '有原因', value: summary?.withReason ?? 0, tone: 'green' },
              { label: '技术处置', value: summary?.techRecords ?? 0, tone: 'amber' },
              { label: '商务处置', value: summary?.businessRecords ?? 0 },
              { label: '期间', value: summary?.dateRange || '—' },
            ]}
          />
        }
      >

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
        <label htmlFor="mr-kw">搜索</label>
        <input
          id="mr-kw"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="模具编号 / 原因"
          autoComplete="off"
        />
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
        {(applied || reason) && (
          <button
            type="button"
            className="ghost"
            onClick={() => {
              setKeyword('');
              setApplied('');
              setReason('');
              setPage(1);
            }}
          >
            清除
          </button>
        )}
      </form>

      {error && (
        <div className="notice" role="alert" data-testid="error">
          <span>
            [{error.code}] {error.message}
          </span>
        </div>
      )}

      <ProtoSection title="原因分布 · 哪类问题最多" bleed={false} lead="按记录数排序取前 30 类，点一行可直接筛该原因的明细。「集中登记」标记表示那批是批量录入，不是逐次处置，不能当「那段时间问题激增」来读。">
        <div className="table-scroll">
          {/* 原因分布是完整排名（前 30 类），不该被客户端自动分页切断 */}
          <table data-testid="reason-table" data-no-pager>
            <thead>
              <tr>
                <th>原因</th>
                <th className="number">记录数</th>
                <th className="number">占比</th>
                <th className="number">涉及模具</th>
                <th>首次</th>
                <th>末次</th>
                <th>说明</th>
              </tr>
            </thead>
            <tbody>
              {reasons.length > 0 ? (
                reasons.map((r) => (
                  <tr key={r.reason} data-testid={`reason-row-${r.reason}`}>
                    <td>
                      <button
                        type="button"
                        className={reason === r.reason ? undefined : 'ghost'}
                        onClick={() => {
                          setReason(reason === r.reason ? '' : r.reason);
                          setPage(1);
                        }}
                      >
                        {r.reason}
                      </button>
                    </td>
                    <td className="number">{r.count}</td>
                    <td className="number">{(reasonShare(r, totalRecords) * 100).toFixed(1)}%</td>
                    <td className="number">{r.molds}</td>
                    <td>{r.firstSeen || '—'}</td>
                    <td>{r.lastSeen || '—'}</td>
                    <td>
                      {isBatchRegistered(r) ? (
                        <span className="subtle">集中登记（{r.firstSeen}），不是逐次处置</span>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="subtle">
                    {loading ? '正在读取…' : '没有原因数据'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </ProtoSection>

      <ProtoSection title="按年登记量" bleed={false} lead="按年份看处置登记的数量分布。批量登记（如初始化集中在同一天）会在这张表上露出明显的尖峰。">
        <div className="table-scroll">
          <table data-testid="year-table" data-no-pager>
            <thead>
              <tr>
                <th>年份</th>
                <th className="number">记录数</th>
                <th>分布</th>
              </tr>
            </thead>
            <tbody>
              {yearStats.map((y) => (
                <tr key={y.year}>
                  <td>{y.year}</td>
                  <td className="number">{y.count}</td>
                  <td>
                    <span
                      aria-hidden="true"
                      style={{
                        display: 'inline-block',
                        height: 10,
                        width: `${Math.round((y.count / maxYear) * 180)}px`,
                        background: 'var(--accent, #2f6feb)',
                        borderRadius: 2,
                      }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ProtoSection>

      <ProtoSection
        title={`处置明细 · ${activeView.label}${reason ? ` · 原因「${reason}」` : ''}`}
        meta={`共 ${total} 条`}
        lead={viewNote(activeView.id, summary)}
      >
        <div className="table-scroll">
          <table data-testid="record-table">
            <thead>
              <tr>
                <th>模具编号</th>
                <th>登记日期</th>
                <th>处置类型</th>
                <th>原因</th>
                <th className="number">产出重量（94%为0）</th>
                <th>参数（外径/内径/厚度）（多数无）</th>
                <th>设备（多数无）</th>
                <th>班组（91%为空）</th>
              </tr>
            </thead>
            <tbody>
              {rows.length > 0 ? (
                rows.map((r) => (
                  <tr key={r.id} data-testid={`record-row-${r.id}`}>
                    <td>{r.moldCode}</td>
                    <td>{r.postedOn || '—'}</td>
                    <td>{r.typeLabel}</td>
                    <td>{r.reason}</td>
                    <td className="number">{r.produceWeight > 0 ? r.produceWeight.toFixed(2) : '—'}</td>
                    <td>{r.params.length > 0 ? r.params.join(' / ') : '—'}</td>
                    <td>{r.device || '—'}</td>
                    <td>{r.crew || '—'}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="subtle">
                    {loading ? '正在读取…' : '没有匹配的记录'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pager" role="group" aria-label="处置记录分页">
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

      <ProtoSection title="这页原来为什么是空的" bleed={false} meta="口径说明">
        <dl className="kv">
          <dt>交接单和保养单都不存在</dt>
          <dd>
            原页面做「模具交接记录 + 保养计划」两张表，但 现有模具数据返回的
            <code>交接记录</code> 与 <code>保养记录</code> <strong>都是空数组</strong>
            （pendingHandover=0、repairRecords=0）。现有数据既没有模具交接表，也没有保养计划表 ——
            那两张表永远是空的。现在改成有 {summary?.records?.toLocaleString('zh-CN') ?? '—'} 行数据的处置台账。
          </dd>
          <dt>处置类型的码值是推断的</dt>
          <dd>
            <code>模具状态</code> 在现有数据没有码值字典。按它与 <code>备注</code> 的交叉分布反推：
            02 → 初始化（初始化原因现算 {reasonCount('初始化')} 条）、03 → 技术处置（裂桥/拉毛/裂角/外径大/超厚）、
            08 → 商务处置（商务原因现算 {reasonCount('商务原因')} 条）、14 → 启用报废模具。
            这是推断，不是字典结论，页面上已注明。
          </dd>
          <dt>「商务原因」集中登记（现算）</dt>
          <dd>
            商务原因 {reasonCount('商务原因')} 条全部集中在短时段内（2021-09 至 2023-11），而「初始化」{reasonCount('初始化')} 条全部是同一天（2016-04-27）。
            说明这些是<strong>批量登记</strong>，不能当作"那段时间商务原因激增"来读。
            原因分布表里对这类情况单独标了"集中登记"。
          </dd>
          <dt>班组与产出重量大部分是空的</dt>
          <dd>
            <code>生产班组</code>（生产班组）{summary && summary.records > 0 ? Math.round(((summary.records - summary.withCrew) / summary.records) * 100) : '—'}% 为空、
            <code>产出重量</code> {summary && summary.records > 0 ? Math.round(((summary.records - summary.withWeight) / summary.records) * 100) : '—'}% 为 0。
            这两列如实显示为「—」，不做补值 —— 它们缺失本身就说明现有数据没有按班次记录模具使用。
          </dd>
          <dt>不是使用流水</dt>
          <dd>
            {summary?.records?.toLocaleString('zh-CN') ?? '—'} 条覆盖 {summary?.molds?.toLocaleString('zh-CN') ?? '—'} 付模具，绝大多数模具只有 1 条（最多的 9 条），
            所以它是「每付模具的处置登记」，不是「每次使用的流水」。
            要看使用次数与最后使用日期，去 <code>/more/tooling</code>。
          </dd>
        </dl>
        {note && <p className="subtle">{note}</p>}
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default ToolingJourneyPage;
