import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * T-D-subcontractDifference
 * 委外回收重量差异页面（模块 TNET / 域 page）
 *
 * 数据来源：真实 API（T-D2-api-client 提供的类型化 HTTP 客户端约定）
 * 端点：GET /api/tnet/subcontract/difference?page=&pageSize=&keyword=
 *
 * 页面职责：
 *  - 展示委外发出数量、回收数量、差异数量、差异率
 *  - 支持关键字过滤、分页、刷新
 *  - 明确的加载态 / 错误态 / 空态
 */

// ---------------------------------------------------------------------------
// 类型定义（与上游 subcontract.dispatch 接口约定对齐）
// ---------------------------------------------------------------------------

export interface SubcontractDifferenceRow {
  /** 委外单号 */
  dispatchNo: string;
  /** 委外供应商 */
  supplierName: string;
  /** 物料编码 */
  materialCode: string;
  /** 物料名称 */
  materialName: string;
  /**
   * 服务端（/api/tnet/subcontract/difference）按**重量**口径出数：
   * 发出重量 / 回厂重量 / 差异重量，单位 kg（basis='weight'）。
   * 老库委外发出与回厂是两张单，数量字段口径不同，重量才可比，所以页面也按重量展示。
   */
  issuedWeightKg: number;
  receivedWeightKg: number;
  differenceWeightKg: number;
  /** 差异率（百分比，服务端已算好） */
  differenceRate: number;
  unit: string;
  /** 是否判为异常（服务端 abnormal 标记） */
  abnormal: boolean;
  /**
   * 可比性（服务端 basis）：
   *  - weight       两侧都有重量，可算差异率
   *  - insufficient 一侧为 0（老库发出侧 iWeight 填充率仅约 71%），差异率无意义
   */
  basis: 'weight' | 'insufficient';
  /** 更新时间 */
  updatedAt: string;
}

export interface SubcontractDifferenceQuery {
  page: number;
  pageSize: number;
  keyword?: string;
}

export interface SubcontractDifferenceSummary {
  /** 单数（委外单总数） */
  orders: number;
  /** 两侧都有重量、可算差异率的单数 */
  comparableOrders: number;
  /** 一侧无重量、无法算差异率的单数 */
  insufficientOrders: number;
  /** 可比且 |差异率| > 1% 的单数 */
  abnormalOrders: number;
  totalIssuedKg: number;
  totalReceivedKg: number;
  totalDiffKg: number;
}

export interface SubcontractDifferencePage {
  rows: SubcontractDifferenceRow[];
  total: number;
  page: number;
  pageSize: number;
  summary?: SubcontractDifferenceSummary;
  note?: string;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 注入） */
export interface ApiClient {
  get<T>(url: string, params?: Record<string, string | number | undefined>): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const DIFF_ERROR = {
  INVALID_QUERY: 'E_INVALID_QUERY',
  FETCH_FAILED: 'E_FETCH_FAILED',
  INVALID_RESPONSE: 'E_INVALID_RESPONSE',
} as const;

export type DiffErrorCode = (typeof DIFF_ERROR)[keyof typeof DIFF_ERROR];

export class SubcontractDifferenceError extends Error {
  public readonly code: DiffErrorCode;
  constructor(code: DiffErrorCode, message: string) {
    super(message);
    this.name = 'SubcontractDifferenceError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 校验 + 数据访问（repo 层，合并于本文件）
// ---------------------------------------------------------------------------

export const DIFFERENCE_ENDPOINT = '/api/tnet/subcontract/difference';

export function validateQuery(query: SubcontractDifferenceQuery): SubcontractDifferenceQuery {
  if (!Number.isInteger(query.page) || query.page < 1) {
    throw new SubcontractDifferenceError(DIFF_ERROR.INVALID_QUERY, 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200) {
    throw new SubcontractDifferenceError(DIFF_ERROR.INVALID_QUERY, 'pageSize 必须为 1..200 的整数');
  }
  const keyword = query.keyword?.trim();
  return {
    page: query.page,
    pageSize: query.pageSize,
    keyword: keyword && keyword.length > 0 ? keyword : undefined,
  };
}

function numOf(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function normalizeRow(raw: unknown): SubcontractDifferenceRow {
  if (typeof raw !== 'object' || raw === null) {
    throw new SubcontractDifferenceError(DIFF_ERROR.INVALID_RESPONSE, '行数据不是对象');
  }
  const r = raw as Record<string, unknown>;
  const issuedWeightKg = isFiniteNumber(r.issuedWeightKg)
    ? r.issuedWeightKg
    : Number(r.issuedWeightKg);
  const receivedWeightKg = isFiniteNumber(r.receivedWeightKg)
    ? r.receivedWeightKg
    : Number(r.receivedWeightKg);
  if (!Number.isFinite(issuedWeightKg) || !Number.isFinite(receivedWeightKg)) {
    throw new SubcontractDifferenceError(DIFF_ERROR.INVALID_RESPONSE, '重量字段非法（issuedWeightKg / receivedWeightKg）');
  }
  const differenceWeightKg = isFiniteNumber(r.differenceWeightKg)
    ? r.differenceWeightKg
    : Number((receivedWeightKg - issuedWeightKg).toFixed(2));
  const rate = isFiniteNumber(r.differenceRate)
    ? r.differenceRate
    : issuedWeightKg === 0
      ? 0
      : Number((((receivedWeightKg - issuedWeightKg) / issuedWeightKg) * 100).toFixed(2));
  return {
    dispatchNo: String(r.dispatchNo ?? ''),
    supplierName: String(r.supplierName ?? ''),
    materialCode: String(r.materialCode ?? ''),
    materialName: String(r.materialName ?? ''),
    issuedWeightKg,
    receivedWeightKg,
    differenceWeightKg,
    differenceRate: rate,
    unit: String(r.unit ?? 'kg'),
    abnormal: r.abnormal === true,
    basis: r.basis === 'insufficient' ? 'insufficient' : 'weight',
    updatedAt: String(r.updatedAt ?? ''),
  };
}

export async function fetchSubcontractDifference(
  client: ApiClient,
  query: SubcontractDifferenceQuery,
): Promise<SubcontractDifferencePage> {
  const safe = validateQuery(query);
  let raw: unknown;
  try {
    raw = await client.get<unknown>(DIFFERENCE_ENDPOINT, {
      page: safe.page,
      pageSize: safe.pageSize,
      keyword: safe.keyword,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new SubcontractDifferenceError(DIFF_ERROR.FETCH_FAILED, `请求失败: ${msg}`);
  }
  if (typeof raw !== 'object' || raw === null) {
    throw new SubcontractDifferenceError(DIFF_ERROR.INVALID_RESPONSE, '响应不是对象');
  }
  const body = raw as Record<string, unknown>;
  const rowsRaw = Array.isArray(body.rows) ? body.rows : [];
  const rows = rowsRaw.map(normalizeRow);
  const total = isFiniteNumber(body.total) ? body.total : Number(body.total ?? rows.length);
  const rawSummary = body.summary;
  const summary =
    rawSummary !== null && typeof rawSummary === 'object'
      ? (rawSummary as Record<string, unknown>)
      : null;
  return {
    rows,
    summary: summary
      ? {
          orders: numOf(summary.orders),
          comparableOrders: numOf(summary.comparableOrders),
          insufficientOrders: numOf(summary.insufficientOrders),
          abnormalOrders: numOf(summary.abnormalOrders),
          totalIssuedKg: numOf(summary.totalIssuedKg),
          totalReceivedKg: numOf(summary.totalReceivedKg),
          totalDiffKg: numOf(summary.totalDiffKg),
        }
      : undefined,
    note: typeof body.note === 'string' ? body.note : undefined,
    total: Number.isFinite(total) ? total : rows.length,
    page: isFiniteNumber(body.page) ? body.page : safe.page,
    pageSize: isFiniteNumber(body.pageSize) ? body.pageSize : safe.pageSize,
  };
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

export function formatQty(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}

export function formatRate(n: number): string {
  return `${n.toFixed(2)}%`;
}

export function rowStatusClass(row: SubcontractDifferenceRow): string {
  if (row.basis === 'insufficient') return 'diff-na';
  if (Math.abs(row.differenceRate) > 100) return 'diff-basis';
  if (row.abnormal) return 'diff-short';
  if (row.differenceWeightKg === 0) return 'diff-ok';
  if (row.differenceWeightKg > 0) return 'diff-short';
  return 'diff-over';
}

/** 口径说明：不可比 / 口径异常 / 可比 */
export function basisLabel(row: SubcontractDifferenceRow): string {
  if (row.basis === 'insufficient') return '不可比（一侧无重量）';
  if (Math.abs(row.differenceRate) > 100) return '口径异常（回厂≠发出量级）';
  return '可比';
}

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

export interface SubcontractDifferencePageProps {
  /** 合并页内渲染：撤掉旧跨页页签与自写委外链，段导航由合并页统一给出 */
  embedded?: boolean;
  client: ApiClient;
  initialPageSize?: number;
}

export function SubcontractDifferencePage(props: SubcontractDifferencePageProps): React.ReactElement {
  const embedded = Boolean(props.embedded);
  const { client, initialPageSize = 20 } = props;
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(initialPageSize);
  const [keyword, setKeyword] = useState<string>('');
  const [appliedKeyword, setAppliedKeyword] = useState<string>('');
  const [rows, setRows] = useState<SubcontractDifferenceRow[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [summary, setSummary] = useState<SubcontractDifferenceSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchSubcontractDifference(client, {
        page,
        pageSize,
        keyword: appliedKeyword,
      });
      setRows(result.rows);
      setTotal(result.total);
      setSummary(result.summary ?? null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
      setRows([]);
      setTotal(0);
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, [client, page, pageSize, appliedKeyword]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  const onSearch = useCallback(() => {
    setPage(1);
    setAppliedKeyword(keyword.trim());
  }, [keyword]);

  const onPrev = useCallback(() => {
    setPage((p) => Math.max(1, p - 1));
  }, []);

  const onNext = useCallback(() => {
    setPage((p) => Math.min(totalPages, p + 1));
  }, [totalPages]);

  return (
    <div className="page-subcontract-difference" data-testid="subcontract-difference-page">
      <ProtoPage
        eyebrow="委外回收重量差异"
        title="委外回收重量差异"
        hint={
          <>
            委外三笔数要能对上：<strong>派出 = 已回 + 在外 + 已确认损耗</strong>。对不上说明有一笔没记——通常是「忘了记」，不是丢了。
            总量层面的差异是可信的管理口径；单号级差异率要先确认两侧按同一口径填（单支重 vs 总重），否则只能当追查线索。
          </>
        }
        tabs={embedded ? undefined : [
          { label: '委外加工跟进', path: '/page/subcontract-journey' },
          { label: '委外加工回收', path: '/page/subcontract-return' },
          { label: '回收重量差异（本步骤）', path: '/page/subcontract-difference', current: true },
          { label: '辅料与在外保管', path: '/page/subcontract-materials' },
        ]}
        steps={embedded ? undefined : [
          { title: '委外派发', owner: '计划' },
          { title: '在外加工', owner: '供应商', state: 'current' },
          { title: '分次回收', owner: '收货岗' },
          { title: '差异核对', owner: '委外岗' },
          { title: '结算加工费', owner: '财务' },
        ]}
        status={
          summary !== null ? (
            <ProtoStatus
              items={[
                { label: '委外单', value: `${summary.orders} 张` },
                { label: '可比', value: `${summary.comparableOrders} 张`, tone: 'green' },
                { label: '口径不可比', value: `${summary.insufficientOrders} 张`, tone: 'amber' },
                { label: '超 1% 异常', value: `${summary.abnormalOrders} 张`, tone: 'amber' },
              ]}
            />
          ) : null
        }
      >
        <div className="toolbar">
          <input
            type="text"
            placeholder="委外单号 / 物料编码 / 供应商"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            data-testid="keyword-input"
          />
          <button type="button" onClick={onSearch} data-testid="search-btn">
            查询
          </button>
          <button type="button" onClick={() => void load()} disabled={loading} data-testid="refresh-btn">
            刷新
          </button>
        </div>

      {error !== null ? (
        <div className="notice" role="alert" data-testid="error-banner">
          <span>{error}</span>
        </div>
      ) : null}

        <ProtoSection
          title="委外回收差异清单"
          meta={`共 ${total} 条`}
          lead="差异率只在两侧同口径时成立。现有数据有「发出单支重 / 回厂总重」这类失真行（一侧填单支重、另一侧填总重），口径列已标出——这种行只能追查，不能当对账结论。"
        >
      {loading ? (
        <div data-testid="loading">加载中…</div>
      ) : rows.length === 0 ? (
        <div data-testid="empty">暂无委外回收差异数据</div>
      ) : (
        <div className="table-scroll">
        <table className="diff-table" data-testid="diff-table">
          <thead>
            <tr>
              <th>委外单号</th>
              <th>供应商</th>
              <th>物料编码</th>
              <th>物料名称</th>
              <th className="number">发出重量(kg)</th>
              <th className="number">回厂重量(kg)</th>
              <th className="number">差异重量(kg)</th>
              <th className="number">差异率</th>
              <th>口径</th>
              <th>单位</th>
              <th>更新时间</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.dispatchNo}-${row.materialCode}`} className={rowStatusClass(row)}>
                <td>{row.dispatchNo}</td>
                <td>{row.supplierName}</td>
                <td>{row.materialCode || '来源缺失'}</td>
                <td>{row.materialName || '来源缺失'}</td>
                <td className="number">{formatQty(row.issuedWeightKg)}</td>
                <td className="number">{formatQty(row.receivedWeightKg)}</td>
                <td className="number">{formatQty(row.differenceWeightKg)}</td>
                <td className="number">
                  {row.basis === 'insufficient' ? '—' : formatRate(row.differenceRate)}
                </td>
                <td>{basisLabel(row)}</td>
                <td>{row.unit}</td>
                <td>{row.updatedAt || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}

      <footer className="pager" data-testid="pager">
        <button type="button" onClick={onPrev} disabled={page <= 1 || loading} data-testid="prev-btn">
          上一页
        </button>
        <span data-testid="page-info">
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button type="button" onClick={onNext} disabled={page >= totalPages || loading} data-testid="next-btn">
          下一页
        </button>
      </footer>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>总量可信，单号要当心。</strong> 全库发出与回厂合计的差就是真实损耗+在外量，这个数能用于管理；单号级差异率受填报口径影响，先看「口径」列再下结论。
          </p>
          <p>
            <strong>分次回收要分开记。</strong> 委外很少一次回完，每批单独记（哪天、多少、谁收、质量如何）。三批合成一批记，结算时就算不清哪批超耗。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default SubcontractDifferencePage;
