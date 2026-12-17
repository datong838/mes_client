import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * T-D-productionTaskRoute
 * 页面：生产任务与现场报工（模块 TNET / 域 page）
 *
 * 说明：
 * - 通过注入的 apiClient（T-D2-api-client 类型化 HTTP 客户端）访问真实 API，不做 mock。
 * - 页面内包含 handler（入参校验 + 编排）、service（业务规则）、repo（数据访问）三层，
 *   以纯函数形式导出，便于 vitest 直接测试。
 */

/* ------------------------------------------------------------------ */
/* 领域类型                                                            */
/* ------------------------------------------------------------------ */

export type ProductionTaskStatus = 'PENDING' | 'IN_PROGRESS' | 'REPORTED' | 'CLOSED';

export interface ProductionTask {
  taskId: string;
  taskNo: string;
  productCode: string;
  productName: string;
  planQty: number;
  reportedQty: number;
  status: ProductionTaskStatus;
  routeCode: string;
  workshop: string;
  plannedStartAt: string;
  plannedEndAt: string;
}

export interface ProductionTaskPageQuery {
  keyword?: string;
  status?: ProductionTaskStatus | 'ALL';
  pageNo: number;
  pageSize: number;
}

export interface ProductionTaskPageResult {
  items: ProductionTask[];
  total: number;
  pageNo: number;
  pageSize: number;
}

export interface ReportWorkInput {
  taskId: string;
  reportQty: number;
  operator: string;
  reportAt: string;
  remark?: string;
}

export interface ReportWorkResult {
  taskId: string;
  reportedQty: number;
  status: ProductionTaskStatus;
  reportId: string;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现） */
export interface ApiClient {
  get<T>(url: string, params?: Record<string, unknown>): Promise<T>;
  post<T>(url: string, body?: unknown): Promise<T>;
}

/* ------------------------------------------------------------------ */
/* 错误码                                                              */
/* ------------------------------------------------------------------ */

export type PageErrorCode =
  | 'INVALID_PAGE_NO'
  | 'INVALID_PAGE_SIZE'
  | 'INVALID_STATUS'
  | 'INVALID_TASK_ID'
  | 'INVALID_REPORT_QTY'
  | 'INVALID_OPERATOR'
  | 'INVALID_REPORT_AT'
  | 'QTY_EXCEEDS_PLAN'
  | 'TASK_NOT_REPORTABLE'
  | 'DUPLICATE_SUBMIT'
  | 'API_ERROR';

export class PageError extends Error {
  public readonly code: PageErrorCode;
  constructor(code: PageErrorCode, message: string) {
    super(message);
    this.name = 'PageError';
    this.code = code;
  }
}

/* ------------------------------------------------------------------ */
/* repo 层：数据访问（真实 API）                                        */
/* ------------------------------------------------------------------ */

export const PRODUCTION_TASK_PAGE_URL = '/api/tnet/production/task/page';
export const PRODUCTION_TASK_REPORT_URL = '/api/tnet/production/task/report';

export interface ProductionTaskRepo {
  fetchPage(query: ProductionTaskPageQuery): Promise<ProductionTaskPageResult>;
  submitReport(input: ReportWorkInput): Promise<ReportWorkResult>;
}

export function createProductionTaskRepo(api: ApiClient): ProductionTaskRepo {
  return {
    async fetchPage(query: ProductionTaskPageQuery): Promise<ProductionTaskPageResult> {
      const raw = await api.get<ProductionTaskPageResult>(PRODUCTION_TASK_PAGE_URL, {
        keyword: query.keyword ?? '',
        status: query.status ?? 'ALL',
        pageNo: query.pageNo,
        pageSize: query.pageSize,
      });
      return {
        items: Array.isArray(raw.items) ? raw.items : [],
        total: typeof raw.total === 'number' ? raw.total : 0,
        pageNo: typeof raw.pageNo === 'number' ? raw.pageNo : query.pageNo,
        pageSize: typeof raw.pageSize === 'number' ? raw.pageSize : query.pageSize,
      };
    },
    async submitReport(input: ReportWorkInput): Promise<ReportWorkResult> {
      return api.post<ReportWorkResult>(PRODUCTION_TASK_REPORT_URL, input);
    },
  };
}

/* ------------------------------------------------------------------ */
/* service 层：业务规则                                                */
/* ------------------------------------------------------------------ */

const VALID_STATUSES: ReadonlyArray<ProductionTaskStatus | 'ALL'> = [
  'ALL',
  'PENDING',
  'IN_PROGRESS',
  'REPORTED',
  'CLOSED',
];

const REPORTABLE_STATUSES: ReadonlyArray<ProductionTaskStatus> = ['PENDING', 'IN_PROGRESS'];

export function validatePageQuery(query: ProductionTaskPageQuery): void {
  if (!Number.isInteger(query.pageNo) || query.pageNo < 1) {
    throw new PageError('INVALID_PAGE_NO', 'pageNo 必须为 >=1 的整数');
  }
  if (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200) {
    throw new PageError('INVALID_PAGE_SIZE', 'pageSize 必须为 1..200 的整数');
  }
  if (query.status !== undefined && !VALID_STATUSES.includes(query.status)) {
    throw new PageError('INVALID_STATUS', `非法状态: ${String(query.status)}`);
  }
}

export function validateReportInput(input: ReportWorkInput): void {
  if (typeof input.taskId !== 'string' || input.taskId.trim().length === 0) {
    throw new PageError('INVALID_TASK_ID', 'taskId 不能为空');
  }
  if (!Number.isInteger(input.reportQty) || input.reportQty <= 0) {
    throw new PageError('INVALID_REPORT_QTY', 'reportQty 必须为正整数');
  }
  if (typeof input.operator !== 'string' || input.operator.trim().length === 0) {
    throw new PageError('INVALID_OPERATOR', 'operator 不能为空');
  }
  if (typeof input.reportAt !== 'string' || Number.isNaN(Date.parse(input.reportAt))) {
    throw new PageError('INVALID_REPORT_AT', 'reportAt 必须为合法时间字符串');
  }
}

export function assertReportable(task: ProductionTask, reportQty: number): void {
  if (!REPORTABLE_STATUSES.includes(task.status)) {
    throw new PageError('TASK_NOT_REPORTABLE', `任务 ${task.taskNo} 当前状态不可报工: ${task.status}`);
  }
  if (task.reportedQty + reportQty > task.planQty) {
    throw new PageError(
      'QTY_EXCEEDS_PLAN',
      `报工数量超出计划: 已报 ${task.reportedQty} + 本次 ${reportQty} > 计划 ${task.planQty}`,
    );
  }
}

/** 幂等键：同一任务 + 同一操作人 + 同一报工时间视为重复提交 */
export function buildIdempotencyKey(input: ReportWorkInput): string {
  return `${input.taskId}::${input.operator.trim()}::${input.reportAt}`;
}

/* ------------------------------------------------------------------ */
/* handler 层：入参校验 + 编排                                         */
/* ------------------------------------------------------------------ */

export interface PageHandlerDeps {
  repo: ProductionTaskRepo;
}

export interface PageHandler {
  loadPage(query: ProductionTaskPageQuery): Promise<ProductionTaskPageResult>;
  reportWork(input: ReportWorkInput, task: ProductionTask): Promise<ReportWorkResult>;
}

export function createPageHandler(deps: PageHandlerDeps): PageHandler {
  const submitted = new Set<string>();

  return {
    async loadPage(query: ProductionTaskPageQuery): Promise<ProductionTaskPageResult> {
      validatePageQuery(query);
      try {
        return await deps.repo.fetchPage(query);
      } catch (err) {
        if (err instanceof PageError) throw err;
        throw new PageError('API_ERROR', `加载生产任务失败: ${(err as Error).message}`);
      }
    },

    async reportWork(input: ReportWorkInput, task: ProductionTask): Promise<ReportWorkResult> {
      validateReportInput(input);
      if (task.taskId !== input.taskId) {
        throw new PageError('INVALID_TASK_ID', '任务与报工目标不一致');
      }
      assertReportable(task, input.reportQty);

      const key = buildIdempotencyKey(input);
      if (submitted.has(key)) {
        throw new PageError('DUPLICATE_SUBMIT', '重复提交：该报工已提交');
      }
      submitted.add(key);

      try {
        return await deps.repo.submitReport(input);
      } catch (err) {
        submitted.delete(key);
        if (err instanceof PageError) throw err;
        throw new PageError('API_ERROR', `报工失败: ${(err as Error).message}`);
      }
    },
  };
}

/* ------------------------------------------------------------------ */
/* React 页面                                                          */
/* ------------------------------------------------------------------ */

export interface ProductionTaskRouteProps {
  apiClient: ApiClient;
}

const STATUS_LABEL: Record<ProductionTaskStatus, string> = {
  PENDING: '待开工',
  IN_PROGRESS: '进行中',
  REPORTED: '已报工',
  CLOSED: '已关闭',
};

export function ProductionTaskRoute(props: ProductionTaskRouteProps): JSX.Element {
  const handler = useMemo(() => createPageHandler({ repo: createProductionTaskRepo(props.apiClient) }), [props.apiClient]);

  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<ProductionTaskStatus | 'ALL'>('ALL');
  const [pageNo, setPageNo] = useState(1);
  const [pageSize] = useState(20);
  const [result, setResult] = useState<ProductionTaskPageResult>({ items: [], total: 0, pageNo: 1, pageSize: 20 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<ProductionTask | null>(null);
  const [reportQty, setReportQty] = useState('1');
  const [operator, setOperator] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await handler.loadPage({ keyword, status, pageNo, pageSize });
      setResult(data);
    } catch (err) {
      setError(err instanceof PageError ? `${err.code}: ${err.message}` : String(err));
    } finally {
      setLoading(false);
    }
  }, [handler, keyword, status, pageNo, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const onSubmitReport = useCallback(async () => {
    if (!selected) {
      setError('请先选择一条生产任务');
      return;
    }
    setMessage(null);
    setError(null);
    try {
      const res = await handler.reportWork(
        {
          taskId: selected.taskId,
          reportQty: Number(reportQty),
          operator,
          reportAt: new Date().toISOString(),
        },
        selected,
      );
      setMessage(`报工成功：${res.reportId}，累计 ${res.reportedQty}`);
      setSelected(null);
      await load();
    } catch (err) {
      setError(err instanceof PageError ? `${err.code}: ${err.message}` : String(err));
    }
  }, [handler, selected, reportQty, operator, load]);

  const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize));

  return (
    <div data-testid="production-task-route">
      <ProtoPage
        eyebrow="PROD-04 / 生产任务与现场报工"
        title="生产任务与现场报工"
        hint={
          <>
            按任务看计划数、已报数与状态，选中一条即可现场报工。
            报工记的是「实际发生」：产出、耗用、工时；不是「打算做多少」。
          </>
        }
        tabs={[
          { label: '任务与报工（本步骤）', path: '/page/production-task-route', current: true },
          { label: '生产需求派工', path: '/production/demand-allocation' },
          { label: '作业令汇总', path: '/page/work-order-summary' },
          { label: '班组产出与工时', path: '/more/shift-task-progress' },
        ]}
        stepLabel={{ title: '生产链', note: '派工 → 现场执行 → 报工 → 汇总 → 交付' }}
        steps={[
          { title: '派工', owner: '计划', state: 'done' },
          { title: '现场执行', owner: '车间', state: 'current' },
          { title: '报工登记', owner: '操作工' },
          { title: '汇总', owner: '车间 / 财务' },
          { title: '交付', owner: '发运' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '任务', value: `${result.total} 条` },
              {
                label: '进行中',
                value: `${result.items.filter((t) => t.status === 'IN_PROGRESS').length} 条`,
                tone: 'blue',
              },
              { label: '已选', value: selected ? selected.taskNo : '未选择' },
            ]}
          />
        }
      >
      <ProtoSection
        title="生产任务"
        meta={`共 ${result.total} 条`}
        lead="计划数 vs 已报数说明这一单做到哪。选中一条在下方报工——报工后产出归到该任务，不是归到整条产线。"
      >
      <div className="ptr-filters">

      <input
        aria-label="关键字"
        placeholder="任务号 / 产品编码"
        value={keyword}
        onChange={(e) => {
          setKeyword(e.target.value);
          setPageNo(1);
        }}
      />
      <select
        aria-label="状态"
        value={status}
        onChange={(e) => {
          setStatus(e.target.value as ProductionTaskStatus | 'ALL');
          setPageNo(1);
        }}
      >
        <option value="ALL">全部</option>
        <option value="PENDING">待开工</option>
        <option value="IN_PROGRESS">进行中</option>
        <option value="REPORTED">已报工</option>
        <option value="CLOSED">已关闭</option>
      </select>
      <button type="button" onClick={() => void load()} disabled={loading}>
        {loading ? '加载中…' : '查询'}
      </button>
      </div>

      {error ? (
        <div className="notice" role="alert">
          <span>{error}</span>
        </div>
      ) : null}
      {message ? <div className="notice positive">{message}</div> : null}

      <div className="table-scroll">
      <table className="ptr-table">
        <thead>
          <tr>
            <th>任务号</th>
            <th>产品</th>
            <th>工艺路线</th>
            <th>车间</th>
            <th>计划数</th>
            <th>已报数</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {result.items.length === 0 ? (
            <tr>
              <td colSpan={8}>暂无数据</td>
            </tr>
          ) : (
            result.items.map((task) => (
              <tr key={task.taskId} className={selected?.taskId === task.taskId ? 'selected' : ''}>
                <td>{task.taskNo}</td>
                <td>
                  {task.productCode} / {task.productName}
                </td>
                <td>{task.routeCode}</td>
                <td>{task.workshop || '来源缺失'}</td>
                <td>{task.planQty}</td>
                <td>{task.reportedQty}</td>
                <td>{STATUS_LABEL[task.status] ?? (statusLabel(task.status) || '来源缺失')}</td>
                <td>
                  <button type="button" onClick={() => setSelected(task)}>
                    选择报工
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>

      <footer className="ptr-pager">
        <button type="button" disabled={pageNo <= 1} onClick={() => setPageNo((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          第 {result.pageNo} / {totalPages} 页，共 {result.total} 条
        </span>
        <button type="button" disabled={pageNo >= totalPages} onClick={() => setPageNo((p) => p + 1)}>
          下一页
        </button>
      </footer>
      </ProtoSection>

      {selected ? (
        <ProtoSection
          title={`现场报工：${selected.taskNo}`}
          bleed={false}
          lead="报工三组数（产出/耗用/工时）里这里先记产出。报工不是终点是交接点——报完还要质量判定与库存接收。"
        >
          <div className="ptr-report" data-testid="ptr-report-panel">
          <label>
            报工数量
            <input aria-label="报工数量" value={reportQty} onChange={(e) => setReportQty(e.target.value)} />
          </label>
          <label>
            操作人
            <input aria-label="操作人" value={operator} onChange={(e) => setOperator(e.target.value)} />
          </label>
          <button type="button" onClick={() => void onSubmitReport()}>
            提交报工
          </button>
          <button type="button" onClick={() => setSelected(null)}>
            取消
          </button>
          </div>
        </ProtoSection>
      ) : null}

      <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
        <p>
          <strong>报工记实际发生，不记计划。</strong> 计划数只作对照；报工写的是「真做了多少」。两者差多少，就是余量页要处理的。
        </p>
        <p>
          <strong>报工不是终点。</strong> 报完还要过质量判定（合不合格）与库存接收（算不算入库）。报工只是把事实登记下来，接力棒传给下一道。
        </p>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default ProductionTaskRoute;
