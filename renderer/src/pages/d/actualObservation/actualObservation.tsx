import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

/**
 * D.page.actualObservation
 * 现场观察与班次交接 页面
 *
 * 依赖：
 *  - T-D2-api-client 类型化 HTTP 客户端（接真 API，不 mock）
 *  - T-D1-shell 桌面壳（main/preload）
 *  - T-F1-workbench-home 工作台首页框架
 *
 * 本文件同时承载 handler（入参校验 + 编排）、service（业务规则）、repo（数据访问）三层，
 * 通过明确的错误码区分失败原因。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type ShiftCode = 'A' | 'B' | 'C';

export interface ObservationItem {
  id: string;
  shift: ShiftCode;
  area: string;
  observer: string;
  observedAt: string;
  content: string;
  riskLevel: 'low' | 'medium' | 'high';
  handoverNote: string;
}

export interface CreateObservationInput {
  shift: ShiftCode;
  area: string;
  observer: string;
  observedAt: string;
  content: string;
  riskLevel: 'low' | 'medium' | 'high';
  handoverNote: string;
  /** 幂等键：重复提交同一 requestId 返回已存在记录 */
  requestId: string;
}

export interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

export type ErrorCode =
  | 'INVALID_SHIFT'
  | 'INVALID_AREA'
  | 'INVALID_OBSERVER'
  | 'INVALID_OBSERVED_AT'
  | 'INVALID_CONTENT'
  | 'INVALID_RISK_LEVEL'
  | 'INVALID_REQUEST_ID'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export class ObservationError extends Error {
  readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'ObservationError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// repo 层：数据访问（接真 API）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string): Promise<ApiEnvelope<T>>;
  post<T>(path: string, body: unknown): Promise<ApiEnvelope<T>>;
}

const API_BASE = '/api/tnet/actual-observation';

/** 默认 HTTP 客户端：基于 fetch，接真 API。 */
export function createFetchHttpClient(baseUrl: string = ''): HttpClient {
  const join = (path: string): string => `${baseUrl}${path}`;
  return {
    async get<T>(path: string): Promise<ApiEnvelope<T>> {
      let res: Response;
      try {
        res = await fetch(join(path), {
          method: 'GET',
          headers: { Accept: 'application/json' },
          credentials: 'include',
        });
      } catch (err) {
        throw new ObservationError('NETWORK_ERROR', `网络请求失败: ${String(err)}`);
      }
      return parseEnvelope<T>(res);
    },
    async post<T>(path: string, body: unknown): Promise<ApiEnvelope<T>> {
      let res: Response;
      try {
        res = await fetch(join(path), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          credentials: 'include',
          body: JSON.stringify(body),
        });
      } catch (err) {
        throw new ObservationError('NETWORK_ERROR', `网络请求失败: ${String(err)}`);
      }
      return parseEnvelope<T>(res);
    },
  };
}

async function parseEnvelope<T>(res: Response): Promise<ApiEnvelope<T>> {
  let payload: unknown;
  try {
    payload = await res.json();
  } catch {
    throw new ObservationError('SERVER_ERROR', `响应解析失败 (HTTP ${res.status})`);
  }
  if (!res.ok) {
    const msg =
      typeof payload === 'object' && payload !== null && 'message' in payload
        ? String((payload as { message: unknown }).message)
        : `HTTP ${res.status}`;
    throw new ObservationError('SERVER_ERROR', msg);
  }
  const env = payload as ApiEnvelope<T>;
  if (typeof env !== 'object' || env === null || typeof env.code !== 'number') {
    throw new ObservationError('SERVER_ERROR', '响应格式非法');
  }
  if (env.code !== 0) {
    throw new ObservationError('SERVER_ERROR', env.message || '服务端返回错误');
  }
  return env;
}

export interface ObservationRepo {
  list(): Promise<ObservationItem[]>;
  create(input: CreateObservationInput): Promise<ObservationItem>;
}

export function createObservationRepo(http: HttpClient): ObservationRepo {
  return {
    async list(): Promise<ObservationItem[]> {
      const env = await http.get<ObservationItem[]>(`${API_BASE}/list`);
      return Array.isArray(env.data) ? env.data : [];
    },
    async create(input: CreateObservationInput): Promise<ObservationItem> {
      const env = await http.post<ObservationItem>(`${API_BASE}/create`, input);
      return env.data;
    },
  };
}

// ---------------------------------------------------------------------------
// service 层：业务规则 + 幂等
// ---------------------------------------------------------------------------

export interface ObservationService {
  load(): Promise<ObservationItem[]>;
  submit(input: CreateObservationInput): Promise<ObservationItem>;
}

export function createObservationService(repo: ObservationRepo): ObservationService {
  // 幂等缓存：requestId -> 已提交结果
  const idempotency = new Map<string, ObservationItem>();

  return {
    async load(): Promise<ObservationItem[]> {
      return repo.list();
    },
    async submit(input: CreateObservationInput): Promise<ObservationItem> {
      const cached = idempotency.get(input.requestId);
      if (cached) {
        return cached;
      }
      const created = await repo.create(input);
      idempotency.set(input.requestId, created);
      return created;
    },
  };
}

// ---------------------------------------------------------------------------
// handler 层：入参校验 + 编排
// ---------------------------------------------------------------------------

const SHIFTS: readonly ShiftCode[] = ['A', 'B', 'C'];
const RISK_LEVELS = ['low', 'medium', 'high'] as const;

export function validateCreateInput(raw: unknown): CreateObservationInput {
  if (typeof raw !== 'object' || raw === null) {
    throw new ObservationError('INVALID_CONTENT', '入参必须为对象');
  }
  const r = raw as Record<string, unknown>;

  if (typeof r.shift !== 'string' || !SHIFTS.includes(r.shift as ShiftCode)) {
    throw new ObservationError('INVALID_SHIFT', '班次必须为 A/B/C');
  }
  if (typeof r.area !== 'string' || r.area.trim().length === 0) {
    throw new ObservationError('INVALID_AREA', '区域不能为空');
  }
  if (typeof r.observer !== 'string' || r.observer.trim().length === 0) {
    throw new ObservationError('INVALID_OBSERVER', '观察人不能为空');
  }
  if (typeof r.observedAt !== 'string' || Number.isNaN(Date.parse(r.observedAt))) {
    throw new ObservationError('INVALID_OBSERVED_AT', '观察时间格式非法');
  }
  if (typeof r.content !== 'string' || r.content.trim().length === 0) {
    throw new ObservationError('INVALID_CONTENT', '观察内容不能为空');
  }
  if (
    typeof r.riskLevel !== 'string' ||
    !(RISK_LEVELS as readonly string[]).includes(r.riskLevel)
  ) {
    throw new ObservationError('INVALID_RISK_LEVEL', '风险等级非法');
  }
  if (typeof r.requestId !== 'string' || r.requestId.trim().length === 0) {
    throw new ObservationError('INVALID_REQUEST_ID', 'requestId 不能为空');
  }

  return {
    shift: r.shift as ShiftCode,
    area: (r.area as string).trim(),
    observer: (r.observer as string).trim(),
    observedAt: r.observedAt as string,
    content: (r.content as string).trim(),
    riskLevel: r.riskLevel as 'low' | 'medium' | 'high',
    handoverNote: typeof r.handoverNote === 'string' ? r.handoverNote.trim() : '',
    requestId: (r.requestId as string).trim(),
  };
}

export interface ObservationHandler {
  list(): Promise<ObservationItem[]>;
  create(raw: unknown): Promise<ObservationItem>;
}

export function createObservationHandler(service: ObservationService): ObservationHandler {
  return {
    async list(): Promise<ObservationItem[]> {
      return service.load();
    },
    async create(raw: unknown): Promise<ObservationItem> {
      const input = validateCreateInput(raw);
      return service.submit(input);
    },
  };
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface ActualObservationPageProps {
  /** 可注入的 handler，默认使用 fetch 客户端接真 API */
  handler?: ObservationHandler;
}

function defaultHandler(): ObservationHandler {
  const http = createFetchHttpClient();
  const repo = createObservationRepo(http);
  const service = createObservationService(repo);
  return createObservationHandler(service);
}

function newRequestId(): string {
  const g = globalThis as { crypto?: { randomUUID?: () => string } };
  if (g.crypto && typeof g.crypto.randomUUID === 'function') {
    return g.crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

interface FormState {
  shift: ShiftCode;
  area: string;
  observer: string;
  observedAt: string;
  content: string;
  riskLevel: 'low' | 'medium' | 'high';
  handoverNote: string;
}

const initialForm: FormState = {
  shift: 'A',
  area: '',
  observer: '',
  observedAt: '',
  content: '',
  riskLevel: 'low',
  handoverNote: '',
};

/**
 * 产出观察（GET /api/tnet/actual-observation，643 行）
 *
 * 与「巡场观察记录」不是一回事：这是报工汇总出来的「产品 × 工序 实际产出」，
 * 用来对照巡场记录看现场到底产了多少。老库没有巡场记录表，所以这一块才是本页的活数据。
 */
export interface OutputObservationRow {
  id: string;
  productCode: string;
  processCode: string;
  observedKg: number;
  observedPcs: number;
  recordCount: number;
  observedAt: string;
}

const OUTPUT_OBSERVATION_API = '/api/tnet/actual-observation';

export function ActualObservationPage(props: ActualObservationPageProps): JSX.Element {
  return <ActualObservationInner {...props} />;
}

const ActualObservationInner: React.FC<ActualObservationPageProps> = ({ handler }) => {
  const h = useMemo<ObservationHandler>(() => handler ?? defaultHandler(), [handler]);
  const [items, setItems] = useState<ObservationItem[]>([]);
  const [outputs, setOutputs] = useState<OutputObservationRow[]>([]);
  const [outputsError, setOutputsError] = useState('');
  const [form, setForm] = useState<FormState>(initialForm);
  const [requestId, setRequestId] = useState<string>(() => newRequestId());
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await h.list();
      setItems(list);
    } catch (err) {
      setError(err instanceof ObservationError ? `${err.code}: ${err.message}` : String(err));
    } finally {
      setLoading(false);
    }
  }, [h]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const onChange = useCallback(
    <K extends keyof FormState>(key: K, value: FormState[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const onSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setSubmitting(true);
      setError('');
      try {
        await h.create({ ...form, requestId });
        setForm(initialForm);
        setRequestId(newRequestId());
        await refresh();
      } catch (err) {
        setError(err instanceof ObservationError ? `${err.code}: ${err.message}` : String(err));
      } finally {
        setSubmitting(false);
      }
    },
    [form, h, refresh, requestId],
  );

  React.useEffect(() => {
    let alive = true;
    fetch(OUTPUT_OBSERVATION_API, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((b: { items?: OutputObservationRow[] }) => {
        if (!alive) return;
        setOutputs(Array.isArray(b.items) ? b.items : []);
      })
      .catch((e: Error) => {
        if (alive) setOutputsError(e.message);
      });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="page-actual-observation" data-testid="page-actual-observation">
      <ProtoPage
        eyebrow="PROD-05 / 现场观察与交接"
        title="现场观察与班次交接"
        hint={<>开工准入是六个条件的联合判定，不是单个状态位。<strong>能改的是事实（几点开、停多久、做多少），不能改的是依据（尺寸、标准、顺序）</strong>；首次开工原件是后面所有更正的基准。</>}
        tabs={[
          { label: '开工前基线核对', path: '/production/start-check' },
          { label: '生产需求派工', path: '/production/demand-allocation' },
          { label: '现场观察与班次交接（本步骤）', path: '/production/actual-observation', current: true },
          { label: '生产产出汇总', path: '/production/output-summary' },
        ]}
        stepLabel={{ title: '生产链', note: '基线 → 备产 → 派工 → 开工登记 → 产出' }}
        steps={[
          { title: '开工基线', owner: '设备 / 模具 / 物料', state: 'done' },
          { title: '备产与排程', owner: '计划', state: 'done' },
          { title: '需求派工', owner: '计划 / 车间', state: 'done' },
          { title: '开工登记与观察', owner: '车间', state: 'current' },
          { title: '产出与报工', owner: '车间' },
        ]}
      >
        <ProtoSection title="观察工具栏" bleed={false} meta="现场事实">
        <button
          type="button"
          onClick={() => void refresh()}
          disabled={loading}
          style={{ width: 'auto', alignSelf: 'flex-start' }}
        >
          {loading ? '刷新中…' : '刷新'}
        </button>
        </ProtoSection>

      {error ? (
        <div className="page-error" role="alert" data-testid="page-error">
          {error}
        </div>
      ) : null}

      <ProtoSection
        title="按产品 × 工序的累计产出"
        meta="全历史累计 · 不是当日产量"
        lead={<>来自报工汇总（<code>produceFinishDetails</code>）：同一产品同一工序的全历史累计产出重量与支数，最后一列是最近一次完工日期。</>}
      >
      <section className="observation-outputs">
        <p className="page-desc" style={{ marginBottom: 8 }}>
          来自报工汇总（produceFinishDetails）：同一产品同一工序的<strong>全历史累计</strong>产出重量与支数，
          最后一列是该组合最近一次完工日期（不是当日产量）。
        </p>
        {outputsError ? (
          <p className="page-error" role="alert">
            {outputsError}
          </p>
        ) : outputs.length === 0 ? (
          <p data-testid="outputs-empty">暂无产出观察</p>
        ) : (
          <table data-testid="outputs-table">
            <thead>
              <tr>
                <th>产品编码</th>
                <th>工序</th>
                <th className="number">累计产出(kg)</th>
                <th className="number">累计支数</th>
                <th className="number">报工条数</th>
                <th>最近完工</th>
              </tr>
            </thead>
            <tbody>
              {outputs.slice(0, 20).map((o) => (
                <tr key={o.id}>
                  <td>{o.productCode || '—'}</td>
                  <td>{o.processCode || '—'}</td>
                  <td className="number">{o.observedKg}</td>
                  <td className="number">{o.observedPcs}</td>
                  <td className="number">{o.recordCount}</td>
                  <td>{String(o.observedAt).slice(0, 10) || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {outputs.length > 20 ? (
          <p className="page-note">共 {outputs.length} 组产品×工序，仅显示前 20 组</p>
        ) : null}
      </section>
      </ProtoSection>

      <ProtoSection
        title="新增观察记录"
        bleed={false}
        meta="改事实不改依据"
        aside={
          <>
            <small>下一步</small>
            <strong>交接要能回到原件</strong>
            <p>首次开工原件（时间、人、当时图纸版本）是基准；后续更正都从它起算，翻历史能还原当时的依据。</p>
            <a className="button" href="#/production/output-summary">看生产产出</a>
          </>
        }
      >
      <section className="observation-form">
        <form onSubmit={(e) => void onSubmit(e)}>
          <label>
            班次
            <select
              value={form.shift}
              onChange={(e) => onChange('shift', e.target.value as ShiftCode)}
            >
              <option value="A">A</option>
              <option value="B">B</option>
              <option value="C">C</option>
            </select>
          </label>
          <label>
            区域
            <input
              value={form.area}
              onChange={(e) => onChange('area', e.target.value)}
              placeholder="如：一号线"
            />
          </label>
          <label>
            观察人
            <input
              value={form.observer}
              onChange={(e) => onChange('observer', e.target.value)}
              placeholder="姓名"
            />
          </label>
          <label>
            观察时间
            <input
              type="datetime-local"
              value={form.observedAt}
              onChange={(e) => onChange('observedAt', e.target.value)}
            />
          </label>
          <label>
            风险等级
            <select
              value={form.riskLevel}
              onChange={(e) =>
                onChange('riskLevel', e.target.value as 'low' | 'medium' | 'high')
              }
            >
              <option value="low">低</option>
              <option value="medium">中</option>
              <option value="high">高</option>
            </select>
          </label>
          <label>
            观察内容
            <textarea
              value={form.content}
              onChange={(e) => onChange('content', e.target.value)}
              placeholder="描述现场观察情况"
            />
          </label>
          <label>
            交接备注
            <textarea
              value={form.handoverNote}
              onChange={(e) => onChange('handoverNote', e.target.value)}
              placeholder="班次交接说明"
            />
          </label>
          <button type="submit" disabled={submitting}>
            {submitting ? '提交中…' : '提交'}
          </button>
        </form>
      </section>
      </ProtoSection>

      <ProtoSection title="观察记录" bleed={false} meta="现场事实流水">
        {items.length === 0 ? (
          <p data-testid="empty-hint">
            暂无巡场记录（老库没有巡场表，这是新台账；上方表单录入后即出现）
          </p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>班次</th>
                <th>区域</th>
                <th>观察人</th>
                <th>观察时间</th>
                <th>风险</th>
                <th>内容</th>
                <th>交接备注</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id} data-testid={`row-${it.id}`}>
                  <td>{it.shift}</td>
                  <td>{it.area}</td>
                  <td>{it.observer}</td>
                  <td>{it.observedAt}</td>
                  <td>{it.riskLevel}</td>
                  <td>{it.content}</td>
                  <td>{it.handoverNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </ProtoSection>
      </ProtoPage>
    </div>
  );
};

export default ActualObservationPage;
