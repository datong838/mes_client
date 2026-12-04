import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * T-D-equipmentMaintenance
 * 页面：设备维修工单与备件管理（模块 TNET / 域 page）
 * 接真 API：通过注入的 http 客户端调用云端接口，不做 mock。
 */

export interface HttpClient {
  get<T>(url: string, params?: Record<string, unknown>): Promise<T>;
  post<T>(url: string, body?: unknown): Promise<T>;
}

export type MaintenanceStatus = 'PENDING' | 'ACCEPTED' | 'REPAIRING' | 'DONE' | 'CANCELLED';

export interface MaintenanceOrder {
  id: string;
  orderNo: string;
  equipmentId: string;
  equipmentName: string;
  faultDesc: string;
  status: MaintenanceStatus;
  assignee?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SparePart {
  id: string;
  partNo: string;
  name: string;
  stock: number;
  unit: string;
}

export interface SparePartUsage {
  id: string;
  orderId: string;
  partId: string;
  partNo: string;
  quantity: number;
  usedAt: string;
}

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiError {
  code: string;
  message: string;
}

export const API = {
  listOrders: '/api/maintenance/orders',
  acceptAssignment: '/api/maintenance/acceptAssignment',
  listSpareParts: '/api/equipment/spareParts',
  recordCommissioning: '/api/equipment/recordCommissioning',
} as const;

export const ERROR_CODES = {
  INVALID_PARAM: 'E_INVALID_PARAM',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  NETWORK: 'E_NETWORK',
  UNKNOWN: 'E_UNKNOWN',
} as const;

export function isApiError(e: unknown): e is ApiError {
  return typeof e === 'object' && e !== null && 'code' in e && 'message' in e;
}

export function toApiError(e: unknown): ApiError {
  if (isApiError(e)) return e;
  if (e instanceof Error) return { code: ERROR_CODES.UNKNOWN, message: e.message };
  return { code: ERROR_CODES.UNKNOWN, message: String(e) };
}

/** 输入校验：工单查询参数 */
export function validateOrderQuery(input: { page?: number; pageSize?: number; status?: string }): { page: number; pageSize: number; status?: MaintenanceStatus } {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    throw { code: ERROR_CODES.INVALID_PARAM, message: 'page 必须为正整数' } as ApiError;
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw { code: ERROR_CODES.INVALID_PARAM, message: 'pageSize 必须在 1..200 之间' } as ApiError;
  }
  const allowed: MaintenanceStatus[] = ['PENDING', 'ACCEPTED', 'REPAIRING', 'DONE', 'CANCELLED'];
  if (input.status !== undefined && !allowed.includes(input.status as MaintenanceStatus)) {
    throw { code: ERROR_CODES.INVALID_PARAM, message: `status 非法: ${input.status}` } as ApiError;
  }
  return { page, pageSize, status: input.status as MaintenanceStatus | undefined };
}

/** 输入校验：接单 */
export function validateAccept(input: { orderId?: string; assignee?: string }): { orderId: string; assignee: string } {
  const orderId = (input.orderId ?? '').trim();
  const assignee = (input.assignee ?? '').trim();
  if (!orderId) throw { code: ERROR_CODES.INVALID_PARAM, message: 'orderId 不能为空' } as ApiError;
  if (!assignee) throw { code: ERROR_CODES.INVALID_PARAM, message: 'assignee 不能为空' } as ApiError;
  return { orderId, assignee };
}

/** 输入校验：备件领用 */
export function validatePartUsage(input: { orderId?: string; partId?: string; quantity?: number }): { orderId: string; partId: string; quantity: number } {
  const orderId = (input.orderId ?? '').trim();
  const partId = (input.partId ?? '').trim();
  const quantity = input.quantity ?? 0;
  if (!orderId) throw { code: ERROR_CODES.INVALID_PARAM, message: 'orderId 不能为空' } as ApiError;
  if (!partId) throw { code: ERROR_CODES.INVALID_PARAM, message: 'partId 不能为空' } as ApiError;
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw { code: ERROR_CODES.INVALID_PARAM, message: 'quantity 必须为正整数' } as ApiError;
  }
  return { orderId, partId, quantity };
}

/** 幂等键：同一业务动作重复提交时复用 */
export function buildIdempotencyKey(action: string, payload: Record<string, unknown>): string {
  const raw = `${action}:${JSON.stringify(payload)}`;
  let hash = 0;
  for (let i = 0; i < raw.length; i += 1) {
    hash = (hash * 31 + raw.charCodeAt(i)) | 0;
  }
  return `${action}-${(hash >>> 0).toString(16)}`;
}

/** 服务层：工单与备件数据访问（接真 API） */
export class EquipmentMaintenanceService {
  private readonly submitted = new Set<string>();

  constructor(private readonly http: HttpClient) {}

  async listOrders(query: { page?: number; pageSize?: number; status?: string }): Promise<PageResult<MaintenanceOrder>> {
    const valid = validateOrderQuery(query);
    const params: Record<string, unknown> = { page: valid.page, pageSize: valid.pageSize };
    if (valid.status) params.status = valid.status;
    return this.http.get<PageResult<MaintenanceOrder>>(API.listOrders, params);
  }

  async listSpareParts(): Promise<SparePart[]> {
    const res = await this.http.get<{ items: SparePart[] }>(API.listSpareParts);
    return res.items;
  }

  async acceptAssignment(input: { orderId?: string; assignee?: string }): Promise<MaintenanceOrder> {
    const valid = validateAccept(input);
    const key = buildIdempotencyKey('accept', valid);
    if (this.submitted.has(key)) {
      throw { code: ERROR_CODES.DUPLICATE_SUBMIT, message: '该工单已提交接单，请勿重复操作' } as ApiError;
    }
    this.submitted.add(key);
    try {
      return await this.http.post<MaintenanceOrder>(API.acceptAssignment, valid);
    } catch (e) {
      this.submitted.delete(key);
      throw toApiError(e);
    }
  }

  async recordPartUsage(input: { orderId?: string; partId?: string; quantity?: number }): Promise<SparePartUsage> {
    const valid = validatePartUsage(input);
    const key = buildIdempotencyKey('part', valid);
    if (this.submitted.has(key)) {
      throw { code: ERROR_CODES.DUPLICATE_SUBMIT, message: '该备件领用已提交，请勿重复操作' } as ApiError;
    }
    this.submitted.add(key);
    try {
      return await this.http.post<SparePartUsage>(API.recordCommissioning, valid);
    } catch (e) {
      this.submitted.delete(key);
      throw toApiError(e);
    }
  }
}

export interface EquipmentMaintenancePageProps {
  http: HttpClient;
}

export function EquipmentMaintenancePage({ http }: EquipmentMaintenancePageProps): JSX.Element {
  const service = useMemo(() => new EquipmentMaintenanceService(http), [http]);
  const [orders, setOrders] = useState<MaintenanceOrder[]>([]);
  const [parts, setParts] = useState<SparePart[]>([]);
  const [status, setStatus] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [assignee, setAssignee] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<string>('');
  const [selectedPart, setSelectedPart] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [orderPage, partList] = await Promise.all([
        service.listOrders({ page: 1, pageSize: 50, status: status || undefined }),
        service.listSpareParts(),
      ]);
      setOrders(orderPage.items);
      setParts(partList);
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setLoading(false);
    }
  }, [service, status]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const onAccept = useCallback(async () => {
    setError('');
    try {
      await service.acceptAssignment({ orderId: selectedOrder, assignee });
      await reload();
    } catch (e) {
      setError(toApiError(e).message);
    }
  }, [service, selectedOrder, assignee, reload]);

  const onUsePart = useCallback(async () => {
    setError('');
    try {
      await service.recordPartUsage({ orderId: selectedOrder, partId: selectedPart, quantity });
      await reload();
    } catch (e) {
      setError(toApiError(e).message);
    }
  }, [service, selectedOrder, selectedPart, quantity, reload]);

  return (
    <div className="equipment-maintenance-page" data-testid="equipment-maintenance-page">
      <header className="page-header">
        <h1>设备维修工单与备件</h1>
        <div className="filters">
          <label>
            状态
            <select value={status} onChange={(e) => setStatus(e.target.value)} data-testid="status-filter">
              <option value="">全部</option>
              <option value="PENDING">待接单</option>
              <option value="ACCEPTED">已接单</option>
              <option value="REPAIRING">维修中</option>
              <option value="DONE">已完成</option>
              <option value="CANCELLED">已取消</option>
            </select>
          </label>
          <button type="button" onClick={() => void reload()} disabled={loading} data-testid="refresh">
            刷新
          </button>
        </div>
      </header>

      {error ? (
        <div className="error" role="alert" data-testid="error">
          {error}
        </div>
      ) : null}

      <section className="orders">
        <h2>维修工单</h2>
        <table data-testid="orders-table">
          <thead>
            <tr>
              <th>工单号</th>
              <th>设备</th>
              <th>故障描述</th>
              <th>状态</th>
              <th>负责人</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} data-testid={`order-${o.id}`}>
                <td>{o.orderNo}</td>
                <td>{o.equipmentName}</td>
                <td>{o.faultDesc}</td>
                <td>{statusLabel(o.status)}</td>
                <td>{o.assignee ?? '-'}</td>
                <td>
                  <button type="button" onClick={() => setSelectedOrder(o.id)} data-testid={`select-${o.id}`}>
                    选择
                  </button>
                </td>
              </tr>
            ))}
            {orders.length === 0 && !loading ? (
              <tr>
                <td colSpan={6}>暂无工单</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </section>

      <section className="actions">
        <h2>接单</h2>
        <input
          placeholder="负责人"
          value={assignee}
          onChange={(e) => setAssignee(e.target.value)}
          data-testid="assignee-input"
        />
        <button type="button" onClick={() => void onAccept()} disabled={!selectedOrder || !assignee} data-testid="accept-btn">
          接单
        </button>
      </section>

      <section className="parts">
        <h2>备件领用</h2>
        <select value={selectedPart} onChange={(e) => setSelectedPart(e.target.value)} data-testid="part-select">
          <option value="">选择备件</option>
          {parts.map((p) => (
            <option key={p.id} value={p.id}>
              {p.partNo} - {p.name}（库存 {p.stock} {p.unit}）
            </option>
          ))}
        </select>
        <input
          type="number"
          min={1}
          value={quantity}
          onChange={(e) => setQuantity(Number(e.target.value))}
          data-testid="quantity-input"
        />
        <button
          type="button"
          onClick={() => void onUsePart()}
          disabled={!selectedOrder || !selectedPart || quantity < 1}
          data-testid="use-part-btn"
        >
          领用
        </button>
      </section>
    </div>
  );
}

export default EquipmentMaintenancePage;
