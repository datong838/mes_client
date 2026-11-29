import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-subcontractRework
 * 委外回收返工跟进页面（模块 TNET，域 page）。
 *
 * 页面职责：
 *  - 展示委外回收后需要返工的工单列表（回收批次 / 委外单 / 物料 / 返工原因 / 状态）。
 *  - 支持按状态、关键字过滤。
 *  - 支持对单条返工记录提交“跟进”动作（幂等：同一 requestId 重复提交只生效一次）。
 *
 * 数据来源：真实 HTTP API（不 mock）。
 *  - GET  /api/tnet/subcontract/rework?status=&keyword=
 *  - POST /api/tnet/subcontract/rework/:id/follow-up
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type ReworkStatus = 'PENDING' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED';

export interface SubcontractReworkItem {
  id: string;
  dispatchNo: string;
  recycleBatchNo: string;
  materialCode: string;
  materialName: string;
  quantity: number;
  reason: string;
  status: ReworkStatus;
  updatedAt: string;
}

export interface ReworkListResponse {
  items: SubcontractReworkItem[];
  total: number;
}

export interface FollowUpPayload {
  requestId: string;
  remark: string;
  targetStatus: ReworkStatus;
}

export interface FollowUpResponse {
  id: string;
  status: ReworkStatus;
  updatedAt: string;
  idempotent: boolean;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现）。 */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ReworkErrorCode = {
  INVALID_STATUS: 'REWORK_INVALID_STATUS',
  INVALID_KEYWORD: 'REWORK_INVALID_KEYWORD',
  INVALID_ID: 'REWORK_INVALID_ID',
  INVALID_REMARK: 'REWORK_INVALID_REMARK',
  INVALID_REQUEST_ID: 'REWORK_INVALID_REQUEST_ID',
  NETWORK: 'REWORK_NETWORK_ERROR',
} as const;

export type ReworkErrorCodeValue = (typeof ReworkErrorCode)[keyof typeof ReworkErrorCode];

export class ReworkError extends Error {
  public readonly code: ReworkErrorCodeValue;
  constructor(code: ReworkErrorCodeValue, message: string) {
    super(message);
    this.name = 'ReworkError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

const STATUS_SET: ReadonlySet<string> = new Set<ReworkStatus>([
  'PENDING',
  'IN_PROGRESS',
  'DONE',
  'CANCELLED',
]);

export function isReworkStatus(value: unknown): value is ReworkStatus {
  return typeof value === 'string' && STATUS_SET.has(value);
}

export function validateListQuery(input: {
  status?: string;
  keyword?: string;
}): { status?: ReworkStatus; keyword?: string } {
  const out: { status?: ReworkStatus; keyword?: string } = {};
  if (input.status !== undefined && input.status !== '') {
    if (!isReworkStatus(input.status)) {
      throw new ReworkError(ReworkErrorCode.INVALID_STATUS, `非法状态: ${String(input.status)}`);
    }
    out.status = input.status;
  }
  if (input.keyword !== undefined && input.keyword !== '') {
    if (typeof input.keyword !== 'string' || input.keyword.length > 64) {
      throw new ReworkError(ReworkErrorCode.INVALID_KEYWORD, '关键字长度必须 <= 64');
    }
    out.keyword = input.keyword.trim();
  }
  return out;
}

export function validateFollowUp(
  id: string,
  payload: FollowUpPayload,
): FollowUpPayload {
  if (typeof id !== 'string' || id.trim().length === 0) {
    throw new ReworkError(ReworkErrorCode.INVALID_ID, '返工记录 id 不能为空');
  }
  if (typeof payload.requestId !== 'string' || payload.requestId.trim().length < 8) {
    throw new ReworkError(ReworkErrorCode.INVALID_REQUEST_ID, 'requestId 长度必须 >= 8');
  }
  if (typeof payload.remark !== 'string' || payload.remark.length > 200) {
    throw new ReworkError(ReworkErrorCode.INVALID_REMARK, '备注长度必须 <= 200');
  }
  if (!isReworkStatus(payload.targetStatus)) {
    throw new ReworkError(ReworkErrorCode.INVALID_STATUS, `非法目标状态: ${String(payload.targetStatus)}`);
  }
  return {
    requestId: payload.requestId.trim(),
    remark: payload.remark.trim(),
    targetStatus: payload.targetStatus,
  };
}

// ---------------------------------------------------------------------------
// Service / Repo 层（通过注入的 HttpClient 访问真实 API）
// ---------------------------------------------------------------------------

export interface ReworkService {
  list(query: { status?: string; keyword?: string }): Promise<ReworkListResponse>;
  followUp(id: string, payload: FollowUpPayload): Promise<FollowUpResponse>;
}

export function createReworkService(http: HttpClient): ReworkService {
  return {
    async list(query) {
      const valid = validateListQuery(query);
      try {
        const res = await http.get<ReworkListResponse>('/api/tnet/subcontract/rework', {
          status: valid.status,
          keyword: valid.keyword,
        });
        if (!res || !Array.isArray(res.items)) {
          throw new ReworkError(ReworkErrorCode.NETWORK, '响应格式非法');
        }
        return res;
      } catch (err) {
        if (err instanceof ReworkError) throw err;
        throw new ReworkError(ReworkErrorCode.NETWORK, toMessage(err));
      }
    },
    async followUp(id, payload) {
      const valid = validateFollowUp(id, payload);
      try {
        return await http.post<FollowUpResponse>(
          `/api/tnet/subcontract/rework/${encodeURIComponent(id)}/follow-up`,
          valid,
        );
      } catch (err) {
        if (err instanceof ReworkError) throw err;
        throw new ReworkError(ReworkErrorCode.NETWORK, toMessage(err));
      }
    },
  };
}

function toMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

// ---------------------------------------------------------------------------
// 幂等 requestId 生成
// ---------------------------------------------------------------------------

export function createRequestId(seed?: string): string {
  const base = seed ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `rework-${base}`;
}

// ---------------------------------------------------------------------------
// 页面组件
// ---------------------------------------------------------------------------

export interface SubcontractReworkPageProps {
  /** 由 T-D2-api-client 注入的类型化 HTTP 客户端。 */
  http: HttpClient;
}

const STATUS_LABEL: Record<ReworkStatus, string> = {
  PENDING: '待返工',
  IN_PROGRESS: '返工中',
  DONE: '已完成',
  CANCELLED: '已取消',
};

export function SubcontractReworkPage(props: SubcontractReworkPageProps): JSX.Element {
  const { http } = props;
  const service = useMemo(() => createReworkService(http), [http]);

  const [status, setStatus] = useState<string>('');
  const [keyword, setKeyword] = useState<string>('');
  const [items, setItems] = useState<SubcontractReworkItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [activeId, setActiveId] = useState<string>('');
  const [remark, setRemark] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [notice, setNotice] = useState<string>('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await service.list({ status, keyword });
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof ReworkError ? `${err.code}: ${err.message}` : toMessage(err));
    } finally {
      setLoading(false);
    }
  }, [service, status, keyword]);

  useEffect(() => {
    void load();
  }, [load]);

  const onSubmitFollowUp = useCallback(
    async (item: SubcontractReworkItem) => {
      setSubmitting(true);
      setError('');
      setNotice('');
      try {
        const res = await service.followUp(item.id, {
          requestId: createRequestId(item.id),
          remark,
          targetStatus: 'IN_PROGRESS',
        });
        setNotice(
          res.idempotent
            ? `记录 ${res.id} 已提交过，本次为幂等返回`
            : `记录 ${res.id} 已更新为 ${STATUS_LABEL[res.status]}`,
        );
        setActiveId('');
        setRemark('');
        await load();
      } catch (err) {
        setError(err instanceof ReworkError ? `${err.code}: ${err.message}` : toMessage(err));
      } finally {
        setSubmitting(false);
      }
    },
    [service, remark, load],
  );

  return (
    <div className="tnet-subcontract-rework" data-testid="subcontract-rework-page">
      <header className="tnet-subcontract-rework__header">
        <h1>委外回收返工跟进</h1>
        <span className="tnet-subcontract-rework__total" data-testid="rework-total">
          共 {total} 条
        </span>
      </header>

      <section className="tnet-subcontract-rework__filters">
        <label>
          状态
          <select
            data-testid="filter-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">全部</option>
            <option value="PENDING">待返工</option>
            <option value="IN_PROGRESS">返工中</option>
            <option value="DONE">已完成</option>
            <option value="CANCELLED">已取消</option>
          </select>
        </label>
        <label>
          关键字
          <input
            data-testid="filter-keyword"
            type="text"
            value={keyword}
            maxLength={64}
            placeholder="委外单号 / 物料编码"
            onChange={(e) => setKeyword(e.target.value)}
          />
        </label>
        <button type="button" data-testid="btn-refresh" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </section>

      {error !== '' && (
        <div className="tnet-subcontract-rework__error" role="alert" data-testid="rework-error">
          {error}
        </div>
      )}
      {notice !== '' && (
        <div className="tnet-subcontract-rework__notice" data-testid="rework-notice">
          {notice}
        </div>
      )}

      <table className="tnet-subcontract-rework__table">
        <thead>
          <tr>
            <th>委外单号</th>
            <th>回收批次</th>
            <th>物料</th>
            <th>数量</th>
            <th>返工原因</th>
            <th>状态</th>
            <th>更新时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && !loading && (
            <tr>
              <td colSpan={8} data-testid="rework-empty">
                暂无返工记录
              </td>
            </tr>
          )}
          {items.map((item) => (
            <tr key={item.id} data-testid={`rework-row-${item.id}`}>
              <td>{item.dispatchNo}</td>
              <td>{item.recycleBatchNo}</td>
              <td>
                {item.materialCode} / {item.materialName}
              </td>
              <td>{item.quantity}</td>
              <td>{item.reason}</td>
              <td>{STATUS_LABEL[item.status]}</td>
              <td>{item.updatedAt}</td>
              <td>
                {activeId === item.id ? (
                  <span>
                    <input
                      data-testid={`remark-${item.id}`}
                      type="text"
                      value={remark}
                      maxLength={200}
                      placeholder="跟进备注"
                      onChange={(e) => setRemark(e.target.value)}
                    />
                    <button
                      type="button"
                      data-testid={`btn-submit-${item.id}`}
                      disabled={submitting}
                      onClick={() => void onSubmitFollowUp(item)}
                    >
                      提交
                    </button>
                    <button
                      type="button"
                      data-testid={`btn-cancel-${item.id}`}
                      onClick={() => {
                        setActiveId('');
                        setRemark('');
                      }}
                    >
                      取消
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    data-testid={`btn-follow-${item.id}`}
                    onClick={() => {
                      setActiveId(item.id);
                      setRemark('');
                    }}
                  >
                    跟进
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default SubcontractReworkPage;
