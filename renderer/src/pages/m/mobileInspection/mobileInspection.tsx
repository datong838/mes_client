import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * M.page.mobileInspection
 * 移动端巡检页面：拉取待巡检点位（quality.prepareConsumerSelection），
 * 提交巡检结果（inspection.submitResult）。
 * 通过 T-D2-api-client 的类型化 HTTP 客户端访问真实 API，不做 mock。
 */

// ---- 类型化 HTTP 客户端（T-D2-api-client 约定） ----
export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | boolean>): Promise<ApiResponse<T>>;
  post<T>(path: string, body?: unknown): Promise<ApiResponse<T>>;
}

// ---- 领域类型 ----
export interface InspectionPoint {
  id: string;
  name: string;
  code: string;
  location: string;
  status: 'pending' | 'done';
}

export interface PrepareConsumerSelectionResult {
  points: InspectionPoint[];
}

export interface SubmitResultPayload {
  pointId: string;
  result: 'pass' | 'fail';
  remark: string;
  clientRequestId: string;
}

export interface SubmitResultResponse {
  recordId: string;
  pointId: string;
  accepted: boolean;
}

// ---- 错误码 ----
export const MobileInspectionErrorCode = {
  INVALID_POINT_ID: 'MOBILE_INSPECTION_INVALID_POINT_ID',
  INVALID_RESULT: 'MOBILE_INSPECTION_INVALID_RESULT',
  INVALID_REMARK: 'MOBILE_INSPECTION_INVALID_REMARK',
  INVALID_REQUEST_ID: 'MOBILE_INSPECTION_INVALID_REQUEST_ID',
  DUPLICATE_SUBMIT: 'MOBILE_INSPECTION_DUPLICATE_SUBMIT',
  API_FAILED: 'MOBILE_INSPECTION_API_FAILED',
} as const;

export type MobileInspectionErrorCodeType =
  (typeof MobileInspectionErrorCode)[keyof typeof MobileInspectionErrorCode];

export class MobileInspectionError extends Error {
  public readonly code: MobileInspectionErrorCodeType;
  constructor(code: MobileInspectionErrorCodeType, message: string) {
    super(message);
    this.name = 'MobileInspectionError';
    this.code = code;
  }
}

// ---- 输入校验 ----
const POINT_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const REQUEST_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
const MAX_REMARK_LEN = 200;

export function validateSubmitPayload(payload: SubmitResultPayload): void {
  if (!payload || typeof payload !== 'object') {
    throw new MobileInspectionError(MobileInspectionErrorCode.INVALID_POINT_ID, 'payload 必须为对象');
  }
  if (typeof payload.pointId !== 'string' || !POINT_ID_RE.test(payload.pointId)) {
    throw new MobileInspectionError(
      MobileInspectionErrorCode.INVALID_POINT_ID,
      'pointId 非法：需为 1-64 位字母数字下划线中划线',
    );
  }
  if (payload.result !== 'pass' && payload.result !== 'fail') {
    throw new MobileInspectionError(
      MobileInspectionErrorCode.INVALID_RESULT,
      "result 非法：仅允许 'pass' | 'fail'",
    );
  }
  if (typeof payload.remark !== 'string' || payload.remark.length > MAX_REMARK_LEN) {
    throw new MobileInspectionError(
      MobileInspectionErrorCode.INVALID_REMARK,
      `remark 非法：需为字符串且不超过 ${MAX_REMARK_LEN} 字符`,
    );
  }
  if (typeof payload.clientRequestId !== 'string' || !REQUEST_ID_RE.test(payload.clientRequestId)) {
    throw new MobileInspectionError(
      MobileInspectionErrorCode.INVALID_REQUEST_ID,
      'clientRequestId 非法：需为 8-64 位字母数字下划线中划线',
    );
  }
}

// ---- service 层 ----
export interface MobileInspectionService {
  loadPoints(): Promise<InspectionPoint[]>;
  submitResult(payload: SubmitResultPayload): Promise<SubmitResultResponse>;
}

export function createMobileInspectionService(http: HttpClient): MobileInspectionService {
  return {
    async loadPoints(): Promise<InspectionPoint[]> {
      const res = await http.get<PrepareConsumerSelectionResult>(
        '/api/quality/prepareConsumerSelection',
      );
      if (!res || res.code !== 0 || !res.data || !Array.isArray(res.data.points)) {
        throw new MobileInspectionError(
          MobileInspectionErrorCode.API_FAILED,
          `加载巡检点位失败：${res?.message ?? 'unknown'}`,
        );
      }
      return res.data.points;
    },
    async submitResult(payload: SubmitResultPayload): Promise<SubmitResultResponse> {
      validateSubmitPayload(payload);
      const res = await http.post<SubmitResultResponse>('/api/inspection/submitResult', payload);
      if (!res || res.code !== 0 || !res.data) {
        throw new MobileInspectionError(
          MobileInspectionErrorCode.API_FAILED,
          `提交巡检结果失败：${res?.message ?? 'unknown'}`,
        );
      }
      return res.data;
    },
  };
}

// ---- 幂等：本地已提交请求集合 ----
export function createIdempotencyGuard(): {
  has(requestId: string): boolean;
  mark(requestId: string): void;
  clear(): void;
} {
  const seen = new Set<string>();
  return {
    has: (requestId: string) => seen.has(requestId),
    mark: (requestId: string) => {
      seen.add(requestId);
    },
    clear: () => {
      seen.clear();
    },
  };
}

export function generateRequestId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `req_${ts}_${rand}`.slice(0, 64);
}

// ---- 页面组件 ----
export interface MobileInspectionPageProps {
  http: HttpClient;
}

export function MobileInspectionPage(props: MobileInspectionPageProps): React.ReactElement {
  const { http } = props;
  const service = useMemo(() => createMobileInspectionService(http), [http]);
  const guard = useMemo(() => createIdempotencyGuard(), []);

  const [points, setPoints] = useState<InspectionPoint[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [activePointId, setActivePointId] = useState<string>('');
  const [remark, setRemark] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [toast, setToast] = useState<string>('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await service.loadPoints();
      setPoints(list);
    } catch (e) {
      const msg = e instanceof Error ? e.message : '加载失败';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [service]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleSubmit = useCallback(
    async (pointId: string, result: 'pass' | 'fail') => {
      const requestId = generateRequestId();
      if (guard.has(requestId)) {
        setToast('重复提交已拦截');
        return;
      }
      guard.mark(requestId);
      setSubmitting(true);
      setToast('');
      try {
        await service.submitResult({ pointId, result, remark, clientRequestId: requestId });
        setToast('提交成功');
        setRemark('');
        setActivePointId('');
        await reload();
      } catch (e) {
        const msg = e instanceof Error ? e.message : '提交失败';
        setToast(msg);
      } finally {
        setSubmitting(false);
      }
    },
    [guard, remark, reload, service],
  );

  return (
    <div className="m-mobile-inspection" data-testid="mobile-inspection-page">
      <header className="m-mobile-inspection__header">
        <h1>移动巡检</h1>
        <button type="button" onClick={() => void reload()} disabled={loading}>
          刷新
        </button>
      </header>

      {loading ? <div data-testid="loading">加载中…</div> : null}
      {error ? (
        <div className="m-mobile-inspection__error" data-testid="error">
          {error}
        </div>
      ) : null}

      <ul className="m-mobile-inspection__list">
        {points.map((p) => (
          <li key={p.id} data-testid={`point-${p.id}`} className="m-mobile-inspection__item">
            <div className="m-mobile-inspection__item-title">
              <strong>{p.name}</strong>
              <span className="m-mobile-inspection__code">{p.code}</span>
            </div>
            <div className="m-mobile-inspection__location">{p.location}</div>
            <div className="m-mobile-inspection__status">
              状态：{p.status === 'done' ? '已完成' : '待巡检'}
            </div>
            {activePointId === p.id ? (
              <div className="m-mobile-inspection__form">
                <textarea
                  aria-label="备注"
                  value={remark}
                  maxLength={MAX_REMARK_LEN}
                  onChange={(e) => setRemark(e.target.value)}
                  placeholder="填写备注（可选）"
                />
                <div className="m-mobile-inspection__actions">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleSubmit(p.id, 'pass')}
                  >
                    合格
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleSubmit(p.id, 'fail')}
                  >
                    不合格
                  </button>
                  <button type="button" onClick={() => setActivePointId('')}>
                    取消
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={p.status === 'done'}
                onClick={() => {
                  setActivePointId(p.id);
                  setRemark('');
                }}
              >
                {p.status === 'done' ? '已完成' : '开始巡检'}
              </button>
            )}
          </li>
        ))}
      </ul>

      {toast ? (
        <div className="m-mobile-inspection__toast" data-testid="toast">
          {toast}
        </div>
      ) : null}
    </div>
  );
}

export default MobileInspectionPage;
