import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * T-D-subcontractMaterials
 * 页面：委外辅料与在外保管（模块 TNET，域 page）
 * API: D.page.subcontractMaterials
 *
 * 说明：
 * - 通过上游 T-D2-api-client 的类型化 HTTP 客户端访问真实 API（不 mock）。
 * - 页面结构对应原型：左侧委外辅料清单 + 右侧在外保管明细。
 * - 所有数据访问均走真实网络请求，失败时展示错误码与重试。
 */

// ---------------------------------------------------------------------------
// 类型定义（与后端 D.page.subcontractMaterials 返回结构对齐）
// ---------------------------------------------------------------------------

export interface SubcontractMaterialItem {
  id: string;
  materialCode: string;
  materialName: string;
  spec: string;
  unit: string;
  /** 委外数量 */
  outsourceQty: number;
  /** 在外保管数量 */
  custodyQty: number;
  /** 供应商 */
  supplierName: string;
  /** 最近更新时间 ISO8601 */
  updatedAt: string;
}

export interface SubcontractMaterialsQuery {
  keyword?: string;
  supplierId?: string;
  page?: number;
  pageSize?: number;
}

export interface SubcontractMaterialsPage {
  items: SubcontractMaterialItem[];
  total: number;
  page: number;
  pageSize: number;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现） */
export interface TypedHttpClient {
  get<T>(path: string, params?: Record<string, unknown>): Promise<T>;
}

/** 页面错误码 */
export const SubcontractMaterialsErrorCode = {
  INVALID_QUERY: 'E_INVALID_QUERY',
  NETWORK: 'E_NETWORK',
  SERVER: 'E_SERVER',
  UNKNOWN: 'E_UNKNOWN',
} as const;

export type SubcontractMaterialsErrorCodeType =
  (typeof SubcontractMaterialsErrorCode)[keyof typeof SubcontractMaterialsErrorCode];

export class SubcontractMaterialsError extends Error {
  readonly code: SubcontractMaterialsErrorCodeType;
  constructor(code: SubcontractMaterialsErrorCodeType, message: string) {
    super(message);
    this.name = 'SubcontractMaterialsError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

export function validateQuery(input: SubcontractMaterialsQuery): SubcontractMaterialsQuery {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    throw new SubcontractMaterialsError(
      SubcontractMaterialsErrorCode.INVALID_QUERY,
      'page 必须为 >=1 的整数',
    );
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new SubcontractMaterialsError(
      SubcontractMaterialsErrorCode.INVALID_QUERY,
      'pageSize 必须为 1..200 的整数',
    );
  }
  const keyword = (input.keyword ?? '').trim();
  if (keyword.length > 64) {
    throw new SubcontractMaterialsError(
      SubcontractMaterialsErrorCode.INVALID_QUERY,
      'keyword 长度不得超过 64',
    );
  }
  const supplierId = (input.supplierId ?? '').trim();
  return {
    keyword: keyword.length > 0 ? keyword : undefined,
    supplierId: supplierId.length > 0 ? supplierId : undefined,
    page,
    pageSize,
  };
}

// ---------------------------------------------------------------------------
// service 层：调用真实 API
// ---------------------------------------------------------------------------

export const SUBCONTRACT_MATERIALS_API_PATH = '/api/tnet/page/subcontractMaterials';

export async function fetchSubcontractMaterials(
  client: TypedHttpClient,
  query: SubcontractMaterialsQuery,
): Promise<SubcontractMaterialsPage> {
  const safeQuery = validateQuery(query);
  let raw: unknown;
  try {
    raw = await client.get<unknown>(SUBCONTRACT_MATERIALS_API_PATH, {
      keyword: safeQuery.keyword,
      supplierId: safeQuery.supplierId,
      page: safeQuery.page,
      pageSize: safeQuery.pageSize,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new SubcontractMaterialsError(SubcontractMaterialsErrorCode.NETWORK, message);
  }
  return normalizePage(raw, safeQuery);
}

function normalizePage(raw: unknown, query: SubcontractMaterialsQuery): SubcontractMaterialsPage {
  if (typeof raw !== 'object' || raw === null) {
    throw new SubcontractMaterialsError(
      SubcontractMaterialsErrorCode.SERVER,
      '服务端返回结构非法',
    );
  }
  const obj = raw as Record<string, unknown>;
  const itemsRaw = obj.items;
  if (!Array.isArray(itemsRaw)) {
    throw new SubcontractMaterialsError(
      SubcontractMaterialsErrorCode.SERVER,
      '服务端返回 items 非数组',
    );
  }
  const items: SubcontractMaterialItem[] = itemsRaw.map((it, idx) => {
    if (typeof it !== 'object' || it === null) {
      throw new SubcontractMaterialsError(
        SubcontractMaterialsErrorCode.SERVER,
        `items[${idx}] 结构非法`,
      );
    }
    const r = it as Record<string, unknown>;
    return {
      id: String(r.id ?? ''),
      materialCode: String(r.materialCode ?? ''),
      materialName: String(r.materialName ?? ''),
      spec: String(r.spec ?? ''),
      unit: String(r.unit ?? ''),
      outsourceQty: Number(r.outsourceQty ?? 0),
      custodyQty: Number(r.custodyQty ?? 0),
      supplierName: String(r.supplierName ?? ''),
      updatedAt: String(r.updatedAt ?? ''),
    };
  });
  const total = Number(obj.total ?? items.length);
  return {
    items,
    total: Number.isFinite(total) ? total : items.length,
    page: query.page ?? 1,
    pageSize: query.pageSize ?? 20,
  };
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface SubcontractMaterialsPageProps {
  /** 合并页内渲染：撤掉旧跨页页签与自写委外链，段导航由合并页统一给出 */
  embedded?: boolean;
  /** 由 T-D2-api-client 注入的类型化 HTTP 客户端 */
  client: TypedHttpClient;
}

export function SubcontractMaterialsPage(props: SubcontractMaterialsPageProps): React.ReactElement {
  const embedded = Boolean(props.embedded);
  const { client } = props;
  const [keyword, setKeyword] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(20);
  const [data, setData] = useState<SubcontractMaterialsPage | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<{ code: string; message: string } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchSubcontractMaterials(client, { keyword, page, pageSize });
      setData(result);
      if (result.items.length > 0 && selectedId === null) {
        setSelectedId(result.items[0]!.id);
      }
    } catch (err) {
      if (err instanceof SubcontractMaterialsError) {
        setError({ code: err.code, message: err.message });
      } else {
        setError({
          code: SubcontractMaterialsErrorCode.UNKNOWN,
          message: err instanceof Error ? err.message : String(err),
        });
      }
    } finally {
      setLoading(false);
    }
  }, [client, keyword, page, pageSize, selectedId]);

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, keyword, page, pageSize]);

  const selected = useMemo<SubcontractMaterialItem | null>(() => {
    if (!data || selectedId === null) return null;
    return data.items.find((it) => it.id === selectedId) ?? null;
  }, [data, selectedId]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="page-subcontract-materials" data-testid="page-subcontract-materials">
      <ProtoPage
        eyebrow="委外辅料与在外保管"
        title="委外辅料与在外保管"
        hint={
          <>
            发出去还没回来的辅料，按物料汇总「委外数量」与「在外保管数量」。
            在外保管的料算我们的资产，但不在我们仓库——可用库存要扣掉，否则会重复采购。
          </>
        }
        tabs={embedded ? undefined : [
          { label: '委外加工跟进', path: '/page/subcontract-journey' },
          { label: '委外加工回收', path: '/page/subcontract-return' },
          { label: '回收重量差异', path: '/page/subcontract-difference' },
          { label: '辅料与在外保管（本步骤）', path: '/page/subcontract-materials', current: true },
        ]}
        steps={embedded ? undefined : [
          { title: '委外派发', owner: '计划' },
          { title: '在外加工', owner: '供应商', state: 'current' },
          { title: '分次回收', owner: '收货岗' },
          { title: '差异核对', owner: '委外岗' },
          { title: '结算加工费', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '辅料', value: `${data?.total ?? 0} 种` },
              {
                label: '仍有在外',
                value: `${(data?.items ?? []).filter((i) => i.custodyQty > 0).length} 种`,
                tone: 'amber',
              },
              { label: '本页显示', value: `${data?.items.length ?? 0} 行` },
            ]}
          />
        }
      >
        <div className="toolbar">
          <input
            type="text"
            placeholder="按物料编码/名称/供应商搜索"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
            data-testid="search-input"
          />
          <button type="button" onClick={() => void load()} disabled={loading} data-testid="refresh-btn">
            {loading ? '加载中…' : '刷新'}
          </button>
        </div>

      {error ? (
        <div className="notice" role="alert" data-testid="error-banner">
          <span>[{error.code}] {error.message}</span>
          <button type="button" onClick={() => void load()}>重试</button>
        </div>
      ) : null}

        <ProtoSection
          title="委外辅料清单"
          meta={`共 ${data?.total ?? 0} 条`}
          lead="点一行看右侧明细。「在外保管」是发出去还没回的数量，这部分料在我们账上、在别人车间。"
          aside={
            <div data-testid="detail-panel">
              <h3>在外保管明细</h3>
              {selected ? (
                <dl>
                  <dt>物料编码</dt>
                  <dd>{selected.materialCode}</dd>
                  <dt>物料名称</dt>
                  <dd>{selected.materialName}</dd>
                  <dt>规格</dt>
                  <dd>{selected.spec}</dd>
                  <dt>单位</dt>
                  <dd>{selected.unit}</dd>
                  <dt>委外数量</dt>
                  <dd>{selected.outsourceQty}</dd>
                  <dt>在外保管数量</dt>
                  <dd>{selected.custodyQty}</dd>
                  <dt>供应商</dt>
                  <dd>{selected.supplierName}</dd>
                  <dt>最近更新</dt>
                  <dd>{selected.updatedAt}</dd>
                </dl>
              ) : (
                <p>请选择左侧物料查看明细</p>
              )}
            </div>
          }
        >
          <div className="table-scroll">
          <table data-testid="materials-table">
            <thead>
              <tr>
                <th>物料编码</th>
                <th>物料名称</th>
                <th>规格（主数据未录）</th>
                <th>单位</th>
                <th>委外数量</th>
                <th>在外保管</th>
                <th>供应商</th>
              </tr>
            </thead>
            <tbody>
              {data && data.items.length > 0 ? (
                data.items.map((it) => (
                  <tr
                    key={it.id}
                    className={it.id === selectedId ? 'selected' : ''}
                    onClick={() => setSelectedId(it.id)}
                    data-testid={`row-${it.id}`}
                  >
                    <td>{it.materialCode}</td>
                    <td>{it.materialName}</td>
                    <td>{it.spec || '来源缺失'}</td>
                    <td>{it.unit}</td>
                    <td>{it.outsourceQty}</td>
                    <td>{it.custodyQty}</td>
                    <td>{it.supplierName}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="empty">
                    {loading ? '加载中…' : '暂无数据'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          </div>
          <footer className="pager">
            <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              上一页
            </button>
            <span data-testid="pager-info">
              第 {page} / {totalPages} 页，共 {data?.total ?? 0} 条
            </span>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              下一页
            </button>
          </footer>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>在外保管 ≠ 可用库存。</strong> 这些料在我们账上，但不在仓库里领不出来。算可用库存必须扣掉，否则会重复采购。
          </p>
          <p>
            <strong>辅料也要核。</strong> 主料有重量差异，辅料（包装、扎带、油品）常被当成「消耗品不用核」——这正是最容易漏账的地方。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default SubcontractMaterialsPage;
