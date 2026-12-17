import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * D.page.spotBalance —— 现货（在制结存）余额
 *
 * 业务位置：这是「资金与库存」的交叉点——把车间在制结存按物料折成钱，
 * 用来回答「现在压了多少料、值多少钱」。采购/资金计划判断要不要补料、要不要套保，都看这一页。
 *
 * 老库事实（服务端 route-aliases.page.ts 已核实）：
 *  - 数据源 wlGyStore（在制结存），按物料 wlxh 汇总 quantity(kg)
 *  - 估值 = 结存kg / 1000 × 最新铝价（cjAlPrice 最新一条的 downPrice，元/吨）
 *  - **没有冻结/占用字段**，frozen 恒 0，不编造占用数
 *  - 不支持按日期回溯（没有历史快照表），只按 sku 过滤；页面的「日期」筛选是假的，已换成物料关键字
 */

export interface SpotBalanceRow {
  /** 物料编码（老库 wlxh） */
  symbol: string;
  /** 币种（估值币种，固定 CNY） */
  currency: string;
  /** 结存(kg) */
  available: number;
  /** 冻结(kg)：老库无该字段，恒 0 */
  frozen: number;
  /** 合计(kg) */
  total: number;
  /** 估值(元) = 结存kg/1000 × 铝价 */
  estimatedValue: number;
  /** 取价日期（cjAlPrice 最新一条的 iDate） */
  priceDate: string;
  updatedAt: string;
}

export interface SpotBalanceSummary {
  totalAvailable: number;
  totalFrozen: number;
  totalBalance: number;
  currencyCount: number;
  /** 最新铝价（元/吨） */
  latestAlPrice: number;
}

export interface SpotBalanceResponse {
  rows: SpotBalanceRow[];
  summary: SpotBalanceSummary;
  note?: string;
}

export type SpotBalanceErrorCode = 'NETWORK_ERROR' | 'HTTP_ERROR' | 'INVALID_RESPONSE';

export interface SpotBalanceError {
  code: SpotBalanceErrorCode;
  message: string;
  status?: number;
}

export interface SpotBalanceClient {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
}

export interface SpotBalancePageProps {
  client: SpotBalanceClient;
  /** 初始物料关键字（旧参数名保留，语义是 sku 过滤） */
  initialSku?: string;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function num(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function validateResponse(payload: unknown): SpotBalanceResponse {
  if (typeof payload !== 'object' || payload === null) {
    throw { code: 'INVALID_RESPONSE', message: '响应不是对象' } as SpotBalanceError;
  }
  const record = payload as Record<string, unknown>;
  if (!Array.isArray(record.items)) {
    throw { code: 'INVALID_RESPONSE', message: '响应缺少 items 数组' } as SpotBalanceError;
  }
  const rows: SpotBalanceRow[] = record.items.map((item, index) => {
    if (typeof item !== 'object' || item === null) {
      throw { code: 'INVALID_RESPONSE', message: `items[${index}] 非法` } as SpotBalanceError;
    }
    const row = item as Record<string, unknown>;
    if (typeof row.symbol !== 'string') {
      throw { code: 'INVALID_RESPONSE', message: `items[${index}] 缺少物料编码` } as SpotBalanceError;
    }
    return {
      symbol: row.symbol,
      currency: typeof row.currency === 'string' ? row.currency : 'CNY',
      available: num(row.available),
      frozen: num(row.frozen),
      total: num(row.total),
      estimatedValue: num(row.estimatedValue),
      priceDate: typeof row.priceDate === 'string' ? row.priceDate : '',
      updatedAt: typeof row.updatedAt === 'string' ? row.updatedAt : '',
    };
  });
  const summaryRaw = record.summary;
  if (typeof summaryRaw !== 'object' || summaryRaw === null) {
    throw { code: 'INVALID_RESPONSE', message: '响应缺少 summary' } as SpotBalanceError;
  }
  const summary = summaryRaw as Record<string, unknown>;
  if (!isFiniteNumber(summary.totalAvailable) || !isFiniteNumber(summary.totalBalance)) {
    throw { code: 'INVALID_RESPONSE', message: 'summary 字段非法' } as SpotBalanceError;
  }
  return {
    rows,
    summary: {
      totalAvailable: num(summary.totalAvailable),
      totalFrozen: num(summary.totalFrozen),
      totalBalance: num(summary.totalBalance),
      currencyCount: num(summary.currencyCount),
      latestAlPrice: num(summary.latestAlPrice),
    },
    note: typeof record.note === 'string' ? record.note : undefined,
  };
}

export async function fetchSpotBalance(
  client: SpotBalanceClient,
  sku?: string,
): Promise<SpotBalanceResponse> {
  let payload: unknown;
  try {
    payload = await client.get<unknown>('/api/tnet/spot-balance', sku ? { sku } : {});
  } catch (error) {
    const err = error as { status?: number; message?: string };
    throw {
      code: 'NETWORK_ERROR',
      message: err?.message ?? '网络请求失败',
      status: err?.status,
    } as SpotBalanceError;
  }
  return validateResponse(payload);
}

function formatAmount(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function SpotBalancePage(props: SpotBalancePageProps): React.ReactElement {
  const { client } = props;
  const [sku, setSku] = useState<string>(props.initialSku ?? '');
  const [appliedSku, setAppliedSku] = useState<string>(props.initialSku ?? '');
  const [data, setData] = useState<SpotBalanceResponse | null>(null);
  const [error, setError] = useState<SpotBalanceError | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const load = useCallback(
    async (targetSku: string) => {
      setLoading(true);
      setError(null);
      try {
        setData(await fetchSpotBalance(client, targetSku.trim() || undefined));
      } catch (caught) {
        const err = caught as SpotBalanceError;
        setError({
          code: err.code ?? 'NETWORK_ERROR',
          message: err.message ?? '加载失败',
          status: err.status,
        });
        setData(null);
      } finally {
        setLoading(false);
      }
    },
    [client],
  );

  useEffect(() => {
    void load(appliedSku);
  }, [load, appliedSku]);

  const rows = useMemo(() => data?.rows ?? [], [data]);
  const totalValue = useMemo(() => rows.reduce((s, r) => s + r.estimatedValue, 0), [rows]);
  const priceDate = useMemo(() => rows.find((r) => r.priceDate)?.priceDate ?? '', [rows]);

  return (
    <div className="spot-balance-page" data-testid="spot-balance-page">
      <ProtoPage
        eyebrow="WH-11 / 在制结存与现货估值"
        title="在制结存与现货估值"
        hint={
          <>
            按物料汇总车间在制结存（现有库存结存，单位 kg），并按最新铝价折算成占用资金。
            冻结字段现有数据不存在恒为 0；<strong>现有数据没有历史快照，只能看当前时点</strong>，不能按日期回溯。
          </>
        }
        tabs={[
          { label: '在制结存与估值（本步骤）', path: '/page/spot-balance', current: true },
          { label: '成品库存跟进', path: '/page/warehouse-journey' },
          { label: '仓储任务路由', path: '/page/warehouse-task-route' },
          { label: '铝锭价格', path: '/finance/aluminium-price' },
        ]}
        steps={[
          { title: '到货暂收', owner: '收货岗' },
          { title: '检验判定', owner: '质检' },
          { title: '上架入库', owner: '仓库' },
          { title: '领用出库', owner: '仓库', state: 'current' },
          { title: '发货出库', owner: '仓库' },
        ]}
        status={
          data ? (
            <ProtoStatus
              items={[
                { label: '结存合计', value: `${formatAmount(data.summary.totalAvailable)} kg`, tone: 'blue' },
                { label: '占用资金', value: `${formatAmount(totalValue)} 元`, tone: 'amber' },
                {
                  label: '最新铝价',
                  value: data.summary.latestAlPrice > 0 ? `${formatAmount(data.summary.latestAlPrice)} 元/吨` : '—',
                },
                { label: '取价日期', value: priceDate || '—' },
              ]}
            />
          ) : null
        }
      >
        <div className="toolbar">
          <label htmlFor="spot-balance-sku">物料编码</label>
          <input
            id="spot-balance-sku"
            data-testid="sku-input"
            type="text"
            placeholder="留空=全部物料"
            value={sku}
            onChange={(event) => setSku(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') setAppliedSku(sku);
            }}
          />
          <button type="button" data-testid="refresh-button" onClick={() => setAppliedSku(sku)} disabled={loading}>
            {loading ? '加载中…' : '查询'}
          </button>
        </div>

      {error ? (
        <div className="notice" data-testid="error-banner" role="alert">
          <span>[{error.code}] {error.message}</span>
        </div>
      ) : null}

        <ProtoSection
          title="在制结存与估值"
          meta={`${rows.length} 种物料`}
          lead="在制结存是「已经投产、还没变成成品」的料，按最新铝价折算就是压在这批料上的钱。价格取的是最新一次，不是这一批的采购价。"
        >
          <div className="table-scroll">
      <table className="spot-balance-table" data-testid="balance-table">
        <thead>
          <tr>
            <th>物料编码</th>
            <th>币种</th>
            <th className="number">结存(kg)</th>
            <th className="number">冻结(kg)（现有数据没有）</th>
            <th className="number">估值(元)</th>
            <th>取价日期</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={6} data-testid="empty-row">
                {loading ? '加载中…' : '暂无在制结存'}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={`${row.symbol}-${row.currency}`} data-testid={`row-${row.symbol}`}>
                <td>{row.symbol || '—'}</td>
                <td>{row.currency}</td>
                <td className="number">{formatAmount(row.available)}</td>
                <td className="number">{row.frozen === 0 ? '—' : formatAmount(row.frozen)}</td>
                <td className="number">{formatAmount(row.estimatedValue)}</td>
                <td>{row.priceDate || '—'}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
          </div>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>估值用的是最新铝价，不是成本价。</strong> 这一列回答「现在这批料值多少钱」，不是「当初花了多少钱」。要算成本看领用金额，别混。
          </p>
          <p>
            <strong>不能按日期回溯。</strong> 现有数据没有历史快照，这页只有当前时点。想做月末对比，得自己按月落快照，否则永远只能看「现在」。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default SpotBalancePage;
