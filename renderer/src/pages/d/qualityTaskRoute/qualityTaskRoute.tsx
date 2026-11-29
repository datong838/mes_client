import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.qualityTaskRoute — 检验与质量处置 任务路由页面
 *
 * 页面职责：
 *  - 展示质量任务（检验任务 / 质量处置任务）列表
 *  - 支持按状态、类型筛选
 *  - 支持提交检验结果（inspection.submitResult）与关闭质量案例（qualityCase.close）
 *  - 支持选择消费者（quality.prepareConsumerSelection）
 *
 * 数据访问通过类型化 HTTP 客户端（T-D2-api-client）接真 API，不 mock。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type QualityTaskKind = 'inspection' | 'qualityCase';

export type QualityTaskStatus =
  | 'pending'
  | 'inProgress'
  | 'submitted'
  | 'closed'
  | 'failed';

export interface QualityTask {
  id: string;
  code: string;
  kind: QualityTaskKind;
  title: string;
  status: QualityTaskStatus;
  assignee: string | null;
  dueAt: string | null;
  updatedAt: string;
}

export interface QualityTaskListQuery {
  kind?: QualityTaskKind;
  status?: QualityTaskStatus;
  keyword?: string;
  page?: number;
  pageSize?: number;
}

export interface QualityTaskListResult {
  items: QualityTask[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SubmitInspectionResultInput {
  taskId: string;
  result: 'pass' | 'fail';
  remark?: string;
  idempotencyKey: string;
}

export interface CloseQualityCaseInput {
  taskId: string;
  conclusion: string;
  idempotencyKey: string;
}

export interface PrepareConsumerSelectionInput {
  taskId: string;
  consumerIds: string[];
}

export interface PrepareConsumerSelectionResult {
  taskId: string;
  selectedConsumerIds: string[];
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const QualityTaskRouteErrorCode = {
  INVALID_QUERY: 'QUALITY_TASK_ROUTE_INVALID_QUERY',
  INVALID_SUBMIT_INPUT: 'QUALITY_TASK_ROUTE_INVALID_SUBMIT_INPUT',
  INVALID_CLOSE_INPUT: 'QUALITY_TASK_ROUTE_INVALID_CLOSE_INPUT',
  INVALID_CONSUMER_INPUT: 'QUALITY_TASK_ROUTE_INVALID_CONSUMER_INPUT',
  DUPLICATE_SUBMIT: 'QUALITY_TASK_ROUTE_DUPLICATE_SUBMIT',
  API_FAILURE: 'QUALITY_TASK_ROUTE_API_FAILURE',
} as const;

export type QualityTaskRouteErrorCodeValue =
  (typeof QualityTaskRouteErrorCode)[keyof typeof QualityTaskRouteErrorCode];

export class QualityTaskRouteError extends Error {
  public readonly code: QualityTaskRouteErrorCodeValue;
  public readonly details?: unknown;

  constructor(
    code: QualityTaskRouteErrorCodeValue,
    message: string,
    details?: unknown,
  ) {
    super(message);
    this.name = 'QualityTaskRouteError';
    this.code = code;
    this.details = details;
  }
}

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端接口（由 T-D2-api-client 提供实现）
// ---------------------------------------------------------------------------

export interface TypedHttpClient {
  get<TResponse>(path: string, query?: Record<string, unknown>): Promise<TResponse>;
  post<TResponse>(path: string, body?: unknown): Promise<TResponse>;
}

// ---------------------------------------------------------------------------
// 输入校验
// ---------------------------------------------------------------------------

const TASK_KINDS: readonly QualityTaskKind[] = ['inspection', 'qualityCase'];
const TASK_STATUSES: readonly QualityTaskStatus[] = [
  'pending',
  'inProgress',
  'submitted',
  'closed',
  'failed',
];

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validateListQuery(query: QualityTaskListQuery): QualityTaskListQuery {
  if (query.kind !== undefined && !TASK_KINDS.includes(query.kind)) {
    throw new QualityTaskRouteError(
      QualityTaskRouteErrorCode.INVALID_QUERY,
      `非法的任务类型: ${String(query.kind)}`,
      { kind: query.kind },
    );
  }
  if (query.status !== undefined && !TASK_STATUSES.includes(query.status)) {
    throw new QualityTaskRouteError(
      QualityTaskRouteErrorCode.INVALID_QUERY,
      `非法的任务状态: ${String(query.status)}`,
      { status: query.status },
    );
  }
  if (query.page !== undefined && (!Number.isInteger(query.page) || query.page < 1)) {
    throw new QualityTaskRouteError(
      QualityTaskRouteErrorCode.INVALID_QUERY,
      'page 必须为 >= 1 的整数',
      { page: query.page },
    );
  }
  if (
    query.pageSize !== undefined &&
    (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200)
  ) {
    throw new QualityTaskRouteError(
      QualityTaskRouteErrorCode.INVALID_QUERY,
      'pageSize 必须为 1..200 的整数',
      { pageSize: query.pageSize },
    );
  }
  return {
    kind: query.kind,
    status: query.status,
    keyword: query.keyword?.trim() || undefined,
    page: query.page ?? 1,
    pageSize: query.pageSize ?? 20,
  };
}

export function validateSubmitInspectionInput(
  input: SubmitInspectionResultInput,
): SubmitInspectionResultInput {
  if (!isNonEmptyString(input.taskId)) {
    throw new QualityTaskRouteError(
      QualityTaskRouteErrorCode.INVALID_SUBMIT_INPUT,
      'taskId 不能为空',
    );
  }
  if (input.result !== 'pass' && input.result !== 'fail') {
    throw new QualityTaskRouteError(
      QualityTaskRouteErrorCode.INVALID_SUBMIT_INPUT,
      `非法的检验结果: ${String(input.result)}`,
      { result: input.result },
    );
  }
  if (!isNonEmptyString(input.idempotencyKey)) {
    throw new QualityTaskRouteError(
      QualityTaskRouteErrorCode.INVALID_SUBMIT_INPUT,
      'idempotencyKey 不能为空',
    );
  }
  return {
    taskId: input.taskId.trim(),
    result: input.result,
    remark: input.remark?.trim() || undefined,
    idempotencyKey: input.idempotencyKey.trim(),
  };
}

export function validateCloseQualityCaseInput(
  input: CloseQualityCaseInput,
): CloseQualityCaseInput {
  if (!isNonEmptyString(input.taskId)) {
    throw new QualityTaskRouteError(
      QualityTaskRouteErrorCode.INVALID_CLOSE_INPUT,
      'taskId 不能为空',
    );
  }
  if (!isNonEmptyString(input.conclusion)) {
    throw new QualityTaskRouteError(
      QualityTaskRouteErrorCode.INVALID_CLOSE_INPUT,
      'conclusion 不能为空',
    );
  }
  if (!isNonEmptyString(input.idempotencyKey)) {
    throw new QualityTaskRouteError(
      QualityTaskRouteErrorCode.INVALID_CLOSE_INPUT,
      'idempotencyKey 不能为空',
    );
  }
  return {
    taskId: input.taskId.trim(),
    conclusion: input.conclusion.trim(),
    idempotencyKey: input.idempotencyKey.trim(),
  };
}

export function validatePrepareConsumerSelectionInput(
  input: PrepareConsumerSelectionInput,
): PrepareConsumerSelectionInput {
  if (!isNonEmptyString(input.taskId)) {
    throw new QualityTaskRouteError(
      QualityTaskRouteErrorCode.INVALID_CONSUMER_INPUT,
      'taskId 不能为空',
    );
  }
  if (!Array.isArray(input.consumerIds) || input.consumerIds.length === 0) {
    throw new QualityTaskRouteError(
      QualityTaskRouteErrorCode.INVALID_CONSUMER_INPUT,
      'consumerIds 不能为空数组',
    );
  }
  const ids = input.consumerIds.map((id) => (typeof id === 'string' ? id.trim() : ''));
  if (ids.some((id) => id.length === 0)) {
    throw new QualityTaskRouteError(
      QualityTaskRouteErrorCode.INVALID_CONSUMER_INPUT,
      'consumerIds 含空值',
    );
  }
  return { taskId: input.taskId.trim(), consumerIds: ids };
}

// ---------------------------------------------------------------------------
// 幂等键生成
// ---------------------------------------------------------------------------

let idempotencySeq = 0;

export function createIdempotencyKey(prefix: string): string {
  idempotencySeq += 1;
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${idempotencySeq}-${rand}`;
}

// ---------------------------------------------------------------------------
// Service 层：业务编排（接真 API）
// ---------------------------------------------------------------------------

export interface QualityTaskRouteService {
  listTasks(query: QualityTaskListQuery): Promise<QualityTaskListResult>;
  submitInspectionResult(
    input: SubmitInspectionResultInput,
  ): Promise<{ taskId: string; status: QualityTaskStatus }>;
  closeQualityCase(
    input: CloseQualityCaseInput,
  ): Promise<{ taskId: string; status: QualityTaskStatus }>;
  prepareConsumerSelection(
    input: PrepareConsumerSelectionInput,
  ): Promise<PrepareConsumerSelectionResult>;
}

export function createQualityTaskRouteService(
  http: TypedHttpClient,
): QualityTaskRouteService {
  const submittedKeys = new Set<string>();
  const closedKeys = new Set<string>();

  return {
    async listTasks(query: QualityTaskListQuery): Promise<QualityTaskListResult> {
      const valid = validateListQuery(query);
      try {
        const res = await http.get<QualityTaskListResult>(
          '/api/quality/task-route/tasks',
          {
            kind: valid.kind,
            status: valid.status,
            keyword: valid.keyword,
            page: valid.page,
            pageSize: valid.pageSize,
          },
        );
        if (!res || !Array.isArray(res.items)) {
          throw new QualityTaskRouteError(
            QualityTaskRouteErrorCode.API_FAILURE,
            '任务列表响应格式非法',
            res,
          );
        }
        return res;
      } catch (err) {
        if (err instanceof QualityTaskRouteError) throw err;
        throw new QualityTaskRouteError(
          QualityTaskRouteErrorCode.API_FAILURE,
          '拉取质量任务列表失败',
          err,
        );
      }
    },

    async submitInspectionResult(
      input: SubmitInspectionResultInput,
    ): Promise<{ taskId: string; status: QualityTaskStatus }> {
      const valid = validateSubmitInspectionInput(input);
      if (submittedKeys.has(valid.idempotencyKey)) {
        throw new QualityTaskRouteError(
          QualityTaskRouteErrorCode.DUPLICATE_SUBMIT,
          '重复提交检验结果',
          { idempotencyKey: valid.idempotencyKey },
        );
      }
      try {
        const res = await http.post<{ taskId: string; status: QualityTaskStatus }>(
          '/api/inspection/submit-result',
          valid,
        );
        submittedKeys.add(valid.idempotencyKey);
        return res;
      } catch (err) {
        if (err instanceof QualityTaskRouteError) throw err;
        throw new QualityTaskRouteError(
          QualityTaskRouteErrorCode.API_FAILURE,
          '提交检验结果失败',
          err,
        );
      }
    },

    async closeQualityCase(
      input: CloseQualityCaseInput,
    ): Promise<{ taskId: string; status: QualityTaskStatus }> {
      const valid = validateCloseQualityCaseInput(input);
      if (closedKeys.has(valid.idempotencyKey)) {
        throw new QualityTaskRouteError(
          QualityTaskRouteErrorCode.DUPLICATE_SUBMIT,
          '重复关闭质量案例',
          { idempotencyKey: valid.idempotencyKey },
        );
      }
      try {
        const res = await http.post<{ taskId: string; status: QualityTaskStatus }>(
          '/api/quality-case/close',
          valid,
        );
        closedKeys.add(valid.idempotencyKey);
        return res;
      } catch (err) {
        if (err instanceof QualityTaskRouteError) throw err;
        throw new QualityTaskRouteError(
          QualityTaskRouteErrorCode.API_FAILURE,
          '关闭质量案例失败',
          err,
        );
      }
    },

    async prepareConsumerSelection(
      input: PrepareConsumerSelectionInput,
    ): Promise<PrepareConsumerSelectionResult> {
      const valid = validatePrepareConsumerSelectionInput(input);
      try {
        return await http.post<PrepareConsumerSelectionResult>(
          '/api/quality/prepare-consumer-selection',
          valid,
        );
      } catch (err) {
        if (err instanceof QualityTaskRouteError) throw err;
        throw new QualityTaskRouteError(
          QualityTaskRouteErrorCode.API_FAILURE,
          '准备消费者选择失败',
          err,
        );
      }
    },
  };
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

export const STATUS_LABEL: Record<QualityTaskStatus, string> = {
  pending: '待处理',
  inProgress: '处理中',
  submitted: '已提交',
  closed: '已关闭',
  failed: '失败',
};

export const KIND_LABEL: Record<QualityTaskKind, string> = {
  inspection: '检验任务',
  qualityCase: '质量处置',
};

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface QualityTaskRoutePageProps {
  http: TypedHttpClient;
}

export function QualityTaskRoutePage(
  props: QualityTaskRoutePageProps,
): React.ReactElement {
  const { http } = props;
  const service = useMemo(() => createQualityTaskRouteService(http), [http]);

  const [kind, setKind] = useState<QualityTaskKind | ''>('');
  const [status, setStatus] = useState<QualityTaskStatus | ''>('');
  const [keyword, setKeyword] = useState('');
  const [items, setItems] = useState<QualityTask[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await service.listTasks({
        kind: kind || undefined,
        status: status || undefined,
        keyword: keyword || undefined,
        page: 1,
        pageSize: 20,
      });
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [service, kind, status, keyword]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmitInspection = useCallback(
    async (task: QualityTask, result: 'pass' | 'fail') => {
      setError(null);
      setNotice(null);
      try {
        await service.submitInspectionResult({
          taskId: task.id,
          result,
          idempotencyKey: createIdempotencyKey(`insp-${task.id}`),
        });
        setNotice(`任务 ${task.code} 检验结果已提交`);
        await load();
      } catch (err) {
        setError(err instanceof Error ? err.message : '提交失败');
      }
    },
    [service, load],
  );

  const handleCloseCase = useCallback(
    async (task: QualityTask) => {
      setError(null);
      setNotice(null);
      try {
        await service.closeQualityCase({
          taskId: task.id,
          conclusion: '处置完成',
          idempotencyKey: createIdempotencyKey(`close-${task.id}`),
        });
        setNotice(`质量案例 ${task.code} 已关闭`);
        await load();
      } catch (err) {
        setError(err instanceof Error ? err.message : '关闭失败');
      }
    },
    [service, load],
  );

  return (
    <div className="quality-task-route-page" data-testid="quality-task-route-page">
      <header className="quality-task-route-page__header">
        <h1>检验与质量处置</h1>
        <p className="quality-task-route-page__subtitle">
          共 {total} 条质量任务
        </p>
      </header>

      <section className="quality-task-route-page__filters">
        <label>
          类型
          <select
            data-testid="filter-kind"
            value={kind}
            onChange={(e) => setKind(e.target.value as QualityTaskKind | '')}
          >
            <option value="">全部</option>
            <option value="inspection">检验任务</option>
            <option value="qualityCase">质量处置</option>
          </select>
        </label>
        <label>
          状态
          <select
            data-testid="filter-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as QualityTaskStatus | '')}
          >
            <option value="">全部</option>
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
        <label>
          关键字
          <input
            data-testid="filter-keyword"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="任务编号 / 标题"
          />
        </label>
        <button type="button" data-testid="btn-refresh" onClick={() => void load()}>
          刷新
        </button>
      </section>

      {error ? (
        <div className="quality-task-route-page__error" role="alert" data-testid="page-error">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="quality-task-route-page__notice" data-testid="page-notice">
          {notice}
        </div>
      ) : null}

      <table className="quality-task-route-page__table" data-testid="task-table">
        <thead>
          <tr>
            <th>编号</th>
            <th>类型</th>
            <th>标题</th>
            <th>状态</th>
            <th>负责人</th>
            <th>截止时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={7} data-testid="loading-row">
                加载中…
              </td>
            </tr>
          ) : items.length === 0 ? (
            <tr>
              <td colSpan={7} data-testid="empty-row">
                暂无质量任务
              </td>
            </tr>
          ) : (
            items.map((task) => (
              <tr key={task.id} data-testid={`task-row-${task.id}`}>
                <td>{task.code}</td>
                <td>{KIND_LABEL[task.kind]}</td>
                <td>{task.title}</td>
                <td>{STATUS_LABEL[task.status]}</td>
                <td>{task.assignee ?? '-'}</td>
                <td>{task.dueAt ?? '-'}</td>
                <td>
                  {task.kind === 'inspection' && task.status !== 'closed' ? (
                    <>
                      <button
                        type="button"
                        data-testid={`btn-pass-${task.id}`}
                        onClick={() => void handleSubmitInspection(task, 'pass')}
                      >
                        合格
                      </button>
                      <button
                        type="button"
                        data-testid={`btn-fail-${task.id}`}
                        onClick={() => void handleSubmitInspection(task, 'fail')}
                      >
                        不合格
                      </button>
                    </>
                  ) : null}
                  {task.kind === 'qualityCase' && task.status !== 'closed' ? (
                    <button
                      type="button"
                      data-testid={`btn-close-${task.id}`}
                      onClick={() => void handleCloseCase(task)}
                    >
                      关闭案例
                    </button>
                  ) : null}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default QualityTaskRoutePage;
