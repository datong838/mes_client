import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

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

/**
 * 2026-12-04：真实接口 `subcontract/rework` 返回**小写**状态（实测 `open`），
 * 而页面枚举是大写 4 值且无兜底 → 整列状态空白。这里放开成字符串键 + 大写归一，
 * 并把 `open` 映射成「待返工」。
 */
const STATUS_LABEL: Record<string, string> = {
  PENDING: '待返工',
  OPEN: '待返工',
  IN_PROGRESS: '返工中',
  DONE: '已完成',
  CANCELLED: '已取消',
};

function statusText(status: unknown): string {
  const key = String(status ?? '').toUpperCase();
  return STATUS_LABEL[key] ?? String(status ?? '');
}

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
            : `记录 ${res.id} 已更新为 ${statusText(res.status)}`,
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
      <ProtoPage
        eyebrow="SUB-06 / 委外回收返工跟进"
        title="委外回收返工跟进"
        hint={
          <>
            回收检验不合格的批次要返工，返工是<strong>委外方责任</strong>还是<strong>我们图纸/来料问题</strong>，决定这笔费用谁承担。
            同一批返工可能反复几次，每次都要留跟进记录。
          </>
        }
        tabs={[
          { label: '委外加工跟进', path: '/page/subcontract-journey' },
          { label: '委外加工回收', path: '/page/subcontract-return' },
          { label: '回收重量差异', path: '/page/subcontract-difference' },
          { label: '回收返工跟进（本步骤）', path: '/page/subcontract-rework', current: true },
        ]}
        steps={[
          { title: '委外派发', owner: '计划' },
          { title: '在外加工', owner: '供应商' },
          { title: '分次回收', owner: '收货岗' },
          { title: '差异核对', owner: '委外岗', state: 'current' },
          { title: '结算加工费', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '返工记录', value: `${total} 条` },
              {
                label: '待返工',
                value: `${items.filter((i) => i.status === 'PENDING').length} 条`,
                tone: 'amber',
              },
              {
                label: '已完成',
                value: `${items.filter((i) => i.status === 'DONE').length} 条`,
                tone: 'green',
              },
            ]}
          />
        }
      >
        <div className="toolbar">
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
        </div>

      {error !== '' && (
        <div className="notice" role="alert" data-testid="rework-error">
          <span>{error}</span>
        </div>
      )}
      {notice !== '' && (
        <div className="notice" data-testid="rework-notice">
          <span>{notice}</span>
        </div>
      )}

        <ProtoSection
          title="返工记录"
          meta={`共 ${total} 条`}
          lead="返工原因是责任判定的依据：来料/图纸问题由我们承担，加工不良由供应商承担。点「跟进」写下本次处理，备注就是这条记录的证据。"
        >
          <div className="table-scroll">
      <table className="tnet-subcontract-rework__table">
        <thead>
          <tr>
            <th>委外单号</th>
            <th>回收批次</th>
            <th>物料</th>
            <th>数量</th>
            <th>返工原因</th>
            <th>状态</th>
            <th>更新时间（现有数据没有）</th>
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
              <td>{statusText(item.status)}</td>
              <td>{item.updatedAt || '—'}</td>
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
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>返工费用归属由原因决定。</strong> 同一张返工单，原因写「来料/图纸」就我们掏钱，写「加工不良」就供应商承担。原因栏不能含糊，含糊到最后就是扯皮。
          </p>
          <p>
            <strong>返工不合格要重新走检验。</strong> 返工完不是自动合格，得再检一次；不合格再返工就是新的一条记录，不能把状态直接改成「已完成」。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default SubcontractReworkPage;
