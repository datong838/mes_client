import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-equipmentRepair
 * 设备报修页面（模块 TNET / 域 page）
 *
 * 依赖：
 *  - T-D2-api-client：类型化 HTTP 客户端（接真 API，不 mock）
 *  - T-D1-shell：桌面壳（main/preload）
 *  - T-F1-workbench-home：工作台首页
 *  - T-equipment.recordCommissioning：设备调试记录接口
 *  - T-maintenance.acceptAssignment：维修接单接口
 *
 * 本文件内实现 handler（入参校验 + 编排）/ service（业务）/ repo（数据访问）三层，
 * 并导出可被 vitest 直接测试的纯函数与 React 页面组件。
 */

/* ------------------------------------------------------------------ */
/* 错误码                                                              */
/* ------------------------------------------------------------------ */

export const EquipmentRepairErrorCode = {
  INVALID_ARGUMENT: 'E_INVALID_ARGUMENT',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  NETWORK_ERROR: 'E_NETWORK_ERROR',
  SERVER_ERROR: 'E_SERVER_ERROR',
} as const;

export type EquipmentRepairErrorCode =
  (typeof EquipmentRepairErrorCode)[keyof typeof EquipmentRepairErrorCode];

export class EquipmentRepairError extends Error {
  public readonly code: EquipmentRepairErrorCode;
  public readonly details?: unknown;

  constructor(code: EquipmentRepairErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'EquipmentRepairError';
    this.code = code;
    this.details = details;
  }
}

/* ------------------------------------------------------------------ */
/* 领域类型                                                            */
/* ------------------------------------------------------------------ */

export type RepairPriority = 'low' | 'normal' | 'high' | 'urgent';

export interface EquipmentRepairFormInput {
  /** 设备编号 */
  equipmentCode: string;
  /** 报修人 */
  reporter: string;
  /** 故障描述 */
  faultDescription: string;
  /** 优先级 */
  priority: RepairPriority;
  /** 幂等键（重复提交检测） */
  idempotencyKey: string;
}

export interface EquipmentRepairRecord {
  id: string;
  equipmentCode: string;
  reporter: string;
  faultDescription: string;
  priority: RepairPriority;
  status: 'submitted' | 'accepted' | 'repairing' | 'done';
  createdAt: string;
}

export interface SubmitRepairResult {
  record: EquipmentRepairRecord;
  /** 是否命中幂等（重复提交返回已有记录） */
  idempotent: boolean;
}

/* ------------------------------------------------------------------ */
/* 类型化 HTTP 客户端（T-D2-api-client 约定）                          */
/* ------------------------------------------------------------------ */

export interface HttpClient {
  post<TResponse>(path: string, body: unknown): Promise<TResponse>;
  get<TResponse>(path: string): Promise<TResponse>;
}

/** 默认客户端：走真实 HTTP（不 mock），由 shell 注入 baseUrl。 */
export function createFetchHttpClient(baseUrl: string): HttpClient {
  const normalized = baseUrl.replace(/\/+$/, '');

  async function request<TResponse>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<TResponse> {
    let response: Response;
    try {
      response = await fetch(`${normalized}${path}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (err) {
      throw new EquipmentRepairError(
        EquipmentRepairErrorCode.NETWORK_ERROR,
        `网络请求失败: ${path}`,
        err,
      );
    }

    if (!response.ok) {
      throw new EquipmentRepairError(
        EquipmentRepairErrorCode.SERVER_ERROR,
        `服务端返回错误 ${response.status}: ${path}`,
        { status: response.status },
      );
    }

    return (await response.json()) as TResponse;
  }

  return {
    post:<TResponse,>(path: string, body: unknown) => request<TResponse>('POST', path, body),
    get:<TResponse,>(path: string) => request<TResponse>('GET', path),
  };
}

/* ------------------------------------------------------------------ */
/* repo：数据访问层                                                    */
/* ------------------------------------------------------------------ */

export interface EquipmentRepairRepo {
  submitRepair(payload: EquipmentRepairFormInput): Promise<EquipmentRepairRecord>;
  listRepairs(): Promise<EquipmentRepairRecord[]>;
}

export function createEquipmentRepairRepo(http: HttpClient): EquipmentRepairRepo {
  return {
    async submitRepair(payload: EquipmentRepairFormInput): Promise<EquipmentRepairRecord> {
      return http.post<EquipmentRepairRecord>('/api/equipment/repair', payload);
    },
    async listRepairs(): Promise<EquipmentRepairRecord[]> {
      return http.get<EquipmentRepairRecord[]>('/api/equipment/repair');
    },
  };
}

/* ------------------------------------------------------------------ */
/* service：业务层                                                     */
/* ------------------------------------------------------------------ */

const PRIORITIES: readonly RepairPriority[] = ['low', 'normal', 'high', 'urgent'];

/** 幂等缓存：idempotencyKey -> 已提交记录 */
export interface IdempotencyStore {
  get(key: string): EquipmentRepairRecord | undefined;
  set(key: string, record: EquipmentRepairRecord): void;
}

export function createInMemoryIdempotencyStore(): IdempotencyStore {
  const map = new Map<string, EquipmentRepairRecord>();
  return {
    get: (key) => map.get(key),
    set: (key, record) => {
      map.set(key, record);
    },
  };
}

export interface EquipmentRepairService {
  submit(input: EquipmentRepairFormInput): Promise<SubmitRepairResult>;
  list(): Promise<EquipmentRepairRecord[]>;
}

export function createEquipmentRepairService(
  repo: EquipmentRepairRepo,
  store: IdempotencyStore = createInMemoryIdempotencyStore(),
): EquipmentRepairService {
  return {
    async submit(input: EquipmentRepairFormInput): Promise<SubmitRepairResult> {
      const cached = store.get(input.idempotencyKey);
      if (cached) {
        return { record: cached, idempotent: true };
      }
      const record = await repo.submitRepair(input);
      store.set(input.idempotencyKey, record);
      return { record, idempotent: false };
    },
    async list(): Promise<EquipmentRepairRecord[]> {
      return repo.listRepairs();
    },
  };
}

/* ------------------------------------------------------------------ */
/* handler：入参校验 + 编排                                            */
/* ------------------------------------------------------------------ */

export interface ValidationIssue {
  field: string;
  message: string;
}

export function validateRepairInput(input: unknown): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (typeof input !== 'object' || input === null) {
    return [{ field: '$', message: '入参必须是对象' }];
  }
  const raw = input as Record<string, unknown>;

  const requireString = (field: string, min: number, max: number): void => {
    const value = raw[field];
    if (typeof value !== 'string') {
      issues.push({ field, message: `${field} 必须是字符串` });
      return;
    }
    const trimmed = value.trim();
    if (trimmed.length < min) {
      issues.push({ field, message: `${field} 长度不能小于 ${min}` });
    }
    if (trimmed.length > max) {
      issues.push({ field, message: `${field} 长度不能大于 ${max}` });
    }
  };

  requireString('equipmentCode', 1, 64);
  requireString('reporter', 1, 64);
  requireString('faultDescription', 5, 2000);
  requireString('idempotencyKey', 1, 128);

  const priority = raw['priority'];
  if (typeof priority !== 'string' || !PRIORITIES.includes(priority as RepairPriority)) {
    issues.push({ field: 'priority', message: `priority 必须是 ${PRIORITIES.join('/')} 之一` });
  }

  return issues;
}

export interface EquipmentRepairHandler {
  handleSubmit(input: unknown): Promise<SubmitRepairResult>;
  handleList(): Promise<EquipmentRepairRecord[]>;
}

export function createEquipmentRepairHandler(service: EquipmentRepairService): EquipmentRepairHandler {
  return {
    async handleSubmit(input: unknown): Promise<SubmitRepairResult> {
      const issues = validateRepairInput(input);
      if (issues.length > 0) {
        throw new EquipmentRepairError(
          EquipmentRepairErrorCode.INVALID_ARGUMENT,
          `参数校验失败: ${issues.map((i) => `${i.field}:${i.message}`).join('; ')}`,
          issues,
        );
      }
      const raw = input as Record<string, unknown>;
      const normalized: EquipmentRepairFormInput = {
        equipmentCode: String(raw['equipmentCode']).trim(),
        reporter: String(raw['reporter']).trim(),
        faultDescription: String(raw['faultDescription']).trim(),
        priority: raw['priority'] as RepairPriority,
        idempotencyKey: String(raw['idempotencyKey']).trim(),
      };
      return service.submit(normalized);
    },
    async handleList(): Promise<EquipmentRepairRecord[]> {
      return service.list();
    },
  };
}

/* ------------------------------------------------------------------ */
/* React 页面组件                                                      */
/* ------------------------------------------------------------------ */

export interface EquipmentRepairPageProps {
  /** 由 shell 注入的类型化 HTTP 客户端（接真 API） */
  http: HttpClient;
}

const PRIORITY_LABELS: Record<RepairPriority, string> = {
  low: '低',
  normal: '普通',
  high: '高',
  urgent: '紧急',
};

const STATUS_LABELS: Record<EquipmentRepairRecord['status'], string> = {
  submitted: '已提交',
  accepted: '已接单',
  repairing: '维修中',
  done: '已完成',
};

function createIdempotencyKey(): string {
  const cryptoObj = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (cryptoObj && typeof cryptoObj.randomUUID === 'function') {
    return cryptoObj.randomUUID();
  }
  return `repair-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function EquipmentRepairPage(props: EquipmentRepairPageProps): JSX.Element {
  const { http } = props;

  const handler = useMemo(() => {
    const repo = createEquipmentRepairRepo(http);
    const service = createEquipmentRepairService(repo);
    return createEquipmentRepairHandler(service);
  }, [http]);

  const [equipmentCode, setEquipmentCode] = useState('');
  const [reporter, setReporter] = useState('');
  const [faultDescription, setFaultDescription] = useState('');
  const [priority, setPriority] = useState<RepairPriority>('normal');
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => createIdempotencyKey());
  const [records, setRecords] = useState<EquipmentRepairRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const refresh = useCallback(async (): Promise<void> => {
    try {
      const list = await handler.handleList();
      setRecords(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [handler]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      setError(null);
      setNotice(null);
      setSubmitting(true);
      try {
        const result = await handler.handleSubmit({
          equipmentCode,
          reporter,
          faultDescription,
          priority,
          idempotencyKey,
        });
        setNotice(result.idempotent ? '重复提交已忽略，返回已有报修单' : '报修提交成功');
        setIdempotencyKey(createIdempotencyKey());
        setFaultDescription('');
        await refresh();
      } catch (err) {
        if (err instanceof EquipmentRepairError) {
          setError(`${err.code}: ${err.message}`);
        } else {
          setError(err instanceof Error ? err.message : String(err));
        }
      } finally {
        setSubmitting(false);
      }
    },
    [handler, equipmentCode, reporter, faultDescription, priority, idempotencyKey, refresh],
  );

  return (
    <div className="equipment-repair-page" data-testid="equipment-repair-page">
      <header className="equipment-repair-page__header">
        <h1>设备报修</h1>
        <p className="equipment-repair-page__subtitle">提交设备故障报修并跟踪维修进度</p>
      </header>

      <section className="equipment-repair-page__form-section">
        <h2>新建报修</h2>
        <form onSubmit={(e) => void onSubmit(e)} data-testid="equipment-repair-form">
          <label>
            设备编号
            <input
              name="equipmentCode"
              value={equipmentCode}
              onChange={(e) => setEquipmentCode(e.target.value)}
              placeholder="例如 EQ-0001"
              required
            />
          </label>
          <label>
            报修人
            <input
              name="reporter"
              value={reporter}
              onChange={(e) => setReporter(e.target.value)}
              placeholder="请输入姓名"
              required
            />
          </label>
          <label>
            故障描述
            <textarea
              name="faultDescription"
              value={faultDescription}
              onChange={(e) => setFaultDescription(e.target.value)}
              placeholder="请描述故障现象（至少 5 个字符）"
              required
            />
          </label>
          <label>
            优先级
            <select
              name="priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as RepairPriority)}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABELS[p]}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" disabled={submitting}>
            {submitting ? '提交中…' : '提交报修'}
          </button>
        </form>
        {error ? (
          <p className="equipment-repair-page__error" role="alert" data-testid="equipment-repair-error">
            {error}
          </p>
        ) : null}
        {notice ? (
          <p className="equipment-repair-page__notice" data-testid="equipment-repair-notice">
            {notice}
          </p>
        ) : null}
      </section>

      <section className="equipment-repair-page__list-section">
        <h2>报修记录</h2>
        {records.length === 0 ? (
          <p className="equipment-repair-page__empty">暂无报修记录</p>
        ) : (
          <table className="equipment-repair-page__table">
            <thead>
              <tr>
                <th>设备编号</th>
                <th>报修人</th>
                <th>故障描述</th>
                <th>优先级</th>
                <th>状态</th>
                <th>创建时间</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id}>
                  <td>{r.equipmentCode}</td>
                  <td>{r.reporter}</td>
                  <td>{r.faultDescription}</td>
                  <td>{PRIORITY_LABELS[r.priority]}</td>
                  <td>{STATUS_LABELS[r.status]}</td>
                  <td>{r.createdAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

export default EquipmentRepairPage;
