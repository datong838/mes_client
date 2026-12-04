import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * D.page.taxComparison —— 报价加工价的价税口径核对
 *
 * 业务位置：报价链（客户询价 → 报价 → 采纳 → 订单）的**口径关**。
 *   `sailprice` 是报价明细行（74 行 / 13 单 / 11 客户），每行一个物料一次报价。
 *   这页要回答的不是"税额算得对不对"（老库没有税率表，算不了），而是三件真事：
 *     ① 同一批报价里含税/不含税是怎么标的分开统计（混标会让比价失真）；
 *     ② 加工价（totalFee）在两组的分布（行数/均值/区间/合计）；
 *     ③ 报价有效期有没有设（价期全是 2000-01-01 占位 = 永久有效，风险）；
 *        以及分项费用拆没拆（挤压/着色/加工/包装/铝基价）。
 *
 * 口径纠错（2026-12-04）：本页初版按设计稿做"输入单号→行级核对税额"。真实接口是
 *   `sailprice` 按 taxFlag 分组的聚合，不是单号维度；且服务端曾把 `bjcz` 当单价求平均——
 *   `bjcz` 在字段语义字典里是**表面材质**（实测全为 6063 铝牌号），真价格是 `totalFee`。
 *   已同步修正接口与页面，不保留"税号核对"这个不存在的能力。
 */

/* ------------------------------------------------------------------ */
/* 类型                                                                */
/* ------------------------------------------------------------------ */

export interface TaxFlagGroup {
  taxFlag: string;
  taxLabel: string;
  /** 明细行数 */
  lineCount: number;
  /** 加工价合计 */
  feeTotal: number;
  /** 加工价均值 */
  feeAvg: number;
  feeMin: number | null;
  feeMax: number | null;
}

export interface TaxComparisonSummary {
  lineCount: number;
  orderCount: number;
  customerCount: number;
  /** 已设置有效价期的行数（其余为 2000-01-01 占位） */
  pricePeriodSetRows: number;
  /** 有任意分项费用（挤压/着色/加工/包装/铝基价）的行数 */
  componentFeeRows: number;
  /** zt=01 的行数（状态码无字典，原样计数） */
  draftRows: number;
}

export interface DuplicateSku {
  materialCode: string;
  quoteCount: number;
  taxFlags: string;
}

export interface TaxComparisonData {
  items: TaxFlagGroup[];
  summary: TaxComparisonSummary;
  duplicateSkus: DuplicateSku[];
  filters: { sku: string | null };
  total: number;
  note?: string;
}

export interface TaxComparisonApi {
  load(sku?: string): Promise<TaxComparisonData>;
}

export function createHttpTaxComparisonApi(baseUrl = ''): TaxComparisonApi {
  const join = (p: string): string => `${baseUrl.replace(/\/$/, '')}${p}`;
  return {
    async load(sku?: string): Promise<TaxComparisonData> {
      const qs = sku ? `?sku=${encodeURIComponent(sku)}` : '';
      const res = await fetch(join(`/api/tnet/quotation/tax-comparison${qs}`), {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as TaxComparisonData;
    },
  };
}

/* ------------------------------------------------------------------ */
/* 纯逻辑（可单测）                                                     */
/* ------------------------------------------------------------------ */

/** taxFlag 只有 0/1 两态（老库无字典表），空值按未标处理 */
export function taxLabelOf(flag: string): string {
  if (flag === '0') return '不含税';
  if (flag === '1') return '含税';
  return '未标';
}

export interface TaxIssue {
  key: 'price-period' | 'component-fee' | 'mixed-tax' | 'draft';
  severity: 'warn' | 'info';
  text: string;
}

/**
 * 从口径画像里推出该说什么。只在有数据且确实命中时才报，避免造"零问题"的假结论。
 */
export function buildIssues(summary: TaxComparisonSummary, groups: TaxFlagGroup[]): TaxIssue[] {
  const issues: TaxIssue[] = [];
  if (summary.lineCount === 0) return issues;

  if (summary.pricePeriodSetRows === 0) {
    issues.push({
      key: 'price-period',
      severity: 'warn',
      text: `${summary.lineCount} 行报价的价期全为 2000-01-01 占位，等于没设有效期；同物料多条报价时无法判断哪条当前生效。`,
    });
  }
  if (summary.componentFeeRows === 0) {
    issues.push({
      key: 'component-fee',
      severity: 'warn',
      text: `${summary.lineCount} 行只填了加工价总额，没有任何分项费用（挤压/着色/加工/包装/铝基价），成本拆解拿不到驱动因素。`,
    });
  }
  const withTax = groups.find((g) => g.taxFlag === '1')?.lineCount ?? 0;
  const withoutTax = groups.find((g) => g.taxFlag === '0')?.lineCount ?? 0;
  if (withTax > 0 && withoutTax > 0) {
    issues.push({
      key: 'mixed-tax',
      severity: 'info',
      text: `同一批报价里含税 ${withTax} 行、不含税 ${withoutTax} 行并存，直接比较加工价会把税额差算成价差。`,
    });
  }
  if (summary.draftRows > 0) {
    issues.push({
      key: 'draft',
      severity: 'info',
      text: `有 ${summary.draftRows} 行处于待审状态（zt=01），采纳前要先确认审核状态。`,
    });
  }
  return issues;
}

/* ------------------------------------------------------------------ */
/* 组件                                                                */
/* ------------------------------------------------------------------ */

export interface TaxComparisonPageProps {
  api?: TaxComparisonApi;
}

const nf = (v: number | null, digits = 2): string =>
  v === null || v === undefined || Number.isNaN(v) ? '—' : v.toFixed(digits);

export const TaxComparisonPage: React.FC<TaxComparisonPageProps> = ({ api }) => {
  const activeApi = useMemo<TaxComparisonApi>(() => api ?? createHttpTaxComparisonApi(''), [api]);
  const [sku, setSku] = useState('');
  const [appliedSku, setAppliedSku] = useState('');
  const [data, setData] = useState<TaxComparisonData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (nextSku: string) => {
      setLoading(true);
      setError(null);
      try {
        const payload = await activeApi.load(nextSku || undefined);
        setData(payload);
      } catch (err) {
        setData(null);
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setLoading(false);
      }
    },
    [activeApi],
  );

  useEffect(() => {
    void load('');
  }, [load]);

  const submit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    const v = sku.trim();
    setAppliedSku(v);
    void load(v);
  };

  const totalLines = data?.summary.lineCount ?? 0;
  const withTax = data?.items.find((x) => x.taxFlag === '1');
  const withoutTax = data?.items.find((x) => x.taxFlag === '0');
  const periodIssue = data ? totalLines > 0 && data.summary.pricePeriodSetRows === 0 : false;
  const issues = data ? buildIssues(data.summary, data.items) : [];

  return (
    <div>
      <ProtoPage
        eyebrow="QO-02 / 报价价税口径核对"
        title="报价加工价的价税口径核对"
        hint={
          <>
            报价明细行按含税标记分成两组，核对加工价（totalFee）分布，并检查报价有效期与费用拆分是否落地。
            同币种、同税基、同计价单位、同范围才可比——口径不同硬拼出来的数没有意义。
          </>
        }
        tabs={[
          { label: '价税口径核对（本步骤）', path: '/quotation/tax-comparison', current: true },
          { label: '报价单台账', path: '/quotation/ledger' },
          { label: '订单交付结果', path: '/order/outcome' },
          { label: '交付风险', path: '/order/delivery-risk' },
        ]}
        stepLabel={{ title: '报价链', note: '询价 → 报价行 → 审核 → 订单 → 交付' }}
        steps={[
          { title: '询价受理', owner: '销售', state: 'done' },
          { title: '报价建行', owner: '销售 / 工程', state: 'done' },
          { title: '价税核对', owner: '销售 / 财务', state: 'current' },
          { title: '转订单', owner: '销售 / 跟单' },
          { title: '交付结算', owner: '计划 / 财务' },
        ]}
        status={
          data ? (
            <ProtoStatus
              items={[
                { label: '报价明细', value: `${totalLines} 行（${data.summary.orderCount} 单 / ${data.summary.customerCount} 客户）`, tone: 'blue' },
                { label: '不含税', value: `${withoutTax?.lineCount ?? 0} 行 · 均值 ${nf(withoutTax?.feeAvg ?? null, 3)}` },
                { label: '含税', value: `${withTax?.lineCount ?? 0} 行 · 均值 ${nf(withTax?.feeAvg ?? null, 3)}`, tone: 'green' },
                {
                  label: '已设价期',
                  value: `${data.summary.pricePeriodSetRows}/${totalLines}`,
                  tone: periodIssue ? 'amber' : 'plain',
                },
              ]}
            />
          ) : null
        }
      >
      <form className="toolbar" onSubmit={submit}>
        <label htmlFor="tax-sku">物料代码</label>
        <input
          id="tax-sku"
          value={sku}
          onChange={(e) => setSku(e.target.value)}
          placeholder="留空看全部，例如 XD-03-0013"
          autoComplete="off"
        />
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
        {appliedSku && (
          <button
            type="button"
            className="ghost"
            onClick={() => {
              setSku('');
              setAppliedSku('');
              void load('');
            }}
          >
            清除筛选
          </button>
        )}
        <span className="subtle">
          {appliedSku ? `已按物料 ${appliedSku} 过滤` : '全部报价明细'}
        </span>
      </form>

      {error && (
        <div className="notice" role="alert">
          查询失败：{error}
        </div>
      )}

      {data && (
        <>
          <ProtoSection title="价税标记分布" lead="按含税标记分组看加工价分布。含税与不含税是两个可比性完全不同的池子——均值要组内比，不能跨组硬拼。">
            <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>价税标记</th>
                  <th>含义</th>
                  <th className="number">明细行</th>
                  <th className="number">占比</th>
                  <th className="number">加工价均值</th>
                  <th className="number">单行区间</th>
                  <th className="number">加工价合计</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((g) => (
                  <tr key={g.taxFlag || 'unknown'}>
                  <td>{g.taxFlag || '（空）'}</td>
                  <td>{taxLabelOf(g.taxFlag)}</td>
                    <td className="number">{g.lineCount}</td>
                    <td className="number">
                      {totalLines > 0 ? `${((g.lineCount / totalLines) * 100).toFixed(1)}%` : '—'}
                    </td>
                    <td className="number">{nf(g.feeAvg, 3)}</td>
                    <td className="number">
                      {g.feeMin === null && g.feeMax === null
                        ? '—'
                        : `${nf(g.feeMin, 3)} ~ ${nf(g.feeMax, 3)}`}
                    </td>
                    <td className="number">{nf(g.feeTotal)}</td>
                  </tr>
                ))}
                {data.items.length === 0 && (
                  <tr>
                    <td colSpan={7} className="subtle">
                      该筛选下没有报价明细
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            </div>
          </ProtoSection>

          <ProtoSection title="口径核对结论" lead="逐项核对加工价取数、税额换算、价期与费用拆分。不做税额换算——老库没有税率表，硬算等于编数。">
            <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>核对项</th>
                  <th>结论</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>加工价取数口径</td>
                  <td>
                    取 <code>totalFee</code>（总费用→加工价）。<code>bjcz</code> 是表面材质（实测全为
                    6063 铝牌号），不是价格，任何按它算的“均价”都不成立。
                  </td>
                </tr>
                <tr>
                  <td>税额换算</td>
                  <td>不做。老库没有税率表，只有含税/不含税两态标记，硬算税额等于编数。</td>
                </tr>
                {issues.map((it) => (
                  <tr key={it.key}>
                    <td>
                      {it.key === 'price-period'
                        ? '报价有效期'
                        : it.key === 'component-fee'
                          ? '费用拆分'
                          : it.key === 'mixed-tax'
                            ? '价税混标'
                            : '审核状态'}
                    </td>
                    <td>{it.text}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </ProtoSection>

          <ProtoSection
            title="同一物料多条报价"
            meta={`${data.duplicateSkus.length} 个物料`}
            bleed={false}
            lead="同一物料被报了多次，而价期又未设置——这类报价在采纳时要人工判断用哪一条。价期全是占位（2000-01-01）等于没设有效期，哪条当前生效说不清。"
          >
            {data.duplicateSkus.length === 0 ? (
              <p className="subtle">当前范围内没有同物料多条报价。</p>
            ) : (
              <>
                <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>物料代码</th>
                      <th className="number">报价条数</th>
                      <th>出现过的价税标记</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.duplicateSkus.map((d) => (
                      <tr key={d.materialCode}>
                        <td>{d.materialCode}</td>
                        <td className="number">{d.quoteCount}</td>
                        <td>{d.taxFlags}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </>
            )}
          </ProtoSection>

          {data.note && <p className="subtle">{data.note}</p>}
        </>
      )}

      {!data && !loading && !error && <p className="subtle">正在读取报价明细…</p>}
      </ProtoPage>
    </div>
  );
};

export default TaxComparisonPage;
