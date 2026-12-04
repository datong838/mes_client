import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

/**
 * W.page.fundPlanPreview
 * 期间资金计划预览页（模块 TNET，域 page）
 * 接真 API：GET /api/tnet/fundPlan/preview?period=YYYY-MM
 */

/**
 * 期间资金计划预览（服务端 /api/tnet/fundPlan/preview?period=YYYY-MM 的真实形状）
 *
 * 它不是「按类别列的计划明细」，而是一个期间汇总：
 *   openingPayable 期初应付 / plannedIn 计划收 / plannedOut 计划支 / netCash 净现金流
 *   inCount / outCount 收付笔数 / closingPayableEstimate 期末应付预估 / source 取数来源表
 * 因此页面按「汇总卡 + 来源说明」呈现，不再假装有按类别的明细表。
 */
export interface FundPlanPreviewSummary {
  period: string;
  openingPayable: number;
  plannedIn: number;
  plannedOut: number;
  netCash: number;
  inCount: number;
  outCount: number;
  closingPayableEstimate: number;
  source: string[];
}

export interface FundPlanPreviewApi {
  fetchPreview(period: string): Promise<FundPlanPreviewSummary>;
}

export type FundPlanPreviewErrorCode =
  | 'INVALID_PERIOD'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export class FundPlanPreviewError extends Error {
  readonly code: FundPlanPreviewErrorCode;
  constructor(code: FundPlanPreviewErrorCode, message: string) {
    super(message);
    this.name = 'FundPlanPreviewError';
    this.code = code;
  }
}

const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function validatePeriod(period: string): void {
  if (typeof period !== 'string' || !PERIOD_PATTERN.test(period)) {
    throw new FundPlanPreviewError(
      'INVALID_PERIOD',
      `期间格式非法，应为 YYYY-MM，实际为: ${String(period)}`,
    );
  }
}

/** 默认 HTTP 客户端实现（接真 API，不 mock） */
export function createHttpFundPlanPreviewApi(
  baseUrl = '',
  fetchImpl: typeof fetch = fetch,
): FundPlanPreviewApi {
  return {
    async fetchPreview(period: string): Promise<FundPlanPreviewSummary> {
      validatePeriod(period);
      const url = `${baseUrl}/api/tnet/fundPlan/preview?period=${encodeURIComponent(period)}`;
      let res: Response;
      try {
        res = await fetchImpl(url, {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
      } catch (err) {
        throw new FundPlanPreviewError(
          'NETWORK_ERROR',
          `请求资金计划预览失败: ${(err as Error).message}`,
        );
      }
      if (!res.ok) {
        throw new FundPlanPreviewError(
          'SERVER_ERROR',
          `服务端返回错误状态: ${res.status}`,
        );
      }
      const data = (await res.json()) as FundPlanPreviewSummary;
      if (!data || typeof data.period !== 'string') {
        throw new FundPlanPreviewError('SERVER_ERROR', '服务端返回数据格式非法');
      }
      return data;
    },
  };
}

function formatAmount(amount: number, currency: string): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${currency} ${safe.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function currentPeriod(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export interface FundPlanPreviewProps {
  api?: FundPlanPreviewApi;
  initialPeriod?: string;
}

export function FundPlanPreview(props: FundPlanPreviewProps): JSX.Element {
  const api = useMemo(
    () => props.api ?? createHttpFundPlanPreviewApi(),
    [props.api],
  );
  const [period, setPeriod] = useState<string>(props.initialPeriod ?? currentPeriod());
  const [data, setData] = useState<FundPlanPreviewSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (target: string) => {
      setError(null);
      try {
        validatePeriod(target);
      } catch (err) {
        setError((err as FundPlanPreviewError).message);
        setData(null);
        return;
      }
      setLoading(true);
      try {
        const result = await api.fetchPreview(target);
        setData(result);
      } catch (err) {
        setError((err as Error).message);
        setData(null);
      } finally {
        setLoading(false);
      }
    },
    [api],
  );

  useEffect(() => {
    void load(period);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    void load(period);
  };

  return (
    <div className="tnet-page tnet-fund-plan-preview" data-testid="fund-plan-preview">
      <ProtoPage
        eyebrow="FIN-07 / 资金计划预览"
        title="期间资金计划预览"
        hint={<>期初应付 + 计划收 − 计划支 = 净现金流与期末应付预估。没有登记计划的期间就照实说没有，不拿空数据凑一个「0」。</>}
        tabs={[
          { label: '铝锭价格', path: '/finance/aluminium-price' },
          { label: '铝价与套保平仓', path: '/finance/hedge-closing' },
          { label: '期间资金计划预览（本步骤）', path: '/finance/fund-plan-preview', current: true },
          { label: '会计期间台账', path: '/finance/periods' },
        ]}
        stepLabel={{ title: '经营与关账', note: '铝价观察 → 敞口判断 → 锁价 → 资金计划 → 关账' }}
        steps={[
          { title: '现价观察', owner: '采购 / 经营', state: 'done' },
          { title: '套保锁价', owner: '经营 / 财务', state: 'done' },
          { title: '资金计划', owner: '财务', state: 'current' },
          { title: '收付与核销', owner: '财务' },
          { title: '期间关账', owner: '财务' },
        ]}
      >
        <ProtoSection title="按期间查询" bleed={false} meta="计划口径预览">
      <form className="tnet-page__toolbar" onSubmit={onSubmit}>
        <label htmlFor="fund-plan-period">期间</label>
        <input
          id="fund-plan-period"
          data-testid="period-input"
          type="month"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
        />
        <button type="submit" data-testid="query-button" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </form>
        </ProtoSection>
      {error ? (
        <div className="tnet-page__error" role="alert" data-testid="error">
          {error}
        </div>
      ) : null}
      {data ? (
        <ProtoSection title="期间资金计划" bleed={false} meta="期初 / 计划收 / 计划支 / 期末预估">
        <section className="tnet-page__content" data-testid="content">
          <div className="tnet-summary" data-testid="summary">
            <span>期间：{data.period}</span>
            <span>期初应付：{formatAmount(data.openingPayable, 'CNY')}</span>
            <span>计划收：{formatAmount(data.plannedIn, 'CNY')}（{data.inCount} 笔）</span>
            <span>计划支：{formatAmount(data.plannedOut, 'CNY')}（{data.outCount} 笔）</span>
            <span>净现金流：{formatAmount(data.netCash, 'CNY')}</span>
            <span>期末应付预估：{formatAmount(data.closingPayableEstimate, 'CNY')}</span>
          </div>
          <p className="tnet-page__note" data-testid="source-note">
            取数来源：{data.source.length > 0 ? data.source.join(' + ') : '—'}
            {data.inCount === 0 && data.outCount === 0
              ? '；该期间尚无已登记的资金计划，汇总只反映期初应付。'
              : ''}
          </p>
        </section>
        </ProtoSection>
      ) : null}
      </ProtoPage>
    </div>
  );
}

export default FundPlanPreview;
