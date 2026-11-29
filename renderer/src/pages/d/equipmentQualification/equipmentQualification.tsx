import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.equipmentQualification
 * 设备复验与资格恢复 页面
 *
 * 依赖：
 *  - T-D2-api-client: 类型化 HTTP 客户端接真 API
 *  - T-D1-shell: desktop shell
 *  - T-F1-workbench-home: workbench home
 *  - T-equipment.recordCommissioning / T-maintenance.acceptAssignment 服务端接口
 *
 * 本页面通过注入的 apiClient 调用真实后端接口，不做任何 mock。
 */

// ---------------------------------------------------------------------------
// 类型定义（与后端接口约定对齐）
// ---------------------------------------------------------------------------

export type QualificationStatus = 'PENDING' | 'QUALIFIED' | 'DISQUALIFIED' | 'RESTORING';

export interface EquipmentQualificationItem {
  id: string;
  equipmentCode: string;
  equipmentName: string;
  status: QualificationStatus;
  lastVerifiedAt: string | null;
  nextVerifyAt: string | null;
  disqualifiedReason: string | null;
  updatedAt: string;
}

export interface ListQualificationQuery {
  keyword?: string;
  status?: QualificationStatus | 'ALL';
  page?: number;
  pageSize?: number;
}

export interface ListQualificationResult {
  items: EquipmentQualificationItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface RestoreQualificationInput {
  equipmentId: string;
  requestId: string;
  remark?: string;
}

export interface RestoreQualificationResult {
  equipmentId: string;
  status: QualificationStatus;
  restoredAt: string;
}

export interface ReverifyQualificationInput {
  equipmentId: string;
  requestId: string;
  verifiedAt: string;
  result: 'PASS' | 'FAIL';
  remark?: string;
}

export interface ReverifyQualificationResult {
  equipmentId: string;
  status: QualificationStatus;
  nextVerifyAt: string | null;
}

/**
 * 类型化 HTTP 客户端接口（由 T-D2-api-client 提供实现）。
 * 页面只依赖该接口，便于测试注入。
 */
export interface ApiClient {
  get<T>(path: string, query?: Record<string, unknown>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class ApiError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ErrorCodes = {
  INVALID_ARGUMENT: 'INVALID_ARGUMENT',
  DUPLICATE_REQUEST: 'DUPLICATE_REQUEST',
  NOT_FOUND: 'NOT_FOUND',
  NETWORK_ERROR: 'NETWORK_ERROR',
  UNKNOWN: 'UNKNOWN',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

// ---------------------------------------------------------------------------
// 输入校验
// ---------------------------------------------------------------------------

export function validateListQuery(query: ListQualificationQuery): void {
  if (query.page !== undefined && (!Number.isInteger(query.page) || query.page < 1)) {
    throw new ApiError(ErrorCodes.INVALID_ARGUMENT, 'page 必须为 >=1 的整数');
  }
  if (query.pageSize !== undefined && (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200)) {
    throw new ApiError(ErrorCodes.INVALID_ARGUMENT, 'pageSize 必须为 1..200 的整数');
  }
  if (query.keyword !== undefined && query.keyword.length > 128) {
    throw new ApiError(ErrorCodes.INVALID_ARGUMENT, 'keyword 长度不能超过 128');
  }
}

export function validateRestoreInput(input: RestoreQualificationInput): void {
  if (!input.equipmentId || input.equipmentId.trim().length === 0) {
    throw new ApiError(ErrorCodes.INVALID_ARGUMENT, 'equipmentId 不能为空');
  }
  if (!input.requestId || input.requestId.trim().length === 0) {
    throw new ApiError(ErrorCodes.INVALID_ARGUMENT, 'requestId 不能为空');
  }
  if (input.remark !== undefined && input.remark.length > 512) {
    throw new ApiError(ErrorCodes.INVALID_ARGUMENT, 'remark 长度不能超过 512');
  }
}

export function validateReverifyInput(input: ReverifyQualificationInput): void {
  if (!input.equipmentId || input.equipmentId.trim().length === 0) {
    throw new ApiError(ErrorCodes.INVALID_ARGUMENT, 'equipmentId 不能为空');
  }
  if (!input.requestId || input.requestId.trim().length === 0) {
    throw new ApiError(ErrorCodes.INVALID_ARGUMENT, 'requestId 不能为空');
  }
  if (!input.verifiedAt || Number.isNaN(Date.parse(input.verifiedAt))) {
    throw new ApiError(ErrorCodes.INVALID_ARGUMENT, 'verifiedAt 必须为合法时间');
  }
  if (input.result !== 'PASS' && input.result !== 'FAIL') {
    throw new ApiError(ErrorCodes.INVALID_ARGUMENT, 'result 必须为 PASS 或 FAIL');
  }
  if (input.remark !== undefined && input.remark.length > 512) {
    throw new ApiError(ErrorCodes.INVALID_ARGUMENT, 'remark 长度不能超过 512');
  }
}

// ---------------------------------------------------------------------------
// 幂等 requestId 生成
// ---------------------------------------------------------------------------

let requestSeq = 0;
export function makeRequestId(prefix: string): string {
  requestSeq += 1;
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${requestSeq}-${rand}`;
}

// ---------------------------------------------------------------------------
// Service 层（业务编排，调用真实 API）
// ---------------------------------------------------------------------------

export const API_PATHS = {
  list: '/tnet/equipment/qualification/list',
  restore: '/tnet/equipment/qualification/restore',
  reverify: '/tnet/equipment/qualification/reverify',
} as const;

export class EquipmentQualificationService {
  constructor(private readonly client: ApiClient) {}

  async list(query: ListQualificationQuery): Promise<ListQualificationResult> {
    validateListQuery(query);
    const params: Record<string, unknown> = {};
    if (query.keyword !== undefined && query.keyword !== '') params.keyword = query.keyword;
    if (query.status !== undefined && query.status !== 'ALL') params.status = query.status;
    if (query.page !== undefined) params.page = query.page;
    if (query.pageSize !== undefined) params.pageSize = query.pageSize;
    try {
      return await this.client.get<ListQualificationResult>(API_PATHS.list, params);
    } catch (err) {
      throw normalizeError(err);
    }
  }

  async restore(input: RestoreQualificationInput): Promise<RestoreQualificationResult> {
    validateRestoreInput(input);
    try {
      return await this.client.post<RestoreQualificationResult>(API_PATHS.restore, input);
    } catch (err) {
      throw normalizeError(err);
    }
  }

  async reverify(input: ReverifyQualificationInput): Promise<ReverifyQualificationResult> {
    validateReverifyInput(input);
    try {
      return await this.client.post<ReverifyQualificationResult>(API_PATHS.reverify, input);
    } catch (err) {
      throw normalizeError(err);
    }
  }
}

function normalizeError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  if (err && typeof err === 'object') {
    const maybe = err as { code?: unknown; message?: unknown };
    if (typeof maybe.code === 'string' && typeof maybe.message === 'string') {
      return new ApiError(maybe.code, maybe.message);
    }
  }
  if (err instanceof Error) {
    return new ApiError(ErrorCodes.NETWORK_ERROR, err.message);
  }
  return new ApiError(ErrorCodes.UNKNOWN, '未知错误');
}

// ---------------------------------------------------------------------------
// 状态展示
// ---------------------------------------------------------------------------

export const STATUS_LABEL: Record<QualificationStatus, string> = {
  PENDING: '待复验',
  QUALIFIED: '资格有效',
  DISQUALIFIED: '资格失效',
  RESTORING: '恢复中',
};

export const STATUS_COLOR: Record<QualificationStatus, string> = {
  PENDING: '#d48806',
  QUALIFIED: '#389e0d',
  DISQUALIFIED: '#cf1322',
  RESTORING: '#1677ff',
};

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface EquipmentQualificationPageProps {
  apiClient: ApiClient;
}

export function EquipmentQualificationPage(props: EquipmentQualificationPageProps): JSX.Element {
  const service = useMemo(() => new EquipmentQualificationService(props.apiClient), [props.apiClient]);

  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<QualificationStatus | 'ALL'>('ALL');
  const [items, setItems] = useState<EquipmentQualificationItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await service.list({ keyword, status, page: 1, pageSize: 50 });
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      const e = normalizeError(err);
      setError(`${e.code}: ${e.message}`);
    } finally {
      setLoading(false);
    }
  }, [service, keyword, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRestore = useCallback(
    async (item: EquipmentQualificationItem) => {
      setBusyId(item.id);
      setError(null);
      setNotice(null);
      try {
        const res = await service.restore({
          equipmentId: item.id,
          requestId: makeRequestId('restore'),
        });
        setNotice(`设备 ${item.equipmentCode} 资格恢复成功，状态：${STATUS_LABEL[res.status]}`);
        await load();
      } catch (err) {
        const e = normalizeError(err);
        setError(`${e.code}: ${e.message}`);
      } finally {
        setBusyId(null);
      }
    },
    [service, load],
  );

  const handleReverify = useCallback(
    async (item: EquipmentQualificationItem, result: 'PASS' | 'FAIL') => {
      setBusyId(item.id);
      setError(null);
      setNotice(null);
      try {
        const res = await service.reverify({
          equipmentId: item.id,
          requestId: makeRequestId('reverify'),
          verifiedAt: new Date().toISOString(),
          result,
        });
        setNotice(
          `设备 ${item.equipmentCode} 复验完成，状态：${STATUS_LABEL[res.status]}` +
            (res.nextVerifyAt ? `，下次复验：${res.nextVerifyAt}` : ''),
        );
        await load();
      } catch (err) {
        const e = normalizeError(err);
        setError(`${e.code}: ${e.message}`);
      } finally {
        setBusyId(null);
      }
    },
    [service, load],
  );

  return (
    <div className="page-equipment-qualification" data-testid="equipment-qualification-page">
      <header className="page-header">
        <h1>设备复验与资格恢复</h1>
        <p className="page-subtitle">共 {total} 台设备</p>
      </header>

      <section className="page-toolbar">
        <input
          type="text"
          placeholder="按设备编码/名称搜索"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          data-testid="keyword-input"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as QualificationStatus | 'ALL')}
          data-testid="status-select"
        >
          <option value="ALL">全部状态</option>
          <option value="PENDING">待复验</option>
          <option value="QUALIFIED">资格有效</option>
          <option value="DISQUALIFIED">资格失效</option>
          <option value="RESTORING">恢复中</option>
        </select>
        <button type="button" onClick={() => void load()} disabled={loading} data-testid="refresh-button">
          {loading ? '加载中…' : '刷新'}
        </button>
      </section>

      {error ? (
        <div className="page-error" role="alert" data-testid="error-banner">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="page-notice" data-testid="notice-banner">
          {notice}
        </div>
      ) : null}

      <table className="page-table" data-testid="qualification-table">
        <thead>
          <tr>
            <th>设备编码</th>
            <th>设备名称</th>
            <th>资格状态</th>
            <th>上次复验</th>
            <th>下次复验</th>
            <th>失效原因</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && !loading ? (
            <tr>
              <td colSpan={7} className="empty-row">
                暂无数据
              </td>
            </tr>
          ) : null}
          {items.map((item) => (
            <tr key={item.id} data-testid={`row-${item.id}`}>
              <td>{item.equipmentCode}</td>
              <td>{item.equipmentName}</td>
              <td style={{ color: STATUS_COLOR[item.status] }}>{STATUS_LABEL[item.status]}</td>
              <td>{item.lastVerifiedAt ?? '-'}</td>
              <td>{item.nextVerifyAt ?? '-'}</td>
              <td>{item.disqualifiedReason ?? '-'}</td>
              <td>
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => void handleReverify(item, 'PASS')}
                  data-testid={`reverify-pass-${item.id}`}
                >
                  复验通过
                </button>
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => void handleReverify(item, 'FAIL')}
                  data-testid={`reverify-fail-${item.id}`}
                >
                  复验不通过
                </button>
                <button
                  type="button"
                  disabled={busyId === item.id || item.status === 'QUALIFIED'}
                  onClick={() => void handleRestore(item)}
                  data-testid={`restore-${item.id}`}
                >
                  恢复资格
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default EquipmentQualificationPage;
