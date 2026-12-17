import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * D.page.freightHandoff —— 运输费用资料交接页面
 *
 * 分层说明（同文件内实现）：
 *  - handler: 入参校验 + 编排（validateHandoffInput / submitHandoff）
 *  - service: 业务规则（buildHandoffPayload / 幂等键生成）
 *  - repo:    数据访问（通过类型化 HTTP 客户端调用真实 API，不 mock）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface FreightHandoffItem {
  id: string;
  shipmentNo: string;
  carrierName: string;
  freightAmount: number;
  currency: string;
  handoffStatus: 'PENDING' | 'HANDED_OFF' | 'REJECTED';
  handoffAt: string | null;
}

export interface FreightHandoffListResponse {
  items: FreightHandoffItem[];
  total: number;
}

export interface HandoffSubmitInput {
  shipmentNo: string;
  carrierName: string;
  freightAmount: number;
  currency: string;
  remark?: string;
}

export interface HandoffSubmitResult {
  handoffId: string;
  shipmentNo: string;
  status: 'HANDED_OFF';
  idempotencyKey: string;
}

export type ErrorCode =
  | 'INVALID_SHIPMENT_NO'
  | 'INVALID_CARRIER_NAME'
  | 'INVALID_AMOUNT'
  | 'INVALID_CURRENCY'
  | 'DUPLICATE_SUBMIT'
  | 'NETWORK_ERROR';

export class HandoffError extends Error {
  readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'HandoffError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（接真 API，不 mock）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown, headers?: Record<string, string>): Promise<T>;
}

/** 默认客户端：基于 fetch，指向真实后端 API 网关。 */
export function createFetchHttpClient(baseUrl: string): HttpClient {
  const join = (p: string): string => `${baseUrl.replace(/\/$/, '')}${p.startsWith('/') ? p : `/${p}`}`;
  return {
    async get<T>(path: string): Promise<T> {
      const res = await fetch(join(path), { method: 'GET', headers: { Accept: 'application/json' } });
      if (!res.ok) {
        throw new HandoffError('NETWORK_ERROR', `GET ${path} failed: ${res.status}`);
      }
      return (await res.json()) as T;
    },
    async post<T>(path: string, body: unknown, headers?: Record<string, string>): Promise<T> {
      const res = await fetch(join(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...(headers ?? {}) },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        throw new HandoffError('NETWORK_ERROR', `POST ${path} failed: ${res.status}`);
      }
      return (await res.json()) as T;
    },
  };
}

// ---------------------------------------------------------------------------
// repo 层：数据访问
// ---------------------------------------------------------------------------

export interface FreightHandoffRepo {
  list(): Promise<FreightHandoffListResponse>;
  submit(input: HandoffSubmitInput, idempotencyKey: string): Promise<HandoffSubmitResult>;
}

export function createFreightHandoffRepo(http: HttpClient): FreightHandoffRepo {
  return {
    list(): Promise<FreightHandoffListResponse> {
      return http.get<FreightHandoffListResponse>('/api/tnet/freight-handoff');
    },
    submit(input: HandoffSubmitInput, idempotencyKey: string): Promise<HandoffSubmitResult> {
      return http.post<HandoffSubmitResult>('/api/tnet/freight-handoff', input, {
        'Idempotency-Key': idempotencyKey,
      });
    },
  };
}

// ---------------------------------------------------------------------------
// service 层：业务规则
// ---------------------------------------------------------------------------

const CURRENCY_RE = /^[A-Z]{3}$/;
const SHIPMENT_NO_RE = /^[A-Z0-9-]{4,32}$/;

export function validateHandoffInput(input: HandoffSubmitInput): void {
  if (!SHIPMENT_NO_RE.test(input.shipmentNo)) {
    throw new HandoffError('INVALID_SHIPMENT_NO', '运单号格式非法（4-32 位大写字母/数字/短横线）');
  }
  if (input.carrierName.trim().length < 2 || input.carrierName.trim().length > 64) {
    throw new HandoffError('INVALID_CARRIER_NAME', '承运商名称长度需在 2-64 之间');
  }
  if (!Number.isFinite(input.freightAmount) || input.freightAmount <= 0) {
    throw new HandoffError('INVALID_AMOUNT', '运费金额必须为正数');
  }
  if (!CURRENCY_RE.test(input.currency)) {
    throw new HandoffError('INVALID_CURRENCY', '币种必须为 3 位大写字母');
  }
}

export function buildIdempotencyKey(input: HandoffSubmitInput): string {
  return `freight-handoff:${input.shipmentNo}:${input.carrierName.trim()}:${input.freightAmount}:${input.currency}`;
}

export function buildHandoffPayload(input: HandoffSubmitInput): HandoffSubmitInput {
  return {
    shipmentNo: input.shipmentNo.trim(),
    carrierName: input.carrierName.trim(),
    freightAmount: Math.round(input.freightAmount * 100) / 100,
    currency: input.currency.trim().toUpperCase(),
    remark: input.remark?.trim() ?? '',
  };
}

// ---------------------------------------------------------------------------
// handler 层：入参校验 + 编排（含幂等去重）
// ---------------------------------------------------------------------------

export interface HandoffHandler {
  load(): Promise<FreightHandoffListResponse>;
  submit(input: HandoffSubmitInput): Promise<HandoffSubmitResult>;
}

export function createHandoffHandler(repo: FreightHandoffRepo): HandoffHandler {
  const submitted = new Set<string>();
  return {
    async load(): Promise<FreightHandoffListResponse> {
      return repo.list();
    },
    async submit(input: HandoffSubmitInput): Promise<HandoffSubmitResult> {
      validateHandoffInput(input);
      const payload = buildHandoffPayload(input);
      const key = buildIdempotencyKey(payload);
      if (submitted.has(key)) {
        throw new HandoffError('DUPLICATE_SUBMIT', '该运单费用已提交交接，请勿重复提交');
      }
      const result = await repo.submit(payload, key);
      submitted.add(key);
      return result;
    },
  };
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface FreightHandoffPageProps {
  /** 注入的 handler（默认使用真实 API 客户端）。 */
  handler?: HandoffHandler;
  /** API 基地址，默认取环境变量或同源。 */
  apiBaseUrl?: string;
}

// base 设空：页面内默认 client 与路由注入的 liveClient 保持同一口径（都是绝对路径 /api/tnet/…）
const DEFAULT_API_BASE_URL = '';

export function FreightHandoffPage(props: FreightHandoffPageProps): React.ReactElement {
  const handler = useMemo<HandoffHandler>(() => {
    if (props.handler) return props.handler;
    const http = createFetchHttpClient(props.apiBaseUrl ?? DEFAULT_API_BASE_URL);
    return createHandoffHandler(createFreightHandoffRepo(http));
  }, [props.handler, props.apiBaseUrl]);

  const [items, setItems] = useState<FreightHandoffItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');

  const [shipmentNo, setShipmentNo] = useState<string>('');
  const [carrierName, setCarrierName] = useState<string>('');
  const [freightAmount, setFreightAmount] = useState<string>('');
  const [currency, setCurrency] = useState<string>('CNY');
  const [remark, setRemark] = useState<string>('');

  const refresh = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const res = await handler.load();
      setItems(res.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [handler]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const onSubmit = useCallback(
    async (ev: React.FormEvent<HTMLFormElement>): Promise<void> => {
      ev.preventDefault();
      setError('');
      setSuccess('');
      try {
        const result = await handler.submit({
          shipmentNo,
          carrierName,
          freightAmount: Number(freightAmount),
          currency,
          remark,
        });
        setSuccess(`交接成功：${result.handoffId}`);
        setShipmentNo('');
        setCarrierName('');
        setFreightAmount('');
        setRemark('');
        await refresh();
      } catch (e) {
        if (e instanceof HandoffError) {
          setError(`[${e.code}] ${e.message}`);
        } else {
          setError(e instanceof Error ? e.message : '提交失败');
        }
      }
    },
    [handler, shipmentNo, carrierName, freightAmount, currency, remark, refresh],
  );

  return (
    <div className="freight-handoff-page" data-testid="freight-handoff-page">
      <ProtoPage
        eyebrow="WH-06 / 运输费用资料交接"
        title="运输费用资料交接"
        hint={
          <>
            把运单的运费资料交给财务，是「发出去那版不可变」的前一步：<strong>交接时定下金额与币种，之后结算就按这一版</strong>。
            运费漏交接，货发了账上却没这笔成本，毛利就虚高。
          </>
        }
        tabs={[
          { label: '发货台账', path: '/delivery/shipping' },
          { label: '运费资料交接（本步骤）', path: '/page/freight-handoff', current: true },
          { label: '分批结算来源', path: '/page/settlement-source' },
          { label: '订单链路走查', path: '/order/link-audit' },
        ]}
        steps={[
          { title: '发货通知', owner: '销售' },
          { title: '装车出库', owner: '仓库' },
          { title: '运费交接', owner: '物流', state: 'current' },
          { title: '对账开票', owner: '财务' },
          { title: '收付款', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '交接记录', value: `${items.length} 条` },
              { label: '币种', value: currency || '—' },
              {
                label: '已交接',
                value: `${items.filter((i) => i.handoffStatus === 'HANDED_OFF').length} 条`,
                tone: 'green',
              },
            ]}
          />
        }
      >
        <div className="toolbar">
          <button type="button" onClick={() => void refresh()} disabled={loading}>
            {loading ? '刷新中…' : '刷新'}
          </button>
        </div>

      {error ? (
        <div className="notice" role="alert" data-testid="error-banner">
          <span>{error}</span>
        </div>
      ) : null}
      {success ? (
        <div className="notice" role="status" data-testid="success-banner">
          <span>{success}</span>
        </div>
      ) : null}

        <ProtoSection title="运费资料交接登记" bleed={false} meta="必填项">
      <form className="freight-handoff-page__form" onSubmit={(e) => void onSubmit(e)} data-testid="handoff-form">
        <label>
          运单号
          <input
            name="shipmentNo"
            value={shipmentNo}
            onChange={(e) => setShipmentNo(e.target.value)}
            placeholder="如 SHP-20240001"
            required
          />
        </label>
        <label>
          承运商
          <input
            name="carrierName"
            value={carrierName}
            onChange={(e) => setCarrierName(e.target.value)}
            placeholder="承运商名称"
            required
          />
        </label>
        <label>
          运费金额
          <input
            name="freightAmount"
            type="number"
            step="0.01"
            min="0.01"
            value={freightAmount}
            onChange={(e) => setFreightAmount(e.target.value)}
            required
          />
        </label>
        <label>
          币种
          <input
            name="currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value.toUpperCase())}
            maxLength={3}
            required
          />
        </label>
        <label>
          备注
          <textarea name="remark" value={remark} onChange={(e) => setRemark(e.target.value)} />
        </label>
        <button type="submit" disabled={loading}>
          提交交接
        </button>
      </form>
        </ProtoSection>

        <ProtoSection
          title="交接记录"
          meta={`共 ${items.length} 条`}
          lead="交接状态为空说明这笔运费还没交给财务——货走了、账上没这笔成本，月底对毛利就会对不上。"
        >
          <div className="table-scroll">
      <table className="freight-handoff-page__table" data-testid="handoff-table">
        <thead>
          <tr>
            <th>运单号</th>
            <th>承运商</th>
            <th>运费</th>
            <th>币种</th>
            <th>交接状态</th>
            <th>交接时间</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={6}>{loading ? '加载中…' : '暂无数据'}</td>
            </tr>
          ) : (
            items.map((it) => (
              <tr key={it.id}>
                <td>{it.shipmentNo}</td>
                <td>{it.carrierName}</td>
                <td>{it.freightAmount.toFixed(2)}</td>
                <td>{it.currency}</td>
                <td>{it.handoffStatus}</td>
                <td>{it.handoffAt ?? '-'}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
          </div>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>交接即锁定。</strong> 交接时提交的运费金额与币种，就是后续结算的那一版。要改得走调整，不能覆盖原交接记录。
          </p>
          <p>
            <strong>币种必填。</strong> 外币运费没写币种，折算成本时只能靠猜——猜错会让毛利率整体偏移，而且事后查不出来。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default FreightHandoffPage;
