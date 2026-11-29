import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface PurchaseRequestLine {
  itemId: string;
  itemName: string;
  quantity: number;
  unit: string;
  unitPrice: number;
}

export interface PurchaseRequest {
  requestId: string;
  requestNo: string;
  applicant: string;
  department: string;
  status: 'draft' | 'pending' | 'approved' | 'rejected';
  createdAt: string;
  totalAmount: number;
  currency: string;
  remark: string;
  lines: PurchaseRequestLine[];
}

export interface ApprovalActionPayload {
  requestId: string;
  decision: 'approve' | 'reject';
  comment: string;
}

export interface ApprovalActionResult {
  requestId: string;
  status: PurchaseRequest['status'];
  idempotent: boolean;
}

export interface MobileApprovalViewApi {
  getPurchaseRequest(requestId: string): Promise<PurchaseRequest>;
  submitApproval(payload: ApprovalActionPayload): Promise<ApprovalActionResult>;
}

export type ErrorCode =
  | 'INVALID_REQUEST_ID'
  | 'INVALID_DECISION'
  | 'INVALID_COMMENT'
  | 'DUPLICATE_SUBMIT'
  | 'FETCH_FAILED'
  | 'SUBMIT_FAILED';

export class MobileApprovalError extends Error {
  readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'MobileApprovalError';
    this.code = code;
  }
}

export function validateRequestId(requestId: unknown): string {
  if (typeof requestId !== 'string' || requestId.trim().length === 0) {
    throw new MobileApprovalError('INVALID_REQUEST_ID', 'requestId 不能为空');
  }
  return requestId.trim();
}

export function validateApprovalPayload(payload: unknown): ApprovalActionPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new MobileApprovalError('INVALID_REQUEST_ID', '审批参数非法');
  }
  const raw = payload as Record<string, unknown>;
  const requestId = validateRequestId(raw.requestId);
  const decision = raw.decision;
  if (decision !== 'approve' && decision !== 'reject') {
    throw new MobileApprovalError('INVALID_DECISION', 'decision 必须为 approve 或 reject');
  }
  const comment = raw.comment;
  if (typeof comment !== 'string' || comment.length > 500) {
    throw new MobileApprovalError('INVALID_COMMENT', 'comment 必须为不超过 500 字的字符串');
  }
  return { requestId, decision, comment };
}

export interface MobileApprovalViewProps {
  api: MobileApprovalViewApi;
  requestId: string;
  onBack?: () => void;
}

const STATUS_LABEL: Record<PurchaseRequest['status'], string> = {
  draft: '草稿',
  pending: '待审批',
  approved: '已通过',
  rejected: '已驳回',
};

function formatAmount(amount: number, currency: string): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${currency} ${safe.toFixed(2)}`;
}

export function MobileApprovalView(props: MobileApprovalViewProps): JSX.Element {
  const { api, requestId, onBack } = props;
  const [request, setRequest] = useState<PurchaseRequest | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [result, setResult] = useState<ApprovalActionResult | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const id = validateRequestId(requestId);
      const data = await api.getPurchaseRequest(id);
      setRequest(data);
    } catch (err) {
      const message = err instanceof MobileApprovalError ? err.message : '加载采购申请失败';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [api, requestId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = useCallback(
    async (decision: 'approve' | 'reject'): Promise<void> => {
      if (submitted || submitting) {
        setError('请勿重复提交');
        return;
      }
      setSubmitting(true);
      setError(null);
      try {
        const payload = validateApprovalPayload({ requestId, decision, comment });
        const res = await api.submitApproval(payload);
        setResult(res);
        setSubmitted(true);
        setRequest((prev) => (prev ? { ...prev, status: res.status } : prev));
      } catch (err) {
        const message = err instanceof MobileApprovalError ? err.message : '提交审批失败';
        setError(message);
      } finally {
        setSubmitting(false);
      }
    },
    [api, comment, requestId, submitted, submitting],
  );

  const totalAmount = useMemo(() => {
    if (!request) return 0;
    return request.lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
  }, [request]);

  if (loading) {
    return (
      <div className="m-approval-view" data-testid="mobile-approval-view">
        <div className="m-approval-loading">加载中…</div>
      </div>
    );
  }

  if (error && !request) {
    return (
      <div className="m-approval-view" data-testid="mobile-approval-view">
        <div className="m-approval-error" role="alert">
          {error}
        </div>
        <button type="button" onClick={() => void load()}>
          重试
        </button>
      </div>
    );
  }

  if (!request) {
    return (
      <div className="m-approval-view" data-testid="mobile-approval-view">
        <div className="m-approval-empty">暂无采购申请</div>
      </div>
    );
  }

  const actionable = request.status === 'pending' && !submitted;

  return (
    <div className="m-approval-view" data-testid="mobile-approval-view">
      <header className="m-approval-header">
        {onBack ? (
          <button type="button" className="m-approval-back" onClick={onBack}>
            返回
          </button>
        ) : null}
        <h1 className="m-approval-title">采购申请详情</h1>
        <span className={`m-approval-status status-${request.status}`} data-testid="approval-status">
          {STATUS_LABEL[request.status]}
        </span>
      </header>

      <section className="m-approval-meta">
        <div className="m-approval-row">
          <span className="label">单号</span>
          <span className="value" data-testid="approval-no">{request.requestNo}</span>
        </div>
        <div className="m-approval-row">
          <span className="label">申请人</span>
          <span className="value">{request.applicant}</span>
        </div>
        <div className="m-approval-row">
          <span className="label">部门</span>
          <span className="value">{request.department}</span>
        </div>
        <div className="m-approval-row">
          <span className="label">申请时间</span>
          <span className="value">{request.createdAt}</span>
        </div>
        <div className="m-approval-row">
          <span className="label">备注</span>
          <span className="value">{request.remark || '—'}</span>
        </div>
      </section>

      <section className="m-approval-lines">
        <h2 className="m-approval-section-title">明细</h2>
        <ul className="m-approval-line-list">
          {request.lines.map((line) => (
            <li key={line.itemId} className="m-approval-line">
              <span className="line-name">{line.itemName}</span>
              <span className="line-qty">
                {line.quantity} {line.unit}
              </span>
              <span className="line-price">{formatAmount(line.quantity * line.unitPrice, request.currency)}</span>
            </li>
          ))}
        </ul>
        <div className="m-approval-total" data-testid="approval-total">
          合计：{formatAmount(totalAmount, request.currency)}
        </div>
      </section>

      {error ? (
        <div className="m-approval-error" role="alert">
          {error}
        </div>
      ) : null}

      {result ? (
        <div className="m-approval-result" data-testid="approval-result">
          审批已提交：{STATUS_LABEL[result.status]}
        </div>
      ) : null}

      {actionable ? (
        <section className="m-approval-actions">
          <textarea
            className="m-approval-comment"
            placeholder="审批意见（可选）"
            value={comment}
            maxLength={500}
            onChange={(e) => setComment(e.target.value)}
          />
          <div className="m-approval-buttons">
            <button
              type="button"
              className="btn-reject"
              disabled={submitting}
              onClick={() => void handleSubmit('reject')}
            >
              驳回
            </button>
            <button
              type="button"
              className="btn-approve"
              disabled={submitting}
              onClick={() => void handleSubmit('approve')}
            >
              通过
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}

export default MobileApprovalView;
