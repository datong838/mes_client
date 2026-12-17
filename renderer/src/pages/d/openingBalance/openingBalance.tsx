import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * 客户期初应付（往来期初 wlkqcye）
 *
 * 数据口径（2026-12-03 按服务端定版，之前这页读的是服务端不存在的字段）：
 *   GET  /api/tnet/opening-balance?khdm=&page=&pageSize=
 *        → items[i] = { id, customerCode, materialType, bookBalance 账面余额,
 *                       unsettledBalance 未结余额, exchangeRate 汇率, remark,
 *                       adjustedBalance 调整后余额|null, adjustReason|null }
 *   POST /api/tnet/opening-balance
 *        → { customerCode, materialType, newBalance, reason } 把期初调到一个新余额，
 *          调整写新 kind（arOpeningBalance），不改老库 wlkqcye。
 *
 * 老库这张表只有 客户编号 + 物料类型 + 账面余额 + 未结余额 + 汇率 + 备注，
 * 没有「客户名称」「币种」「期初日期」，所以页面不再显示这三列，也不允许按它们提交。
 */

export interface OpeningBalanceRow {
  id: string;
  customerCode: string;
  materialType: string;
  bookBalance: number;
  unsettledBalance: number;
  exchangeRate: number;
  remark: string;
  adjustedBalance: number | null;
  adjustReason: string | null;
}

export interface OpeningBalanceQuery {
  customerCode?: string;
  page: number;
  pageSize: number;
}

export interface OpeningBalanceListResult {
  items: OpeningBalanceRow[];
  total: number;
  page: number;
  pageSize: number;
  totalBookBalance?: number;
  note?: string;
}

/** 期初调整入参（与 POST /opening-balance 一致）。 */
export interface AdjustOpeningBalanceInput {
  customerCode: string;
  materialType: string;
  newBalance: number;
  reason: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export interface TypedHttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

/**
 * 走 finance 前缀这一条（唯一同时具备 GET 列表与 POST 调整的路径）。
 * 别名 /api/tnet/opening-balance 只读、字段名也不同（openingBalance），
 * 两边口径不一致时以能写的那条为准，避免「列表能看、调整 405」。
 */
export const OPENING_BALANCE_API = '/api/tnet/finance/opening-balance';

export const ErrorCodes = {
  INVALID_CUSTOMER_CODE: 'E_INVALID_CUSTOMER_CODE',
  INVALID_MATERIAL_TYPE: 'E_INVALID_MATERIAL_TYPE',
  INVALID_AMOUNT: 'E_INVALID_AMOUNT',
  INVALID_REASON: 'E_INVALID_REASON',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  NETWORK: 'E_NETWORK',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

export class OpeningBalanceError extends Error {
  public readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'OpeningBalanceError';
    this.code = code;
  }
}

const MATERIAL_TYPE_RE = /^[A-Za-z0-9]{1,8}$/;

/** 输入校验：返回规范化后的调整入参，非法则抛 OpeningBalanceError。 */
export function validateAdjustInput(raw: unknown): AdjustOpeningBalanceInput {
  if (typeof raw !== 'object' || raw === null) {
    throw new OpeningBalanceError(ErrorCodes.INVALID_CUSTOMER_CODE, '请求体必须为对象');
  }
  const input = raw as Record<string, unknown>;

  const customerCode = typeof input.customerCode === 'string' ? input.customerCode.trim() : '';
  if (customerCode.length === 0) {
    throw new OpeningBalanceError(ErrorCodes.INVALID_CUSTOMER_CODE, '客户编号不能为空');
  }

  const materialTypeRaw = typeof input.materialType === 'string' ? input.materialType.trim() : '';
  const materialType = materialTypeRaw === '' ? '01' : materialTypeRaw;
  if (!MATERIAL_TYPE_RE.test(materialType)) {
    throw new OpeningBalanceError(ErrorCodes.INVALID_MATERIAL_TYPE, '物料类型必须为 1-8 位字母或数字');
  }

  const newBalance = typeof input.newBalance === 'number' ? input.newBalance : Number.NaN;
  if (!Number.isFinite(newBalance)) {
    throw new OpeningBalanceError(ErrorCodes.INVALID_AMOUNT, '调整后余额必须为有效数字');
  }

  const reason = typeof input.reason === 'string' ? input.reason.trim() : '';
  if (reason.length === 0) {
    throw new OpeningBalanceError(ErrorCodes.INVALID_REASON, '调整原因不能为空');
  }

  return { customerCode, materialType, newBalance, reason };
}

/** 幂等键：同一客户 + 物料类型 + 目标余额视为同一次调整。 */
export function buildIdempotencyKey(input: AdjustOpeningBalanceInput): string {
  return `${input.customerCode}|${input.materialType}|${input.newBalance}`;
}

/** 提交去重器：防止重复提交（幂等）。 */
export class SubmitGuard {
  private readonly inflight = new Set<string>();
  private readonly done = new Set<string>();

  public begin(key: string): void {
    if (this.inflight.has(key) || this.done.has(key)) {
      throw new OpeningBalanceError(ErrorCodes.DUPLICATE_SUBMIT, '该期初调整已提交，请勿重复提交');
    }
    this.inflight.add(key);
  }

  public succeed(key: string): void {
    this.inflight.delete(key);
    this.done.add(key);
  }

  public fail(key: string): void {
    this.inflight.delete(key);
  }

  public has(key: string): boolean {
    return this.inflight.has(key) || this.done.has(key);
  }
}

/** 服务层：列表查询。 */
export async function fetchOpeningBalances(
  client: TypedHttpClient,
  query: OpeningBalanceQuery,
): Promise<OpeningBalanceListResult> {
  if (!Number.isInteger(query.page) || query.page < 1) {
    throw new OpeningBalanceError(ErrorCodes.INVALID_AMOUNT, 'page 必须为正整数');
  }
  if (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200) {
    throw new OpeningBalanceError(ErrorCodes.INVALID_AMOUNT, 'pageSize 必须在 1..200 之间');
  }
  try {
    return await client.get<OpeningBalanceListResult>(OPENING_BALANCE_API, {
      khdm: query.customerCode,
      page: query.page,
      pageSize: query.pageSize,
    });
  } catch (err) {
    throw toOpeningBalanceError(err);
  }
}

/** 服务层：提交期初调整（含校验 + 幂等）。 */
export async function adjustOpeningBalance(
  client: TypedHttpClient,
  raw: unknown,
  guard: SubmitGuard,
): Promise<OpeningBalanceRow> {
  const input = validateAdjustInput(raw);
  const key = buildIdempotencyKey(input);
  guard.begin(key);
  try {
    const row = await client.post<OpeningBalanceRow>(OPENING_BALANCE_API, input);
    guard.succeed(key);
    return row;
  } catch (err) {
    guard.fail(key);
    throw toOpeningBalanceError(err);
  }
}

function toOpeningBalanceError(err: unknown): OpeningBalanceError {
  if (err instanceof OpeningBalanceError) {
    return err;
  }
  if (typeof err === 'object' && err !== null) {
    const shape = err as Partial<ApiErrorShape>;
    if (typeof shape.code === 'string' && typeof shape.message === 'string') {
      return new OpeningBalanceError(shape.code as ErrorCode, shape.message);
    }
  }
  const message = err instanceof Error ? err.message : '网络请求失败';
  return new OpeningBalanceError(ErrorCodes.NETWORK, message);
}

export interface OpeningBalancePageProps {
  client: TypedHttpClient;
}

const PAGE_SIZE = 20;

function money(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(Number(v))) return '—';
  return Number(v).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** 页面组件：客户期初应付（含期初调整）。 */
export function OpeningBalancePage({ client }: OpeningBalancePageProps): React.ReactElement {
  const [rows, setRows] = useState<OpeningBalanceRow[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [customerFilter, setCustomerFilter] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [form, setForm] = useState<AdjustOpeningBalanceInput>({
    customerCode: '',
    materialType: '01',
    newBalance: 0,
    reason: '',
  });
  const guard = useMemo(() => new SubmitGuard(), []);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchOpeningBalances(client, {
        customerCode: customerFilter.trim() === '' ? undefined : customerFilter.trim(),
        page,
        pageSize: PAGE_SIZE,
      });
      setRows(result.items ?? []);
      setTotal(result.total ?? 0);
    } catch (err) {
      const e = toOpeningBalanceError(err);
      setError(`${e.code}: ${e.message}`);
    } finally {
      setLoading(false);
    }
  }, [client, customerFilter, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      setError('');
      try {
        await adjustOpeningBalance(client, form, guard);
        setForm((prev) => ({ ...prev, customerCode: '', newBalance: 0, reason: '' }));
        await load();
      } catch (err) {
        const e = toOpeningBalanceError(err);
        setError(`${e.code}: ${e.message}`);
      }
    },
    [client, form, guard, load],
  );

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="tnet-opening-balance" data-testid="opening-balance-page">
      <ProtoPage
        eyebrow="FIN-08 / 客户期初应付"
        title="客户期初应付"
        hint={
          <>
            往来期初（现有数据 wlkqcye）：客户编号 + 物料类型一行的账面余额与未结余额。<strong>调整写新台账，不改现有数据原值。</strong>
          </>
        }
        tabs={[
          { label: '应付款导入', path: '/page/payable-import' },
          { label: '发票与结算单核对', path: '/page/invoice-match' },
          { label: '客户期初余额（本步骤）', path: '/page/opening-balance', current: true },
          { label: '资金收付任务', path: '/finance/task-route' },
        ]}
        steps={[
          { title: '采购到货', owner: '收货岗' },
          { title: '发票核对', owner: '财务' },
          { title: '应付款登记', owner: '财务', state: 'current' },
          { title: '付款', owner: '出纳' },
          { title: '核销', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '期初记录', value: `${total} 条` },
              {
                label: '本页已调整',
                value: `${rows.filter((r) => r.adjustedBalance !== null).length} 条`,
                tone: 'amber',
              },
              { label: '本页显示', value: `${rows.length} 行` },
            ]}
          />
        }
      >
        <div className="toolbar">
        <label>
          客户编号
          <input
            type="text"
            value={customerFilter}
            data-testid="opening-balance-filter"
            onChange={(e) => {
              setCustomerFilter(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '查询'}
        </button>
        <span data-testid="opening-balance-total">
          共 {total} 条
        </span>
        </div>

      {error !== '' && (
        <div className="notice" role="alert" data-testid="opening-balance-error">
          <span>{error}</span>
        </div>
      )}

        <ProtoSection
          title="期初余额清单"
          meta={`共 ${total} 条`}
          lead="账面余额是开账时的原值，调整后余额是新台账上的值。两个都留着——只改一个，就查不出「当初是多少、谁改的」。"
        >
          <div className="table-scroll">
      <table className="tnet-opening-balance__table">
        <thead>
          <tr>
            <th>客户编号</th>
            <th>物料类型</th>
            <th className="number">账面余额</th>
            <th className="number">未结余额</th>
            <th className="number">汇率</th>
            <th className="number">调整后余额（调整后才有）</th>
            <th>备注</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={7} data-testid="opening-balance-empty">
                暂无数据
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.id} data-testid={`opening-balance-row-${row.id}`}>
                <td>{row.customerCode}</td>
                <td>{row.materialType}</td>
                <td className="number">{money(row.bookBalance)}</td>
                <td className="number">{money(row.unsettledBalance)}</td>
                <td className="number">{Number(row.exchangeRate ?? 1).toFixed(4)}</td>
                <td className="number">{row.adjustedBalance === null ? '—' : money(row.adjustedBalance)}</td>
                <td>{row.adjustReason ?? row.remark ?? ''}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
          </div>

      <nav className="tnet-opening-balance__pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          {page} / {totalPages}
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

        <ProtoSection title="调整期初余额" bleed={false} meta="写新台账">
      <form className="tnet-opening-balance__form" onSubmit={(e) => void onSubmit(e)}>
        <label>
          客户编号
          <input
            type="text"
            value={form.customerCode}
            data-testid="opening-balance-form-customer-code"
            onChange={(e) => setForm((prev) => ({ ...prev, customerCode: e.target.value }))}
          />
        </label>
        <label>
          物料类型
          <input
            type="text"
            value={form.materialType}
            data-testid="opening-balance-form-material-type"
            onChange={(e) => setForm((prev) => ({ ...prev, materialType: e.target.value }))}
          />
        </label>
        <label>
          调整后余额
          <input
            type="number"
            step="0.01"
            value={form.newBalance}
            data-testid="opening-balance-form-amount"
            onChange={(e) => setForm((prev) => ({ ...prev, newBalance: Number(e.target.value) }))}
          />
        </label>
        <label>
          调整原因
          <input
            type="text"
            value={form.reason}
            data-testid="opening-balance-form-reason"
            onChange={(e) => setForm((prev) => ({ ...prev, reason: e.target.value }))}
          />
        </label>
        <button type="submit" data-testid="opening-balance-form-submit">
          提交调整
        </button>
      </form>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>调整不覆盖原值。</strong> 现有数据账面余额保持不动，调整写新台账并留原因。要追「这户为什么和对账单差 3 万」，靠的就是这两列并存。
          </p>
          <p>
            <strong>未结余额才是当前欠款。</strong> 账面余额是开账数，未结余额扣掉已结部分。看客户还欠多少，看未结列，不要看账面列。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default OpeningBalancePage;
