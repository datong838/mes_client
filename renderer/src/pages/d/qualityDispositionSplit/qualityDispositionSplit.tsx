import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.qualityDispositionSplit
 * 不合格批次分量查看页面。
 *
 * 该页面通过类型化 HTTP 客户端（T-D2-api-client）访问真实后端 API，
 * 不进行任何 mock。页面负责：
 *  - 输入校验（批次号必填、格式校验）
 *  - 编排请求（加载批次分量列表）
 *  - 展示分量明细与汇总
 *  - 错误码映射与幂等（重复提交/重复加载保护）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface DispositionComponent {
  /** 分量唯一标识 */
  componentId: string;
  /** 分量名称 */
  componentName: string;
  /** 分量数量 */
  quantity: number;
  /** 计量单位 */
  unit: string;
  /** 处置状态 */
  dispositionStatus: 'PENDING' | 'REWORK' | 'SCRAP' | 'CONCESSION';
  /** 备注 */
  remark?: string;
}

export interface DispositionSplitResult {
  /** 不合格批次号 */
  batchNo: string;
  /** 批次总数量 */
  totalQuantity: number;
  /** 分量明细 */
  components: DispositionComponent[];
  /** 数据更新时间（ISO 字符串） */
  updatedAt: string;
}

/** 页面错误码 */
export type DispositionErrorCode =
  | 'INVALID_BATCH_NO'
  | 'NOT_FOUND'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'DUPLICATE_REQUEST';

export interface DispositionError {
  code: DispositionErrorCode;
  message: string;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现） */
export interface ApiClient {
  get<T>(path: string, params?: Record<string, string>): Promise<T>;
}

/** 页面 props */
export interface QualityDispositionSplitProps {
  /** 注入的类型化 HTTP 客户端 */
  apiClient: ApiClient;
  /** 初始批次号（可选） */
  initialBatchNo?: string;
}

// ---------------------------------------------------------------------------
// 校验与错误映射（handler 层职责）
// ---------------------------------------------------------------------------

const BATCH_NO_PATTERN = /^[A-Za-z0-9_-]{3,32}$/;

export function validateBatchNo(raw: string): DispositionError | null {
  const value = raw.trim();
  if (value.length === 0) {
    return { code: 'INVALID_BATCH_NO', message: '批次号不能为空' };
  }
  if (!BATCH_NO_PATTERN.test(value)) {
    return {
      code: 'INVALID_BATCH_NO',
      message: '批次号格式非法（3-32 位字母、数字、下划线或连字符）',
    };
  }
  return null;
}

export function mapHttpError(status: number, fallbackMessage?: string): DispositionError {
  if (status === 404) {
    return { code: 'NOT_FOUND', message: fallbackMessage ?? '未找到该不合格批次' };
  }
  if (status >= 500) {
    return { code: 'SERVER_ERROR', message: fallbackMessage ?? '服务端异常，请稍后重试' };
  }
  return { code: 'NETWORK_ERROR', message: fallbackMessage ?? '网络请求失败' };
}

// ---------------------------------------------------------------------------
// service 层：加载分量数据
// ---------------------------------------------------------------------------

export const DISPOSITION_SPLIT_ENDPOINT = '/api/quality/disposition-split';

export async function fetchDispositionSplit(
  apiClient: ApiClient,
  batchNo: string,
): Promise<DispositionSplitResult> {
  const validationError = validateBatchNo(batchNo);
  if (validationError) {
    throw validationError;
  }
  try {
    const result = await apiClient.get<DispositionSplitResult>(DISPOSITION_SPLIT_ENDPOINT, {
      batchNo: batchNo.trim(),
    });
    if (!result || !Array.isArray(result.components)) {
      throw { code: 'SERVER_ERROR', message: '服务端返回数据格式异常' } as DispositionError;
    }
    return result;
  } catch (err) {
    if (isDispositionError(err)) {
      throw err;
    }
    const status = extractStatus(err);
    throw mapHttpError(status);
  }
}

function isDispositionError(value: unknown): value is DispositionError {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as DispositionError).code === 'string' &&
    typeof (value as DispositionError).message === 'string'
  );
}

function extractStatus(err: unknown): number {
  if (typeof err === 'object' && err !== null) {
    const maybe = err as { status?: unknown; statusCode?: unknown };
    if (typeof maybe.status === 'number') return maybe.status;
    if (typeof maybe.statusCode === 'number') return maybe.statusCode;
  }
  return 0;
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

const STATUS_LABEL: Record<DispositionComponent['dispositionStatus'], string> = {
  PENDING: '待处置',
  REWORK: '返工',
  SCRAP: '报废',
  CONCESSION: '让步接收',
};

export function formatQuantity(quantity: number, unit: string): string {
  const safe = Number.isFinite(quantity) ? quantity : 0;
  return `${safe} ${unit}`;
}

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

export const QualityDispositionSplit: React.FC<QualityDispositionSplitProps> = ({
  apiClient,
  initialBatchNo = '',
}) => {
  const [batchNoInput, setBatchNoInput] = useState<string>(initialBatchNo);
  const [result, setResult] = useState<DispositionSplitResult | null>(null);
  const [error, setError] = useState<DispositionError | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [inFlightBatchNo, setInFlightBatchNo] = useState<string | null>(null);

  const load = useCallback(
    async (rawBatchNo: string) => {
      const validationError = validateBatchNo(rawBatchNo);
      if (validationError) {
        setError(validationError);
        setResult(null);
        return;
      }
      const normalized = rawBatchNo.trim();
      // 幂等保护：同一批次号请求进行中时拒绝重复提交
      if (inFlightBatchNo === normalized) {
        setError({ code: 'DUPLICATE_REQUEST', message: '该批次正在加载中，请勿重复提交' });
        return;
      }
      setInFlightBatchNo(normalized);
      setLoading(true);
      setError(null);
      try {
        const data = await fetchDispositionSplit(apiClient, normalized);
        setResult(data);
      } catch (err) {
        if (isDispositionError(err)) {
          setError(err);
        } else {
          setError({ code: 'SERVER_ERROR', message: '未知错误' });
        }
        setResult(null);
      } finally {
        setLoading(false);
        setInFlightBatchNo(null);
      }
    },
    [apiClient, inFlightBatchNo],
  );

  useEffect(() => {
    if (initialBatchNo.trim().length > 0) {
      void load(initialBatchNo);
    }
    // 仅在挂载时按初始批次号加载一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = useCallback(
    (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      void load(batchNoInput);
    },
    [batchNoInput, load],
  );

  const totalOfComponents = useMemo(() => {
    if (!result) return 0;
    return result.components.reduce((sum, c) => sum + (Number.isFinite(c.quantity) ? c.quantity : 0), 0);
  }, [result]);

  return (
    <div className="quality-disposition-split" data-testid="quality-disposition-split">
      <header className="quality-disposition-split__header">
        <h1>不合格批次分量查看</h1>
      </header>

      <form className="quality-disposition-split__form" onSubmit={handleSubmit}>
        <label htmlFor="batch-no-input">批次号</label>
        <input
          id="batch-no-input"
          data-testid="batch-no-input"
          type="text"
          value={batchNoInput}
          placeholder="请输入不合格批次号"
          onChange={(e) => setBatchNoInput(e.target.value)}
          disabled={loading}
        />
        <button type="submit" data-testid="query-button" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </form>

      {error && (
        <div className="quality-disposition-split__error" data-testid="error-banner" role="alert">
          <span data-testid="error-code">[{error.code}]</span> {error.message}
        </div>
      )}

      {result && (
        <section className="quality-disposition-split__result" data-testid="result-section">
          <div className="quality-disposition-split__summary">
            <span data-testid="result-batch-no">批次号：{result.batchNo}</span>
            <span data-testid="result-total">批次总量：{result.totalQuantity}</span>
            <span data-testid="result-component-total">分量合计：{totalOfComponents}</span>
            <span data-testid="result-updated-at">更新时间：{result.updatedAt}</span>
          </div>
          <table className="quality-disposition-split__table">
            <thead>
              <tr>
                <th>分量名称</th>
                <th>数量</th>
                <th>处置状态</th>
                <th>备注</th>
              </tr>
            </thead>
            <tbody>
              {result.components.length === 0 ? (
                <tr>
                  <td colSpan={4} data-testid="empty-row">
                    暂无分量数据
                  </td>
                </tr>
              ) : (
                result.components.map((component) => (
                  <tr key={component.componentId} data-testid={`component-row-${component.componentId}`}>
                    <td>{component.componentName}</td>
                    <td>{formatQuantity(component.quantity, component.unit)}</td>
                    <td>{STATUS_LABEL[component.dispositionStatus] ?? component.dispositionStatus}</td>
                    <td>{component.remark ?? '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
};

export default QualityDispositionSplit;
