import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * D.page.orderJourney —— 订单交付跟进 · 批次明细
 *
 * 页面职责：
 *  - 输入订单号，拉取该订单的交付跟进批次明细（接真 API，不 mock）
 *  - 展示批次列表：批次号、状态、计划交付日、实际交付日、数量、备注
 *  - 支持刷新、错误码展示、空态、加载态
 *
 * 数据访问通过注入的 OrderJourneyApi（默认使用 fetch 实现），
 * 便于在测试中替换为真实 HTTP 行为（本地起 http server 验证），而非 mock 业务逻辑。
 */

export type BatchStatus = 'PENDING' | 'IN_PROGRESS' | 'DELIVERED' | 'DELAYED' | 'CANCELLED';

export interface OrderJourneyBatch {
  batchNo: string;
  status: BatchStatus;
  plannedDeliveryDate: string;
  actualDeliveryDate: string | null;
  quantity: number;
  remark: string | null;
}

export interface OrderJourneyResult {
  orderNo: string;
  customerName: string;
  batches: OrderJourneyBatch[];
}

export interface OrderJourneyApi {
  fetchOrderJourney(orderNo: string): Promise<OrderJourneyResult>;
}

export type OrderJourneyErrorCode =
  | 'INVALID_ORDER_NO'
  | 'NOT_FOUND'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export class OrderJourneyError extends Error {
  public readonly code: OrderJourneyErrorCode;

  constructor(code: OrderJourneyErrorCode, message: string) {
    super(message);
    this.name = 'OrderJourneyError';
    this.code = code;
  }
}

const ORDER_NO_PATTERN = /^[A-Za-z0-9_-]{4,32}$/;

export function validateOrderNo(raw: string): string {
  const orderNo = raw.trim();
  if (!ORDER_NO_PATTERN.test(orderNo)) {
    throw new OrderJourneyError(
      'INVALID_ORDER_NO',
      '订单号格式非法：需为 4-32 位字母、数字、下划线或短横线',
    );
  }
  return orderNo;
}

interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T | null;
}

function isApiEnvelope(value: unknown): value is ApiEnvelope<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'code' in value &&
    typeof (value as { code: unknown }).code === 'number'
  );
}

function isOrderJourneyResult(value: unknown): value is OrderJourneyResult {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Partial<OrderJourneyResult>;
  return (
    typeof candidate.orderNo === 'string' &&
    typeof candidate.customerName === 'string' &&
    Array.isArray(candidate.batches)
  );
}

export interface HttpOrderJourneyApiOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

export function createHttpOrderJourneyApi(
  options: HttpOrderJourneyApiOptions,
): OrderJourneyApi {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl.replace(/\/+$/, '');

  return {
    async fetchOrderJourney(rawOrderNo: string): Promise<OrderJourneyResult> {
      const orderNo = validateOrderNo(rawOrderNo);
      const url = `${baseUrl}/api/tnet/page/orderJourney?orderNo=${encodeURIComponent(orderNo)}`;

      let response: Response;
      try {
        response = await fetchImpl(url, {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
      } catch (err) {
        throw new OrderJourneyError(
          'NETWORK_ERROR',
          `网络请求失败：${err instanceof Error ? err.message : String(err)}`,
        );
      }

      if (response.status === 404) {
        throw new OrderJourneyError('NOT_FOUND', `订单 ${orderNo} 不存在`);
      }
      if (!response.ok) {
        throw new OrderJourneyError(
          'SERVER_ERROR',
          `服务端错误：HTTP ${response.status}`,
        );
      }

      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new OrderJourneyError('SERVER_ERROR', '响应不是合法 JSON');
      }

      // M4-映射 §8.5 实测：page 聚合层（/api/tnet/page/*）按设计**不套信封**，
      // 直接返回原生对象（见 server.ts「page 层形状由 page 模块自证」）。
      // 本页当初按 cmd 层信封写校验 → 接真服务必报"响应结构非法"。
      // 兼容两种形状：无 code 字段视为成功信封的 data（加法式兼容，信封路径不变）。
      const envelope: ApiEnvelope<unknown> = isApiEnvelope(payload)
        ? payload
        : { code: 0, message: '', data: payload };
      if (envelope.code !== 0) {
        throw new OrderJourneyError(
          'SERVER_ERROR',
          envelope.message || `业务错误码 ${envelope.code}`,
        );
      }
      if (!isOrderJourneyResult(envelope.data)) {
        throw new OrderJourneyError('SERVER_ERROR', '响应数据非法');
      }
      return envelope.data;
    },
  };
}

const STATUS_LABEL: Record<BatchStatus, string> = {
  PENDING: '待交付',
  IN_PROGRESS: '交付中',
  DELIVERED: '已交付',
  DELAYED: '已延期',
  CANCELLED: '已取消',
};

export interface OrderJourneyPageProps {
  api?: OrderJourneyApi;
  initialOrderNo?: string;
}

export function OrderJourneyPage(props: OrderJourneyPageProps): React.ReactElement {
  const api = useMemo<OrderJourneyApi>(() => {
    if (props.api) {
      return props.api;
    }
    const baseUrl =
      typeof window !== 'undefined' && window.location && window.location.origin
        ? window.location.origin
        : 'http://localhost:3000';
    return createHttpOrderJourneyApi({ baseUrl });
  }, [props.api]);

  const [orderNoInput, setOrderNoInput] = useState<string>(props.initialOrderNo ?? '');
  const [result, setResult] = useState<OrderJourneyResult | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<{ code: OrderJourneyErrorCode; message: string } | null>(
    null,
  );

  const load = useCallback(
    async (rawOrderNo: string): Promise<void> => {
      setError(null);
      let orderNo: string;
      try {
        orderNo = validateOrderNo(rawOrderNo);
      } catch (err) {
        const e = err as OrderJourneyError;
        setResult(null);
        setError({ code: e.code, message: e.message });
        return;
      }

      setLoading(true);
      try {
        const data = await api.fetchOrderJourney(orderNo);
        setResult(data);
      } catch (err) {
        if (err instanceof OrderJourneyError) {
          setError({ code: err.code, message: err.message });
        } else {
          setError({
            code: 'SERVER_ERROR',
            message: err instanceof Error ? err.message : String(err),
          });
        }
        setResult(null);
      } finally {
        setLoading(false);
      }
    },
    [api],
  );

  useEffect(() => {
    if (props.initialOrderNo) {
      void load(props.initialOrderNo);
    }
  }, [props.initialOrderNo, load]);

  const handleSubmit = useCallback(
    (event: React.FormEvent<HTMLFormElement>): void => {
      event.preventDefault();
      void load(orderNoInput);
    },
    [load, orderNoInput],
  );

  return (
    <div data-testid="order-journey-page">
      <ProtoPage
        eyebrow="SO-06 / 订单履约接力与批次明细"
        title="订单旅程"
        hint={
          <>
            按订单号查履约接力：报价 → 订单 → 排产 → 生产 → 交付，每个批次走到哪一步、谁在跟进。
            看清接力比看清金额更重要——断在哪一棒，决定这单还能不能救。
          </>
        }
        tabs={[
          { label: '订单旅程（本步骤）', path: '/more/order-journey', current: true },
          { label: '订单交付结果', path: '/order/outcome' },
          { label: '订单链路走查', path: '/order/link-audit' },
          { label: '交付风险', path: '/order/delivery-risk' },
        ]}
        stepLabel={{ title: '订单链', note: '报价 → 订单 → 排产 → 生产 → 交付' }}
        steps={[
          { title: '报价确认', owner: '销售', state: 'done' },
          { title: '订单成立', owner: '销售 / 跟单', state: 'done' },
          { title: '分批排产', owner: '计划', state: 'done' },
          { title: '生产交付', owner: '车间 / 发运', state: 'current' },
          { title: '结算收尾', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              {
                label: '批次总数',
                value: result ? `${result.batches.length} 批` : '—',
              },
              { label: '客户', value: result?.customerName || '—' },
              { label: '订单号', value: result?.orderNo || '—' },
            ]}
          />
        }
      >
      <header className="order-journey-header">
        <form className="order-journey-search" onSubmit={handleSubmit}>
          <label htmlFor="order-no-input">订单号</label>
          <input
            id="order-no-input"
            data-testid="order-no-input"
            type="text"
            value={orderNoInput}
            placeholder="请输入订单号"
            onChange={(e) => setOrderNoInput(e.target.value)}
          />
          <button type="submit" data-testid="order-journey-submit" disabled={loading}>
            {loading ? '查询中…' : '查询'}
          </button>
        </form>
      </header>

      {error ? (
        <div className="order-journey-error" data-testid="order-journey-error" role="alert">
          <span className="error-code">[{error.code}]</span> {error.message}
        </div>
      ) : null}

      {loading ? (
        <div className="order-journey-loading" data-testid="order-journey-loading">
          加载中…
        </div>
      ) : null}

      {!loading && !error && result ? (
        <ProtoSection
          title="订单与批次交付"
          meta={`${result.batches.length} 批`}
          lead={`订单号 ${result.orderNo} · 客户 ${result.customerName}。批次是履约的接力棒：每个批次的计划交付日与实际交付日差多少，就是这一棒断没断的证据。`}
        >
          {result.batches.length === 0 ? (
            <div className="order-journey-empty" data-testid="order-journey-empty">
              暂无批次明细
            </div>
          ) : (
            <div className="table-scroll">
            <table className="order-journey-table" data-testid="order-journey-table">
              <thead>
                <tr>
                  <th>批次号</th>
                  <th>状态</th>
                  <th>计划交付日</th>
                  <th>实际交付日</th>
                  <th>数量</th>
                  <th>备注</th>
                </tr>
              </thead>
              <tbody>
                {result.batches.map((batch) => (
                  <tr key={batch.batchNo} data-testid={`batch-row-${batch.batchNo}`}>
                    <td>{batch.batchNo}</td>
                    <td>{STATUS_LABEL[batch.status] ?? batch.status}</td>
                    <td>{batch.plannedDeliveryDate}</td>
                    <td>{batch.actualDeliveryDate ?? '—'}</td>
                    <td>{batch.quantity}</td>
                    <td>{batch.remark ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
        </ProtoSection>
      ) : null}

      {!loading && !error && !result ? (
        <div className="order-journey-placeholder" data-testid="order-journey-placeholder">
          请输入订单号查询交付跟进批次明细
        </div>
      ) : null}

      <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
        <p>
          <strong>看清接力，比看清金额更重要。</strong> 订单不是一张纸，是一串接力：报价定的量、订单定的承诺、排产定的批次、生产出的货、交付签的收。断在哪一棒，决定这单还能不能救。
        </p>
        <p>
          <strong>计划交付日 vs 实际交付日。</strong> 一个批次只有真的发出去了才有实际交付日；有计划没实际，就是这一棒还悬着，不是「已按时」。
        </p>
        <p>
          <strong>责任跟进要有下一个人。</strong> 每条断点都要能指到责任人，不是记完就算。原件历史（谁改过、改了什么）是追责与复盘的依据。
        </p>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default OrderJourneyPage;
