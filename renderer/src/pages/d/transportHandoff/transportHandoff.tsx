import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-transportHandoff
 * 页面：查看配车与运输交接（模块 TNET，域 page）
 * 接真 API（不 mock），通过注入的 http 客户端调用运输交接查询接口。
 */

export interface TransportHandoffItem {
  handoffId: string;
  consignmentNo: string;
  vehiclePlate: string;
  driverName: string;
  driverPhone: string;
  routeName: string;
  departAt: string;
  status: 'PENDING' | 'IN_TRANSIT' | 'DELIVERED' | 'CANCELLED';
  cargoSummary: string;
}

export interface TransportHandoffQuery {
  keyword?: string;
  status?: TransportHandoffItem['status'] | 'ALL';
  page?: number;
  pageSize?: number;
}

export interface TransportHandoffPage {
  items: TransportHandoffItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface TypedHttpClient {
  get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T>;
}

export const TRANSPORT_HANDOFF_ENDPOINT = '/api/tnet/transport/handoff';

export const STATUS_LABEL: Record<TransportHandoffItem['status'], string> = {
  PENDING: '待交接',
  IN_TRANSIT: '运输中',
  DELIVERED: '已交付',
  CANCELLED: '已取消',
};

export class TransportHandoffError extends Error {
  constructor(public readonly code: string, message: string) {
    super(message);
    this.name = 'TransportHandoffError';
  }
}

/** 入参校验：非法参数抛带错误码的异常 */
export function validateQuery(query: TransportHandoffQuery): Required<Pick<TransportHandoffQuery, 'page' | 'pageSize'>> & TransportHandoffQuery {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    throw new TransportHandoffError('E_INVALID_PAGE', 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new TransportHandoffError('E_INVALID_PAGE_SIZE', 'pageSize 必须为 1..200 的整数');
  }
  if (query.status !== undefined && query.status !== 'ALL' && !(query.status in STATUS_LABEL)) {
    throw new TransportHandoffError('E_INVALID_STATUS', 'status 非法');
  }
  if (query.keyword !== undefined && query.keyword.length > 64) {
    throw new TransportHandoffError('E_INVALID_KEYWORD', 'keyword 长度不能超过 64');
  }
  return { ...query, page, pageSize };
}

/** 数据访问层：调用真 API */
export async function fetchTransportHandoffs(
  http: TypedHttpClient,
  query: TransportHandoffQuery,
): Promise<TransportHandoffPage> {
  const q = validateQuery(query);
  const raw = await http.get<TransportHandoffPage>(TRANSPORT_HANDOFF_ENDPOINT, {
    keyword: q.keyword,
    status: q.status === 'ALL' ? undefined : q.status,
    page: q.page,
    pageSize: q.pageSize,
  });
  if (!raw || !Array.isArray(raw.items)) {
    throw new TransportHandoffError('E_BAD_RESPONSE', '运输交接接口返回格式非法');
  }
  return raw;
}

export interface TransportHandoffPageProps {
  http: TypedHttpClient;
}

export function TransportHandoffPage({ http }: TransportHandoffPageProps): JSX.Element {
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<TransportHandoffItem['status'] | 'ALL'>('ALL');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<TransportHandoffPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchTransportHandoffs(http, { keyword: keyword || undefined, status, page, pageSize: 20 });
      setData(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [http, keyword, status, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => {
    if (!data) return 1;
    return Math.max(1, Math.ceil(data.total / data.pageSize));
  }, [data]);

  return (
    <div className="tnet-transport-handoff-page" data-testid="transport-handoff-page">
      <header className="page-header">
        <h1>配车与运输交接</h1>
        <p className="subtitle">查看运输交接单、配车信息与运输状态</p>
        <p className="subtitle" style={{ fontSize: 12, opacity: 0.72, lineHeight: 1.7 }}>
          一行 = 一趟车（车牌 + 发货日），同一车次送多单会合并显示张数。
          <br />
          <strong>司机一列显示「来源缺失」不是漏填</strong>：老库发货单没有司机姓名/电话字段
          （<code>jsrdm</code> 是接收人代码）。另外老库没有托运单号与回单状态 ——
          「运单号」填的是该车次<strong>首张发货单号</strong>，状态按发货日期派生
          （早于今天=已交付、当天=运输中、未来=待交接）。
        </p>
      </header>

      <section className="filters" data-testid="transport-handoff-filters">
        <input
          aria-label="关键字"
          placeholder="交接单号 / 运单号 / 车牌"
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
            setStatus(e.target.value as TransportHandoffItem['status'] | 'ALL');
            setPage(1);
          }}
        >
          <option value="ALL">全部状态</option>
          {Object.entries(STATUS_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </section>

      {error ? (
        <div className="error" role="alert" data-testid="transport-handoff-error">
          {error}
        </div>
      ) : null}

      <table className="handoff-table" data-testid="transport-handoff-table">
        <thead>
          <tr>
            <th>交接单号</th>
            <th>运单号</th>
            <th>车牌</th>
            <th>司机</th>
            <th>线路</th>
            <th>发车时间</th>
            <th>货物</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          {data && data.items.length > 0 ? (
            data.items.map((item) => (
              <tr key={item.handoffId} data-testid={`handoff-row-${item.handoffId}`}>
                <td>{item.handoffId}</td>
                <td>{item.consignmentNo}</td>
                <td>{item.vehiclePlate}</td>
                <td>
                  {/* 两者都空时不能渲染成「（）」——老库没有司机字段，要明说而不是留个空括号 */}
                  {item.driverName || item.driverPhone
                    ? `${item.driverName}${item.driverPhone ? `（${item.driverPhone}）` : ''}`
                    : '来源缺失'}
                </td>
                <td>{item.routeName}</td>
                <td>{item.departAt}</td>
                <td>{item.cargoSummary}</td>
                <td>{STATUS_LABEL[item.status]}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={8} className="empty">
                {loading ? '加载中…' : '暂无运输交接数据'}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <footer className="pager" data-testid="transport-handoff-pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {data?.total ?? 0} 条
        </span>
        <button type="button" disabled={page >= totalPages || loading} onClick={() => setPage((p) => p + 1)}>
          下一页
        </button>
      </footer>
    </div>
  );
}

export default TransportHandoffPage;
