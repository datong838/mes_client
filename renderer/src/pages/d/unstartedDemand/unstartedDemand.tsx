import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * 未启动需求（未批物料需求明细）
 *
 * 业务位置：生产准备的前置环节——物料需求「已提出、未审批」（iState=01），
 * 还没进入采购/领用，属于「该备还没备」的清单，用来盯排产前的缺口。
 *
 * 数据口径（2026-12-03 与服务端对齐，同步改了服务端 endpoint）：
 *   老库 legacy.full.materialNeedDetails 里，未批 = iState=01，实测 25 行、11 个申请单号。
 *   服务端原来按申请单号聚合，把「哪个型材、多少棒、什么规格」全压掉了；现在返回明细行：
 *     id / demandNo 申请单号 / materialCode 物料编码 / spec 规格 / grade 牌号 /
 *     category 材料类别 / barCount 棒数 / needQty 需求量 / needDate 需求日期 /
 *     reason 用途 / boundOrderNo 绑定未完成单号 / status
 *   页面不再提供「客户 / 日期区间」筛选——该端点没有这两列，硬筛只会得到空表。
 */

export interface UnstartedDemandRow {
  id: string;
  demandNo: string;
  materialCode: string;
  spec: string;
  grade: string;
  category: string;
  barCount: number;
  needQty: number;
  needDate: string;
  reason: string;
  boundOrderNo: string;
  status: string;
}

export interface UnstartedDemandQuery {
  page: number;
  pageSize: number;
}

export interface UnstartedDemandResponse {
  rows: UnstartedDemandRow[];
  total: number;
  totalBarCount: number;
  totalNeedQty: number;
}

export interface HttpClientLike {
  get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T>;
}

export interface UnstartedDemandPageProps {
  httpClient: HttpClientLike;
  pageSize?: number;
}

export const UNSTARTED_DEMAND_API_PATH = '/api/tnet/page/unstartedDemand';

export class UnstartedDemandValidationError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'UnstartedDemandValidationError';
    this.code = code;
  }
}

interface RawRow {
  id?: string;
  demandNo?: string;
  materialCode?: string;
  spec?: string;
  grade?: string;
  category?: string;
  barCount?: number;
  needQty?: number;
  needDate?: string;
  reason?: string;
  boundOrderNo?: string;
  status?: string;
}

/** 取数：服务端返回 { items, total, note }，这里归一成页面的行模型 */
export async function fetchUnstartedDemand(
  httpClient: HttpClientLike,
  query: UnstartedDemandQuery,
): Promise<UnstartedDemandResponse> {
  if (!Number.isInteger(query.page) || query.page < 1) {
    throw new UnstartedDemandValidationError('INVALID_PAGE', 'page 必须为大于等于 1 的整数');
  }
  if (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200) {
    throw new UnstartedDemandValidationError('INVALID_PAGE_SIZE', 'pageSize 必须为 1-200 的整数');
  }
  const raw = await httpClient.get<{ items?: RawRow[]; total?: number } | RawRow[]>(
    UNSTARTED_DEMAND_API_PATH,
    { page: query.page, pageSize: query.pageSize },
  );
  const items = Array.isArray(raw) ? raw : raw?.items;
  if (!Array.isArray(items)) {
    throw new UnstartedDemandValidationError('E_RESPONSE_INVALID', '服务端返回数据结构非法');
  }
  const rows = items.map((r, i) => ({
    id: String(r.id ?? `${r.demandNo ?? ''}-${i}`),
    demandNo: String(r.demandNo ?? ''),
    materialCode: String(r.materialCode ?? ''),
    spec: String(r.spec ?? ''),
    grade: String(r.grade ?? ''),
    category: String(r.category ?? ''),
    barCount: Number(r.barCount ?? 0),
    needQty: Number(r.needQty ?? 0),
    needDate: String(r.needDate ?? ''),
    reason: String(r.reason ?? ''),
    boundOrderNo: String(r.boundOrderNo ?? ''),
    status: String(r.status ?? 'not_started'),
  }));
  const totalBarCount = Math.round(rows.reduce((s, r) => s + r.barCount, 0) * 100) / 100;
  const totalNeedQty = Math.round(rows.reduce((s, r) => s + r.needQty, 0) * 100) / 100;
  return {
    rows,
    total: Number((Array.isArray(raw) ? rows.length : raw?.total) ?? rows.length),
    totalBarCount,
    totalNeedQty,
  };
}

const STATUS_LABEL: Record<string, string> = {
  not_started: '未审批',
};

export function UnstartedDemandPage(props: UnstartedDemandPageProps): React.ReactElement {
  const { httpClient, pageSize: initialPageSize = 20 } = props;
  const [page, setPage] = useState(1);
  const [data, setData] = useState<UnstartedDemandResponse>({ rows: [], total: 0, totalBarCount: 0, totalNeedQty: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await fetchUnstartedDemand(httpClient, { page, pageSize: initialPageSize }));
    } catch (e) {
      const err = e as { code?: string; message?: string };
      setError(err.code ? `${err.code}: ${err.message ?? ''}` : err.message ?? '加载失败');
    } finally {
      setLoading(false);
    }
  }, [httpClient, page, initialPageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const summary = useMemo(
    () => ({
      lineCount: data.rows.length,
      total: data.total,
      totalBarCount: data.totalBarCount,
      totalNeedQty: data.totalNeedQty,
    }),
    [data],
  );

  const totalPages = Math.max(1, Math.ceil(data.total / initialPageSize));

  return (
    <div data-testid="page-unstarted-demand">

      <ProtoPage
        eyebrow="PROD-08 / 未启动需求"
        title="未启动需求"
        hint={
          <>
            已提出但未审批的物料需求（老库 iState=01），排产前最该盯的备料缺口。
            实测 25 行里只有 6 行是型材（有规格/牌号/棒数），其余为普通物料，只按需求量口径。
          </>
        }
        tabs={[
          { label: '未启动需求（本步骤）', path: '/page/unstarted-demand', current: true },
          { label: '备料缺口', path: '/production/shortage-review' },
          { label: '备产', path: '/production/task-preparation' },
          { label: '物料收发平衡', path: '/stock/flow-balance' },
        ]}
        stepLabel={{ title: '生产链', note: '需求提出 → 审批 → 备料 → 排产 → 开工' }}
        steps={[
          { title: '需求提出', owner: '车间', state: 'current' },
          { title: '审批', owner: '主管 / 仓库' },
          { title: '备料', owner: '仓库' },
          { title: '排产', owner: '计划' },
          { title: '开工', owner: '车间' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '本页行数', value: summary.lineCount },
              { label: '合计', value: `${summary.total} 行` },
              { label: '棒数合计', value: summary.totalBarCount, tone: 'blue' },
              { label: '需求量合计', value: summary.totalNeedQty },
            ]}
          />
        }
      >
      <ProtoSection
        title="未审批需求清单"
        meta={`共 ${summary.total} 行`}
        lead="未审批的需求还没进排产，是最该提前盯的备料缺口。非型材行没有规格与棒数，如实显示「—」，不按 0 或空算。"
      >
      <div className="toolbar">
        <button type="button" data-testid="btn-refresh" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </div>

      {error ? (
        <div className="notice" role="alert" data-testid="error">
          <span>{error}</span>
        </div>
      ) : null}

      <div className="table-scroll">
      <table className="grid" data-testid="grid">
        <thead>
          <tr>
            <th>申请单号</th>
            <th>物料编码</th>
            <th>规格</th>
            <th>牌号</th>
            <th className="number">棒数</th>
            <th className="number">需求量</th>
            <th>需求日期</th>
            <th>用途</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          {data.rows.length === 0 ? (
            <tr>
              <td colSpan={9} data-testid="empty">
                暂无未启动需求
              </td>
            </tr>
          ) : (
            data.rows.map((row) => (
              <tr key={row.id} data-testid="row">
                <td>{row.demandNo}</td>
                <td>{row.materialCode}</td>
                <td>{row.spec || '—'}</td>
                <td>{row.grade || '—'}</td>
                <td className="number">{row.barCount}</td>
                <td className="number">{row.needQty}</td>
                <td>{row.needDate}</td>
                <td>{row.reason || '—'}</td>
                <td>{STATUS_LABEL[row.status] ?? row.status}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>

      <footer className="pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页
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

      <ProtoSection title="这页的口径" bleed={false} meta="2 条">
        <p>
          <strong>未审批 ≠ 可排产。</strong> 未启动需求还没走完审批，不能直接排进产线。它是备料预警：提前备，别等审批下来再急。
        </p>
        <p>
          <strong>非型材行不套型材口径。</strong> 只有型材有规格/牌号/棒数；普通物料只按需求量算，那几列显示「—」，不填 0，免得把「没有」当成「是 0」。
        </p>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default UnstartedDemandPage;
