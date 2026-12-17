import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

export interface DeliveryReturnRecord {
  id: string;
  shipmentNo: string;
  customerName: string;
  returnReason: string;
  quantity: number;
  status: 'PENDING' | 'PROCESSING' | 'CLOSED';
  createdAt: string;
  followUpNote: string;
}

export interface DeliveryReturnPageQuery {
  keyword?: string;
  status?: DeliveryReturnRecord['status'] | 'ALL';
  page: number;
  pageSize: number;
}

export interface DeliveryReturnPageResult {
  items: DeliveryReturnRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface DeliveryReturnApiClient {
  get<T>(url: string, params?: Record<string, unknown>): Promise<T>;
  post<T>(url: string, body?: unknown): Promise<T>;
}

export const DELIVERY_RETURN_API = {
  page: '/api/tnet/page/deliveryReturn/page',
  followUp: '/api/tnet/page/deliveryReturn/followUp',
} as const;

export type DeliveryReturnErrorCode =
  | 'INVALID_QUERY'
  | 'INVALID_FOLLOW_UP'
  | 'DUPLICATE_SUBMIT'
  | 'NETWORK_ERROR';

export class DeliveryReturnError extends Error {
  public readonly code: DeliveryReturnErrorCode;
  constructor(code: DeliveryReturnErrorCode, message: string) {
    super(message);
    this.name = 'DeliveryReturnError';
    this.code = code;
  }
}

const STATUS_LABEL: Record<DeliveryReturnRecord['status'], string> = {
  PENDING: '待跟进',
  PROCESSING: '跟进中',
  CLOSED: '已关闭',
};

const STATUS_OPTIONS: Array<{ value: DeliveryReturnPageQuery['status']; label: string }> = [
  { value: 'ALL', label: '全部' },
  { value: 'PENDING', label: '待跟进' },
  { value: 'PROCESSING', label: '跟进中' },
  { value: 'CLOSED', label: '已关闭' },
];

export function validatePageQuery(input: Partial<DeliveryReturnPageQuery>): DeliveryReturnPageQuery {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    throw new DeliveryReturnError('INVALID_QUERY', 'page 必须为大于 0 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new DeliveryReturnError('INVALID_QUERY', 'pageSize 必须在 1-200 之间');
  }
  const status = input.status ?? 'ALL';
  if (!STATUS_OPTIONS.some((o) => o.value === status)) {
    throw new DeliveryReturnError('INVALID_QUERY', 'status 取值非法');
  }
  const keyword = (input.keyword ?? '').trim();
  if (keyword.length > 100) {
    throw new DeliveryReturnError('INVALID_QUERY', 'keyword 长度不能超过 100');
  }
  return { keyword, status, page, pageSize };
}

export function validateFollowUp(input: { id: string; note: string }): { id: string; note: string } {
  const id = (input.id ?? '').trim();
  const note = (input.note ?? '').trim();
  if (!id) {
    throw new DeliveryReturnError('INVALID_FOLLOW_UP', '退回单 id 不能为空');
  }
  if (note.length < 2 || note.length > 500) {
    throw new DeliveryReturnError('INVALID_FOLLOW_UP', '跟进备注长度需在 2-500 之间');
  }
  return { id, note };
}

export async function fetchDeliveryReturnPage(
  client: DeliveryReturnApiClient,
  query: Partial<DeliveryReturnPageQuery>,
): Promise<DeliveryReturnPageResult> {
  const valid = validatePageQuery(query);
  try {
    const result = await client.get<DeliveryReturnPageResult>(DELIVERY_RETURN_API.page, {
      keyword: valid.keyword,
      status: valid.status === 'ALL' ? undefined : valid.status,
      page: valid.page,
      pageSize: valid.pageSize,
    });
    return {
      items: Array.isArray(result.items) ? result.items : [],
      total: typeof result.total === 'number' ? result.total : 0,
      page: valid.page,
      pageSize: valid.pageSize,
    };
  } catch (err) {
    if (err instanceof DeliveryReturnError) throw err;
    throw new DeliveryReturnError('NETWORK_ERROR', `加载客户退回列表失败: ${(err as Error).message}`);
  }
}

export async function submitFollowUp(
  client: DeliveryReturnApiClient,
  input: { id: string; note: string },
  submittedIds: Set<string>,
): Promise<{ id: string; note: string }> {
  const valid = validateFollowUp(input);
  if (submittedIds.has(valid.id)) {
    throw new DeliveryReturnError('DUPLICATE_SUBMIT', '该退回单已提交跟进，请勿重复提交');
  }
  submittedIds.add(valid.id);
  try {
    await client.post<{ ok: boolean }>(DELIVERY_RETURN_API.followUp, valid);
    return valid;
  } catch (err) {
    submittedIds.delete(valid.id);
    if (err instanceof DeliveryReturnError) throw err;
    throw new DeliveryReturnError('NETWORK_ERROR', `提交跟进失败: ${(err as Error).message}`);
  }
}

export interface DeliveryReturnPageProps {
  client: DeliveryReturnApiClient;
}

export function DeliveryReturnPage({ client }: DeliveryReturnPageProps): JSX.Element {
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<DeliveryReturnPageQuery['status']>('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [data, setData] = useState<DeliveryReturnPageResult>({ items: [], total: 0, page: 1, pageSize });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [submittedIds] = useState<Set<string>>(() => new Set<string>());

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchDeliveryReturnPage(client, { keyword, status, page, pageSize });
      setData(result);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [client, keyword, status, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(data.total / pageSize)), [data.total]);

  const onFollowUp = useCallback(
    async (id: string) => {
      setError(null);
      try {
        await submitFollowUp(client, { id, note }, submittedIds);
        setActiveId(null);
        setNote('');
        await load();
      } catch (err) {
        setError((err as Error).message);
      }
    },
    [client, note, submittedIds, load],
  );

  return (
    <div data-testid="delivery-return-page">
      <ProtoPage
        eyebrow="SO-09 / 客户退回跟进"
        title="客户退回跟进"
        hint={
          <>
            查看客户退回单并记录跟进处理结果。退回不是「货回来了就完事」——
            要记清为什么退、退多少、怎么处理，否则这批货的账和责都悬着。
          </>
        }
        tabs={[
          { label: '客户退回（本步骤）', path: '/page/delivery-return', current: true },
          { label: '发货台账', path: '/delivery/shipping' },
          { label: '交付风险', path: '/order/delivery-risk' },
          { label: '订单交付结果', path: '/order/outcome' },
        ]}
        stepLabel={{ title: '交付链', note: '发货 → 签收 → 退回 → 跟进处理 → 结算调整' }}
        steps={[
          { title: '发货出库', owner: '发运岗', state: 'done' },
          { title: '客户签收', owner: '客户 / 物流', state: 'done' },
          { title: '退回登记', owner: '客服 / 仓库', state: 'current' },
          { title: '跟进处理', owner: '质量 / 销售' },
          { title: '结算调整', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '退回单', value: `${data.total} 单` },
              {
                label: '待跟进',
                value: `${data.items.filter((r) => !r.followUpNote).length} 单`,
                tone: 'amber',
              },
            ]}
          />
        }
      >
      <ProtoSection
        title="退回单清单"
        meta={`共 ${data.total} 单`}
        lead="退回原因与跟进备注是这页的重点：原因说明「为什么退」，跟进备注说明「怎么处理」。没有跟进备注的退回单，等于问题还挂着。"
      >
      <section className="delivery-return-page__filters">
        <input
          aria-label="关键字"
          placeholder="按退回单号/客户搜索"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label="状态"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as DeliveryReturnPageQuery['status']);
            setPage(1);
          }}
        >
          {STATUS_OPTIONS.map((o) => (
            <option key={String(o.value)} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '查询'}
        </button>
      </section>

      {error ? (
        <div className="notice" role="alert">
          <span>{error}</span>
        </div>
      ) : null}

      <div className="table-scroll">
      <table className="delivery-return-page__table">
        <thead>
          <tr>
            <th>退回单号</th>
            <th>客户</th>
            <th>退回原因</th>
            <th>数量</th>
            <th>状态</th>
            <th>创建时间</th>
            <th>跟进备注</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {data.items.length === 0 && !loading ? (
            <tr>
              <td colSpan={8} className="delivery-return-page__empty">
                暂无客户退回记录
              </td>
            </tr>
          ) : (
            data.items.map((row) => (
              <tr key={row.id} data-testid={`row-${row.id}`}>
                <td>{row.shipmentNo}</td>
                <td>{row.customerName}</td>
                <td>{row.returnReason}</td>
                <td>{row.quantity}</td>
                <td>{STATUS_LABEL[row.status] ?? row.status}</td>
                <td>{row.createdAt}</td>
                <td>{row.followUpNote || '-'}</td>
                <td>
                  {activeId === row.id ? (
                    <div className="delivery-return-page__followup">
                      <input
                        aria-label={`跟进备注-${row.id}`}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="填写跟进备注"
                      />
                      <button type="button" onClick={() => void onFollowUp(row.id)}>
                        提交
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveId(null);
                          setNote('');
                        }}
                      >
                        取消
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveId(row.id);
                        setNote(row.followUpNote ?? '');
                      }}
                    >
                      跟进
                    </button>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>

      <footer className="delivery-return-page__pager">
        <span>共 {data.total} 条</span>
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
      </footer>
      </ProtoSection>

      <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
        <p>
          <strong>退回不等于负发货。</strong> 客户退回是一张独立单据，有自己的原因和处置；它不改原来那张发货单，而是新增一条事实。账上要能同时看到「发了多少」和「退回多少」。
        </p>
        <p>
          <strong>有原因、有跟进，才算处理过。</strong> 只登记退回原因不算完，还要写跟进处理结果——是补发、折让还是报废，决定这批货的成本落在谁头上。
        </p>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default DeliveryReturnPage;
