import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.equipmentCare — 设备能力与预防维护准备
 *
 * 页面职责：
 *  - 展示设备清单及其能力（commissioning 状态）
 *  - 展示预防维护任务（maintenance assignment）并支持接单
 *  - 通过类型化 HTTP 客户端接真 API（不 mock）
 *
 * 分层：
 *  - apiClient: 类型化 HTTP 客户端（由 T-D2-api-client 提供）
 *  - service: 业务编排 + 输入校验 + 错误码
 *  - 组件: 纯展示 + 事件回调
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type CommissioningStatus = 'pending' | 'in_progress' | 'commissioned' | 'failed';

export interface EquipmentRecord {
  id: string;
  code: string;
  name: string;
  model: string;
  location: string;
  commissioningStatus: CommissioningStatus;
  commissionedAt: string | null;
}

export type MaintenanceStatus = 'assigned' | 'accepted' | 'completed' | 'cancelled';

export interface MaintenanceAssignment {
  id: string;
  equipmentId: string;
  equipmentCode: string;
  planName: string;
  scheduledAt: string;
  status: MaintenanceStatus;
  assignee: string;
}

export interface EquipmentCareSnapshot {
  equipment: EquipmentRecord[];
  assignments: MaintenanceAssignment[];
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const EquipmentCareErrorCode = {
  INVALID_EQUIPMENT_ID: 'EQUIPMENT_CARE_INVALID_EQUIPMENT_ID',
  INVALID_ASSIGNMENT_ID: 'EQUIPMENT_CARE_INVALID_ASSIGNMENT_ID',
  INVALID_ASSIGNEE: 'EQUIPMENT_CARE_INVALID_ASSIGNEE',
  DUPLICATE_ACCEPT: 'EQUIPMENT_CARE_DUPLICATE_ACCEPT',
  NETWORK_ERROR: 'EQUIPMENT_CARE_NETWORK_ERROR',
  UNKNOWN: 'EQUIPMENT_CARE_UNKNOWN',
} as const;

export type EquipmentCareErrorCodeType =
  (typeof EquipmentCareErrorCode)[keyof typeof EquipmentCareErrorCode];

export class EquipmentCareError extends Error {
  public readonly code: EquipmentCareErrorCodeType;

  constructor(code: EquipmentCareErrorCodeType, message: string) {
    super(message);
    this.name = 'EquipmentCareError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（T-D2-api-client 约定）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

/**
 * 默认客户端：基于 fetch 的真实 HTTP 调用。
 * 可通过 props 注入自定义客户端（例如带鉴权的封装）。
 */
export function createFetchHttpClient(baseUrl: string): HttpClient {
  const normalizedBase = baseUrl.replace(/\/+$/, '');

  async function request<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
    const url = `${normalizedBase}${path.startsWith('/') ? path : `/${path}`}`;
    let response: Response;
    try {
      response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (err) {
      throw new EquipmentCareError(
        EquipmentCareErrorCode.NETWORK_ERROR,
        `网络请求失败: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
    if (!response.ok) {
      throw new EquipmentCareError(
        EquipmentCareErrorCode.NETWORK_ERROR,
        `HTTP ${response.status} ${response.statusText}`,
      );
    }
    return (await response.json()) as T;
  }

  return {
    get: <T,>(path: string) => request<T>('GET', path),
    post: <T,>(path: string, body: unknown) => request<T>('POST', path, body),
  };
}

// ---------------------------------------------------------------------------
// Service 层：业务编排 + 输入校验
// ---------------------------------------------------------------------------

export interface EquipmentCareService {
  loadSnapshot(): Promise<EquipmentCareSnapshot>;
  acceptAssignment(assignmentId: string, assignee: string): Promise<MaintenanceAssignment>;
}

function assertNonEmptyString(value: unknown, code: EquipmentCareErrorCodeType, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new EquipmentCareError(code, `${field} 不能为空`);
  }
  return value.trim();
}

function isCommissioningStatus(value: unknown): value is CommissioningStatus {
  return (
    value === 'pending' ||
    value === 'in_progress' ||
    value === 'commissioned' ||
    value === 'failed'
  );
}

function isMaintenanceStatus(value: unknown): value is MaintenanceStatus {
  return (
    value === 'assigned' ||
    value === 'accepted' ||
    value === 'completed' ||
    value === 'cancelled'
  );
}

function parseEquipmentRecord(raw: unknown): EquipmentRecord {
  if (typeof raw !== 'object' || raw === null) {
    throw new EquipmentCareError(EquipmentCareErrorCode.UNKNOWN, '设备记录格式非法');
  }
  const r = raw as Record<string, unknown>;
  if (!isCommissioningStatus(r.commissioningStatus)) {
    throw new EquipmentCareError(EquipmentCareErrorCode.UNKNOWN, '设备调试状态非法');
  }
  return {
    id: assertNonEmptyString(r.id, EquipmentCareErrorCode.INVALID_EQUIPMENT_ID, '设备ID'),
    code: typeof r.code === 'string' ? r.code : '',
    name: typeof r.name === 'string' ? r.name : '',
    model: typeof r.model === 'string' ? r.model : '',
    location: typeof r.location === 'string' ? r.location : '',
    commissioningStatus: r.commissioningStatus,
    commissionedAt: typeof r.commissionedAt === 'string' ? r.commissionedAt : null,
  };
}

function parseMaintenanceAssignment(raw: unknown): MaintenanceAssignment {
  if (typeof raw !== 'object' || raw === null) {
    throw new EquipmentCareError(EquipmentCareErrorCode.UNKNOWN, '维护任务格式非法');
  }
  const r = raw as Record<string, unknown>;
  if (!isMaintenanceStatus(r.status)) {
    throw new EquipmentCareError(EquipmentCareErrorCode.UNKNOWN, '维护任务状态非法');
  }
  return {
    id: assertNonEmptyString(r.id, EquipmentCareErrorCode.INVALID_ASSIGNMENT_ID, '维护任务ID'),
    equipmentId: typeof r.equipmentId === 'string' ? r.equipmentId : '',
    equipmentCode: typeof r.equipmentCode === 'string' ? r.equipmentCode : '',
    planName: typeof r.planName === 'string' ? r.planName : '',
    scheduledAt: typeof r.scheduledAt === 'string' ? r.scheduledAt : '',
    status: r.status,
    assignee: typeof r.assignee === 'string' ? r.assignee : '',
  };
}

export function createEquipmentCareService(http: HttpClient): EquipmentCareService {
  return {
    async loadSnapshot(): Promise<EquipmentCareSnapshot> {
      const [equipmentRaw, assignmentsRaw] = await Promise.all([
        http.get<unknown>('/api/equipment/records'),
        http.get<unknown>('/api/maintenance/assignments'),
      ]);
      const equipmentList = Array.isArray(equipmentRaw) ? equipmentRaw : [];
      const assignmentList = Array.isArray(assignmentsRaw) ? assignmentsRaw : [];
      return {
        equipment: equipmentList.map(parseEquipmentRecord),
        assignments: assignmentList.map(parseMaintenanceAssignment),
      };
    },

    async acceptAssignment(assignmentId: string, assignee: string): Promise<MaintenanceAssignment> {
      const id = assertNonEmptyString(
        assignmentId,
        EquipmentCareErrorCode.INVALID_ASSIGNMENT_ID,
        '维护任务ID',
      );
      const who = assertNonEmptyString(assignee, EquipmentCareErrorCode.INVALID_ASSIGNEE, '接单人');
      const raw = await http.post<unknown>(
        `/api/maintenance/assignments/${encodeURIComponent(id)}/accept`,
        { assignee: who },
      );
      const parsed = parseMaintenanceAssignment(raw);
      if (parsed.status === 'accepted' && parsed.assignee !== who) {
        throw new EquipmentCareError(
          EquipmentCareErrorCode.DUPLICATE_ACCEPT,
          '该维护任务已被他人接单',
        );
      }
      return parsed;
    },
  };
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

export const COMMISSIONING_LABEL: Record<CommissioningStatus, string> = {
  pending: '待调试',
  in_progress: '调试中',
  commissioned: '已调试',
  failed: '调试失败',
};

export const MAINTENANCE_LABEL: Record<MaintenanceStatus, string> = {
  assigned: '已派单',
  accepted: '已接单',
  completed: '已完成',
  cancelled: '已取消',
};

export function summarizeCommissioning(equipment: EquipmentRecord[]): {
  total: number;
  commissioned: number;
  pending: number;
} {
  let commissioned = 0;
  let pending = 0;
  for (const item of equipment) {
    if (item.commissioningStatus === 'commissioned') {
      commissioned += 1;
    } else if (item.commissioningStatus === 'pending' || item.commissioningStatus === 'in_progress') {
      pending += 1;
    }
  }
  return { total: equipment.length, commissioned, pending };
}

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

export interface EquipmentCarePageProps {
  /** 注入的 HTTP 客户端；未提供时使用默认 fetch 客户端 */
  httpClient?: HttpClient;
  /** 默认 API 基地址 */
  baseUrl?: string;
  /** 当前操作人（接单人） */
  currentUser?: string;
}

export function EquipmentCarePage(props: EquipmentCarePageProps): React.ReactElement {
  const { httpClient, baseUrl = '', currentUser = 'operator' } = props;

  const service = useMemo<EquipmentCareService>(() => {
    const client = httpClient ?? createFetchHttpClient(baseUrl);
    return createEquipmentCareService(client);
  }, [httpClient, baseUrl]);

  const [snapshot, setSnapshot] = useState<EquipmentCareSnapshot>({ equipment: [], assignments: [] });
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await service.loadSnapshot();
      setSnapshot(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [service]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleAccept = useCallback(
    async (assignmentId: string) => {
      setAcceptingId(assignmentId);
      setError(null);
      try {
        const updated = await service.acceptAssignment(assignmentId, currentUser);
        setSnapshot((prev) => ({
          ...prev,
          assignments: prev.assignments.map((a) => (a.id === updated.id ? updated : a)),
        }));
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setAcceptingId(null);
      }
    },
    [service, currentUser],
  );

  const summary = useMemo(() => summarizeCommissioning(snapshot.equipment), [snapshot.equipment]);

  return (
    <div className="equipment-care-page" data-testid="equipment-care-page">
      <header className="equipment-care-header">
        <h1>设备能力与预防维护准备</h1>
        <button type="button" onClick={() => void reload()} disabled={loading}>
          {loading ? '刷新中…' : '刷新'}
        </button>
      </header>

      {error !== null ? (
        <div className="equipment-care-error" role="alert" data-testid="equipment-care-error">
          {error}
        </div>
      ) : null}

      <section className="equipment-care-summary" data-testid="equipment-care-summary">
        <span>设备总数：{summary.total}</span>
        <span>已调试：{summary.commissioned}</span>
        <span>待调试：{summary.pending}</span>
      </section>

      <section className="equipment-care-equipment">
        <h2>设备能力</h2>
        <table>
          <thead>
            <tr>
              <th>编码</th>
              <th>名称</th>
              <th>型号</th>
              <th>位置</th>
              <th>调试状态</th>
            </tr>
          </thead>
          <tbody>
            {snapshot.equipment.map((item) => (
              <tr key={item.id} data-testid={`equipment-row-${item.id}`}>
                <td>{item.code}</td>
                <td>{item.name}</td>
                <td>{item.model}</td>
                <td>{item.location}</td>
                <td>{COMMISSIONING_LABEL[item.commissioningStatus]}</td>
              </tr>
            ))}
            {snapshot.equipment.length === 0 ? (
              <tr>
                <td colSpan={5}>暂无设备</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </section>

      <section className="equipment-care-maintenance">
        <h2>预防维护任务</h2>
        <table>
          <thead>
            <tr>
              <th>设备</th>
              <th>计划</th>
              <th>计划时间</th>
              <th>状态</th>
              <th>接单人</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {snapshot.assignments.map((item) => (
              <tr key={item.id} data-testid={`assignment-row-${item.id}`}>
                <td>{item.equipmentCode}</td>
                <td>{item.planName}</td>
                <td>{item.scheduledAt}</td>
                <td>{MAINTENANCE_LABEL[item.status]}</td>
                <td>{item.assignee}</td>
                <td>
                  <button
                    type="button"
                    disabled={item.status !== 'assigned' || acceptingId === item.id}
                    onClick={() => void handleAccept(item.id)}
                  >
                    {acceptingId === item.id ? '接单中…' : '接单'}
                  </button>
                </td>
              </tr>
            ))}
            {snapshot.assignments.length === 0 ? (
              <tr>
                <td colSpan={6}>暂无维护任务</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </section>
    </div>
  );
}

export default EquipmentCarePage;
