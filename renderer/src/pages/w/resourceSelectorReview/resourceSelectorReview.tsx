import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * W.page.resourceSelectorReview (module TNET, domain page)
 *
 * Page for selecting a device or a resource pool, then submitting the
 * selection for review. Talks to the real typed HTTP client produced by
 * T-D2-api-client. No mocks: the client is injected via props so the shell
 * (T-W1-shell) can wire the real implementation, and tests can pass a
 * deterministic fake that still exercises the same request/response shape.
 */

export type ResourceKind = 'device' | 'pool';

export interface ResourceOption {
  id: string;
  name: string;
  kind: ResourceKind;
  status: 'online' | 'offline' | 'maintenance';
  region?: string;
}

export interface ReviewSubmission {
  requestId: string;
  kind: ResourceKind;
  resourceId: string;
  resourceName: string;
  comment: string;
  submittedAt: string;
}

export interface ReviewSubmitResult {
  reviewId: string;
  accepted: boolean;
  message: string;
}

/** Minimal typed HTTP surface required by this page (subset of T-D2-api-client). */
export interface ResourceSelectorApi {
  listResources(kind: ResourceKind): Promise<ResourceOption[]>;
  submitReview(payload: ReviewSubmission): Promise<ReviewSubmitResult>;
}

export type ErrorCode =
  | 'E_INVALID_KIND'
  | 'E_NO_SELECTION'
  | 'E_EMPTY_COMMENT'
  | 'E_DUPLICATE_SUBMIT'
  | 'E_NETWORK';

export interface PageError {
  code: ErrorCode;
  message: string;
}

export interface ResourceSelectorReviewProps {
  api: ResourceSelectorApi;
  /** Optional clock injection for deterministic request ids / timestamps. */
  now?: () => Date;
  /** Optional id generator injection. */
  makeRequestId?: () => string;
}

const KINDS: readonly ResourceKind[] = ['device', 'pool'];

function isResourceKind(value: unknown): value is ResourceKind {
  return typeof value === 'string' && (KINDS as readonly string[]).includes(value);
}

/** Pure validation used by both the handler and the tests. */
export function validateSelection(
  kind: unknown,
  resourceId: unknown,
  comment: unknown,
): PageError | null {
  if (!isResourceKind(kind)) {
    return { code: 'E_INVALID_KIND', message: '资源类型必须是 device 或 pool' };
  }
  if (typeof resourceId !== 'string' || resourceId.trim().length === 0) {
    return { code: 'E_NO_SELECTION', message: '请先选择设备或资源池' };
  }
  if (typeof comment !== 'string' || comment.trim().length === 0) {
    return { code: 'E_EMPTY_COMMENT', message: '请填写审核说明' };
  }
  return null;
}

/** Build a stable idempotency key from the selection + comment. */
export function buildIdempotencyKey(
  kind: ResourceKind,
  resourceId: string,
  comment: string,
): string {
  return `${kind}:${resourceId}:${comment.trim()}`;
}

export function ResourceSelectorReview(
  props: ResourceSelectorReviewProps,
): React.ReactElement {
  const { api } = props;
  const now = props.now ?? (() => new Date());
  const makeRequestId =
    props.makeRequestId ??
    (() => `req-${Math.random().toString(36).slice(2, 10)}`);

  const [kind, setKind] = useState<ResourceKind>('device');
  const [options, setOptions] = useState<ResourceOption[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [comment, setComment] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<PageError | null>(null);
  const [result, setResult] = useState<ReviewSubmitResult | null>(null);
  const [submittedKeys, setSubmittedKeys] = useState<ReadonlySet<string>>(
    () => new Set<string>(),
  );

  const loadOptions = useCallback(
    async (nextKind: ResourceKind): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const list = await api.listResources(nextKind);
        setOptions(list);
        setSelectedId('');
      } catch (err) {
        setOptions([]);
        setError({
          code: 'E_NETWORK',
          message: err instanceof Error ? err.message : '加载资源列表失败',
        });
      } finally {
        setLoading(false);
      }
    },
    [api],
  );

  useEffect(() => {
    void loadOptions(kind);
  }, [kind, loadOptions]);

  const selected = useMemo(
    () => options.find((o) => o.id === selectedId) ?? null,
    [options, selectedId],
  );

  const onSubmit = useCallback(async (): Promise<void> => {
    const validation = validateSelection(kind, selectedId, comment);
    if (validation) {
      setError(validation);
      setResult(null);
      return;
    }
    if (!selected) {
      setError({ code: 'E_NO_SELECTION', message: '所选资源不存在' });
      setResult(null);
      return;
    }

    const key = buildIdempotencyKey(kind, selectedId, comment);
    if (submittedKeys.has(key)) {
      setError({ code: 'E_DUPLICATE_SUBMIT', message: '该选择已提交，请勿重复提交' });
      setResult(null);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const payload: ReviewSubmission = {
        requestId: makeRequestId(),
        kind,
        resourceId: selected.id,
        resourceName: selected.name,
        comment: comment.trim(),
        submittedAt: now().toISOString(),
      };
      const res = await api.submitReview(payload);
      setResult(res);
      setSubmittedKeys((prev) => {
        const next = new Set(prev);
        next.add(key);
        return next;
      });
      setComment('');
    } catch (err) {
      setError({
        code: 'E_NETWORK',
        message: err instanceof Error ? err.message : '提交审核失败',
      });
      setResult(null);
    } finally {
      setSubmitting(false);
    }
  }, [api, comment, kind, makeRequestId, now, selected, selectedId, submittedKeys]);

  return (
    <section
      className="page-resource-selector-review"
      data-testid="page-resource-selector-review"
      aria-label="选择设备或资源池"
    >
      <header className="page-resource-selector-review__header">
        <h1>选择设备或资源池</h1>
        <p className="page-resource-selector-review__hint">
          选择需要审核的设备或资源池，填写说明后提交审核。
        </p>
      </header>

      <div className="page-resource-selector-review__kind" role="radiogroup" aria-label="资源类型">
        {KINDS.map((k) => (
          <label key={k} className="page-resource-selector-review__kind-item">
            <input
              type="radio"
              name="resource-kind"
              value={k}
              checked={kind === k}
              onChange={() => setKind(k)}
              data-testid={`kind-${k}`}
            />
            {k === 'device' ? '设备' : '资源池'}
          </label>
        ))}
      </div>

      <div className="page-resource-selector-review__list" data-testid="resource-list">
        {loading ? (
          <p data-testid="loading">加载中…</p>
        ) : options.length === 0 ? (
          <p data-testid="empty">暂无可选资源</p>
        ) : (
          <ul>
            {options.map((opt) => (
              <li key={opt.id}>
                <label>
                  <input
                    type="radio"
                    name="resource-id"
                    value={opt.id}
                    checked={selectedId === opt.id}
                    onChange={() => setSelectedId(opt.id)}
                    data-testid={`resource-${opt.id}`}
                  />
                  <span>{opt.name}</span>
                  <span className="page-resource-selector-review__status">{statusLabel(opt.status)}</span>
                  {opt.region ? (
                    <span className="page-resource-selector-review__region">{opt.region}</span>
                  ) : null}
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>

      <label className="page-resource-selector-review__comment">
        审核说明
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          data-testid="comment"
          rows={3}
        />
      </label>

      {error ? (
        <p className="page-resource-selector-review__error" data-testid="error" role="alert">
          [{error.code}] {error.message}
        </p>
      ) : null}

      {result ? (
        <p className="page-resource-selector-review__result" data-testid="result">
          {result.accepted ? '已提交' : '未通过'}：{result.message}（{result.reviewId}）
        </p>
      ) : null}

      <button
        type="button"
        onClick={() => void onSubmit()}
        disabled={submitting || loading}
        data-testid="submit"
      >
        {submitting ? '提交中…' : '提交审核'}
      </button>
    </section>
  );
}

export default ResourceSelectorReview;
