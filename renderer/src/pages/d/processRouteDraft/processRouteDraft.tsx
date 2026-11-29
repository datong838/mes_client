import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-processRouteDraft
 * 工序路线草稿页面（模块 TNET / 域 page）
 *
 * 分层说明（单文件内实现）：
 *  - handler: 入参校验 + 编排 + 错误码
 *  - service: 业务规则（草稿状态流转、去重、幂等键）
 *  - repo:    数据访问（通过类型化 HTTP 客户端接真 API）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type ProcessRouteDraftStatus = 'draft' | 'submitted' | 'archived';

export interface ProcessRouteStep {
  /** 工序号，如 OP10 */
  readonly opNo: string;
  /** 工序名称 */
  readonly name: string;
  /** 工作中心 */
  readonly workCenter: string;
  /** 标准工时（分钟） */
  readonly standardMinutes: number;
}

export interface ProcessRouteDraft {
  readonly id: string;
  readonly routeCode: string;
  readonly routeName: string;
  readonly status: ProcessRouteDraftStatus;
  readonly steps: readonly ProcessRouteStep[];
  readonly updatedAt: string;
}

export interface CreateProcessRouteDraftInput {
  readonly routeCode: string;
  readonly routeName: string;
  readonly steps: readonly ProcessRouteStep[];
}

/** 统一错误码 */
export type ProcessRouteErrorCode =
  | 'E_INVALID_INPUT'
  | 'E_DUPLICATE_ROUTE_CODE'
  | 'E_NOT_FOUND'
  | 'E_NETWORK'
  | 'E_SERVER';

export interface ProcessRouteError {
  readonly code: ProcessRouteErrorCode;
  readonly message: string;
}

export type Result<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: ProcessRouteError };

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（上游 T-D2-api-client 约定）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

/** 默认客户端：走浏览器 fetch，接真 API，不做 mock。 */
export function createFetchHttpClient(baseUrl = ''): HttpClient {
  const join = (path: string): string =>
    path.startsWith('http') ? path : `${baseUrl}${path}`;

  return {
    async get<T>(path: string): Promise<T> {
      const res = await fetch(join(path), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }
      return (await res.json()) as T;
    },
    async post<T>(path: string, body: unknown): Promise<T> {
      const res = await fetch(join(path), {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }
      return (await res.json()) as T;
    },
  };
}

// ---------------------------------------------------------------------------
// repo: 数据访问
// ---------------------------------------------------------------------------

export interface ProcessRouteDraftRepo {
  list(): Promise<readonly ProcessRouteDraft[]>;
  create(input: CreateProcessRouteDraftInput): Promise<ProcessRouteDraft>;
}

export function createProcessRouteDraftRepo(
  http: HttpClient,
  basePath = '/api/tnet/page/processRouteDraft',
): ProcessRouteDraftRepo {
  return {
    async list(): Promise<readonly ProcessRouteDraft[]> {
      const data = await http.get<{ items: ProcessRouteDraft[] }>(basePath);
      return data.items ?? [];
    },
    async create(input: CreateProcessRouteDraftInput): Promise<ProcessRouteDraft> {
      return http.post<ProcessRouteDraft>(basePath, input);
    },
  };
}

// ---------------------------------------------------------------------------
// service: 业务规则
// ---------------------------------------------------------------------------

const ROUTE_CODE_PATTERN = /^[A-Z0-9_-]{2,32}$/;

/** 校验创建入参，返回错误码或 null */
export function validateCreateInput(input: unknown): ProcessRouteError | null {
  if (typeof input !== 'object' || input === null) {
    return { code: 'E_INVALID_INPUT', message: '入参必须为对象' };
  }
  const obj = input as Record<string, unknown>;
  const routeCode = obj.routeCode;
  const routeName = obj.routeName;
  const steps = obj.steps;

  if (typeof routeCode !== 'string' || !ROUTE_CODE_PATTERN.test(routeCode)) {
    return {
      code: 'E_INVALID_INPUT',
      message: 'routeCode 必须为 2-32 位大写字母/数字/下划线/中划线',
    };
  }
  if (typeof routeName !== 'string' || routeName.trim().length === 0) {
    return { code: 'E_INVALID_INPUT', message: 'routeName 不能为空' };
  }
  if (!Array.isArray(steps) || steps.length === 0) {
    return { code: 'E_INVALID_INPUT', message: 'steps 至少包含一道工序' };
  }
  const seen = new Set<string>();
  for (const raw of steps) {
    if (typeof raw !== 'object' || raw === null) {
      return { code: 'E_INVALID_INPUT', message: '工序项必须为对象' };
    }
    const step = raw as Record<string, unknown>;
    if (typeof step.opNo !== 'string' || step.opNo.trim().length === 0) {
      return { code: 'E_INVALID_INPUT', message: '工序号 opNo 不能为空' };
    }
    if (seen.has(step.opNo)) {
      return { code: 'E_INVALID_INPUT', message: `工序号重复: ${step.opNo}` };
    }
    seen.add(step.opNo);
    if (typeof step.name !== 'string' || step.name.trim().length === 0) {
      return { code: 'E_INVALID_INPUT', message: `工序 ${step.opNo} 名称不能为空` };
    }
    if (typeof step.workCenter !== 'string' || step.workCenter.trim().length === 0) {
      return { code: 'E_INVALID_INPUT', message: `工序 ${step.opNo} 工作中心不能为空` };
    }
    if (
      typeof step.standardMinutes !== 'number' ||
      !Number.isFinite(step.standardMinutes) ||
      step.standardMinutes <= 0
    ) {
      return {
        code: 'E_INVALID_INPUT',
        message: `工序 ${step.opNo} 标准工时必须为正数`,
      };
    }
  }
  return null;
}

/** 幂等键：同一 routeCode 视为同一草稿 */
export function draftKey(input: CreateProcessRouteDraftInput): string {
  return input.routeCode.trim().toUpperCase();
}

// ---------------------------------------------------------------------------
// handler: 编排 + 错误码
// ---------------------------------------------------------------------------

export interface ProcessRouteDraftHandler {
  load(): Promise<Result<readonly ProcessRouteDraft[]>>;
  create(input: unknown): Promise<Result<ProcessRouteDraft>>;
}

export function createProcessRouteDraftHandler(
  repo: ProcessRouteDraftRepo,
): ProcessRouteDraftHandler {
  return {
    async load(): Promise<Result<readonly ProcessRouteDraft[]>> {
      try {
        const items = await repo.list();
        return { ok: true, value: items };
      } catch (err) {
        return {
          ok: false,
          error: {
            code: 'E_NETWORK',
            message: err instanceof Error ? err.message : '加载失败',
          },
        };
      }
    },

    async create(input: unknown): Promise<Result<ProcessRouteDraft>> {
      const invalid = validateCreateInput(input);
      if (invalid) {
        return { ok: false, error: invalid };
      }
      const payload = input as CreateProcessRouteDraftInput;
      try {
        const created = await repo.create({
          routeCode: payload.routeCode.trim().toUpperCase(),
          routeName: payload.routeName.trim(),
          steps: payload.steps.map((s) => ({
            opNo: s.opNo.trim(),
            name: s.name.trim(),
            workCenter: s.workCenter.trim(),
            standardMinutes: s.standardMinutes,
          })),
        });
        return { ok: true, value: created };
      } catch (err) {
        const message = err instanceof Error ? err.message : '创建失败';
        const code: ProcessRouteErrorCode = /409|duplicate/i.test(message)
          ? 'E_DUPLICATE_ROUTE_CODE'
          : 'E_SERVER';
        return { ok: false, error: { code, message } };
      }
    },
  };
}

// ---------------------------------------------------------------------------
// 页面组件
// ---------------------------------------------------------------------------

export interface ProcessRouteDraftPageProps {
  /** 注入 handler，便于测试；默认使用 fetch 客户端接真 API */
  readonly handler?: ProcessRouteDraftHandler;
}

const DEFAULT_STEP: ProcessRouteStep = {
  opNo: 'OP10',
  name: '',
  workCenter: '',
  standardMinutes: 1,
};

export function ProcessRouteDraftPage(
  props: ProcessRouteDraftPageProps,
): React.ReactElement {
  const handler = useMemo<ProcessRouteDraftHandler>(
    () =>
      props.handler ??
      createProcessRouteDraftHandler(createProcessRouteDraftRepo(createFetchHttpClient())),
    [props.handler],
  );

  const [drafts, setDrafts] = useState<readonly ProcessRouteDraft[]>([]);
  const [routeCode, setRouteCode] = useState<string>('');
  const [routeName, setRouteName] = useState<string>('');
  const [steps, setSteps] = useState<readonly ProcessRouteStep[]>([DEFAULT_STEP]);
  const [error, setError] = useState<ProcessRouteError | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const refresh = useCallback(async (): Promise<void> => {
    setLoading(true);
    const res = await handler.load();
    setLoading(false);
    if (res.ok) {
      setDrafts(res.value);
      setError(null);
    } else {
      setError(res.error);
    }
  }, [handler]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const updateStep = useCallback(
    (index: number, patch: Partial<ProcessRouteStep>): void => {
      setSteps((prev) =>
        prev.map((s, i) => (i === index ? { ...s, ...patch } : s)),
      );
    },
    [],
  );

  const addStep = useCallback((): void => {
    setSteps((prev) => [
      ...prev,
      {
        opNo: `OP${(prev.length + 1) * 10}`,
        name: '',
        workCenter: '',
        standardMinutes: 1,
      },
    ]);
  }, []);

  const removeStep = useCallback((index: number): void => {
    setSteps((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)));
  }, []);

  const submit = useCallback(async (): Promise<void> => {
    const input: CreateProcessRouteDraftInput = { routeCode, routeName, steps };
    const res = await handler.create(input);
    if (res.ok) {
      setError(null);
      setRouteCode('');
      setRouteName('');
      setSteps([DEFAULT_STEP]);
      await refresh();
    } else {
      setError(res.error);
    }
  }, [handler, routeCode, routeName, steps, refresh]);

  return (
    <div className="process-route-draft-page" data-testid="processRouteDraftPage">
      <header className="page-header">
        <h1>工序路线草稿</h1>
        <button type="button" onClick={() => void refresh()} disabled={loading}>
          {loading ? '刷新中…' : '刷新'}
        </button>
      </header>

      {error ? (
        <div className="error-banner" role="alert" data-testid="errorBanner">
          [{error.code}] {error.message}
        </div>
      ) : null}

      <section className="draft-form">
        <label>
          路线编码
          <input
            value={routeCode}
            onChange={(e) => setRouteCode(e.target.value)}
            placeholder="如 ROUTE_A01"
            data-testid="routeCodeInput"
          />
        </label>
        <label>
          路线名称
          <input
            value={routeName}
            onChange={(e) => setRouteName(e.target.value)}
            placeholder="如 主装配路线"
            data-testid="routeNameInput"
          />
        </label>

        <table className="steps-table">
          <thead>
            <tr>
              <th>工序号</th>
              <th>工序名称</th>
              <th>工作中心</th>
              <th>标准工时(分)</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {steps.map((step, index) => (
              <tr key={`${step.opNo}-${index}`}>
                <td>
                  <input
                    value={step.opNo}
                    onChange={(e) => updateStep(index, { opNo: e.target.value })}
                  />
                </td>
                <td>
                  <input
                    value={step.name}
                    onChange={(e) => updateStep(index, { name: e.target.value })}
                  />
                </td>
                <td>
                  <input
                    value={step.workCenter}
                    onChange={(e) => updateStep(index, { workCenter: e.target.value })}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    min={0.1}
                    step={0.1}
                    value={step.standardMinutes}
                    onChange={(e) =>
                      updateStep(index, { standardMinutes: Number(e.target.value) })
                    }
                  />
                </td>
                <td>
                  <button type="button" onClick={() => removeStep(index)}>
                    删除
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="form-actions">
          <button type="button" onClick={addStep}>
            添加工序
          </button>
          <button type="button" onClick={() => void submit()} data-testid="submitButton">
            保存草稿
          </button>
        </div>
      </section>

      <section className="draft-list">
        <h2>草稿列表</h2>
        {drafts.length === 0 ? (
          <p data-testid="emptyHint">暂无草稿</p>
        ) : (
          <ul>
            {drafts.map((d) => (
              <li key={d.id} data-testid={`draft-${d.id}`}>
                <strong>{d.routeCode}</strong> {d.routeName}（{d.status}，
                {d.steps.length} 道工序）
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default ProcessRouteDraftPage;
