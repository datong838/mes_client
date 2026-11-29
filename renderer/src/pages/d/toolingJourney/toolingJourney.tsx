import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.toolingJourney — 模具交接与维护跟进
 * 模块 TNET / 域 page
 *
 * 数据来源：类型化 HTTP 客户端（T-D2-api-client）接真 API，不做 mock。
 * 页面结构对齐原型：顶部统计卡 + 交接单列表 + 维护跟进时间线 + 新建交接表单。
 */

export type ToolingHandoverStatus = 'pending' | 'accepted' | 'rejected' | 'closed';

export type ToolingMaintenanceKind = 'routine' | 'repair' | 'replace' | 'inspection';

export interface ToolingHandoverRecord {
  id: string;
  moldCode: string;
  moldName: string;
  fromOwner: string;
  toOwner: string;
  handoverAt: string;
  status: ToolingHandoverStatus;
  remark: string;
}

export interface ToolingMaintenanceRecord {
  id: string;
  moldCode: string;
  kind: ToolingMaintenanceKind;
  owner: string;
  plannedAt: string;
  finishedAt: string | null;
  progress: number;
  note: string;
}

export interface ToolingJourneyStats {
  pendingHandover: number;
  overdueMaintenance: number;
  acceptedToday: number;
  totalMolds: number;
}

export interface ToolingJourneySnapshot {
  stats: ToolingJourneyStats;
  handovers: ToolingHandoverRecord[];
  maintenances: ToolingMaintenanceRecord[];
}

export interface CreateHandoverInput {
  moldCode: string;
  moldName: string;
  fromOwner: string;
  toOwner: string;
  remark: string;
}

// ---------------------------------------------------------------------------
// HTTP 客户端约定（T-D2-api-client 暴露 fetchJson）
// ---------------------------------------------------------------------------

export interface ToolingApiClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

const API_BASE = '/api/tnet/tooling';

// ---------------------------------------------------------------------------
// 校验 / 错误码
// ---------------------------------------------------------------------------

export type ToolingErrorCode =
  | 'INVALID_MOLD_CODE'
  | 'INVALID_OWNER'
  | 'SAME_OWNER'
  | 'DUPLICATE_HANDOVER'
  | 'REMARK_TOO_LONG'
  | 'NETWORK_ERROR';

export interface ToolingError {
  code: ToolingErrorCode;
  message: string;
}

export function validateHandoverInput(
  input: CreateHandoverInput,
  existing: ToolingHandoverRecord[],
): ToolingError | null {
  const moldCode = input.moldCode.trim();
  if (!/^[A-Za-z0-9_-]{2,32}$/.test(moldCode)) {
    return { code: 'INVALID_MOLD_CODE', message: '模具编号需为 2-32 位字母/数字/下划线/中划线' };
  }
  const fromOwner = input.fromOwner.trim();
  const toOwner = input.toOwner.trim();
  if (fromOwner.length === 0 || toOwner.length === 0) {
    return { code: 'INVALID_OWNER', message: '移交人与接收人不能为空' };
  }
  if (fromOwner === toOwner) {
    return { code: 'SAME_OWNER', message: '移交人与接收人不能相同' };
  }
  if (input.remark.length > 200) {
    return { code: 'REMARK_TOO_LONG', message: '备注不能超过 200 字' };
  }
  const duplicate = existing.some(
    (item) =>
      item.moldCode.trim().toLowerCase() === moldCode.toLowerCase() &&
      item.fromOwner.trim() === fromOwner &&
      item.toOwner.trim() === toOwner &&
      item.status === 'pending',
  );
  if (duplicate) {
    return { code: 'DUPLICATE_HANDOVER', message: '该模具已存在待接收的同路径交接单' };
  }
  return null;
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

const STATUS_LABEL: Record<ToolingHandoverStatus, string> = {
  pending: '待接收',
  accepted: '已接收',
  rejected: '已拒收',
  closed: '已关闭',
};

const KIND_LABEL: Record<ToolingMaintenanceKind, string> = {
  routine: '例行保养',
  repair: '维修',
  replace: '更换件',
  inspection: '点检',
};

export function formatDateTime(value: string | null): string {
  if (!value) {
    return '-';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '-';
  }
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

export function progressText(value: number): string {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return `${clamped}%`;
}

// ---------------------------------------------------------------------------
// 页面组件
// ---------------------------------------------------------------------------

export interface ToolingJourneyPageProps {
  client: ToolingApiClient;
}

export default function ToolingJourneyPage({ client }: ToolingJourneyPageProps): JSX.Element {
  const [snapshot, setSnapshot] = useState<ToolingJourneySnapshot | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<ToolingError | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [form, setForm] = useState<CreateHandoverInput>({
    moldCode: '',
    moldName: '',
    fromOwner: '',
    toOwner: '',
    remark: '',
  });

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const data = await client.get<ToolingJourneySnapshot>(`${API_BASE}/journey`);
      setSnapshot(data);
    } catch (err) {
      setError({
        code: 'NETWORK_ERROR',
        message: err instanceof Error ? err.message : '加载模具交接数据失败',
      });
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    void load();
  }, [load]);

  const handovers = snapshot?.handovers ?? [];
  const maintenances = snapshot?.maintenances ?? [];

  const stats: ToolingJourneyStats = useMemo(
    () =>
      snapshot?.stats ?? {
        pendingHandover: 0,
        overdueMaintenance: 0,
        acceptedToday: 0,
        totalMolds: 0,
      },
    [snapshot],
  );

  const onChange = useCallback(
    (field: keyof CreateHandoverInput) =>
      (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>): void => {
        const value = event.target.value;
        setForm((prev) => ({ ...prev, [field]: value }));
      },
    [],
  );

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      const validation = validateHandoverInput(form, handovers);
      if (validation) {
        setError(validation);
        return;
      }
      setError(null);
      setSubmitting(true);
      try {
        await client.post<ToolingHandoverRecord>(`${API_BASE}/handovers`, {
          moldCode: form.moldCode.trim(),
          moldName: form.moldName.trim(),
          fromOwner: form.fromOwner.trim(),
          toOwner: form.toOwner.trim(),
          remark: form.remark.trim(),
        });
        setForm({ moldCode: '', moldName: '', fromOwner: '', toOwner: '', remark: '' });
        await load();
      } catch (err) {
        setError({
          code: 'NETWORK_ERROR',
          message: err instanceof Error ? err.message : '提交交接单失败',
        });
      } finally {
        setSubmitting(false);
      }
    },
    [client, form, handovers, load],
  );

  return (
    <div className="tnet-tooling-journey" data-testid="tooling-journey-page">
      <header className="tnet-tooling-journey__header">
        <h1>模具交接与维护跟进</h1>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '刷新中…' : '刷新'}
        </button>
      </header>

      {error ? (
        <div className="tnet-tooling-journey__error" role="alert" data-testid="tooling-error">
          [{error.code}] {error.message}
        </div>
      ) : null}

      <section className="tnet-tooling-journey__stats" data-testid="tooling-stats">
        <div className="stat-card">
          <span className="stat-card__label">待接收交接</span>
          <span className="stat-card__value">{stats.pendingHandover}</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">超期维护</span>
          <span className="stat-card__value">{stats.overdueMaintenance}</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">今日已接收</span>
          <span className="stat-card__value">{stats.acceptedToday}</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">在册模具</span>
          <span className="stat-card__value">{stats.totalMolds}</span>
        </div>
      </section>

      <section className="tnet-tooling-journey__handover">
        <h2>交接单</h2>
        {handovers.length === 0 ? (
          <p className="empty" data-testid="tooling-empty-handover">
            暂无交接单
          </p>
        ) : (
          <table data-testid="tooling-handover-table">
            <thead>
              <tr>
                <th>模具编号</th>
                <th>模具名称</th>
                <th>移交人</th>
                <th>接收人</th>
                <th>交接时间</th>
                <th>状态</th>
              </tr>
            </thead>
            <tbody>
              {handovers.map((item) => (
                <tr key={item.id}>
                  <td>{item.moldCode}</td>
                  <td>{item.moldName}</td>
                  <td>{item.fromOwner}</td>
                  <td>{item.toOwner}</td>
                  <td>{formatDateTime(item.handoverAt)}</td>
                  <td>{STATUS_LABEL[item.status]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="tnet-tooling-journey__maintenance">
        <h2>维护跟进</h2>
        {maintenances.length === 0 ? (
          <p className="empty" data-testid="tooling-empty-maintenance">
            暂无维护计划
          </p>
        ) : (
          <ul className="timeline" data-testid="tooling-maintenance-timeline">
            {maintenances.map((item) => (
              <li key={item.id} className={`timeline__item timeline__item--${item.kind}`}>
                <div className="timeline__head">
                  <strong>{item.moldCode}</strong>
                  <span>{KIND_LABEL[item.kind]}</span>
                  <span className="timeline__owner">{item.owner}</span>
                </div>
                <div className="timeline__meta">
                  计划：{formatDateTime(item.plannedAt)} ｜ 完成：{formatDateTime(item.finishedAt)}
                </div>
                <div className="timeline__progress">{progressText(item.progress)}</div>
                <div className="timeline__note">{item.note}</div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="tnet-tooling-journey__form">
        <h2>新建交接单</h2>
        <form onSubmit={(event) => void onSubmit(event)} data-testid="tooling-handover-form">
          <label>
            模具编号
            <input
              name="moldCode"
              value={form.moldCode}
              onChange={onChange('moldCode')}
              placeholder="M-0001"
            />
          </label>
          <label>
            模具名称
            <input name="moldName" value={form.moldName} onChange={onChange('moldName')} />
          </label>
          <label>
            移交人
            <input name="fromOwner" value={form.fromOwner} onChange={onChange('fromOwner')} />
          </label>
          <label>
            接收人
            <input name="toOwner" value={form.toOwner} onChange={onChange('toOwner')} />
          </label>
          <label>
            备注
            <textarea name="remark" value={form.remark} onChange={onChange('remark')} />
          </label>
          <button type="submit" disabled={submitting}>
            {submitting ? '提交中…' : '提交交接'}
          </button>
        </form>
      </section>
    </div>
  );
}
