import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

export interface EquipmentWalkthroughItem {
  id: string;
  equipmentCode: string;
  equipmentName: string;
  commissioningId: string;
  maintenanceId: string;
  status: 'pending' | 'in_progress' | 'done';
  assignee: string;
  updatedAt: string;
  note: string;
}

export interface ReviewEquipmentWalkthroughApi {
  list(): Promise<EquipmentWalkthroughItem[]>;
  review(id: string, decision: 'approve' | 'reject', comment: string): Promise<EquipmentWalkthroughItem>;
}

export type ReviewEquipmentWalkthroughErrorCode =
  | 'INVALID_ID'
  | 'INVALID_DECISION'
  | 'INVALID_COMMENT'
  | 'DUPLICATE_REVIEW'
  | 'NOT_FOUND'
  | 'API_ERROR';

export class ReviewEquipmentWalkthroughError extends Error {
  readonly code: ReviewEquipmentWalkthroughErrorCode;
  constructor(code: ReviewEquipmentWalkthroughErrorCode, message: string) {
    super(message);
    this.name = 'ReviewEquipmentWalkthroughError';
    this.code = code;
  }
}

export interface ReviewInput {
  id: string;
  decision: 'approve' | 'reject';
  comment: string;
}

export function validateReviewInput(input: ReviewInput): void {
  if (typeof input.id !== 'string' || input.id.trim().length === 0) {
    throw new ReviewEquipmentWalkthroughError('INVALID_ID', '设备跟进记录 ID 不能为空');
  }
  if (input.decision !== 'approve' && input.decision !== 'reject') {
    throw new ReviewEquipmentWalkthroughError('INVALID_DECISION', '审核结论必须为 approve 或 reject');
  }
  if (typeof input.comment !== 'string' || input.comment.trim().length === 0) {
    throw new ReviewEquipmentWalkthroughError('INVALID_COMMENT', '审核意见不能为空');
  }
}

export interface ReviewEquipmentWalkthroughService {
  load(): Promise<EquipmentWalkthroughItem[]>;
  review(input: ReviewInput): Promise<EquipmentWalkthroughItem>;
}

export function createReviewEquipmentWalkthroughService(
  api: ReviewEquipmentWalkthroughApi,
): ReviewEquipmentWalkthroughService {
  const reviewed = new Set<string>();
  return {
    async load(): Promise<EquipmentWalkthroughItem[]> {
      try {
        const items = await api.list();
        return items.map((it) => ({ ...it }));
      } catch (err) {
        throw new ReviewEquipmentWalkthroughError(
          'API_ERROR',
          `加载设备维修跟进列表失败: ${(err as Error).message}`,
        );
      }
    },
    async review(input: ReviewInput): Promise<EquipmentWalkthroughItem> {
      validateReviewInput(input);
      const key = `${input.id}:${input.decision}`;
      if (reviewed.has(key)) {
        throw new ReviewEquipmentWalkthroughError('DUPLICATE_REVIEW', '该设备跟进记录已提交过相同审核结论');
      }
      try {
        const updated = await api.review(input.id, input.decision, input.comment.trim());
        reviewed.add(key);
        return { ...updated };
      } catch (err) {
        if (err instanceof ReviewEquipmentWalkthroughError) {
          throw err;
        }
        throw new ReviewEquipmentWalkthroughError(
          'API_ERROR',
          `提交设备跟进审核失败: ${(err as Error).message}`,
        );
      }
    },
  };
}

export interface ReviewEquipmentWalkthroughProps {
  api: ReviewEquipmentWalkthroughApi;
}

export function ReviewEquipmentWalkthrough({ api }: ReviewEquipmentWalkthroughProps): JSX.Element {
  const service = useMemo(() => createReviewEquipmentWalkthroughService(api), [api]);
  const [items, setItems] = useState<EquipmentWalkthroughItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [selectedId, setSelectedId] = useState<string>('');
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const refresh = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const list = await service.load();
      setItems(list);
      setSelectedId((prev) => (prev && list.some((i) => i.id === prev) ? prev : list[0]?.id ?? ''));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [service]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const selected = useMemo(
    () => items.find((it) => it.id === selectedId) ?? null,
    [items, selectedId],
  );

  const submit = useCallback(
    async (decision: 'approve' | 'reject'): Promise<void> => {
      if (!selected) {
        setError('请先选择一条设备维修跟进记录');
        return;
      }
      setSubmitting(true);
      setError('');
      try {
        const updated = await service.review({ id: selected.id, decision, comment });
        setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
        setComment('');
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setSubmitting(false);
      }
    },
    [selected, comment, service],
  );

  return (
    <div className="review-equipment-walkthrough" data-testid="review-equipment-walkthrough">
      <header className="review-equipment-walkthrough__header">
        <h1>设备维修跟进审核</h1>
        <button type="button" onClick={() => void refresh()} disabled={loading}>
          刷新
        </button>
      </header>
      {error ? (
        <div className="review-equipment-walkthrough__error" role="alert">
          {error}
        </div>
      ) : null}
      {loading ? (
        <div className="review-equipment-walkthrough__loading">加载中…</div>
      ) : (
        <div className="review-equipment-walkthrough__body">
          <ul className="review-equipment-walkthrough__list">
            {items.map((it) => (
              <li
                key={it.id}
                className={
                  it.id === selectedId
                    ? 'review-equipment-walkthrough__item review-equipment-walkthrough__item--active'
                    : 'review-equipment-walkthrough__item'
                }
                onClick={() => setSelectedId(it.id)}
              >
                <span className="review-equipment-walkthrough__code">{it.equipmentCode}</span>
                <span className="review-equipment-walkthrough__name">{it.equipmentName}</span>
                <span className="review-equipment-walkthrough__status">{statusLabel(it.status)}</span>
                <span className="review-equipment-walkthrough__assignee">{it.assignee}</span>
              </li>
            ))}
            {items.length === 0 ? (
              <li className="review-equipment-walkthrough__empty">暂无待审核的设备维修跟进记录</li>
            ) : null}
          </ul>
          {selected ? (
            <section className="review-equipment-walkthrough__detail">
              <h2>{selected.equipmentName}</h2>
              <dl>
                <dt>设备编号</dt>
                <dd>{selected.equipmentCode}</dd>
                <dt>调试单号</dt>
                <dd>{selected.commissioningId}</dd>
                <dt>维修单号</dt>
                <dd>{selected.maintenanceId}</dd>
                <dt>负责人</dt>
                <dd>{selected.assignee}</dd>
                <dt>更新时间</dt>
                <dd>{selected.updatedAt}</dd>
                <dt>备注</dt>
                <dd>{selected.note}</dd>
              </dl>
              <label className="review-equipment-walkthrough__comment-label">
                审核意见
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="请输入审核意见"
                />
              </label>
              <div className="review-equipment-walkthrough__actions">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void submit('approve')}
                >
                  通过
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void submit('reject')}
                >
                  驳回
                </button>
              </div>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}

export default ReviewEquipmentWalkthrough;
