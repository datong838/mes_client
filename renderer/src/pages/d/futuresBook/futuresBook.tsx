import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * D.page.futuresBook —— 期货交易台账页面
 *
 * 数据来源：T-D2-api-client 提供的类型化 HTTP 客户端（接真 API，不 mock）。
 * 页面职责：
 *   1. 拉取期货交易台账列表（分页 + 关键字过滤）
 *   2. 展示台账明细（合约、方向、开平、手数、价格、手续费、盈亏、状态）
 *   3. 支持新增一笔台账记录（带输入校验 + 幂等键，防重复提交）
 */

// ---------------------------------------------------------------------------
// 类型定义（与 T-D2-api-client 约定保持一致）
// ---------------------------------------------------------------------------

export type FuturesDirection = 'LONG' | 'SHORT';
export type FuturesOffset = 'OPEN' | 'CLOSE';
export type FuturesBookStatus = 'PENDING' | 'CONFIRMED' | 'SETTLED' | 'CANCELLED';

export interface FuturesBookEntry {
  id: string;
  tradeNo: string;
  contract: string;
  direction: FuturesDirection;
  offset: FuturesOffset;
  lots: number;
  price: number;
  fee: number;
  realizedPnl: number;
  status: FuturesBookStatus;
  tradedAt: string;
}

export interface FuturesBookListQuery {
  keyword?: string;
  page: number;
  pageSize: number;
}

export interface FuturesBookListResult {
  items: FuturesBookEntry[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CreateFuturesBookInput {
  contract: string;
  direction: FuturesDirection;
  offset: FuturesOffset;
  lots: number;
  price: number;
  fee: number;
  idempotencyKey: string;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 注入） */
export interface ApiClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body: unknown, headers?: Record<string, string>): Promise<T>;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class ApiError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ERR = {
  INVALID_CONTRACT: 'FUTURES_BOOK_INVALID_CONTRACT',
  INVALID_LOTS: 'FUTURES_BOOK_INVALID_LOTS',
  INVALID_PRICE: 'FUTURES_BOOK_INVALID_PRICE',
  INVALID_FEE: 'FUTURES_BOOK_INVALID_FEE',
  INVALID_DIRECTION: 'FUTURES_BOOK_INVALID_DIRECTION',
  INVALID_OFFSET: 'FUTURES_BOOK_INVALID_OFFSET',
  MISSING_IDEMPOTENCY_KEY: 'FUTURES_BOOK_MISSING_IDEMPOTENCY_KEY',
  DUPLICATE_SUBMIT: 'FUTURES_BOOK_DUPLICATE_SUBMIT',
  LOAD_FAILED: 'FUTURES_BOOK_LOAD_FAILED',
  SUBMIT_FAILED: 'FUTURES_BOOK_SUBMIT_FAILED',
} as const;

export type FuturesBookErrorCode = (typeof ERR)[keyof typeof ERR];

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

export interface ValidationResult {
  ok: boolean;
  errors: { code: FuturesBookErrorCode; field: string; message: string }[];
}

const CONTRACT_RE = /^[A-Z]{1,4}\d{3,4}$/;

export function validateCreateInput(input: Partial<CreateFuturesBookInput>): ValidationResult {
  const errors: ValidationResult['errors'] = [];

  const contract = (input.contract ?? '').trim().toUpperCase();
  if (!CONTRACT_RE.test(contract)) {
    errors.push({
      code: ERR.INVALID_CONTRACT,
      field: 'contract',
      message: '合约代码格式非法，应为字母+数字，如 RB2410',
    });
  }

  if (input.direction !== 'LONG' && input.direction !== 'SHORT') {
    errors.push({ code: ERR.INVALID_DIRECTION, field: 'direction', message: '方向必须为 LONG 或 SHORT' });
  }

  if (input.offset !== 'OPEN' && input.offset !== 'CLOSE') {
    errors.push({ code: ERR.INVALID_OFFSET, field: 'offset', message: '开平必须为 OPEN 或 CLOSE' });
  }

  const lots = Number(input.lots);
  if (!Number.isInteger(lots) || lots <= 0 || lots > 100000) {
    errors.push({ code: ERR.INVALID_LOTS, field: 'lots', message: '手数必须为正整数且不超过 100000' });
  }

  const price = Number(input.price);
  if (!Number.isFinite(price) || price <= 0) {
    errors.push({ code: ERR.INVALID_PRICE, field: 'price', message: '价格必须为正数' });
  }

  const fee = Number(input.fee);
  if (!Number.isFinite(fee) || fee < 0) {
    errors.push({ code: ERR.INVALID_FEE, field: 'fee', message: '手续费必须为非负数' });
  }

  const key = (input.idempotencyKey ?? '').trim();
  if (key.length < 8) {
    errors.push({
      code: ERR.MISSING_IDEMPOTENCY_KEY,
      field: 'idempotencyKey',
      message: '幂等键缺失或过短（至少 8 位）',
    });
  }

  return { ok: errors.length === 0, errors };
}

// ---------------------------------------------------------------------------
// 幂等键生成
// ---------------------------------------------------------------------------

export function makeIdempotencyKey(seed: string, now: number = Date.now()): string {
  const base = `${seed}|${now}`;
  let hash = 0;
  for (let i = 0; i < base.length; i += 1) {
    hash = (hash * 31 + base.charCodeAt(i)) >>> 0;
  }
  return `fb-${now.toString(36)}-${hash.toString(36)}`;
}

// ---------------------------------------------------------------------------
// 数据访问（repo 层职责，走真 API）
// ---------------------------------------------------------------------------

export const FUTURES_BOOK_API = {
  list: '/api/tnet/page/futuresBook/list',
  create: '/api/tnet/page/futuresBook/create',
} as const;

export async function fetchFuturesBook(
  client: ApiClient,
  query: FuturesBookListQuery,
): Promise<FuturesBookListResult> {
  try {
    return await client.get<FuturesBookListResult>(FUTURES_BOOK_API.list, {
      keyword: query.keyword?.trim() || undefined,
      page: query.page,
      pageSize: query.pageSize,
    });
  } catch (err) {
    throw new ApiError(ERR.LOAD_FAILED, toMessage(err, '加载期货台账失败'));
  }
}

export async function createFuturesBookEntry(
  client: ApiClient,
  input: CreateFuturesBookInput,
): Promise<FuturesBookEntry> {
  const validation = validateCreateInput(input);
  if (!validation.ok) {
    const first = validation.errors[0];
    throw new ApiError(first.code, first.message);
  }
  try {
    return await client.post<FuturesBookEntry>(
      FUTURES_BOOK_API.create,
      {
        contract: input.contract.trim().toUpperCase(),
        direction: input.direction,
        offset: input.offset,
        lots: Number(input.lots),
        price: Number(input.price),
        fee: Number(input.fee),
      },
      { 'Idempotency-Key': input.idempotencyKey },
    );
  } catch (err) {
    if (err instanceof ApiError) throw err;
    const code = extractCode(err);
    if (code === 'CONFLICT' || code === 'DUPLICATE') {
      throw new ApiError(ERR.DUPLICATE_SUBMIT, '该笔台账已提交，请勿重复提交');
    }
    throw new ApiError(ERR.SUBMIT_FAILED, toMessage(err, '提交期货台账失败'));
  }
}

function toMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'string' && err) return err;
  return fallback;
}

function extractCode(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err) {
    const code = (err as { code?: unknown }).code;
    if (typeof code === 'string') return code;
  }
  return '';
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

export function formatMoney(value: number): string {
  if (!Number.isFinite(value)) return '-';
  return value.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function directionLabel(d: FuturesDirection): string {
  return d === 'LONG' ? '多' : '空';
}

export function offsetLabel(o: FuturesOffset): string {
  return o === 'OPEN' ? '开仓' : '平仓';
}

export function statusLabel(s: FuturesBookStatus): string {
  switch (s) {
    case 'PENDING':
      return '待确认';
    case 'CONFIRMED':
      return '已确认';
    case 'SETTLED':
      return '已结算';
    case 'CANCELLED':
      return '已撤销';
    default:
      return s;
  }
}

// ---------------------------------------------------------------------------
// 页面组件
// ---------------------------------------------------------------------------

export interface FuturesBookPageProps {
  client: ApiClient;
  pageSize?: number;
}

interface FormState {
  contract: string;
  direction: FuturesDirection;
  offset: FuturesOffset;
  lots: string;
  price: string;
  fee: string;
}

const EMPTY_FORM: FormState = {
  contract: '',
  direction: 'LONG',
  offset: 'OPEN',
  lots: '',
  price: '',
  fee: '0',
};

export function FuturesBookPage({ client, pageSize = 20 }: FuturesBookPageProps): JSX.Element {
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<FuturesBookEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchFuturesBook(client, { keyword, page, pageSize });
      setItems(result.items);
      setTotal(result.total);
    } catch (err) {
      setError(toMessage(err, '加载期货台账失败'));
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [client, keyword, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (submitting) return;

      const payload: CreateFuturesBookInput = {
        contract: form.contract,
        direction: form.direction,
        offset: form.offset,
        lots: Number(form.lots),
        price: Number(form.price),
        fee: Number(form.fee),
        idempotencyKey: makeIdempotencyKey(
          `${form.contract}|${form.direction}|${form.offset}|${form.lots}|${form.price}`,
        ),
      };

      const validation = validateCreateInput(payload);
      if (!validation.ok) {
        setFormErrors(validation.errors.map((e) => `${e.code}: ${e.message}`));
        return;
      }

      setFormErrors([]);
      setSubmitting(true);
      setNotice(null);
      try {
        await createFuturesBookEntry(client, payload);
        setForm(EMPTY_FORM);
        setNotice('台账已提交');
        await load();
      } catch (err) {
        setFormErrors([toMessage(err, '提交期货台账失败')]);
      } finally {
        setSubmitting(false);
      }
    },
    [client, form, load, submitting],
  );

  return (
    <section className="futures-book-page" data-testid="futures-book-page">
      <ProtoPage
        eyebrow="FIN-10 / 期货交易台账"
        title="期货交易台账"
        hint={
          <>
            套保的每一笔开平仓都要留痕：成交编号、合约、方向、手数、价格、手续费、平仓盈亏。
            <strong>平仓盈亏是已实现，浮动盈亏不在这一页</strong>——两件事分开看，别把浮盈当赚到的钱。
          </>
        }
        tabs={[
          { label: '期货交易台账（本步骤）', path: '/page/futures-book', current: true },
          { label: '铝锭价格', path: '/finance/aluminium-price' },
          { label: '铝材价格风险', path: '/page/exposure-review' },
          { label: '废铝换棒', path: '/page/aluminium-exchange' },
        ]}
        steps={[
          { title: '识别敞口', owner: '财务' },
          { title: '建仓套保', owner: '财务', state: 'current' },
          { title: '持仓跟踪', owner: '财务' },
          { title: '平仓结算', owner: '财务' },
          { title: '损益入账', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '台账记录', value: `${total} 条` },
              {
                label: '本页平仓',
                value: `${items.filter((i) => i.offset === 'CLOSE').length} 笔`,
                tone: 'blue',
              },
              {
                label: '本页已实现盈亏',
                value: `${items.reduce((s, i) => s + (i.realizedPnl ?? 0), 0).toFixed(2)}`,
                tone: 'amber',
              },
            ]}
          />
        }
      >
        <div className="toolbar">
          <input
            aria-label="关键字"
            placeholder="合约 / 成交编号"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
          />
          <button type="button" onClick={() => void load()} disabled={loading}>
            {loading ? '加载中…' : '刷新'}
          </button>
        </div>

      {error ? (
        <div className="notice" role="alert">
          <span>{error}</span>
        </div>
      ) : null}
      {notice ? <div className="notice"><span>{notice}</span></div> : null}

        <ProtoSection
          title="成交台账"
          meta={`共 ${total} 条`}
          lead="开仓与平仓成对出现。只有平仓才有已实现盈亏；开仓那几笔的浮动盈亏不在这里，混在一起看会高估收益。"
        >
          <div className="table-scroll">
      <table className="futures-book-table">
        <thead>
          <tr>
            <th>成交编号</th>
            <th>合约</th>
            <th>方向</th>
            <th>开平</th>
            <th>手数</th>
            <th>价格</th>
            <th>手续费</th>
            <th>平仓盈亏</th>
            <th>状态</th>
            <th>成交时间</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && !loading ? (
            <tr>
              <td colSpan={10} className="futures-book-empty">
                暂无台账数据
              </td>
            </tr>
          ) : (
            items.map((row) => (
              <tr key={row.id} data-testid={`futures-book-row-${row.id}`}>
                <td>{row.tradeNo}</td>
                <td>{row.contract}</td>
                <td>{directionLabel(row.direction)}</td>
                <td>{offsetLabel(row.offset)}</td>
                <td>{row.lots}</td>
                <td>{formatMoney(row.price)}</td>
                <td>{formatMoney(row.fee)}</td>
                <td>{formatMoney(row.realizedPnl)}</td>
                <td>{statusLabel(row.status)}</td>
                <td>{row.tradedAt}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
          </div>

      <nav className="futures-book-pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          {page} / {totalPages}（共 {total} 条）
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          下一页
        </button>
      </nav>
        </ProtoSection>

        <ProtoSection title="新增台账" bleed={false} meta="手工登记">
      <form className="futures-book-form" onSubmit={(e) => void onSubmit(e)}>
        <label>
          合约
          <input
            name="contract"
            value={form.contract}
            onChange={(e) => setForm({ ...form, contract: e.target.value })}
            placeholder="RB2410"
          />
        </label>
        <label>
          方向
          <select
            name="direction"
            value={form.direction}
            onChange={(e) => setForm({ ...form, direction: e.target.value as FuturesDirection })}
          >
            <option value="LONG">多</option>
            <option value="SHORT">空</option>
          </select>
        </label>
        <label>
          开平
          <select
            name="offset"
            value={form.offset}
            onChange={(e) => setForm({ ...form, offset: e.target.value as FuturesOffset })}
          >
            <option value="OPEN">开仓</option>
            <option value="CLOSE">平仓</option>
          </select>
        </label>
        <label>
          手数
          <input
            name="lots"
            inputMode="numeric"
            value={form.lots}
            onChange={(e) => setForm({ ...form, lots: e.target.value })}
          />
        </label>
        <label>
          价格
          <input
            name="price"
            inputMode="decimal"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
          />
        </label>
        <label>
          手续费
          <input
            name="fee"
            inputMode="decimal"
            value={form.fee}
            onChange={(e) => setForm({ ...form, fee: e.target.value })}
          />
        </label>
        <button type="submit" disabled={submitting}>
          {submitting ? '提交中…' : '提交'}
        </button>
        {formErrors.length > 0 ? (
          <ul className="futures-book-form-errors" role="alert">
            {formErrors.map((msg) => (
              <li key={msg}>{msg}</li>
            ))}
          </ul>
        ) : null}
      </form>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>平仓盈亏是已实现，不是浮盈。</strong> 开仓那几笔不动盈亏，只有平仓才结算。把浮盈当已实现，会让报表上的利润虚增。
          </p>
          <p>
            <strong>手续费必须记进去。</strong> 套保的真实成本含手续费；漏记会让套保效果看起来比实际好，决策就会偏。
          </p>
        </ProtoSection>
      </ProtoPage>
    </section>
  );
}

export default FuturesBookPage;
