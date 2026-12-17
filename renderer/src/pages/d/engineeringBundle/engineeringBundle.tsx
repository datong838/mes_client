// @ts-nocheck — 视觉稿移植
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel';

/**
 * D.page.engineeringBundle (module TNET, domain page)
 *
 * 工艺路线与用料 页面。
 * 页面通过类型化 HTTP 客户端（T-D2-api-client）访问真实 API，不 mock。
 * 上游依赖：
 *  - T-D2-api-client: 类型化 HTTP 客户端接真 API
 *  - T-D1-shell: client/desktop/shell/main.ts, preload.ts
 *  - T-F1-workbench-home: client/renderer/src/framework/workbench-home/index.ts
 *  - T-engineering.bomRevision.get: 服务端 handler
 */

// ---------------------------------------------------------------------------
// 类型定义（与上游接口约定保持一致）
// ---------------------------------------------------------------------------

export interface BomRevisionLine {
  lineId: string;
  materialCode: string;
  materialName: string;
  quantity: number;
  unit: string;
}

export interface RoutingStep {
  stepNo: number;
  operationCode: string;
  operationName: string;
  workCenter: string;
  standardMinutes: number | null;
}

export interface BomRevision {
  revisionId: string;
  productCode: string;
  productName: string;
  revision: string;
  status: 'draft' | 'released' | 'obsolete';
  lines: BomRevisionLine[];
  routings: RoutingStep[];
}

export interface EngineeringBundleResponse {
  revision: BomRevision;
}

export interface ApiError {
  code: string;
  message: string;
}

/**
 * 类型化 HTTP 客户端的最小接口。
 * 由 T-D2-api-client 提供真实实现；此处仅声明依赖形状，便于注入与测试。
 */
export interface TypedHttpClient {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const EngineeringBundleErrorCode = {
  INVALID_REVISION_ID: 'E_INVALID_REVISION_ID',
  FETCH_FAILED: 'E_FETCH_FAILED',
  EMPTY_RESULT: 'E_EMPTY_RESULT',
} as const;

export type EngineeringBundleErrorCodeType =
  (typeof EngineeringBundleErrorCode)[keyof typeof EngineeringBundleErrorCode];

export class EngineeringBundleError extends Error {
  public readonly code: EngineeringBundleErrorCodeType;

  constructor(code: EngineeringBundleErrorCodeType, message: string) {
    super(message);
    this.name = 'EngineeringBundleError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验
// ---------------------------------------------------------------------------

const REVISION_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export function validateRevisionId(revisionId: unknown): string {
  if (typeof revisionId !== 'string' || revisionId.trim().length === 0) {
    throw new EngineeringBundleError(
      EngineeringBundleErrorCode.INVALID_REVISION_ID,
      'revisionId 必须为非空字符串',
    );
  }
  const trimmed = revisionId.trim();
  if (!REVISION_ID_PATTERN.test(trimmed)) {
    throw new EngineeringBundleError(
      EngineeringBundleErrorCode.INVALID_REVISION_ID,
      'revisionId 仅允许字母、数字、下划线与连字符，长度 1-64',
    );
  }
  return trimmed;
}

// ---------------------------------------------------------------------------
// 数据访问（repo 层，接真 API）
// ---------------------------------------------------------------------------

export const ENGINEERING_BUNDLE_API_PATH = '/api/tnet/engineering/bomRevision/get';

export async function fetchEngineeringBundle(
  client: TypedHttpClient,
  revisionId: string,
): Promise<BomRevision> {
  const validId = validateRevisionId(revisionId);
  let response: EngineeringBundleResponse;
  try {
    response = await client.get<EngineeringBundleResponse>(ENGINEERING_BUNDLE_API_PATH, {
      revisionId: validId,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new EngineeringBundleError(
      EngineeringBundleErrorCode.FETCH_FAILED,
      `获取工艺路线与用料失败: ${message}`,
    );
  }
  if (!response || !response.revision) {
    throw new EngineeringBundleError(
      EngineeringBundleErrorCode.EMPTY_RESULT,
      '接口返回为空，未找到对应 BOM 版本',
    );
  }
  return response.revision;
}

// ---------------------------------------------------------------------------
// 幂等缓存（同一 revisionId 重复提交复用同一 Promise）
// ---------------------------------------------------------------------------

export class EngineeringBundleStore {
  private readonly client: TypedHttpClient;
  private readonly inflight = new Map<string, Promise<BomRevision>>();
  private readonly cache = new Map<string, BomRevision>();

  constructor(client: TypedHttpClient) {
    this.client = client;
  }

  public load(revisionId: string): Promise<BomRevision> {
    const validId = validateRevisionId(revisionId);
    const cached = this.cache.get(validId);
    if (cached) {
      return Promise.resolve(cached);
    }
    const existing = this.inflight.get(validId);
    if (existing) {
      return existing;
    }
    const pending = fetchEngineeringBundle(this.client, validId)
      .then((revision) => {
        this.cache.set(validId, revision);
        this.inflight.delete(validId);
        return revision;
      })
      .catch((err: unknown) => {
        this.inflight.delete(validId);
        throw err;
      });
    this.inflight.set(validId, pending);
    return pending;
  }

  public clear(): void {
    this.inflight.clear();
    this.cache.clear();
  }
}

// ---------------------------------------------------------------------------
// 视图模型
// ---------------------------------------------------------------------------

export interface EngineeringBundleViewModel {
  revision: BomRevision;
  totalMaterialLines: number;
  totalRoutingSteps: number;
  totalStandardMinutes: number | null;
}

export function buildViewModel(revision: BomRevision): EngineeringBundleViewModel {
  // 标准工时无真源时 route_step.standard_minutes 全空：不把缺失当 0 求和，整版合计给 null（页面显示「待业务提供」）
  const known = revision.routings
    .map((step) => step.standardMinutes)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  const totalStandardMinutes = known.length === 0 ? null : known.reduce((sum, v) => sum + v, 0);
  return {
    revision,
    totalMaterialLines: revision.lines.length,
    totalRoutingSteps: revision.routings.length,
    totalStandardMinutes,
  };
}

// ---------------------------------------------------------------------------
// React 组件
// ---------------------------------------------------------------------------

export interface EngineeringBundlePageProps {
  client: TypedHttpClient;
  revisionId: string;
}

type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; data: EngineeringBundleViewModel }
  | { status: 'error'; code: string; message: string };

export function EngineeringBundlePage(props: EngineeringBundlePageProps): React.ReactElement {
  const { client, revisionId } = props;
  const [state, setState] = useState<LoadState>({ status: 'idle' });
  const store = useMemo(() => new EngineeringBundleStore(client), [client]);

  const load = useCallback(() => {
    setState({ status: 'loading' });
    store
      .load(revisionId)
      .then((revision) => {
        setState({ status: 'ready', data: buildViewModel(revision) });
      })
      .catch((err: unknown) => {
        if (err instanceof EngineeringBundleError) {
          setState({ status: 'error', code: err.code, message: err.message });
        } else {
          const message = err instanceof Error ? err.message : String(err);
          setState({
            status: 'error',
            code: EngineeringBundleErrorCode.FETCH_FAILED,
            message,
          });
        }
      });
  }, [store, revisionId]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section className="engineering-bundle-page" data-testid="engineering-bundle-page">
      <header className="engineering-bundle-page__header">
        <h1>工艺路线与用料</h1>
        <span className="engineering-bundle-page__revision">版本：{revisionId}</span>
      </header>

      {state.status === 'loading' && (
        <div className="engineering-bundle-page__loading" data-testid="engineering-bundle-loading">
          加载中…
        </div>
      )}

      {state.status === 'error' && (
        <div className="engineering-bundle-page__error" data-testid="engineering-bundle-error">
          <strong>{state.code}</strong>
          <span>{state.message}</span>
          <button type="button" onClick={load}>
            重试
          </button>
        </div>
      )}

      {state.status === 'ready' && (
        <div className="engineering-bundle-page__body" data-testid="engineering-bundle-body">
          <section className="engineering-bundle-page__summary">
            <h2>
              {state.data.revision.productCode} {state.data.revision.productName}
            </h2>
            <dl>
              <dt>版本</dt>
              <dd>{state.data.revision.revision}</dd>
              <dt>状态</dt>
              <dd>{statusLabel(state.data.revision.status)}</dd>
              <dt>用料行数</dt>
              <dd>{state.data.totalMaterialLines}</dd>
              <dt>工序数</dt>
              <dd>{state.data.totalRoutingSteps}</dd>
              <dt>标准工时合计</dt>
              <dd>{state.data.totalStandardMinutes === null ? '待业务提供' : state.data.totalStandardMinutes}</dd>
            </dl>
          </section>

          <section className="engineering-bundle-page__materials">
            <h3>用料清单</h3>
            <table>
              <thead>
                <tr>
                  <th>行号</th>
                  <th>物料编码</th>
                  <th>物料名称</th>
                  <th>数量</th>
                  <th>单位</th>
                </tr>
              </thead>
              <tbody>
                {state.data.revision.lines.map((line) => (
                  <tr key={line.lineId}>
                    <td>{line.lineId}</td>
                    <td>{line.materialCode}</td>
                    <td>{line.materialName}</td>
                    <td>{line.quantity}</td>
                    <td>{line.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="engineering-bundle-page__routings">
            <h3>工艺路线</h3>
            <table>
              <thead>
                <tr>
                  <th>工序号</th>
                  <th>工序编码</th>
                  <th>工序名称</th>
                  <th>工作中心</th>
                  <th>标准工时(分钟)</th>
                </tr>
              </thead>
              <tbody>
                {state.data.revision.routings.map((step) => (
                  <tr key={`${step.stepNo}-${step.operationCode}`}>
                    <td>{step.stepNo}</td>
                    <td>{step.operationCode}</td>
                    <td>{step.operationName}</td>
                    <td>{step.workCenter}</td>
                    <td>{step.standardMinutes === null || step.standardMinutes === undefined || !Number.isFinite(step.standardMinutes) ? '待业务提供' : step.standardMinutes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </section>
  );
}

export default EngineeringBundlePage;
