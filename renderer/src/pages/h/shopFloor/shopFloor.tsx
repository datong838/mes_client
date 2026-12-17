import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';
import { emptyText } from '../../../lib/emptyText.js';

/**
 * H.page.shopFloor —— 本班工序卡 · 生产任务 页面
 *
 * 分层说明（单文件内实现）：
 *  - handler: 入参校验 + 编排（loadShopFloor 校验 query 后调用 service）
 *  - service: 业务聚合（按班次/工序卡汇总生产任务）
 *  - repo:    数据访问（通过类型化 HTTP 客户端访问真实 API，不 mock）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface ShopFloorQuery {
  /** 车间/产线编码，必填 */
  lineCode: string;
  /** 班次：DAY / NIGHT，必填 */
  /** 老库无班次维度；缺省 '' 表示不过滤 */
  shift: 'DAY' | 'NIGHT' | '';
  /** 工序卡号，可选过滤 */
  opCardNo?: string;
}

export interface ProductionTask {
  taskId: string;
  opCardNo: string;
  productCode: string;
  productName: string;
  planQty: number;
  doneQty: number;
  status: 'PENDING' | 'RUNNING' | 'DONE' | 'HOLD' | 'UNKNOWN';
  stationCode: string;
}

export interface ShopFloorResult {
  lineCode: string;
  shift: 'DAY' | 'NIGHT' | '';
  tasks: ProductionTask[];
  totalPlanQty: number;
  totalDoneQty: number;
}

export type ErrorCode =
  | 'INVALID_ARGUMENT'
  | 'NETWORK_ERROR'
  | 'HTTP_ERROR'
  | 'INVALID_RESPONSE';

export class ShopFloorError extends Error {
  readonly code: ErrorCode;
  readonly status?: number;

  constructor(code: ErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'ShopFloorError';
    this.code = code;
    this.status = status;
  }
}

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（T-D2-api-client 约定的最小接口）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | boolean | undefined>): Promise<T>;
}

/** 默认客户端：基于 fetch，接真实 API（不 mock）。 */
export function createFetchHttpClient(baseUrl = ''): HttpClient {
  return {
    async get<T>(
      path: string,
      query?: Record<string, string | number | boolean | undefined>,
    ): Promise<T> {
      const url = new URL(path, baseUrl || 'http://localhost');
      if (query) {
        for (const [k, v] of Object.entries(query)) {
          if (v !== undefined) url.searchParams.set(k, String(v));
        }
      }
      const target = baseUrl ? url.toString() : `${url.pathname}${url.search}`;
      let res: Response;
      try {
        res = await fetch(target, { method: 'GET', headers: { Accept: 'application/json' } });
      } catch (e) {
        throw new ShopFloorError('NETWORK_ERROR', `网络请求失败: ${(e as Error).message}`);
      }
      if (!res.ok) {
        throw new ShopFloorError('HTTP_ERROR', `HTTP ${res.status}`, res.status);
      }
      try {
        return (await res.json()) as T;
      } catch (e) {
        throw new ShopFloorError('INVALID_RESPONSE', `响应解析失败: ${(e as Error).message}`);
      }
    },
  };
}

// ---------------------------------------------------------------------------
// repo：数据访问
// ---------------------------------------------------------------------------

export interface ShopFloorRepo {
  fetchTasks(query: ShopFloorQuery): Promise<ProductionTask[]>;
}

export function createShopFloorRepo(http: HttpClient): ShopFloorRepo {
  return {
    async fetchTasks(query: ShopFloorQuery): Promise<ProductionTask[]> {
      const raw = await http.get<unknown>('/api/tnet/shop-floor/tasks', {
        lineCode: query.lineCode,
        shift: query.shift,
        opCardNo: query.opCardNo,
      });
      return parseTasks(raw);
    },
  };
}

function parseTasks(raw: unknown): ProductionTask[] {
  // 服务端真返回是 { items, total, page, pageSize }；页面原先只认 { tasks }
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as { tasks?: unknown }).tasks)
      ? ((raw as { tasks: unknown[] }).tasks)
      : raw && typeof raw === 'object' && Array.isArray((raw as { items?: unknown }).items)
        ? ((raw as { items: unknown[] }).items)
        : null;
  if (!list) {
    throw new ShopFloorError('INVALID_RESPONSE', '响应缺少 tasks 数组');
  }
  return list.map((item, idx) => parseTask(item, idx));
}

function parseTask(item: unknown, idx: number): ProductionTask {
  if (!item || typeof item !== 'object') {
    throw new ShopFloorError('INVALID_RESPONSE', `tasks[${idx}] 不是对象`);
  }
  const o = item as Record<string, unknown>;
  // 服务端回小写（done/running…），页面按大写枚举渲染；这里只做大小写归一，不改语义
  const rawStatus = String(o.status ?? '').toUpperCase();
  const status: ProductionTask['status'] =
    rawStatus === 'PENDING' || rawStatus === 'RUNNING' || rawStatus === 'DONE' || rawStatus === 'HOLD'
      ? (rawStatus as ProductionTask['status'])
      : 'UNKNOWN'; // 认不出的状态原样留白，不冒充 PENDING
  const task: ProductionTask = {
    taskId: requireString(o.taskId, `tasks[${idx}].taskId`),
    opCardNo: requireString(o.opCardNo, `tasks[${idx}].opCardNo`),
    productCode: requireString(o.productCode, `tasks[${idx}].productCode`),
    productName: requireString(o.productName, `tasks[${idx}].productName`),
    planQty: requireNumber(o.planQty, `tasks[${idx}].planQty`),
    doneQty: requireNumber(o.doneQty, `tasks[${idx}].doneQty`),
    status,
    stationCode: requireString(o.stationCode, `tasks[${idx}].stationCode`),
  };
  return task;
}

function requireString(v: unknown, field: string): string {
  if (typeof v !== 'string' || v.length === 0) {
    throw new ShopFloorError('INVALID_RESPONSE', `${field} 必须为非空字符串`);
  }
  return v;
}

function requireNumber(v: unknown, field: string): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) {
    throw new ShopFloorError('INVALID_RESPONSE', `${field} 必须为非负数字`);
  }
  return v;
}

// ---------------------------------------------------------------------------
// service：业务聚合
// ---------------------------------------------------------------------------

export interface ShopFloorService {
  load(query: ShopFloorQuery): Promise<ShopFloorResult>;
}

export function createShopFloorService(repo: ShopFloorRepo): ShopFloorService {
  return {
    async load(query: ShopFloorQuery): Promise<ShopFloorResult> {
      const tasks = await repo.fetchTasks(query);
      let totalPlanQty = 0;
      let totalDoneQty = 0;
      for (const t of tasks) {
        totalPlanQty += t.planQty;
        totalDoneQty += t.doneQty;
      }
      return {
        lineCode: query.lineCode,
        shift: query.shift,
        tasks,
        totalPlanQty,
        totalDoneQty,
      };
    },
  };
}

// ---------------------------------------------------------------------------
// handler：入参校验 + 编排
// ---------------------------------------------------------------------------

export function validateQuery(input: unknown): ShopFloorQuery {
  if (!input || typeof input !== 'object') {
    throw new ShopFloorError('INVALID_ARGUMENT', '查询参数必须为对象');
  }
  const o = input as Record<string, unknown>;
  // 老系统没有产线/班次维度（work_operation 全 ready、无班组字段），
  // 原来把 lineCode 做成必填会让默认查询直接抛错、页面永远空表。
  // 现在：不填=不过滤；填了也只作为前端条件（服务端按工序汇总，无产线维度）。
  const lineCode = typeof o.lineCode === 'string' ? o.lineCode.trim() : '';
  const shiftRaw = o.shift;
  const shift = shiftRaw === 'DAY' || shiftRaw === 'NIGHT' ? shiftRaw : '';
  const opCardNo = o.opCardNo;
  if (opCardNo !== undefined && (typeof opCardNo !== 'string' || opCardNo.trim().length === 0)) {
    throw new ShopFloorError('INVALID_ARGUMENT', 'opCardNo 若提供必须为非空字符串');
  }
  const query: ShopFloorQuery = { lineCode, shift };
  if (typeof opCardNo === 'string') query.opCardNo = opCardNo.trim();
  return query;
}

export interface ShopFloorHandler {
  handle(input: unknown): Promise<ShopFloorResult>;
}

export function createShopFloorHandler(service: ShopFloorService): ShopFloorHandler {
  return {
    async handle(input: unknown): Promise<ShopFloorResult> {
      const query = validateQuery(input);
      return service.load(query);
    },
  };
}

/** 默认 handler 工厂：接真实 API。 */
export function createDefaultHandler(baseUrl = ''): ShopFloorHandler {
  const http = createFetchHttpClient(baseUrl);
  const repo = createShopFloorRepo(http);
  const service = createShopFloorService(repo);
  return createShopFloorHandler(service);
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface ShopFloorPageProps {
  /** 注入 handler（测试/宿主可替换），默认接真实 API */
  handler?: ShopFloorHandler;
  /** 初始产线编码 */
  initialLineCode?: string;
  /** 初始班次 */
  initialShift?: 'DAY' | 'NIGHT';
}

const STATUS_LABEL: Record<ProductionTask['status'], string> = {
  UNKNOWN: '未知',
  PENDING: '待开工',
  RUNNING: '生产中',
  DONE: '已完成',
  HOLD: '挂起',
};

export function ShopFloorPage(props: ShopFloorPageProps): JSX.Element {
  const { handler, initialLineCode = '', initialShift = 'DAY' } = props;
  const [lineCode, setLineCode] = useState<string>(initialLineCode);
  const [shift, setShift] = useState<'DAY' | 'NIGHT'>(initialShift);
  const [opCardNo, setOpCardNo] = useState<string>('');
  const [result, setResult] = useState<ShopFloorResult | null>(null);
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  /** 是否真的发起过查询：没有查询就报「暂无」等于撒谎 */
  const [queried, setQueried] = useState<boolean>(false);

  const effectiveHandler = useMemo<ShopFloorHandler>(() => handler ?? createDefaultHandler(), [handler]);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const input: Record<string, unknown> = { lineCode, shift };
      if (opCardNo.trim().length > 0) input.opCardNo = opCardNo.trim();
      const data = await effectiveHandler.handle(input);
      setResult(data);
    } catch (e) {
      if (e instanceof ShopFloorError) {
        setError(`[${e.code}] ${e.message}`);
      } else {
        setError(`[UNKNOWN] ${(e as Error).message}`);
      }
      setResult(null);
    } finally {
      setLoading(false);
      setQueried(true);
    }
  }, [effectiveHandler, lineCode, shift, opCardNo]);

  useEffect(() => {
    if (initialLineCode.trim().length > 0) {
      void load();
    }
    // 仅在挂载时按初始参数加载一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="h-shop-floor" data-testid="h-shop-floor">
      <ProtoPage
        eyebrow="PROD-11 / 本班工序卡"
        title="本班工序卡 · 生产任务"
        hint={
          <>
            按产线与班次看这一班要做哪些工序卡、做到哪了。<strong>计划数现有数据全为 0</strong>，所以空着不写 0——
            写 0 会让人以为这一班不用做。
          </>
        }
        tabs={[
          { label: '本班工序卡（本步骤）', path: '/page/shop-floor', current: true },
          { label: '现场观察事项', path: '/page/shop-observation' },
          { label: '班组产出与工时', path: '/more/shift-task-progress' },
          { label: '现场用料', path: '/more/shop-material-use' },
        ]}
        steps={[
          { title: '开工前核对', owner: '班组长' },
          { title: '领料备产', owner: '班组', state: 'current' },
          { title: '按卡生产', owner: '操作工' },
          { title: '报工交接', owner: '班组长' },
          { title: '产出汇总', owner: '车间' },
        ]}
        status={
          result !== null ? (
            <ProtoStatus
              items={[
                { label: '产线', value: result.lineCode },
                { label: '班次', value: result.shift === 'DAY' ? '白班' : '夜班' },
                {
                  label: '计划总数',
                  value: result.totalPlanQty > 0 ? `${result.totalPlanQty}` : '现有数据没有此项',
                },
                {
                  label: '完成总数',
                  value: result.totalDoneQty ? result.totalDoneQty.toFixed(2) : '—',
                  tone: 'green',
                },
              ]}
            />
          ) : null
        }
      >
        <div className="toolbar">
        <label>
          产线编码
          <input
            data-testid="line-code-input"
            value={lineCode}
            onChange={(e) => setLineCode(e.target.value)}
            placeholder="如 LINE-01"
          />
        </label>
        <label>
          班次
          <select
            data-testid="shift-select"
            value={shift}
            onChange={(e) => setShift(e.target.value === 'NIGHT' ? 'NIGHT' : 'DAY')}
          >
            <option value="DAY">白班</option>
            <option value="NIGHT">夜班</option>
          </select>
        </label>
        <label>
          工序卡号
          <input
            data-testid="op-card-input"
            value={opCardNo}
            onChange={(e) => setOpCardNo(e.target.value)}
            placeholder="可选"
          />
        </label>
        <button type="button" data-testid="load-button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '查询'}
        </button>
        </div>

      {error.length > 0 && (
        <div className="notice" role="alert" data-testid="error-banner">
          <span>{error}</span>
        </div>
      )}

        <ProtoSection
          title="本班任务"
          meta={result ? `${result.tasks.length} 张工序卡` : '待查询'}
          lead="完成数是这一班实打实做出来的量。计划列空着是因为现有数据没有计划量，不是「计划为零」——别据此判断产能。"
        >
          <div className="table-scroll">
        <table data-testid="summary">
          <thead>
            <tr>
              <th>工序卡号</th>
              <th>产品编码</th>
              <th>产品名称</th>
              <th>工位</th>
              <th>计划数</th>
              <th>完成数</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            {result && result.tasks.length > 0 ? (
              result.tasks.map((t) => (
                <tr key={t.taskId} data-testid={`task-row-${t.taskId}`}>
                  <td>{t.opCardNo}</td>
                  <td>{t.productCode}</td>
                  <td>{t.productName}</td>
                  <td>{t.stationCode}</td>
                  <td>{t.planQty > 0 ? t.planQty : '—'}</td>
                  <td>{t.doneQty ? t.doneQty.toFixed(2) : '—'}</td>
                  <td>{STATUS_LABEL[t.status]}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} data-testid="empty-row">
                  {emptyText(queried ? 'empty' : 'idle', {
                    subject: '生产任务',
                    condition: '选择产线与班次',
                  })}
                </td>
              </tr>
            )}
          </tbody>
        </table>
          </div>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>没有计划量不等于不需要做。</strong> 现有数据工序卡不带计划量，空着是「没有这个数据」，不是「计划为 0」。拿它算达成率会算出无穷大。
          </p>
          <p>
            <strong>完成数按实报。</strong> 这一班的完成量以报工为准，不能按剩余量倒推。倒推会让最后的差异无处可查。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default ShopFloorPage;
