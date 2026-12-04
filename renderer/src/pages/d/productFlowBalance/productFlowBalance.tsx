import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

/**
 * D.page.productFlowBalance —— 物料收发平衡（全库 + 月度）
 *
 * 业务位置：库存链的**总量校验**视角。上游是入库（材料入库台账）与出库（现场领料与材料出库），
 * 下游是库存结存（库存总览）。这页回答两件事：
 *   ① 全库的账对不对：期初 + 入库 − 出库 是否等于期末；
 *   ② 每个月进出多少、是净增还是净耗。
 *
 * 为什么没有「按物料」的平衡表（这决定了本页的形态，不是偷懒）：
 *   入库 `clrkdnr` / 出库 `clckdnr` 用的是 **材料代码 cldm**（3,225 / 3,347 个，原料视角：铝棒、纸箱）；
 *   结存 `wlGyStore` 用的是 **型材型号 wlxh**（585 个，产品视角：边条、内管）。
 *   `pubclxx` 只有 cldm、`wlmz` 只有 wlxh，两表**没有桥接键**——强行按"物料"join 只能猜。
 *   所以本页只给全库合计与月度趋势；把三个口径拼成一张"按物料"表就是编数。
 *
 * 期初口径：由 期末 − 入 + 出 反推（老库没有期初快照）。单位 kg，三者同口径（实测差额 0）。
 */

// ---------------------------------------------------------------------------
// 类型
// ---------------------------------------------------------------------------

export interface BalanceSummary {
  totalOpening: number;
  totalInflow: number;
  totalOutflow: number;
  totalClosing: number;
  netChange: number;
  skuCount: number;
  monthCount: number;
  unbalancedCount: number;
}

export interface MonthFlow {
  month: string;
  inQty: number;
  outQty: number;
  inOrders: number;
  outOrders: number;
  netQty: number;
}

export interface BalancePage {
  summary: BalanceSummary;
  months: MonthFlow[];
  note?: string;
}

export interface BalanceApi {
  load(): Promise<BalancePage>;
}

// ---------------------------------------------------------------------------
// 纯逻辑（可单测）
// ---------------------------------------------------------------------------

const n = (v: unknown): number => {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
};

/** kg 数值转可读量级：万 / 亿 */
export function kgText(v: number): string {
  const abs = Math.abs(v);
  if (abs >= 1e8) return `${(v / 1e8).toFixed(2)} 亿`;
  if (abs >= 1e4) return `${(v / 1e4).toFixed(2)} 万`;
  return v.toFixed(2);
}

/** 净变化带符号，一眼看是净增还是净耗 */
export function netText(v: number): string {
  if (Math.abs(v) < 0.005) return '0.00';
  const sign = v > 0 ? '+' : '−';
  const abs = Math.abs(v);
  const body = abs >= 1e4 ? `${(abs / 1e4).toFixed(2)} 万` : abs.toFixed(2);
  return `${sign}${body}`;
}

export function normalizeMonth(raw: Record<string, unknown>): MonthFlow {
  return {
    month: String(raw.month ?? ''),
    inQty: n(raw.inQty),
    outQty: n(raw.outQty),
    inOrders: n(raw.inOrders),
    outOrders: n(raw.outOrders),
    netQty: n(raw.netQty),
  };
}

/**
 * 平衡校验：期初 + 入 − 出 是否等于期末。容差 0.01，三个数都是各自 sum 的浮点。
 */
export function checkBalance(
  s: Pick<BalanceSummary, 'totalOpening' | 'totalInflow' | 'totalOutflow' | 'totalClosing'>,
): { ok: boolean; expectedClosing: number; diff: number } {
  const expectedClosing = s.totalOpening + s.totalInflow - s.totalOutflow;
  const diff = expectedClosing - s.totalClosing;
  return { ok: Math.abs(diff) < 0.01, expectedClosing, diff };
}

/** 月度统计：净增月数 / 净耗月数 / 持平，用于一句话结论 */
export function monthTendency(months: MonthFlow[]): { up: number; down: number; flat: number } {
  let up = 0;
  let down = 0;
  let flat = 0;
  for (const m of months) {
    if (m.netQty > 0.005) up += 1;
    else if (m.netQty < -0.005) down += 1;
    else flat += 1;
  }
  return { up, down, flat };
}

// ---------------------------------------------------------------------------
// repo
// ---------------------------------------------------------------------------

export function createHttpBalanceApi(baseUrl = ''): BalanceApi {
  return {
    async load() {
      const res = await fetch(`${baseUrl.replace(/\/$/, '')}/api/tnet/page/product-flow-balance`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw = (await res.json()) as Record<string, unknown>;
      const sm = (raw.summary ?? {}) as Record<string, unknown>;
      const months = Array.isArray(raw.months) ? (raw.months as Record<string, unknown>[]) : [];
      return {
        summary: {
          totalOpening: n(sm.totalOpening),
          totalInflow: n(sm.totalInflow),
          totalOutflow: n(sm.totalOutflow),
          totalClosing: n(sm.totalClosing),
          netChange: n(sm.netChange),
          skuCount: n(sm.skuCount),
          monthCount: n(sm.monthCount) || months.length,
          unbalancedCount: n(sm.unbalancedCount),
        },
        months: months.map(normalizeMonth),
        note: typeof raw.note === 'string' ? raw.note : undefined,
      };
    },
  };
}

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

export interface ProductFlowBalancePageProps {
  api?: BalanceApi;
}

export const ProductFlowBalancePage: React.FC<ProductFlowBalancePageProps> = ({ api }) => {
  const activeApi = useMemo<BalanceApi>(() => api ?? createHttpBalanceApi(''), [api]);
  const [data, setData] = useState<BalancePage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      setData(await activeApi.load());
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [activeApi]);

  useEffect(() => {
    void load();
  }, [load]);

  const balance = data ? checkBalance(data.summary) : null;
  const tend = data ? monthTendency(data.months) : null;

  return (
    <div className="product-flow-balance">
      <ProtoPage
        eyebrow="WH-05 / 物料收发与结存"
        title="物料收发平衡"
        hint={
          <>
            全库口径的收发校验：期初 + 入库 − 出库 是否等于期末，以及每个月的净增净耗。
            入库明细见「材料入库台账」，出库见「现场领料与材料出库」。
          </>
        }
        tabs={[
          { label: '材料入库台账', path: '/stock/receipts' },
          { label: '物料收发统计', path: '/stock/material-flow' },
          { label: '物料收发平衡（本步骤）', path: '/stock/flow-balance', current: true },
          { label: '现场领料与材料出库', path: '/more/shop-material-pick' },
        ]}
        stepLabel={{ title: '库存链', note: '暂收 → 检验 → 入库上架 → 领用出库 → 盘点' }}
        steps={[
          { title: '收货暂收', owner: '仓库 / 收货', state: 'done' },
          { title: '检验待检', owner: '质量', state: 'done' },
          { title: '入库上架', owner: '仓库', state: 'done' },
          { title: '领用出库', owner: '车间 / 仓储', state: 'done' },
          { title: '结存与盘点', owner: '仓储 / 财务', state: 'current' },
        ]}
      >

      {error && (
        <div className="notice" role="alert">
          读取失败：{error}
        </div>
      )}

      {!data && loading && <p className="subtle">正在计算…</p>}

      {data && balance && (
        <>
          <div className="status-line">
            <span>
              <i className="dot" />
              期初数量（反推）{kgText(data.summary.totalOpening)}
            </span>
            <span>
              <i className="dot green" />
              入库数量 {kgText(data.summary.totalInflow)}
            </span>
            <span>
              <i className="dot amber" />
              出库数量 {kgText(data.summary.totalOutflow)}
            </span>
            <span>
              <i className="dot blue" />
              期末结存数量 {kgText(data.summary.totalClosing)}
            </span>
            <span>
              <i className={balance.ok ? 'dot green' : 'dot amber'} />
              {balance.ok ? '账平' : `差额 ${balance.diff.toFixed(2)}`}
            </span>
          </div>

          <ProtoSection title="平衡校验" bleed={false} meta="期初 + 入库 − 出库 = 期末">
            <table>
              <thead>
                <tr>
                  <th>项目</th>
                  <th className="number">数量（kg）</th>
                  <th>说明</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>期初</td>
                  <td className="number">{data.summary.totalOpening.toFixed(2)}</td>
                  <td>由「期末 − 入库 + 出库」反推，老库没有期初快照</td>
                </tr>
                <tr>
                  <td>入库</td>
                  <td className="number">{data.summary.totalInflow.toFixed(2)}</td>
                  <td>clrkdnr 明细数量合计</td>
                </tr>
                <tr>
                  <td>出库</td>
                  <td className="number">{data.summary.totalOutflow.toFixed(2)}</td>
                  <td>clckdnr 明细数量合计</td>
                </tr>
                <tr>
                  <td>期末结存</td>
                  <td className="number">{data.summary.totalClosing.toFixed(2)}</td>
                  <td>wlGyStore 结存合计，覆盖 {data.summary.skuCount} 个型材</td>
                </tr>
                <tr>
                  <td>校验</td>
                  <td className="number">{balance.expectedClosing.toFixed(2)}</td>
                  <td>
                    {balance.ok
                      ? '期初 + 入库 − 出库 = 期末，账平'
                      : `与期末差 ${balance.diff.toFixed(2)}，需核查`}
                  </td>
                </tr>
                <tr>
                  <td>净变化</td>
                  <td className="number">{netText(data.summary.netChange)}</td>
                  <td>入库 − 出库；为正是净增（备货），为负是净耗</td>
                </tr>
              </tbody>
            </table>
          </ProtoSection>

          <ProtoSection
            title={`月度收发（${data.months.length} 个月）`}
            meta={tend ? `净增 ${tend.up} · 净耗 ${tend.down} · 持平 ${tend.flat}` : ''}
            lead={<>入库按单头 <code>rksj</code>、出库按 <code>lysj</code>，都是老库真实业务日期；月份之间可比较净增净耗。</>}
            aside={
              <>
                <small>下一步</small>
                <strong>追到批次与库位</strong>
                <p>这里只做全库总量平衡；「仓库说有货、计划说没料」时，要看物料收发统计里的可用 / 占用 / 待检。</p>
                <a className="button" href="#/stock/material-flow">看物料收发统计</a>
              </>
            }
          >
            {tend && (
              <p className="subtle">
                净增 {tend.up} 个月 · 净耗 {tend.down} 个月 · 持平 {tend.flat} 个月。
                入库按单头 rksj、出库按 lysj，都是老库真实业务日期。
              </p>
            )}
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>月份</th>
                    <th className="number">入库量</th>
                    <th className="number">入库单</th>
                    <th className="number">出库量</th>
                    <th className="number">出库单</th>
                    <th className="number">净变化</th>
                  </tr>
                </thead>
                <tbody>
                  {data.months.length > 0 ? (
                    data.months.map((m) => (
                      <tr key={m.month}>
                        <td>{m.month}</td>
                        <td className="number">{kgText(m.inQty)}</td>
                        <td className="number">{m.inOrders}</td>
                        <td className="number">{kgText(m.outQty)}</td>
                        <td className="number">{m.outOrders}</td>
                        <td className="number">{netText(m.netQty)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="subtle">
                        没有可用的月度数据
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </ProtoSection>

          <ProtoSection title="口径说明" bleed={false}>
            <table className="wrap-cells">
              <thead>
                <tr>
                  <th>为什么这么算</th>
                  <th>实测依据</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>没有「按物料」的平衡表</td>
                  <td>
                    入库/出库用材料代码 `cldm`（3,225 / 3,347 个），结存用型材型号 `wlxh`（585 个）；
                    `pubclxx` 只有 cldm、`wlmz` 只有 wlxh，两表没有桥接键。强行 join 只能猜，
                    所以只给全库与月度。
                  </td>
                </tr>
                <tr>
                  <td>期初是反推的</td>
                  <td>
                    老库没有期初快照，期初 = 期末 − 入库 + 出库。这样算出来的平衡必然成立，
                    它能验证的是「三个口径确实同单位同尺度」，不能证明历史账实相符。
                  </td>
                </tr>
                <tr>
                  <td>单位是 kg</td>
                  <td>入库、出库、结存三者都是 kg，可以直接加减；换成分支/件就不能这样合。</td>
                </tr>
              </tbody>
            </table>
            {data.note && <p className="subtle">{data.note}</p>}
          </ProtoSection>
        </>
      )}
      </ProtoPage>
    </div>
  );
};

export default ProductFlowBalancePage;
