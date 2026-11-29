import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface MaintenancePlan {
  id: string;
  equipmentId: string;
  equipmentName: string;
  planName: string;
  cycleDays: number;
  lastMaintainedAt: string | null;
  nextDueAt: string;
  status: 'active' | 'paused' | 'completed';
  assignee: string | null;
}

export interface MaintenancePlanListQuery {
  keyword?: string;
  status?: MaintenancePlan['status'] | 'all';
  page?: number;
  pageSize?: number;
}

export interface MaintenancePlanListResult {
  items: MaintenancePlan[];
  total: number;
  page: number;
  pageSize: number;
}

export interface MaintenancePlanApi {
  list(query: MaintenancePlanListQuery): Promise<MaintenancePlanListResult>;
  create(input: Omit<MaintenancePlan, 'id'>): Promise<MaintenancePlan>;
}

export type ApiErrorCode =
  | 'INVALID_QUERY'
  | 'INVALID_INPUT'
  | 'DUPLICATE_PLAN'
  | 'NETWORK_ERROR';

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

const STATUS_LABELS: Record<MaintenancePlan['status'], string> = {
  active: '进行中',
  paused: '已暂停',
  completed: '已完成',
};

const STATUS_OPTIONS: Array<{ value: MaintenancePlan['status'] | 'all'; label: string }> = [
  { value: 'all', label: '全部状态' },
  { value: 'active', label: '进行中' },
  { value: 'paused', label: '已暂停' },
  { value: 'completed', label: '已完成' },
];

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validateListQuery(query: MaintenancePlanListQuery): MaintenancePlanListQuery {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    throw new ApiError('INVALID_QUERY', 'page 必须为大于 0 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new ApiError('INVALID_QUERY', 'pageSize 必须在 1-200 之间');
  }
  if (query.status !== undefined && query.status !== 'all') {
    if (!(query.status in STATUS_LABELS)) {
      throw new ApiError('INVALID_QUERY', 'status 取值非法');
    }
  }
  if (query.keyword !== undefined && typeof query.keyword !== 'string') {
    throw new ApiError('INVALID_QUERY', 'keyword 必须为字符串');
  }
  return { ...query, page, pageSize };
}

export function validateCreateInput(input: Omit<MaintenancePlan, 'id'>): Omit<MaintenancePlan, 'id'> {
  if (!isNonEmptyString(input.equipmentId)) {
    throw new ApiError('INVALID_INPUT', 'equipmentId 不能为空');
  }
  if (!isNonEmptyString(input.equipmentName)) {
    throw new ApiError('INVALID_INPUT', 'equipmentName 不能为空');
  }
  if (!isNonEmptyString(input.planName)) {
    throw new ApiError('INVALID_INPUT', 'planName 不能为空');
  }
  if (!Number.isInteger(input.cycleDays) || input.cycleDays < 1) {
    throw new ApiError('INVALID_INPUT', 'cycleDays 必须为大于 0 的整数');
  }
  if (!isNonEmptyString(input.nextDueAt) || Number.isNaN(Date.parse(input.nextDueAt))) {
    throw new ApiError('INVALID_INPUT', 'nextDueAt 必须为合法日期');
  }
  if (!(input.status in STATUS_LABELS)) {
    throw new ApiError('INVALID_INPUT', 'status 取值非法');
  }
  return input;
}

export interface EquipmentMaintenancePlanPageProps {
  api: MaintenancePlanApi;
}

export function EquipmentMaintenancePlanPage({ api }: EquipmentMaintenancePlanPageProps): JSX.Element {
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<MaintenancePlan['status'] | 'all'>('all');
  const [items, setItems] = useState<MaintenancePlan[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    equipmentId: '',
    equipmentName: '',
    planName: '',
    cycleDays: '30',
    nextDueAt: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query = validateListQuery({ keyword, status, page: 1, pageSize: 20 });
      const result = await api.list(query);
      setItems(result.items);
      setTotal(result.total);
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载失败';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [api, keyword, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setSubmitting(true);
      setError(null);
      try {
        const payload = validateCreateInput({
          equipmentId: form.equipmentId,
          equipmentName: form.equipmentName,
          planName: form.planName,
          cycleDays: Number(form.cycleDays),
          lastMaintainedAt: null,
          nextDueAt: form.nextDueAt,
          status: 'active',
          assignee: null,
        });
        await api.create(payload);
        setForm({ equipmentId: '', equipmentName: '', planName: '', cycleDays: '30', nextDueAt: '' });
        await load();
      } catch (err) {
        const message = err instanceof Error ? err.message : '创建失败';
        setError(message);
      } finally {
        setSubmitting(false);
      }
    },
    [api, form, load],
  );

  const summary = useMemo(() => {
    const active = items.filter((item) => item.status === 'active').length;
    const paused = items.filter((item) => item.status === 'paused').length;
    const completed = items.filter((item) => item.status === 'completed').length;
    return { active, paused, completed };
  }, [items]);

  return (
    <div className="equipment-maintenance-plan-page" data-testid="equipment-maintenance-plan-page">
      <header className="page-header">
        <h1>设备保养计划</h1>
        <p className="page-subtitle">维护设备保养周期、到期提醒与执行状态</p>
      </header>

      <section className="summary-bar" data-testid="summary-bar">
        <span>共 {total} 条</span>
        <span>进行中 {summary.active}</span>
        <span>已暂停 {summary.paused}</span>
        <span>已完成 {summary.completed}</span>
      </section>

      <section className="filters">
        <input
          aria-label="关键字"
          placeholder="设备名称 / 计划名称"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <select
          aria-label="状态"
          value={status}
          onChange={(e) => setStatus(e.target.value as MaintenancePlan['status'] | 'all')}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '查询'}
        </button>
      </section>

      {error ? (
        <div className="error-banner" role="alert" data-testid="error-banner">
          {error}
        </div>
      ) : null}

      <table className="plan-table" data-testid="plan-table">
        <thead>
          <tr>
            <th>设备</th>
            <th>计划名称</th>
            <th>周期(天)</th>
            <th>上次保养</th>
            <th>下次到期</th>
            <th>状态</th>
            <th>负责人</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={7} className="empty-row">
                {loading ? '加载中…' : '暂无保养计划'}
              </td>
            </tr>
          ) : (
            items.map((item) => (
              <tr key={item.id} data-testid={`plan-row-${item.id}`}>
                <td>{item.equipmentName}</td>
                <td>{item.planName}</td>
                <td>{item.cycleDays}</td>
                <td>{item.lastMaintainedAt ?? '-'}</td>
                <td>{item.nextDueAt}</td>
                <td>{STATUS_LABELS[item.status]}</td>
                <td>{item.assignee ?? '-'}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <section className="create-form">
        <h2>新增保养计划</h2>
        <form onSubmit={(e) => void handleCreate(e)}>
          <input
            aria-label="设备ID"
            placeholder="设备ID"
            value={form.equipmentId}
            onChange={(e) => setForm((prev) => ({ ...prev, equipmentId: e.target.value }))}
          />
          <input
            aria-label="设备名称"
            placeholder="设备名称"
            value={form.equipmentName}
            onChange={(e) => setForm((prev) => ({ ...prev, equipmentName: e.target.value }))}
          />
          <input
            aria-label="计划名称"
            placeholder="计划名称"
            value={form.planName}
            onChange={(e) => setForm((prev) => ({ ...prev, planName: e.target.value }))}
          />
          <input
            aria-label="周期天数"
            placeholder="周期天数"
            value={form.cycleDays}
            onChange={(e) => setForm((prev) => ({ ...prev, cycleDays: e.target.value }))}
          />
          <input
            aria-label="下次到期"
            placeholder="下次到期 (YYYY-MM-DD)"
            value={form.nextDueAt}
            onChange={(e) => setForm((prev) => ({ ...prev, nextDueAt: e.target.value }))}
          />
          <button type="submit" disabled={submitting}>
            {submitting ? '提交中…' : '创建计划'}
          </button>
        </form>
      </section>
    </div>
  );
}

export default EquipmentMaintenancePlanPage;
