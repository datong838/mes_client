import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-engineeringBom
 * API: D.page.engineeringBom (module TNET, domain page)
 *
 * 产品 A-01「工程资料」页面：展示某产品的工程 BOM 版本列表，
 * 数据来自上游 T-engineering.bomRevision.get 真 API（经 T-D2-api-client 类型化 HTTP 客户端）。
 * 不 mock：所有数据通过注入的 http 客户端真实请求。
 */

export interface BomRevisionItem {
  id: string;
  productCode: string;
  revision: string;
  status: 'draft' | 'released' | 'obsolete';
  updatedAt: string;
  author: string;
}

export interface BomRevisionResponse {
  productCode: string;
  items: BomRevisionItem[];
}

/** 类型化 HTTP 客户端最小契约（由 T-D2-api-client 提供实现）。 */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
}

/** 页面错误码（与后端错误码对齐）。 */
export type EngineeringBomErrorCode =
  | 'INVALID_PRODUCT_CODE'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export class EngineeringBomError extends Error {
  readonly code: EngineeringBomErrorCode;
  constructor(code: EngineeringBomErrorCode, message: string) {
    super(message);
    this.name = 'EngineeringBomError';
    this.code = code;
  }
}

const PRODUCT_CODE_PATTERN = /^[A-Z]{1,4}-\d{2,6}$/;

/** 入参校验：产品编码必须形如 A-01。 */
export function validateProductCode(productCode: string): void {
  if (typeof productCode !== 'string' || !PRODUCT_CODE_PATTERN.test(productCode)) {
    throw new EngineeringBomError(
      'INVALID_PRODUCT_CODE',
      `产品编码非法: ${String(productCode)}，应形如 A-01`,
    );
  }
}

/** 数据访问：调用真 API 获取工程 BOM 版本列表。 */
export async function fetchBomRevisions(
  http: HttpClient,
  productCode: string,
): Promise<BomRevisionResponse> {
  validateProductCode(productCode);
  let raw: unknown;
  try {
    raw = await http.get<unknown>('/engineering/bomRevision/get', { productCode });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new EngineeringBomError('NETWORK_ERROR', `请求工程资料失败: ${message}`);
  }
  return normalizeResponse(raw, productCode);
}

/** 服务层：把后端返回规整为页面模型，并做结构校验。 */
export function normalizeResponse(raw: unknown, productCode: string): BomRevisionResponse {
  if (raw === null || typeof raw !== 'object') {
    throw new EngineeringBomError('SERVER_ERROR', '服务端返回结构非法');
  }
  const obj = raw as Record<string, unknown>;
  const itemsRaw = obj['items'];
  if (!Array.isArray(itemsRaw)) {
    throw new EngineeringBomError('SERVER_ERROR', '服务端返回缺少 items 数组');
  }
  const items: BomRevisionItem[] = itemsRaw.map((it, idx) => {
    if (it === null || typeof it !== 'object') {
      throw new EngineeringBomError('SERVER_ERROR', `items[${idx}] 结构非法`);
    }
    const rec = it as Record<string, unknown>;
    const status = rec['status'];
    if (status !== 'draft' && status !== 'released' && status !== 'obsolete') {
      throw new EngineeringBomError('SERVER_ERROR', `items[${idx}].status 非法`);
    }
    return {
      id: String(rec['id'] ?? ''),
      productCode: String(rec['productCode'] ?? productCode),
      revision: String(rec['revision'] ?? ''),
      status,
      updatedAt: String(rec['updatedAt'] ?? ''),
      author: String(rec['author'] ?? ''),
    };
  });
  return { productCode, items };
}

export interface EngineeringBomPageProps {
  http: HttpClient;
  productCode: string;
}

type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready'; data: BomRevisionResponse }
  | { kind: 'error'; code: EngineeringBomErrorCode; message: string };

const STATUS_LABEL: Record<BomRevisionItem['status'], string> = {
  draft: '草稿',
  released: '已发布',
  obsolete: '已作废',
};

export const EngineeringBomPage: React.FC<EngineeringBomPageProps> = ({ http, productCode }) => {
  const [state, setState] = useState<LoadState>({ kind: 'idle' });

  const load = useCallback(async () => {
    setState({ kind: 'loading' });
    try {
      const data = await fetchBomRevisions(http, productCode);
      setState({ kind: 'ready', data });
    } catch (err) {
      if (err instanceof EngineeringBomError) {
        setState({ kind: 'error', code: err.code, message: err.message });
      } else {
        const message = err instanceof Error ? err.message : String(err);
        setState({ kind: 'error', code: 'SERVER_ERROR', message });
      }
    }
  }, [http, productCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const rows = useMemo(() => (state.kind === 'ready' ? state.data.items : []), [state]);

  return (
    <section className="page-engineering-bom" data-testid="page-engineering-bom">
      <header className="page-engineering-bom__header">
        <h1>工程资料</h1>
        <span className="page-engineering-bom__product">产品：{productCode}</span>
        <button type="button" onClick={() => void load()} disabled={state.kind === 'loading'}>
          刷新
        </button>
      </header>

      {state.kind === 'loading' && <p data-testid="bom-loading">加载中…</p>}

      {state.kind === 'error' && (
        <p role="alert" data-testid="bom-error" data-code={state.code}>
          [{state.code}] {state.message}
        </p>
      )}

      {state.kind === 'ready' && rows.length === 0 && (
        <p data-testid="bom-empty">暂无工程 BOM 版本</p>
      )}

      {state.kind === 'ready' && rows.length > 0 && (
        <table className="page-engineering-bom__table">
          <thead>
            <tr>
              <th>版本</th>
              <th>状态</th>
              <th>更新人</th>
              <th>更新时间</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} data-testid={`bom-row-${row.id}`}>
                <td>{row.revision}</td>
                <td>{STATUS_LABEL[row.status]}</td>
                <td>{row.author}</td>
                <td>{row.updatedAt}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
};

export default EngineeringBomPage;
