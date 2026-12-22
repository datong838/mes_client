import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

/**
 * 同物料多供应商比价（supplier-comparison）
 *
 * 位置：采购决策。同一物料在不同供应商的采购单价差多少、该找谁买。
 *
 * 2026-12-04 核实后修正三处，这三处决定了这页能不能用：
 *   ① **必须按「物料 + 计量单位」分组**。`cljhcgdnr.cgxj` 的计量单位不统一
 *      （个 3,060 / 件 1,715 / 只 979 / kg 650 / 支 544 / 卷 240 …），
 *      不分组就会把「每 kg」和「每个」直接比大小，价差全是假的。
 *   ② 原实现把只有 1 家供应商的物料也算进结果（1,237 条），那些 spread 恒 0、
 *      没有比价意义。真正有 ≥2 家可比的物料只有 **107 个**。
 *   ③ `materialName` 恒为空、`supplierId` 没有名字。名称从 `pubclxx.clmc` 与
 *      `pubkhxx` 补。
 *
 * 一个必须说清的事：价差极大（>500%）的物料，更像**单价录入错误或规格不同**，
 * 不像"省钱机会"。页面把这类单独标出来，不让人照着 4,200 和 100,000 的差去砍价。
 */

export interface SupplierQuote {
  supplierId: string;
  supplierName: string;
  unitPrice: number;
  lineCount: number;
}

export interface ComparisonRow {
  materialCode: string;
  materialName: string;
  spec: string;
  unit: string;
  quotes: SupplierQuote[];
  bestSupplierId: string;
  bestSupplierName: string;
  lowestPrice: number;
  highestPrice: number;
  spread: number;
  spreadRate: number;
  supplierCount: number;
}

export interface ComparisonSummary {
  materialsWithQuotes: number;
  multiSupplierMaterials: number;
  maxSpread: number;
}

export interface ComparisonResponse {
  items: ComparisonRow[];
  total: number;
  page: number;
  pageSize: number;
  summary: ComparisonSummary;
  filters?: { view?: string; keyword?: string | null };
  note?: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export interface HttpClientLike {
  get<T>(path: string, query?: Record<string, string | number>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export const ENDPOINT = '/api/tnet/supplier-comparison';

export const ErrorCodes = {
  NETWORK: 'E_NETWORK',
} as const;

export const VIEWS: ReadonlyArray<{ id: string; label: string; note: string }> = [
  { id: 'multi', label: '可比物料', note: '至少 2 家供应商同物料同单位报价，按价差从大到小' },
  { id: 'all', label: '全部有报价', note: '含只有单一报价的物料（价差恒 0，比价无意义）' },
];

/**
 * 价差性质：
 *   · tight  ≤ 10%   —— 市场价格稳定，随便选
 *   · normal ≤ 100%  —— 正常的供应商差异
 *   · wide   ≤ 500%  —— 值得复核规格是否一致
 *   · suspect > 500% —— 大概率是单价录入错误/规格不同，不能照着砍价
 */
export function spreadLevel(rate: number): 'tight' | 'normal' | 'wide' | 'suspect' {
  if (rate <= 10) return 'tight';
  if (rate <= 100) return 'normal';
  if (rate <= 500) return 'wide';
  return 'suspect';
}

export function spreadLabel(rate: number): string {
  const lvl = spreadLevel(rate);
  if (lvl === 'suspect') return `${rate.toFixed(0)}%（疑似录入/规格异常）`;
  return `${rate.toFixed(1)}%`;
}

/** 估算照最低价采购能省多少：按「家数 × 平均价差」粗算不合业务，这里只给单次差额。 */
export function savingPerUnit(row: ComparisonRow): number {
  return Math.max(0, Math.round((row.highestPrice - row.lowestPrice) * 100) / 100);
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

const PAGE_SIZE = 20;

export interface SupplierComparisonPageProps {
  /** 合并页内渲染：撤掉旧跨页页签与自写采购链，段导航由合并页统一给出 */
  embedded?: boolean;
  http?: HttpClientLike;
}

export function SupplierComparisonPage(props: SupplierComparisonPageProps): React.ReactElement {
  const embedded = Boolean(props.embedded);
  const http = useMemo<HttpClientLike>(() => props.http ?? createDefaultHttp(''), [props.http]);

  const [rows, setRows] = useState<ComparisonRow[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [summary, setSummary] = useState<ComparisonSummary | null>(null);
  const [note, setNote] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [view, setView] = useState<string>('multi');
  const [keyword, setKeyword] = useState<string>('');
  const [applied, setApplied] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);

  const load = useCallback(
    async (p: number, v: string, kw: string): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const res = await http.get<ComparisonResponse>(ENDPOINT, {
          page: p,
          pageSize: PAGE_SIZE,
          view: v,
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

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const activeView = VIEWS.find((v) => v.id === view) ?? VIEWS[0];
  const suspectCount = rows.filter((r) => spreadLevel(r.spreadRate) === 'suspect').length;

  return (
    <div className="supplier-comparison-page" data-testid="supplier-comparison-page">
      <ProtoPage
        eyebrow="供应商来价与比价"
        title="同物料多供应商比价"
        hint={
          <>
            同一物料、同一计量单位下不同供应商的采购单价对比。
            {summary && (
              <>
                {' '}有报价的物料 {summary.materialsWithQuotes} 个，其中{' '}
                <strong>{summary.multiSupplierMaterials}</strong> 个有多家供应商可比，最大价差 {summary.maxSpread.toFixed(2)}。
              </>
            )}
          </>
        }
        tabs={embedded ? undefined : [
          { label: '采购单评审', path: '/purchase/order-review' },
          { label: '同物料多供应商比价（本步骤）', path: '/purchase/supplier-comparison', current: true },
          { label: '采购交期跟进', path: '/purchase/delivery-followup' },
          { label: '采购到货跟进', path: '/purchase/journeys' },
        ]}
        stepLabel={embedded ? undefined : { title: '采购链', note: '比价 → 评审批准 → 下单 → 交期跟进 → 到货' }}
        steps={embedded ? undefined : [
          { title: '来价与比价', owner: '采购', state: 'current' },
          { title: '评审批准', owner: '采购 / 财务' },
          { title: '采购下单', owner: '采购' },
          { title: '交期跟进', owner: '采购 / 供应商' },
          { title: '到货收货', owner: '仓库' },
        ]}
      >

      <div className="status-line">
        <span>
          <i className="dot green" />
          可比物料 {summary?.multiSupplierMaterials ?? 0}
        </span>
        <span>
          <i className="dot" />
          有报价物料 {summary?.materialsWithQuotes ?? 0}
        </span>
        <span>
          <i className="dot amber" />
          本页疑似异常 {suspectCount}
        </span>
        <span>
          <i className="dot" />
          最大价差 {summary?.maxSpread?.toFixed(0) ?? 0}
        </span>
      </div>

      {suspectCount > 0 && (
        <div className="notice">
          本页有 {suspectCount} 个物料价差超过 500%，<strong>更像是单价录入错误或规格不同</strong>，
          不像真实的市场价差。这类先复核原始采购单，不要照着差额去砍价。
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
        <label htmlFor="sc-kw">搜索</label>
        <input
          id="sc-kw"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="物料代码 / 名称 / 规格"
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
        title={`比价结果 · ${activeView.label}`}
        lead={<>{activeView.note}</>}
        meta={`${summary?.materialsWithQuotes ?? 0} 个物料有报价`}
        aside={
          <>
            <small>下一步</small>
            <strong>先问规格一不一样</strong>
            <p>两版只在同币种、同税基、同计价单位、同范围内才可比——不同口径放一起比就是自己骗自己。三家报价里有一家明显低，先问是不是规格不一样。</p>
            <a className="button" href="#/purchase/order-review">看采购单评审</a>
          </>
        }
      >
        <p className="subtle">{activeView.note}</p>

        <div className="table-scroll">
          <table data-testid="comparison-table">
            <thead>
              <tr>
                <th>物料</th>
                <th>规格</th>
                <th>单位</th>
                <th className="number">供应商</th>
                <th className="number">最低价</th>
                <th className="number">最高价</th>
                <th className="number">价差</th>
                <th>价差率</th>
                <th>最低价供应商</th>
                <th>各供应商报价</th>
              </tr>
            </thead>
            <tbody>
              {rows.length > 0 ? (
                rows.map((r) => (
                  <tr key={`${r.materialCode}|${r.unit}`} data-testid={`comparison-row-${r.materialCode}`}>
                    <td>
                      {r.materialName || '—'}
                      <span className="subtle">（{r.materialCode}）</span>
                    </td>
                    <td>{r.spec || '—'}</td>
                    <td>{r.unit || '—'}</td>
                    <td className="number">{r.supplierCount}</td>
                    <td className="number">{r.lowestPrice.toFixed(2)}</td>
                    <td className="number">{r.highestPrice.toFixed(2)}</td>
                    <td className="number">{savingPerUnit(r).toFixed(2)}</td>
                    <td>{spreadLabel(r.spreadRate)}</td>
                    <td>{r.bestSupplierName || r.bestSupplierId || '—'}</td>
                    <td>
                      {r.quotes.length > 0 ? (
                        <span>
                          {r.quotes
                            .map((q) => `${q.supplierName || q.supplierId} ${q.unitPrice}`)
                            .join(' ／ ')}
                        </span>
                      ) : (
                        <span className="subtle">—</span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={10} className="subtle">
                    {loading ? '正在读取…' : '没有匹配的物料'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pager" role="group" aria-label="比价分页">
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
            共 {total} 个物料 · 每页 {PAGE_SIZE} 个
          </span>
        </div>
      </ProtoSection>

      <ProtoSection title="这页的口径" bleed={false} meta="差额 ≠ 降本">
        <dl className="kv">
          <dt>必须按单位分组</dt>
          <dd>
            采购明细 <code>采购单价</code> 的计量单位不统一（分布见页内单位统计）：个 / 件 / 只 / kg 混用，
            支 544、卷 240、把 215、台 159…… 不按单位分组，就会把「每 kg」和「每个」直接比大小，
            价差全是假的。所以这里的分组键是<strong>物料 + 计量单位</strong>。
          </dd>
          <dt>为什么可比物料只占一部分</dt>
          <dd>
            有报价的物料里，大多数只有一家供应商报过价 —— 那些价差恒为 0，
            没有比价意义。「可比物料」视图只留至少 2 家的 107 个。
          </dd>
          <dt>价差率怎么读</dt>
          <dd>
            10% 以内是市场稳定；100% 以内是正常供应商差异；100%~500% 要复核规格是否真的一致；
            <strong>超过 500% 大概率是单价录入错误或规格不同</strong>，不能照着差额砍价。
            这类在表里单独标「疑似录入/规格异常」。
          </dd>
          <dt>供应商代码是 khdm</dt>
          <dd>
            采购明细上 <code>客户编码</code> 装的是供应商（实测基本全是 <code>khlb=02</code>、
            少量行标记为 <code>03</code>，无一行纯客户），名字取自 <code>客户档案</code>。
            字典标"客户代码"是通用写法，语义随模块变。
          </dd>
          <dt>这不是「应降本金额」</dt>
          <dd>
            差额是<strong>单次单价差</strong>，没有乘采购量、也没有考虑运距/账期/质量。
            真要算降本，得按每个物料的实际采购量加权，那需要另做一张降本测算表。
          </dd>
        </dl>
        {note && <p className="subtle">{note}</p>}
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default SupplierComparisonPage;
