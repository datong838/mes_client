import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * 报表字段清单（原 reportColumnsDraft「生产日报列预览」）
 *
 * 这页原先的设计是「配置报表要显示哪些列、宽度多少、显示顺序」，还带一个「刷新草稿」的写法。
 * 2026-12-04 核实后改定为「字段清单」，原因有三：
 *
 *   ① 服务端 `GET page/reportColumnsDraft` 只接受 reportId，返回的是某张表的字段枚举，
 *      没有草稿实体、没有 POST/PUT —— 老库根本没有「报表列配置」这张表，
 *      原来的「草稿 / 更新 / 可见开关」全是页面自己编的，点保存也不会落任何东西。
 *   ② 这些列是 `records_data.doc` 里的 JSON 键，不是物理列。rename / 隐藏 / 调宽
 *      在老库里没有承载对象，做了也是自欺。
 *   ③ 但字段名本身是验收时最需要的：zt / dhfs / jhsj / dhzjs 这种四字母缩写，
 *      不看语义字典没人知道是什么。所以这页做「字段名 → 中文含义 → 首行样例」的对照，
 *      把列语义字典的结论落到界面上。
 *
 * 三张表按 reportId 切换：default=订单 khddml / purchase=采购 cljhcgdml /
 * production=报工 produceFinishDetails。字典里个别条目写的是备注而不是含义
 * （如 dhzjs「主表该列降级为汇总视图口径」），这类 label 为空，页面退回显示字段名。
 */

export interface ReportColumn {
  id: string;
  column: string;
  order: number;
  visible: boolean;
  /** 中文含义；空串表示字典里该条只写了备注 */
  label: string;
  /** 补充说明，可能为空 */
  desc: string;
  /** 第一行样例值（截断到 40 字） */
  sample: string;
}

export interface ReportColumnsResponse {
  reportId: string;
  table: string;
  items: ReportColumn[];
  total: number;
  draft: Record<string, unknown> | null;
  source: string;
  note?: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | boolean>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export const REPORT_COLUMNS_ENDPOINT = '/api/tnet/page/reportColumnsDraft';

export const ERROR_CODES = {
  NETWORK_ERROR: 'E_NETWORK',
  UNKNOWN: 'E_UNKNOWN',
} as const;

/** reportId 与它背后的老库表。页面上的三个分段就是这三个。 */
export const REPORT_TABS: ReadonlyArray<{ id: string; label: string; table: string; note: string }> = [
  { id: 'default', label: '订单', table: 'khddml', note: '客户订单主表，交期/数量/客户都在这里' },
  { id: 'purchase', label: '采购单', table: 'cljhcgdml', note: '采购单头，金额字段 83% 未填' },
  { id: 'production', label: '报工', table: 'produceFinishDetails', note: '报工产出明细，字段最多' },
];

function normalizeError(err: unknown): ApiErrorShape {
  if (err && typeof err === 'object') {
    const maybe = err as { code?: unknown; message?: unknown };
    if (typeof maybe.code === 'string' && typeof maybe.message === 'string') {
      return { code: maybe.code, message: maybe.message };
    }
    if (typeof maybe.message === 'string') {
      return { code: ERROR_CODES.UNKNOWN, message: maybe.message };
    }
  }
  return { code: ERROR_CODES.NETWORK_ERROR, message: '网络请求失败，请稍后重试' };
}

/** 按 order 升序排序，保持稳定。 */
export function sortColumns(columns: ReportColumn[]): ReportColumn[] {
  return [...columns].sort((a, b) => a.order - b.order);
}

/** 有中文含义的列数 —— 这个数字反映语义字典的覆盖度，比"共 N 列"有用。 */
export function labeledCount(columns: ReportColumn[]): number {
  return columns.filter((c) => c.label).length;
}

export function createDefaultHttp(baseUrl = ''): HttpClient {
  const join = (path: string, query?: Record<string, string | number | boolean>): string => {
    const entries = query ? Object.entries(query).filter(([, v]) => v !== undefined && v !== '') : [];
    const qs = entries.length
      ? `?${entries.map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&')}`
      : '';
    return `${baseUrl.replace(/\/$/, '')}${path}${qs}`;
  };
  return {
    async get<T>(path: string, query?: Record<string, string | number | boolean>): Promise<T> {
      const res = await fetch(join(path, query), { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    },
    async post<T>(path: string, body?: unknown): Promise<T> {
      const res = await fetch(join(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body ?? {}),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    },
  };
}

export interface ReportColumnsDraftProps {
  /** 不注入时用相对路径的 fetch 实现（baseUrl 必须为空串，path 自带 /api） */
  client?: HttpClient;
  initialReportId?: string;
}

export function ReportColumnsDraft(props: ReportColumnsDraftProps): React.ReactElement {
  const client = useMemo<HttpClient>(() => props.client ?? createDefaultHttp(''), [props.client]);

  const [reportId, setReportId] = useState<string>(props.initialReportId ?? 'default');
  const [data, setData] = useState<ReportColumnsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);
  const [keyword, setKeyword] = useState<string>('');
  const [appliedKeyword, setAppliedKeyword] = useState<string>('');

  const load = useCallback(
    async (id: string): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const res = await client.get<ReportColumnsResponse>(REPORT_COLUMNS_ENDPOINT, { reportId: id });
        setData(res);
      } catch (err) {
        setError(normalizeError(err));
        setData(null);
      } finally {
        setLoading(false);
      }
    },
    [client],
  );

  useEffect(() => {
    void load(reportId);
  }, [load, reportId]);

  const columns = useMemo<ReportColumn[]>(() => {
    if (!data) return [];
    const all = sortColumns(data.items);
    const kw = appliedKeyword.trim().toLowerCase();
    if (!kw) return all;
    return all.filter(
      (c) =>
        c.column.toLowerCase().includes(kw) ||
        c.label.toLowerCase().includes(kw) ||
        c.desc.toLowerCase().includes(kw),
    );
  }, [data, appliedKeyword]);

  const pending = data ? data.total - labeledCount(data.items) : 0;
  const activeTab = REPORT_TABS.find((t) => t.id === reportId) ?? REPORT_TABS[0];

  return (
    <div data-testid="report-columns-draft">
      <ProtoPage
        eyebrow="RPT-01 / 报表字段清单"
        title="报表字段清单"
        hint={
          <>
            报表用的是 <code>records_data.doc</code> 里的 JSON 键，不是物理列。这页把每张表的字段名、
            中文含义和首行样例摆在一起，回答「这个四字母缩写到底是什么」。
            <strong>只读</strong>——老库没有「报表列配置」实体，改名/隐藏/调宽都没有承载对象。
          </>
        }
        tabs={[
          { label: '报表字段（本步骤）', path: '/stock/report-columns', current: true },
          { label: '数量单位核对', path: '/quality/quantity-unit-review' },
          { label: '物料收发平衡', path: '/stock/flow-balance' },
          { label: '全部页面', path: '/pages' },
        ]}
        stepLabel={{ title: '报表链', note: '选表 → 看字段 → 对含义 → 查样例' }}
        steps={[
          { title: '选报表', owner: '数据岗', state: 'current' },
          { title: '读字段名', owner: '数据岗' },
          { title: '对中文含义', owner: '数据岗' },
          { title: '查首行样例', owner: '数据岗' },
          { title: '字典补齐', owner: '数据岗 / 业务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '当前表', value: data?.table ?? activeTab.table },
              { label: '字段', value: data?.total ?? 0, tone: 'green' },
              { label: '有中文含义', value: data ? labeledCount(data.items) : 0 },
              ...(pending > 0 ? [{ label: '字典未覆盖', value: pending, tone: 'amber' as const }] : []),
            ]}
          />
        }
      >

      <form
        className="toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          setAppliedKeyword(keyword);
        }}
      >
        {REPORT_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={t.id === reportId ? undefined : 'ghost'}
            aria-pressed={t.id === reportId}
            onClick={() => {
              setReportId(t.id);
              setKeyword('');
              setAppliedKeyword('');
            }}
          >
            {t.label}
          </button>
        ))}
        <label htmlFor="col-kw">搜索字段</label>
        <input
          id="col-kw"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="字段名 / 中文含义"
          autoComplete="off"
        />
        <button type="submit" disabled={loading}>
          {loading ? '读取中…' : '查询'}
        </button>
        {appliedKeyword && (
          <button
            type="button"
            className="ghost"
            onClick={() => {
              setKeyword('');
              setAppliedKeyword('');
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

      <ProtoSection
        title={`字段对照 · ${activeTab.label}（${activeTab.table}）`}
        meta={`${data?.total ?? 0} 个字段`}
        lead={activeTab.note}
      >
        <div className="table-scroll">
          <table data-testid="columns-table">
            <thead>
              <tr>
                <th className="number">#</th>
                <th>字段名</th>
                <th>中文含义</th>
                <th>说明</th>
                <th>首行样例</th>
              </tr>
            </thead>
            <tbody>
              {columns.length > 0 ? (
                columns.map((c) => (
                  <tr key={c.id} data-testid={`column-row-${c.column}`}>
                    <td className="number">{c.order}</td>
                    <td>
                      <code>{c.column}</code>
                    </td>
                    <td>{c.label || <span className="subtle">（字典未覆盖）</span>}</td>
                    <td>{c.desc || '—'}</td>
                    <td>{c.sample || '—'}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="subtle">
                    {loading ? '正在读取…' : appliedKeyword ? '没有匹配的字段' : '这张表没有字段'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pager" role="group" aria-label="字段统计">
          <span className="pager-meta">
            共 {data?.total ?? 0} 个字段 · 当前显示 {columns.length} 个 · 有中文含义{' '}
            {data ? labeledCount(data.items) : 0} 个
          </span>
        </div>
      </ProtoSection>

      <ProtoSection title="这页为什么不能“保存”" bleed={false} meta="4 条">
        <dl className="kv">
          <dt>能力边界</dt>
          <dd>
            服务端只有 <code>GET page/reportColumnsDraft</code>，参数是 reportId，返回字段枚举；
            没有 POST/PUT。老库既没有「报表列配置」这张表，也没有对应写通道——
            原来页面上的可见开关、宽度、拖动排序都没有可以落库的对象。
          </dd>
          <dt>字典来源</dt>
          <dd>
            中文含义取自 <code>tasknet/收尾探查-列语义字典.csv</code>，只覆盖
            khddml / cljhcgdml / produceFinishDetails 三张报工相关表；其它表要补就先补字典。
          </dd>
          <dt>「字典未覆盖」是什么意思</dt>
          <dd>
            字典里这一条写的是备注而不是含义（例如 dhzjs：主表该列降级为汇总视图口径），
            这时含义列留空、说明列照抄原文——不硬编一个可能错的中文名。
          </dd>
          <dt>首行样例</dt>
          <dd>
            取该表第一条记录的真实值（截断 40 字）。样例为空表示这行这个字段本来就没填，
            不代表字段不存在。
          </dd>
        </dl>
        {data?.note && <p className="subtle">{data.note}</p>}
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default ReportColumnsDraft;
