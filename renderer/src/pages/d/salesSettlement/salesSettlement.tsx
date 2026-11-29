import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.salesSettlement —— 结算来源与价税确认页面
 *
 * 分层（同文件内）：
 *  - repo:  通过类型化 HTTP 客户端访问真实 API（不 mock）
 *  - service: 业务规则（价税计算、来源校验、幂等键生成）
 *  - handler: 入参校验 + 编排 + 错误码
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type SettlementSourceType = 'PURCHASE_ORDER' | 'SALES_ORDER' | 'ACCEPTANCE';

export interface SettlementSource {
  sourceType: SettlementSourceType;
  sourceNo: string;
  amount: number;
  taxRate: number;
}

export interface PriceTaxConfirmation {
  sourceType: SettlementSourceType;
  sourceNo: string;
  amountExcludingTax: number;
  taxAmount: number;
  amountIncludingTax: number;
  taxRate: number;
  idempotencyKey: string;
}

export interface BindAcceptanceProvenanceRequest {
  sourceType: SettlementSourceType;
  sourceNo: string;
  amountExcludingTax: number;
  taxAmount: number;
  amountIncludingTax: number;
  taxRate: number;
  idempotencyKey: string;
}

export interface BindAcceptanceProvenanceResponse {
  settlementId: string;
  sourceNo: string;
  status: 'BOUND' | 'DUPLICATED';
  confirmedAt: string;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现）。 */
export interface TypedHttpClient {
  post<TReq, TRes>(path: string, body: TReq, options?: { idempotencyKey?: string }): Promise<TRes>;
  get<TRes>(path: string): Promise<TRes>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const SalesSettlementErrorCode = {
  INVALID_SOURCE_TYPE: 'E_INVALID_SOURCE_TYPE',
  INVALID_SOURCE_NO: 'E_INVALID_SOURCE_NO',
  INVALID_AMOUNT: 'E_INVALID_AMOUNT',
  INVALID_TAX_RATE: 'E_INVALID_TAX_RATE',
  MISSING_IDEMPOTENCY_KEY: 'E_MISSING_IDEMPOTENCY_KEY',
  API_FAILURE: 'E_API_FAILURE',
} as const;

export type SalesSettlementErrorCodeType =
  (typeof SalesSettlementErrorCode)[keyof typeof SalesSettlementErrorCode];

export class SalesSettlementError extends Error {
  public readonly code: SalesSettlementErrorCodeType;
  public readonly details?: unknown;

  constructor(code: SalesSettlementErrorCodeType, message: string, details?: unknown) {
    super(message);
    this.name = 'SalesSettlementError';
    this.code = code;
    this.details = details;
  }
}

// ---------------------------------------------------------------------------
// repo 层：真实 API 访问
// ---------------------------------------------------------------------------

export const BIND_ACCEPTANCE_PROVENANCE_PATH =
  '/settlement/bindAcceptanceProvenance';

export interface SalesSettlementRepo {
  bindAcceptanceProvenance(
    req: BindAcceptanceProvenanceRequest,
  ): Promise<BindAcceptanceProvenanceResponse>;
  listSources(): Promise<SettlementSource[]>;
}

export function createSalesSettlementRepo(http: TypedHttpClient): SalesSettlementRepo {
  return {
    async bindAcceptanceProvenance(req) {
      try {
        return await http.post<BindAcceptanceProvenanceRequest, BindAcceptanceProvenanceResponse>(
          BIND_ACCEPTANCE_PROVENANCE_PATH,
          req,
          { idempotencyKey: req.idempotencyKey },
        );
      } catch (err) {
        throw new SalesSettlementError(
          SalesSettlementErrorCode.API_FAILURE,
          '绑定验收来源失败',
          err,
        );
      }
    },
    async listSources() {
      try {
        return await http.get<SettlementSource[]>('/settlement/sources');
      } catch (err) {
        throw new SalesSettlementError(
          SalesSettlementErrorCode.API_FAILURE,
          '获取结算来源失败',
          err,
        );
      }
    },
  };
}

// ---------------------------------------------------------------------------
// service 层：业务规则
// ---------------------------------------------------------------------------

const VALID_SOURCE_TYPES: readonly SettlementSourceType[] = [
  'PURCHASE_ORDER',
  'SALES_ORDER',
  'ACCEPTANCE',
];

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** 校验结算来源入参，非法时抛带错误码的异常。 */
export function validateSettlementSource(source: SettlementSource): void {
  if (!VALID_SOURCE_TYPES.includes(source.sourceType)) {
    throw new SalesSettlementError(
      SalesSettlementErrorCode.INVALID_SOURCE_TYPE,
      `非法的结算来源类型: ${String(source.sourceType)}`,
    );
  }
  if (typeof source.sourceNo !== 'string' || source.sourceNo.trim().length === 0) {
    throw new SalesSettlementError(
      SalesSettlementErrorCode.INVALID_SOURCE_NO,
      '结算来源单号不能为空',
    );
  }
  if (typeof source.amount !== 'number' || !Number.isFinite(source.amount) || source.amount < 0) {
    throw new SalesSettlementError(
      SalesSettlementErrorCode.INVALID_AMOUNT,
      '结算金额必须为非负有限数值',
    );
  }
  if (
    typeof source.taxRate !== 'number' ||
    !Number.isFinite(source.taxRate) ||
    source.taxRate < 0 ||
    source.taxRate > 1
  ) {
    throw new SalesSettlementError(
      SalesSettlementErrorCode.INVALID_TAX_RATE,
      '税率必须在 [0, 1] 区间内',
    );
  }
}

/** 生成幂等键：同一来源 + 金额 + 税率 → 同一键。 */
export function buildIdempotencyKey(source: SettlementSource): string {
  return [
    source.sourceType,
    source.sourceNo.trim(),
    round2(source.amount).toFixed(2),
    source.taxRate.toFixed(4),
  ].join('|');
}

/** 价税分离计算：amount 视为含税金额。 */
export function computePriceTax(source: SettlementSource): PriceTaxConfirmation {
  validateSettlementSource(source);
  const amountIncludingTax = round2(source.amount);
  const amountExcludingTax = round2(amountIncludingTax / (1 + source.taxRate));
  const taxAmount = round2(amountIncludingTax - amountExcludingTax);
  return {
    sourceType: source.sourceType,
    sourceNo: source.sourceNo.trim(),
    amountExcludingTax,
    taxAmount,
    amountIncludingTax,
    taxRate: source.taxRate,
    idempotencyKey: buildIdempotencyKey(source),
  };
}

// ---------------------------------------------------------------------------
// handler 层：入参校验 + 编排
// ---------------------------------------------------------------------------

export interface ConfirmPriceTaxInput {
  source: SettlementSource;
  idempotencyKey?: string;
}

export interface SalesSettlementHandler {
  confirmPriceTax(input: ConfirmPriceTaxInput): Promise<BindAcceptanceProvenanceResponse>;
  loadSources(): Promise<SettlementSource[]>;
}

export function createSalesSettlementHandler(
  repo: SalesSettlementRepo,
): SalesSettlementHandler {
  return {
    async confirmPriceTax(input) {
      if (!input || typeof input !== 'object' || !input.source) {
        throw new SalesSettlementError(
          SalesSettlementErrorCode.INVALID_SOURCE_NO,
          '缺少结算来源',
        );
      }
      const confirmation = computePriceTax(input.source);
      const idempotencyKey = input.idempotencyKey ?? confirmation.idempotencyKey;
      if (typeof idempotencyKey !== 'string' || idempotencyKey.trim().length === 0) {
        throw new SalesSettlementError(
          SalesSettlementErrorCode.MISSING_IDEMPOTENCY_KEY,
          '幂等键不能为空',
        );
      }
      const req: BindAcceptanceProvenanceRequest = {
        sourceType: confirmation.sourceType,
        sourceNo: confirmation.sourceNo,
        amountExcludingTax: confirmation.amountExcludingTax,
        taxAmount: confirmation.taxAmount,
        amountIncludingTax: confirmation.amountIncludingTax,
        taxRate: confirmation.taxRate,
        idempotencyKey,
      };
      return repo.bindAcceptanceProvenance(req);
    },
    async loadSources() {
      return repo.listSources();
    },
  };
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface SalesSettlementPageProps {
  http: TypedHttpClient;
}

type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; code: string; message: string }
  | { kind: 'ready'; sources: SettlementSource[] };

export function SalesSettlementPage(props: SalesSettlementPageProps): JSX.Element {
  const handler = useMemo(() => createSalesSettlementHandler(createSalesSettlementRepo(props.http)), [props.http]);
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [selected, setSelected] = useState<SettlementSource | null>(null);
  const [confirmation, setConfirmation] = useState<PriceTaxConfirmation | null>(null);
  const [submitState, setSubmitState] = useState<
    | { kind: 'idle' }
    | { kind: 'submitting' }
    | { kind: 'success'; settlementId: string; status: string }
    | { kind: 'error'; code: string; message: string }
  >({ kind: 'idle' });

  const refresh = useCallback(async () => {
    setState({ kind: 'loading' });
    try {
      const sources = await handler.loadSources();
      setState({ kind: 'ready', sources });
    } catch (err) {
      const e = err as SalesSettlementError;
      setState({
        kind: 'error',
        code: e.code ?? SalesSettlementErrorCode.API_FAILURE,
        message: e.message ?? '加载失败',
      });
    }
  }, [handler]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const onSelect = useCallback((source: SettlementSource) => {
    setSelected(source);
    setSubmitState({ kind: 'idle' });
    try {
      setConfirmation(computePriceTax(source));
    } catch (err) {
      const e = err as SalesSettlementError;
      setConfirmation(null);
      setSubmitState({ kind: 'error', code: e.code, message: e.message });
    }
  }, []);

  const onConfirm = useCallback(async () => {
    if (!selected) {
      return;
    }
    setSubmitState({ kind: 'submitting' });
    try {
      const res = await handler.confirmPriceTax({ source: selected });
      setSubmitState({ kind: 'success', settlementId: res.settlementId, status: res.status });
    } catch (err) {
      const e = err as SalesSettlementError;
      setSubmitState({
        kind: 'error',
        code: e.code ?? SalesSettlementErrorCode.API_FAILURE,
        message: e.message ?? '提交失败',
      });
    }
  }, [handler, selected]);

  return (
    <div className="sales-settlement-page" data-testid="sales-settlement-page">
      <header className="sales-settlement-page__header">
        <h1>结算来源与价税确认</h1>
        <button type="button" onClick={() => void refresh()} data-testid="refresh-sources">
          刷新来源
        </button>
      </header>

      {state.kind === 'loading' && <p data-testid="loading">加载中…</p>}
      {state.kind === 'error' && (
        <p className="error" data-testid="load-error">
          [{state.code}] {state.message}
        </p>
      )}

      {state.kind === 'ready' && (
        <section className="sales-settlement-page__sources">
          <h2>结算来源</h2>
          {state.sources.length === 0 ? (
            <p data-testid="empty-sources">暂无结算来源</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>来源类型</th>
                  <th>来源单号</th>
                  <th>含税金额</th>
                  <th>税率</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {state.sources.map((s) => (
                  <tr key={`${s.sourceType}-${s.sourceNo}`}>
                    <td>{s.sourceType}</td>
                    <td>{s.sourceNo}</td>
                    <td>{s.amount.toFixed(2)}</td>
                    <td>{(s.taxRate * 100).toFixed(2)}%</td>
                    <td>
                      <button type="button" onClick={() => onSelect(s)} data-testid={`select-${s.sourceNo}`}>
                        选择
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      {confirmation && (
        <section className="sales-settlement-page__confirm">
          <h2>价税确认</h2>
          <dl>
            <dt>来源</dt>
            <dd>
              {confirmation.sourceType} / {confirmation.sourceNo}
            </dd>
            <dt>不含税金额</dt>
            <dd data-testid="amount-excluding-tax">{confirmation.amountExcludingTax.toFixed(2)}</dd>
            <dt>税额</dt>
            <dd data-testid="tax-amount">{confirmation.taxAmount.toFixed(2)}</dd>
            <dt>含税金额</dt>
            <dd data-testid="amount-including-tax">{confirmation.amountIncludingTax.toFixed(2)}</dd>
            <dt>税率</dt>
            <dd>{(confirmation.taxRate * 100).toFixed(2)}%</dd>
            <dt>幂等键</dt>
            <dd data-testid="idempotency-key">{confirmation.idempotencyKey}</dd>
          </dl>
          <button
            type="button"
            onClick={() => void onConfirm()}
            disabled={submitState.kind === 'submitting'}
            data-testid="confirm-submit"
          >
            {submitState.kind === 'submitting' ? '提交中…' : '确认并绑定验收来源'}
          </button>
        </section>
      )}

      {submitState.kind === 'success' && (
        <p className="success" data-testid="submit-success">
          绑定成功：{submitState.settlementId}（{submitState.status}）
        </p>
      )}
      {submitState.kind === 'error' && (
        <p className="error" data-testid="submit-error">
          [{submitState.code}] {submitState.message}
        </p>
      )}
    </div>
  );
}

export default SalesSettlementPage;
