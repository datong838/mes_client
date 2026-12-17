import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * D.page.salesRiskOverview —— 订单履约风险概览
 *
 * 业务位置：销售端的「体检表」。三条指标回答三个问题——
 *   还有多少订单没交付（未交付量 kg）、退货比例高不高、在跑多少订单（订单数）。
 *   管理层的交付例会、资金计划里的回款预估，都以这三条为入口。
 *
 * 数据契约（服务端 hr-design.page.ts 已核实）：
 *   GET /api/tnet/page/salesRiskOverview
 *   → { items: [{ id, metric, value, level }], total, page, pageSize,
 *       source: ['legacy.full.khddnr','legacy.full.xsfhdml'] }
 *   未交付量 = Σ dhsl − Σ sjfhsl（订单明细），退货占比 = 退货标记单 / 全部发货单。
 *
 * 老库没有「逐单风险评分」和「交接记录」两张表，所以本页只做指标口径，
 * 不臆造订单级明细；要看具体订单请用订单主线穿透页。
 */

export type RiskLevel = 'high' | 'medium' | 'low' | 'normal';

export interface RiskMetric {
  id: string;
  /** 指标名（如「未交付量(kg)」） */
  metric: string;
  value: number;
  level: RiskLevel;
}

export interface SalesRiskOverviewData {
  metrics: RiskMetric[];
  /** 取数来源表，用于说明口径 */
  source: string[];
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现）。 */
export interface ApiClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
}

export const SALES_RISK_OVERVIEW_ENDPOINT = '/api/tnet/page/salesRiskOverview';

export type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; code: string; message: string }
  | { status: 'ready'; data: SalesRiskOverviewData };

export class SalesRiskOverviewError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'SalesRiskOverviewError';
    this.code = code;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new SalesRiskOverviewError('E_SCHEMA', `${field} 应为数字`);
  }
  return value;
}

function assertString(value: unknown, field: string): string {
  if (typeof value !== 'string') {
    throw new SalesRiskOverviewError('E_SCHEMA', `${field} 应为字符串`);
  }
  return value;
}

const LEVELS: ReadonlySet<string> = new Set(['high', 'medium', 'low', 'normal']);

function parseMetric(raw: unknown, index: number): RiskMetric {
  if (!isRecord(raw)) {
    throw new SalesRiskOverviewError('E_SCHEMA', `items[${index}] 应为对象`);
  }
  const level = assertString(raw.level, `items[${index}].level`);
  if (!LEVELS.has(level)) {
    throw new SalesRiskOverviewError('E_SCHEMA', `items[${index}].level 非法: ${level}`);
  }
  return {
    id: assertString(raw.id, `items[${index}].id`),
    metric: assertString(raw.metric, `items[${index}].metric`),
    value: assertNumber(raw.value, `items[${index}].value`),
    level: level as RiskLevel,
  };
}

/** 校验并归一化服务端返回，非法数据抛 E_SCHEMA。 */
export function parseSalesRiskOverview(raw: unknown): SalesRiskOverviewData {
  if (!isRecord(raw)) {
    throw new SalesRiskOverviewError('E_SCHEMA', '响应体应为对象');
  }
  if (!Array.isArray(raw.items)) {
    throw new SalesRiskOverviewError('E_SCHEMA', 'items 应为数组');
  }
  return {
    metrics: raw.items.map(parseMetric),
    source: Array.isArray(raw.source) ? raw.source.map((s) => String(s)) : [],
  };
}

/** service：调用真 API 并校验。 */
export async function fetchSalesRiskOverview(client: ApiClient): Promise<SalesRiskOverviewData> {
  const raw = await client.get<unknown>(SALES_RISK_OVERVIEW_ENDPOINT);
  return parseSalesRiskOverview(raw);
}

const LEVEL_LABEL: Record<RiskLevel, string> = {
  high: '偏高',
  medium: '关注',
  low: '正常',
  normal: '正常',
};

const LEVEL_COLOR: Record<RiskLevel, string> = {
  high: '#d93025',
  medium: '#e37400',
  low: '#188038',
  normal: '#188038',
};

/** 指标单位：订单数是「单」，其余按指标名里的括号取 */
export function metricUnit(metric: RiskMetric): string {
  const m = metric.metric.match(/[（(]([^）)]+)[）)]/);
  if (m) return m[1] ?? '';
  return metric.id === 'ORDER-COUNT' ? '单' : '';
}

export function formatMetric(metric: RiskMetric): string {
  const unit = metricUnit(metric);
  const value = metric.value.toLocaleString('en-US', {
    minimumFractionDigits: Number.isInteger(metric.value) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return unit ? `${value} ${unit}` : value;
}

export interface SalesRiskOverviewProps {
  client: ApiClient;
}

export function SalesRiskOverview({ client }: SalesRiskOverviewProps): JSX.Element {
  const [state, setState] = useState<LoadState>({ status: 'idle' });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const data = await fetchSalesRiskOverview(client);
      setState({ status: 'ready', data });
    } catch (err) {
      if (err instanceof SalesRiskOverviewError) {
        setState({ status: 'error', code: err.code, message: err.message });
      } else {
        const message = err instanceof Error ? err.message : String(err);
        setState({ status: 'error', code: 'E_NETWORK', message });
      }
    }
  }, [client]);

  useEffect(() => {
    void load();
  }, [load]);

  const metrics = useMemo(
    () => (state.status === 'ready' ? state.data.metrics : []),
    [state],
  );

  return (
    <div data-testid="sales-risk-overview">
      <ProtoPage
        eyebrow="SO-05 / 订单履约风险指标"
        title="订单履约风险指标"
        hint={
          <>
            三条口径：未交付量（订单需求 − 实际发货）、退货单占比（退货标记发货单 / 全部发货单）、订单数。
            现有数据没有逐单风险评分表，本页只做指标概览；要追具体订单走订单主线穿透。
          </>
        }
        tabs={[
          { label: '风险指标（本步骤）', path: '/page/sales-risk-overview', current: true },
          { label: '交付风险池', path: '/order/delivery-risk' },
          { label: '未交付任务', path: '/page/sales-task-route' },
          { label: '订单交付结果', path: '/order/outcome' },
        ]}
        stepLabel={{ title: '订单链', note: '订单成立 → 排产 → 发货 → 交付 → 结算' }}
        steps={[
          { title: '订单成立', owner: '跟单', state: 'done' },
          { title: '排产交付', owner: '计划', state: 'done' },
          { title: '履约风险', owner: '销售 / 管理', state: 'current' },
          { title: '风险处置', owner: '跟单 / 生产' },
          { title: '交付结算', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '指标', value: `${metrics.length} 项` },
              {
                label: '高风险项',
                value: `${metrics.filter((m) => m.level === 'high').length} 项`,
                tone: 'amber',
              },
            ]}
          />
        }
      >
      <div className="toolbar">
        <button type="button" onClick={() => void load()} disabled={state.status === 'loading'} data-testid="refresh">
          {state.status === 'loading' ? '加载中…' : '刷新'}
        </button>
      </div>
      {state.status === 'error' ? (
        <div className="notice" role="alert" data-testid="error-banner">
          <span>
            [{state.code}] {state.message}
          </span>
        </div>
      ) : null}

      {state.status === 'ready' ? (
        <>
          <ProtoSection title="风险指标" meta={`${metrics.length} 项`} lead="每项指标只说「现在怎么样」，不下「这单能不能救」的结论。要救哪一单，看交付风险池的逐单排队。">
          <div className="table-scroll">
          <table className="sales-risk-overview__table" data-testid="metric-table">
            <thead>
              <tr>
                <th>指标</th>
                <th className="number">数值</th>
                <th>判定</th>
                <th>口径</th>
              </tr>
            </thead>
            <tbody>
              {metrics.length === 0 ? (
                <tr>
                  <td colSpan={4} data-testid="metric-empty">
                    暂无指标数据
                  </td>
                </tr>
              ) : (
                metrics.map((m) => (
                  <tr key={m.id} data-testid={`metric-row-${m.id}`}>
                    <td>{m.metric}</td>
                    <td className="number">{formatMetric(m)}</td>
                    <td style={{ color: LEVEL_COLOR[m.level] }}>{LEVEL_LABEL[m.level]}</td>
                    <td>{m.id === 'UNDELIVERED' ? 'Σ需求 − Σ实际发货' : m.id === 'RETURN-RATE' ? '退货标记单 / 发货单' : '去重作业令号'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </div>
          </ProtoSection>

          <p className="sales-risk-overview__source" data-testid="source-note">
            取数来源：{state.data.source.length > 0 ? state.data.source.join(' + ') : '—'}
          </p>

          <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
            <p>
              <strong>指标是概览，不是逐单评分。</strong> 现有数据没有逐单风险评分表，这里只给未交付量、退货占比、订单数三条整体指标。要判断某一单，去交付风险池按逾期天数排队。
            </p>
            <p>
              <strong>退货占比要看分母。</strong> 退货单占比 = 退货标记发货单 / 全部发货单。分母是发货单不是订单——同一单多次发货会重复计入。
            </p>
          </ProtoSection>
        </>
      ) : null}
      </ProtoPage>
    </div>
  );
}

export default SalesRiskOverview;
