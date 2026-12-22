import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * D.page.subcontractReturn —— 委外加工回收页面（模块 TNET / 域 page）
 *
 * 页面职责：
 *  - 展示委外加工发料单（dispatch）对应的回收记录列表；
 *  - 支持按发料单号 / 状态过滤；
 *  - 支持新增回收单（回收数量、回收日期、备注），走真实 HTTP API；
 *  - 具备输入校验与错误码展示，提交具备幂等键（防重复提交）。
 */

export type SubcontractReturnStatus = 'DRAFT' | 'CONFIRMED' | 'CANCELLED';

export interface SubcontractReturnRecord {
  id: string;
  dispatchNo: string;
  returnNo: string;
  returnQty: number;
  returnDate: string;
  status: SubcontractReturnStatus;
  remark: string;
}

export interface SubcontractReturnListQuery {
  dispatchNo?: string;
  status?: SubcontractReturnStatus | '';
  page: number;
  pageSize: number;
}

export interface SubcontractReturnListResult {
  items: SubcontractReturnRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CreateSubcontractReturnInput {
  dispatchNo: string;
  returnQty: number;
  returnDate: string;
  remark: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class SubcontractReturnApiError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'SubcontractReturnApiError';
    this.code = code;
  }
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现）。 */
export interface HttpClientLike {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body: unknown, headers?: Record<string, string>): Promise<T>;
}

const API_BASE = '/api/tnet/subcontract/return';

export const ERROR_CODES = {
  INVALID_DISPATCH_NO: 'E_INVALID_DISPATCH_NO',
  INVALID_QTY: 'E_INVALID_QTY',
  INVALID_DATE: 'E_INVALID_DATE',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  NETWORK: 'E_NETWORK',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

/** 入参校验：发料单号 */
export function validateDispatchNo(value: string): string | null {
  const v = value.trim();
  if (v.length === 0) return ERROR_CODES.INVALID_DISPATCH_NO;
  if (!/^[A-Za-z0-9_-]{3,32}$/.test(v)) return ERROR_CODES.INVALID_DISPATCH_NO;
  return null;
}

/** 入参校验：回收数量 */
export function validateReturnQty(value: number): string | null {
  if (!Number.isFinite(value)) return ERROR_CODES.INVALID_QTY;
  if (value <= 0) return ERROR_CODES.INVALID_QTY;
  if (value > 1_000_000) return ERROR_CODES.INVALID_QTY;
  return null;
}

/** 入参校验：回收日期（YYYY-MM-DD） */
export function validateReturnDate(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return ERROR_CODES.INVALID_DATE;
  const d = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return ERROR_CODES.INVALID_DATE;
  return null;
}

export function validateCreateInput(input: CreateSubcontractReturnInput): ErrorCode | null {
  return (
    validateDispatchNo(input.dispatchNo) ??
    validateReturnQty(input.returnQty) ??
    validateReturnDate(input.returnDate)
  ) as ErrorCode | null;
}

/** 幂等键生成：同一表单内容在短时间内重复提交会得到相同 key。 */
export function buildIdempotencyKey(input: CreateSubcontractReturnInput): string {
  const raw = `${input.dispatchNo.trim()}|${input.returnQty}|${input.returnDate}|${input.remark.trim()}`;
  let hash = 5381;
  for (let i = 0; i < raw.length; i += 1) {
    hash = ((hash << 5) + hash + raw.charCodeAt(i)) >>> 0;
  }
  return `subcontract-return-${hash.toString(16)}`;
}

/** 数据访问层：列表查询。 */
export async function fetchReturnList(
  http: HttpClientLike,
  query: SubcontractReturnListQuery,
): Promise<SubcontractReturnListResult> {
  try {
    const result = await http.get<SubcontractReturnListResult>(`${API_BASE}/list`, {
      dispatchNo: query.dispatchNo?.trim() || undefined,
      status: query.status || undefined,
      page: query.page,
      pageSize: query.pageSize,
    });
    return result;
  } catch (err) {
    throw toApiError(err);
  }
}

/** 数据访问层：创建回收单（带幂等键）。 */
export async function createReturn(
  http: HttpClientLike,
  input: CreateSubcontractReturnInput,
): Promise<SubcontractReturnRecord> {
  const invalid = validateCreateInput(input);
  if (invalid) {
    throw new SubcontractReturnApiError(invalid, '入参校验失败');
  }
  try {
    return await http.post<SubcontractReturnRecord>(`${API_BASE}/create`, input, {
      'Idempotency-Key': buildIdempotencyKey(input),
    });
  } catch (err) {
    throw toApiError(err);
  }
}

function toApiError(err: unknown): SubcontractReturnApiError {
  if (err instanceof SubcontractReturnApiError) return err;
  if (typeof err === 'object' && err !== null) {
    const maybe = err as Partial<ApiErrorShape>;
    if (typeof maybe.code === 'string' && typeof maybe.message === 'string') {
      return new SubcontractReturnApiError(maybe.code, maybe.message);
    }
  }
  return new SubcontractReturnApiError(ERROR_CODES.NETWORK, '网络请求失败');
}

export interface SubcontractReturnPageProps {
  /** 合并页内渲染：撤掉旧跨页页签与自写委外链，段导航由合并页统一给出 */
  embedded?: boolean;
  http: HttpClientLike;
}

export function SubcontractReturnPage({ http, embedded }: SubcontractReturnPageProps): JSX.Element {
  const [dispatchNo, setDispatchNo] = useState('');
  const [status, setStatus] = useState<SubcontractReturnStatus | ''>('');
  const [items, setItems] = useState<SubcontractReturnRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');

  const [form, setForm] = useState<CreateSubcontractReturnInput>({
    dispatchNo: '',
    returnQty: 0,
    returnDate: new Date().toISOString().slice(0, 10),
    remark: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string>('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchReturnList(http, { dispatchNo, status, page: 1, pageSize: 20 });
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      const e = toApiError(err);
      setError(`${e.code}: ${e.message}`);
    } finally {
      setLoading(false);
    }
  }, [http, dispatchNo, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const onSubmit = useCallback(async () => {
    setFormError('');
    const invalid = validateCreateInput(form);
    if (invalid) {
      setFormError(invalid);
      return;
    }
    setSubmitting(true);
    try {
      await createReturn(http, form);
      setForm((prev) => ({ ...prev, returnQty: 0, remark: '' }));
      await load();
    } catch (err) {
      const e = toApiError(err);
      setFormError(`${e.code}: ${e.message}`);
    } finally {
      setSubmitting(false);
    }
  }, [http, form, load]);

  const statusOptions = useMemo<Array<{ value: SubcontractReturnStatus | ''; label: string }>>(
    () => [
      { value: '', label: '全部' },
      { value: 'DRAFT', label: '草稿' },
      { value: 'CONFIRMED', label: '已确认' },
      { value: 'CANCELLED', label: '已取消' },
    ],
    [],
  );

  return (
    <div className="page-subcontract-return" data-testid="page-subcontract-return">
      <ProtoPage
        eyebrow="委外加工回收"
        title="委外加工回收"
        hint={
          <>
            委外很少一次回完，<strong>每批单独记</strong>（哪天、多少、谁收、质量如何）。
            每批的加工费和损耗分开算——三批合成一批记，结算时就算不清哪批超耗。
          </>
        }
        tabs={embedded ? undefined : [
          { label: '委外加工跟进', path: '/page/subcontract-journey' },
          { label: '委外加工回收（本步骤）', path: '/page/subcontract-return', current: true },
          { label: '回收重量差异', path: '/page/subcontract-difference' },
          { label: '辅料与在外保管', path: '/page/subcontract-materials' },
        ]}
        steps={embedded ? undefined : [
          { title: '委外派发', owner: '计划' },
          { title: '在外加工', owner: '供应商' },
          { title: '分次回收', owner: '收货岗', state: 'current' },
          { title: '差异核对', owner: '委外岗' },
          { title: '结算加工费', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '回收单', value: `${total} 条` },
              {
                label: '本页已确认',
                value: `${items.filter((i) => i.status === 'CONFIRMED').length} 条`,
                tone: 'green',
              },
              { label: '本页显示', value: `${items.length} 行` },
            ]}
          />
        }
      >
        <div className="toolbar">
          <label>
            发料单号
            <input
              data-testid="filter-dispatch-no"
              value={dispatchNo}
              onChange={(e) => setDispatchNo(e.target.value)}
              placeholder="如 DISP-0001"
            />
          </label>
          <label>
            状态
            <select
              data-testid="filter-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as SubcontractReturnStatus | '')}
            >
              {statusOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
          <button type="button" data-testid="btn-query" onClick={() => void load()} disabled={loading}>
            {loading ? '查询中…' : '查询'}
          </button>
        </div>

      {error ? (
        <div className="notice" role="alert" data-testid="list-error">
          <span>{error}</span>
        </div>
      ) : null}

        <ProtoSection
          title="回收记录"
          meta={`共 ${total} 条`}
          lead="一条回收记录对应一批实物。同一发料单可能有多条——这正是「分次回收」：每批单独记，结算时才能分清哪批超耗。"
        >
          <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <th>回收单号</th>
            <th>发料单号</th>
            <th>回收数量</th>
            <th>回收日期（现有数据没有）</th>
            <th>状态</th>
            <th>备注</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={6} data-testid="empty-row">
                暂无数据
              </td>
            </tr>
          ) : (
            items.map((row) => (
              <tr key={row.id} data-testid={`row-${row.id}`}>
                <td>{row.returnNo}</td>
                <td>{row.dispatchNo}</td>
                <td>{row.returnQty}</td>
                <td>{row.returnDate || '—'}</td>
                <td>{row.status ? statusLabel(row.status) : '来源缺失'}</td>
                <td>{row.remark}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
          </div>
        </ProtoSection>

        <ProtoSection title="新增回收单" bleed={false} meta="登记本批回收">
          <label>
            发料单号
            <input
              data-testid="form-dispatch-no"
              value={form.dispatchNo}
              onChange={(e) => setForm((p) => ({ ...p, dispatchNo: e.target.value }))}
            />
          </label>
          <label>
            回收数量
            <input
              data-testid="form-return-qty"
              type="number"
              value={form.returnQty}
              onChange={(e) => setForm((p) => ({ ...p, returnQty: Number(e.target.value) }))}
            />
          </label>
          <label>
            回收日期
            <input
              data-testid="form-return-date"
              type="date"
              value={form.returnDate}
              onChange={(e) => setForm((p) => ({ ...p, returnDate: e.target.value }))}
            />
          </label>
          <label>
            备注
            <input
              data-testid="form-remark"
              value={form.remark}
              onChange={(e) => setForm((p) => ({ ...p, remark: e.target.value }))}
            />
          </label>
          <button type="button" data-testid="btn-submit" onClick={() => void onSubmit()} disabled={submitting}>
            {submitting ? '提交中…' : '提交'}
          </button>
          {formError ? (
            <div className="notice" data-testid="form-error">
              <span>{formError}</span>
            </div>
          ) : null}
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>回收数量按实际称重或点数记。</strong> 不按发料单的应回量倒填——倒填等于把损耗藏起来，差异页就再也查不出来。
          </p>
          <p>
            <strong>日期是这批实物的到场日。</strong> 加工费、损耗、索赔的时效都按这个日期算；补记要写真实日期，不能写成录入当天。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default SubcontractReturnPage;
