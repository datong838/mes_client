import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-N-reporting — 生产报工页面 (模块 TNET / 域 page)
 *
 * 依赖:
 *  - T-D2-api-client: 类型化 HTTP 客户端接真 API (通过注入的 apiClient 使用)
 *  - T-N1-shell: client/renderer/src/shell/n/shell.tsx
 *  - T-F1-workbench-home: client/renderer/src/framework/workbench-home/index.ts
 *  - T-output.createJob: cloud/server/src/output/createJob/output.createJob.handler.ts
 *
 * 本文件同时包含 handler(入参校验+编排) / service(业务) / repo(数据访问) 三层,
 * 每层都有明确的输入校验与错误码。
 */

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端契约 (来自 T-D2-api-client)
// ---------------------------------------------------------------------------

export interface ApiResponse<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: { code: string; message: string };
}

export interface ApiClient {
  get<T>(path: string, query?: Record<string, string | number | boolean>): Promise<ApiResponse<T>>;
  post<T>(path: string, body?: unknown): Promise<ApiResponse<T>>;
}

// ---------------------------------------------------------------------------
// 领域模型
// ---------------------------------------------------------------------------

export type JobStatus = 'pending' | 'running' | 'generated' | 'done' | 'failed';

/**
 * 报工记录行
 *
 * 服务端（/api/tnet/output/jobs，和 page/outputHistory 同一投影）实际给的字段是：
 *   reportNo 日报单号 / reportDate 日期 / lineCode 产线 / orderNo 订单号 /
 *   productCode 产品编码 / productName 产品名 / outputQty 产量 / unit 单位 /
 *   status 状态 / generatedBy 生成人 / generatedAt 生成时间
 * 页面原来按 workOrderNo/quantity/operator/createdAt 取，全都取不到，于是「共 801 条」但每格是空的。
 */
/**
 * 产出批次（/api/tnet/output/jobs 的真实形状）
 *
 * 服务端按「一天一批」聚合报工：jobId=日期、outputKg 产出重量、outputPcs 产出支数、
 * recordCount 报工条数、workerCount 参与人数、status 批次状态。
 * 这里不是「一张报工单」，所以页面列按批次口径给：日期 / 产量 / 支数 / 报工条数 / 人数 / 状态。
 */
export interface JobRecord {
  id?: string;
  jobId: string;
  jobName?: string;
  status: JobStatus;
  outputKg?: number;
  outputPcs?: number;
  recordCount?: number;
  workerCount?: number;
  generatedAt?: string;
  // 新建报工返回的旧字段
  workOrderNo?: string;
  productCode?: string;
  quantity?: number;
  operator?: string;
  createdAt?: string;
}

export interface CreateJobInput {
  workOrderNo: string;
  productCode: string;
  quantity: number;
  operator: string;
}

export interface ReportingListQuery {
  status?: JobStatus;
  keyword?: string;
  page: number;
  pageSize: number;
}

export interface ReportingListResult {
  items: JobRecord[];
  total: number;
  page: number;
  pageSize: number;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ReportingErrorCode = {
  INVALID_INPUT: 'REPORTING_INVALID_INPUT',
  DUPLICATE_SUBMIT: 'REPORTING_DUPLICATE_SUBMIT',
  NETWORK_ERROR: 'REPORTING_NETWORK_ERROR',
  SERVER_ERROR: 'REPORTING_SERVER_ERROR',
} as const;

export type ReportingErrorCodeValue =
  (typeof ReportingErrorCode)[keyof typeof ReportingErrorCode];

export class ReportingError extends Error {
  public readonly code: ReportingErrorCodeValue;
  public readonly details?: unknown;

  constructor(code: ReportingErrorCodeValue, message: string, details?: unknown) {
    super(message);
    this.name = 'ReportingError';
    this.code = code;
    this.details = details;
  }
}

// ---------------------------------------------------------------------------
// repo 层: 数据访问 (接真 API, 不 mock)
// ---------------------------------------------------------------------------

export interface ReportingRepo {
  list(query: ReportingListQuery): Promise<ReportingListResult>;
  create(input: CreateJobInput): Promise<JobRecord>;
}

export function createReportingRepo(api: ApiClient): ReportingRepo {
  return {
    async list(query: ReportingListQuery): Promise<ReportingListResult> {
      const params: Record<string, string | number | boolean> = {
        page: query.page,
        pageSize: query.pageSize,
      };
      if (query.status) params.status = query.status;
      if (query.keyword) params.keyword = query.keyword;

      // 服务端返回裸信封 { items, total }；老写法假设客户端包了 { ok, data }，
      // 拿不到 res.ok 就直接判失败，页面于是永远「共 0 条」。两种形状都认。
      const body = await api.get<ReportingListResult | { ok?: boolean; data?: ReportingListResult; error?: { message?: string } }>(
        '/api/tnet/output/jobs',
        params,
      );
      if (body && typeof (body as { ok?: boolean }).ok === 'boolean') {
        const wrapped = body as { ok: boolean; data?: ReportingListResult; error?: { message?: string } };
        if (!wrapped.ok || !wrapped.data) {
          throw new ReportingError(
            ReportingErrorCode.SERVER_ERROR,
            wrapped.error?.message ?? '加载报工列表失败',
            wrapped.error,
          );
        }
        return wrapped.data;
      }
      return body as unknown as ReportingListResult;
    },

    async create(input: CreateJobInput): Promise<JobRecord> {
      const res = await api.post<JobRecord>('/api/tnet/output/createJob', input);
      if (!res.ok || !res.data) {
        const code =
          res.status === 409
            ? ReportingErrorCode.DUPLICATE_SUBMIT
            : ReportingErrorCode.SERVER_ERROR;
        throw new ReportingError(code, res.error?.message ?? '创建报工任务失败', res.error);
      }
      return res.data;
    },
  };
}

// ---------------------------------------------------------------------------
// service 层: 业务逻辑 (校验 + 幂等去重)
// ---------------------------------------------------------------------------

export interface ReportingService {
  loadList(query: ReportingListQuery): Promise<ReportingListResult>;
  submit(input: CreateJobInput): Promise<JobRecord>;
  resetIdempotency(): void;
}

export function validateCreateJobInput(input: unknown): CreateJobInput {
  if (typeof input !== 'object' || input === null) {
    throw new ReportingError(ReportingErrorCode.INVALID_INPUT, '入参必须是对象');
  }
  const raw = input as Record<string, unknown>;

  const workOrderNo = typeof raw.workOrderNo === 'string' ? raw.workOrderNo.trim() : '';
  if (workOrderNo.length === 0) {
    throw new ReportingError(ReportingErrorCode.INVALID_INPUT, '工单号不能为空', {
      field: 'workOrderNo',
    });
  }

  const productCode = typeof raw.productCode === 'string' ? raw.productCode.trim() : '';
  if (productCode.length === 0) {
    throw new ReportingError(ReportingErrorCode.INVALID_INPUT, '产品编码不能为空', {
      field: 'productCode',
    });
  }

  const quantity = typeof raw.quantity === 'number' ? raw.quantity : Number(raw.quantity);
  if (!Number.isFinite(quantity) || !Number.isInteger(quantity) || quantity <= 0) {
    throw new ReportingError(ReportingErrorCode.INVALID_INPUT, '报工数量必须为正整数', {
      field: 'quantity',
    });
  }

  const operator = typeof raw.operator === 'string' ? raw.operator.trim() : '';
  if (operator.length === 0) {
    throw new ReportingError(ReportingErrorCode.INVALID_INPUT, '操作员不能为空', {
      field: 'operator',
    });
  }

  return { workOrderNo, productCode, quantity, operator };
}

export function validateListQuery(query: unknown): ReportingListQuery {
  if (typeof query !== 'object' || query === null) {
    throw new ReportingError(ReportingErrorCode.INVALID_INPUT, '查询参数必须是对象');
  }
  const raw = query as Record<string, unknown>;

  const page = typeof raw.page === 'number' ? raw.page : Number(raw.page ?? 1);
  if (!Number.isInteger(page) || page < 1) {
    throw new ReportingError(ReportingErrorCode.INVALID_INPUT, 'page 必须为 >=1 的整数', {
      field: 'page',
    });
  }

  const pageSize = typeof raw.pageSize === 'number' ? raw.pageSize : Number(raw.pageSize ?? 20);
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new ReportingError(ReportingErrorCode.INVALID_INPUT, 'pageSize 必须在 1..200 之间', {
      field: 'pageSize',
    });
  }

  const statusRaw = raw.status;
  const allowedStatus: JobStatus[] = ['pending', 'running', 'done', 'failed'];
  let status: JobStatus | undefined;
  if (statusRaw !== undefined && statusRaw !== null && statusRaw !== '') {
    if (typeof statusRaw !== 'string' || !allowedStatus.includes(statusRaw as JobStatus)) {
      throw new ReportingError(ReportingErrorCode.INVALID_INPUT, 'status 取值非法', {
        field: 'status',
      });
    }
    status = statusRaw as JobStatus;
  }

  const keyword = typeof raw.keyword === 'string' ? raw.keyword.trim() : undefined;

  return { page, pageSize, status, keyword: keyword && keyword.length > 0 ? keyword : undefined };
}

function idempotencyKey(input: CreateJobInput): string {
  return [input.workOrderNo, input.productCode, input.quantity, input.operator].join('|');
}

export function createReportingService(repo: ReportingRepo): ReportingService {
  const submitted = new Set<string>();

  return {
    async loadList(query: ReportingListQuery): Promise<ReportingListResult> {
      const valid = validateListQuery(query);
      return repo.list(valid);
    },

    async submit(input: CreateJobInput): Promise<JobRecord> {
      const valid = validateCreateJobInput(input);
      const key = idempotencyKey(valid);
      if (submitted.has(key)) {
        throw new ReportingError(
          ReportingErrorCode.DUPLICATE_SUBMIT,
          '该报工已提交, 请勿重复提交',
          { key },
        );
      }
      submitted.add(key);
      try {
        return await repo.create(valid);
      } catch (err) {
        // 服务端失败时释放幂等锁, 允许重试
        submitted.delete(key);
        throw err;
      }
    },

    resetIdempotency(): void {
      submitted.clear();
    },
  };
}

// ---------------------------------------------------------------------------
// handler 层: 入参校验 + 编排 (供 UI 调用)
// ---------------------------------------------------------------------------

export interface ReportingHandler {
  handleList(query: unknown): Promise<ReportingListResult>;
  handleSubmit(input: unknown): Promise<JobRecord>;
}

export function createReportingHandler(service: ReportingService): ReportingHandler {
  return {
    async handleList(query: unknown): Promise<ReportingListResult> {
      const valid = validateListQuery(query);
      return service.loadList(valid);
    },
    async handleSubmit(input: unknown): Promise<JobRecord> {
      const valid = validateCreateJobInput(input);
      return service.submit(valid);
    },
  };
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface ReportingPageProps {
  apiClient: ApiClient;
}

const STATUS_LABEL: Record<JobStatus, string> = {
  pending: '待处理',
  running: '进行中',
  generated: '已生成',
  done: '已完成',
  failed: '失败',
};

const EMPTY_FORM: CreateJobInput = {
  workOrderNo: '',
  productCode: '',
  quantity: 1,
  operator: '',
};

export function ReportingPage({ apiClient }: ReportingPageProps): React.ReactElement {
  const handler = useMemo<ReportingHandler>(() => {
    const repo = createReportingRepo(apiClient);
    const service = createReportingService(repo);
    return createReportingHandler(service);
  }, [apiClient]);

  const [items, setItems] = useState<JobRecord[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [form, setForm] = useState<CreateJobInput>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const refresh = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const result = await handler.handleList({ page: 1, pageSize: 20 });
      setItems(result.items);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [handler]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      setSubmitting(true);
      setError('');
      try {
        await handler.handleSubmit(form);
        setForm(EMPTY_FORM);
        await refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : '提交失败');
      } finally {
        setSubmitting(false);
      }
    },
    [handler, form, refresh],
  );

  return (
    <div className="tnet-reporting-page" data-testid="tnet-reporting-page">
      <header className="tnet-reporting-header">
        <h1>生产报工</h1>
        <span className="tnet-reporting-total" data-testid="reporting-total">
          共 {total} 条
        </span>
      </header>

      <form className="tnet-reporting-form" onSubmit={(e) => void onSubmit(e)}>
        <label>
          工单号
          <input
            data-testid="input-workOrderNo"
            value={form.workOrderNo}
            onChange={(e) => setForm({ ...form, workOrderNo: e.target.value })}
            placeholder="如 WO-20240101-001"
          />
        </label>
        <label>
          产品编码
          <input
            data-testid="input-productCode"
            value={form.productCode}
            onChange={(e) => setForm({ ...form, productCode: e.target.value })}
            placeholder="如 P-1001"
          />
        </label>
        <label>
          数量
          <input
            data-testid="input-quantity"
            type="number"
            min={1}
            value={form.quantity}
            onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
          />
        </label>
        <label>
          操作员
          <input
            data-testid="input-operator"
            value={form.operator}
            onChange={(e) => setForm({ ...form, operator: e.target.value })}
            placeholder="如 张三"
          />
        </label>
        <button type="submit" data-testid="btn-submit" disabled={submitting}>
          {submitting ? '提交中…' : '提交报工'}
        </button>
      </form>

      {error ? (
        <div className="tnet-reporting-error" role="alert" data-testid="reporting-error">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div data-testid="reporting-loading">加载中…</div>
      ) : (
        <table className="tnet-reporting-table" data-testid="reporting-table">
          <thead>
            <tr>
              <th>产出日期</th>
              <th>批次</th>
              <th className="number">产量(kg)</th>
              <th className="number">支数</th>
              <th className="number">报工条数</th>
              <th className="number">参与人数</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={7} data-testid="reporting-empty">
                  暂无报工记录
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.jobId ?? item.id} data-testid={`reporting-row-${item.jobId ?? item.id}`}>
                  <td>{item.generatedAt ?? item.createdAt ?? '—'}</td>
                  <td>{item.jobName ?? item.jobId ?? '—'}</td>
                  <td className="number">{item.outputKg !== undefined ? item.outputKg : item.quantity ?? '—'}</td>
                  <td className="number">{item.outputPcs ?? '—'}</td>
                  <td className="number">{item.recordCount ?? '—'}</td>
                  <td className="number">{item.workerCount ?? '—'}</td>
                  <td>{STATUS_LABEL[item.status] ?? item.status}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default ReportingPage;
