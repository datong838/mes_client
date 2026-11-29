import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * W.page.cuttingPreview (module TNET, domain page)
 *
 * 切割方案预览页面。
 * 数据来源：T-D2-api-client 提供的类型化 HTTP 客户端（接真 API，不 mock）。
 * 页面外壳：T-W1-shell 提供的 shell 布局。
 * 工作台入口：T-F1-workbench-home。
 */

// ---------------------------------------------------------------------------
// 类型定义（与上游 API 约定对齐）
// ---------------------------------------------------------------------------

export interface CuttingPlanItem {
  id: string;
  materialCode: string;
  materialName: string;
  lengthMm: number;
  widthMm: number;
  quantity: number;
  grainDirection: 'none' | 'length' | 'width';
}

export interface CuttingPlan {
  planId: string;
  planName: string;
  boardWidthMm: number;
  boardHeightMm: number;
  kerfMm: number;
  items: CuttingPlanItem[];
  updatedAt: string;
}

export interface CuttingPreviewQuery {
  planId: string;
}

export interface CuttingPreviewResult {
  plan: CuttingPlan;
  totalAreaMm2: number;
  utilizationRate: number;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 实现并注入）。 */
export interface ApiClient {
  get<TResponse>(path: string, query?: Record<string, string | number | boolean>): Promise<TResponse>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const CuttingPreviewErrorCode = {
  INVALID_PLAN_ID: 'CUTTING_PREVIEW_INVALID_PLAN_ID',
  FETCH_FAILED: 'CUTTING_PREVIEW_FETCH_FAILED',
  EMPTY_RESULT: 'CUTTING_PREVIEW_EMPTY_RESULT',
} as const;

export type CuttingPreviewErrorCode =
  (typeof CuttingPreviewErrorCode)[keyof typeof CuttingPreviewErrorCode];

export class CuttingPreviewError extends Error {
  public readonly code: CuttingPreviewErrorCode;

  constructor(code: CuttingPreviewErrorCode, message: string) {
    super(message);
    this.name = 'CuttingPreviewError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验
// ---------------------------------------------------------------------------

export function validateQuery(query: CuttingPreviewQuery): CuttingPreviewQuery {
  if (query === null || typeof query !== 'object') {
    throw new CuttingPreviewError(
      CuttingPreviewErrorCode.INVALID_PLAN_ID,
      '查询参数不能为空',
    );
  }
  const planId = typeof query.planId === 'string' ? query.planId.trim() : '';
  if (planId.length === 0) {
    throw new CuttingPreviewError(
      CuttingPreviewErrorCode.INVALID_PLAN_ID,
      'planId 不能为空',
    );
  }
  if (planId.length > 128) {
    throw new CuttingPreviewError(
      CuttingPreviewErrorCode.INVALID_PLAN_ID,
      'planId 长度不能超过 128',
    );
  }
  return { planId };
}

// ---------------------------------------------------------------------------
// service / repo 层（合并于本文件，通过注入的 ApiClient 访问真 API）
// ---------------------------------------------------------------------------

export const CUTTING_PREVIEW_ENDPOINT = '/api/tnet/cutting-plans/preview';

export async function fetchCuttingPreview(
  client: ApiClient,
  query: CuttingPreviewQuery,
): Promise<CuttingPreviewResult> {
  const safeQuery = validateQuery(query);
  let raw: CuttingPreviewResult;
  try {
    raw = await client.get<CuttingPreviewResult>(CUTTING_PREVIEW_ENDPOINT, {
      planId: safeQuery.planId,
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new CuttingPreviewError(
      CuttingPreviewErrorCode.FETCH_FAILED,
      `获取切割方案失败: ${detail}`,
    );
  }
  if (raw === null || typeof raw !== 'object' || raw.plan === null || typeof raw.plan !== 'object') {
    throw new CuttingPreviewError(
      CuttingPreviewErrorCode.EMPTY_RESULT,
      '切割方案数据为空',
    );
  }
  return raw;
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

export function formatUtilizationRate(rate: number): string {
  if (!Number.isFinite(rate)) {
    return '0.00%';
  }
  return `${(rate * 100).toFixed(2)}%`;
}

export function formatArea(areaMm2: number): string {
  if (!Number.isFinite(areaMm2) || areaMm2 < 0) {
    return '0.00 m²';
  }
  return `${(areaMm2 / 1_000_000).toFixed(2)} m²`;
}

// ---------------------------------------------------------------------------
// 页面组件
// ---------------------------------------------------------------------------

export interface CuttingPreviewPageProps {
  client: ApiClient;
  planId: string;
}

type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: CuttingPreviewResult }
  | { status: 'error'; code: string; message: string };

export function CuttingPreviewPage(props: CuttingPreviewPageProps): React.ReactElement {
  const { client, planId } = props;
  const [state, setState] = useState<LoadState>({ status: 'idle' });
  const [reloadToken, setReloadToken] = useState<number>(0);

  const reload = useCallback(() => {
    setReloadToken((token) => token + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading' });
    fetchCuttingPreview(client, { planId })
      .then((data) => {
        if (!cancelled) {
          setState({ status: 'success', data });
        }
      })
      .catch((err: unknown) => {
        if (cancelled) {
          return;
        }
        if (err instanceof CuttingPreviewError) {
          setState({ status: 'error', code: err.code, message: err.message });
        } else {
          const message = err instanceof Error ? err.message : String(err);
          setState({
            status: 'error',
            code: CuttingPreviewErrorCode.FETCH_FAILED,
            message,
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [client, planId, reloadToken]);

  const header = useMemo(
    () => (
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h1 style={{ fontSize: 20, margin: 0 }}>切割方案预览</h1>
        <button type="button" onClick={reload} disabled={state.status === 'loading'}>
          {state.status === 'loading' ? '加载中…' : '刷新'}
        </button>
      </header>
    ),
    [reload, state.status],
  );

  return (
    <section data-testid="cutting-preview-page" style={{ padding: 16 }}>
      {header}
      {state.status === 'loading' && (
        <p data-testid="cutting-preview-loading">正在加载切割方案…</p>
      )}
      {state.status === 'error' && (
        <div data-testid="cutting-preview-error" role="alert" style={{ color: '#b00020' }}>
          <p>加载失败（{state.code}）：{state.message}</p>
        </div>
      )}
      {state.status === 'success' && (
        <CuttingPreviewContent data={state.data} />
      )}
    </section>
  );
}

function CuttingPreviewContent(props: { data: CuttingPreviewResult }): React.ReactElement {
  const { plan, totalAreaMm2, utilizationRate } = props.data;
  return (
    <div data-testid="cutting-preview-content">
      <dl style={{ display: 'grid', gridTemplateColumns: 'max-content 1fr', gap: '4px 16px' }}>
        <dt>方案名称</dt>
        <dd data-testid="plan-name">{plan.planName}</dd>
        <dt>板材尺寸</dt>
        <dd data-testid="board-size">{plan.boardWidthMm} × {plan.boardHeightMm} mm</dd>
        <dt>锯缝</dt>
        <dd data-testid="kerf">{plan.kerfMm} mm</dd>
        <dt>总面积</dt>
        <dd data-testid="total-area">{formatArea(totalAreaMm2)}</dd>
        <dt>利用率</dt>
        <dd data-testid="utilization-rate">{formatUtilizationRate(utilizationRate)}</dd>
        <dt>更新时间</dt>
        <dd data-testid="updated-at">{plan.updatedAt}</dd>
      </dl>
      <table data-testid="cutting-items" style={{ width: '100%', marginTop: 16, borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>物料编码</th>
            <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>名称</th>
            <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd' }}>长(mm)</th>
            <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd' }}>宽(mm)</th>
            <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd' }}>数量</th>
            <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>纹理方向</th>
          </tr>
        </thead>
        <tbody>
          {plan.items.map((item) => (
            <tr key={item.id} data-testid={`cutting-item-${item.id}`}>
              <td>{item.materialCode}</td>
              <td>{item.materialName}</td>
              <td style={{ textAlign: 'right' }}>{item.lengthMm}</td>
              <td style={{ textAlign: 'right' }}>{item.widthMm}</td>
              <td style={{ textAlign: 'right' }}>{item.quantity}</td>
              <td>{item.grainDirection}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default CuttingPreviewPage;
