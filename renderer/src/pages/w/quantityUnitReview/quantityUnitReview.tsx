import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * W.page.quantityUnitReview —— 物料数量与单位复核
 *
 * 2026-12-02 以老库为准改造（接线台账 §6.1）：
 *   服务端数据源是 wlmz（物料主数据）的包装字段 —— perBoxCount / boxLength / boxWidth /
 *   boxHeight / boxWeight / produceLength，以及由服务端算出的 missingUnits（缺哪些计量字段）。
 *   老库**没有**"单个物料的数量 + 计量单位"这种记录，"数量/单位"是设计稿的想象字段，已删除。
 *   复核动作写入 kind quantityUnitReview，契约 {materialCode, perBoxCount, boxLength, boxWeight, decision, note}。
 */

export interface QuantityUnitReviewItem {
  id: string;
  materialCode: string;
  materialName: string;
  /** 每箱数量（老库 wlmz.perBoxCount） */
  perBoxCount: number;
  /** 缺失的计量字段（服务端算：perBoxCount/boxLength/boxWidth/boxHeight/boxWeight） */
  missingUnits: string[];
  /** 审核结论：approve / reject；未审为 null */
  decision: 'approve' | 'reject' | null;
  reviewed: boolean;
  /** 审核时间（服务端 reviewedAt）；未审为 null */
  updatedAt: string | null;
}

export interface QuantityUnitReviewSubmitInput {
  materialCode: string;
  perBoxCount: number;
  boxLength: number;
  boxWeight: number;
  decision: 'approve' | 'reject';
  note: string;
}

export interface QuantityUnitReviewApi {
  list(): Promise<QuantityUnitReviewItem[]>;
  submit(input: QuantityUnitReviewSubmitInput): Promise<QuantityUnitReviewItem>;
}

export type ErrorCode =
  | 'INVALID_MATERIAL_CODE'
  | 'INVALID_PER_BOX_COUNT'
  | 'INVALID_BOX_DIMENSION'
  | 'INVALID_DECISION'
  | 'DUPLICATE_SUBMISSION'
  | 'API_ERROR';

export interface ValidationResult {
  ok: boolean;
  code?: ErrorCode;
  message?: string;
}

const DECISIONS: ReadonlyArray<'approve' | 'reject'> = ['approve', 'reject'];

export function validateQuantityUnitInput(input: {
  materialCode: string;
  perBoxCount: number;
  boxLength: number;
  boxWeight: number;
  decision: string;
}): ValidationResult {
  if (input.materialCode.trim().length === 0) {
    return { ok: false, code: 'INVALID_MATERIAL_CODE', message: '物料编码不能为空' };
  }
  if (!Number.isFinite(input.perBoxCount) || input.perBoxCount <= 0) {
    return { ok: false, code: 'INVALID_PER_BOX_COUNT', message: '每箱数量必须为正数' };
  }
  if (!Number.isFinite(input.boxLength) || input.boxLength < 0
    || !Number.isFinite(input.boxWeight) || input.boxWeight < 0) {
    return { ok: false, code: 'INVALID_BOX_DIMENSION', message: '箱长/箱重必须为非负数' };
  }
  if (!DECISIONS.includes(input.decision as 'approve' | 'reject')) {
    return { ok: false, code: 'INVALID_DECISION', message: '审核结论只能是 approve 或 reject' };
  }
  return { ok: true };
}

export function buildSubmissionKey(input: {
  materialCode: string;
  perBoxCount: number;
  decision: string;
}): string {
  return `${input.materialCode.trim()}|${input.perBoxCount}|${input.decision}`;
}

export interface QuantityUnitReviewPageProps {
  api?: QuantityUnitReviewApi;
  client?: unknown;
  http?: unknown;
  baseUrl?: string;
}

export function QuantityUnitReviewPage(props: QuantityUnitReviewPageProps): JSX.Element {
  // 路由层注入的是 get/post 客户端；只有业务 api 不存在时才自己用适配器包一层，
  // 否则 api.list 不存在 → 页面永远空且报 "api.list is not a function"。
  const api = React.useMemo<QuantityUnitReviewApi>(() => {
    if (props.api && typeof props.api.list === 'function') {
      return props.api;
    }
    return createHttpQuantityUnitReviewApi({ baseUrl: props.baseUrl ?? '' });
  }, [props.api, props.baseUrl]);
  const [items, setItems] = useState<QuantityUnitReviewItem[]>([]);
  const [materialCode, setMaterialCode] = useState<string>('');
  const [perBoxCount, setPerBoxCount] = useState<string>('');
  const [boxLength, setBoxLength] = useState<string>('');
  const [boxWeight, setBoxWeight] = useState<string>('');
  const [decision, setDecision] = useState<'approve' | 'reject'>('approve');
  const [note, setNote] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submittedKeys, setSubmittedKeys] = useState<Record<string, true>>({});

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const data = await api.list();
      setItems(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const parsed = useMemo(() => ({
    perBoxCount: Number(perBoxCount),
    boxLength: boxLength === '' ? 0 : Number(boxLength),
    boxWeight: boxWeight === '' ? 0 : Number(boxWeight),
  }), [perBoxCount, boxLength, boxWeight]);

  const handleSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      setError('');
      const validation = validateQuantityUnitInput({
        materialCode, perBoxCount: parsed.perBoxCount, boxLength: parsed.boxLength,
        boxWeight: parsed.boxWeight, decision,
      });
      if (!validation.ok) {
        setError(validation.message ?? '参数非法');
        return;
      }
      const key = buildSubmissionKey({ materialCode, perBoxCount: parsed.perBoxCount, decision });
      if (submittedKeys[key]) {
        setError('重复提交：该物料同一结论已提交');
        return;
      }
      setSubmitting(true);
      try {
        const created = await api.submit({
          materialCode: materialCode.trim(),
          perBoxCount: parsed.perBoxCount,
          boxLength: parsed.boxLength,
          boxWeight: parsed.boxWeight,
          decision,
          note: note.trim(),
        });
        setSubmittedKeys((prev) => ({ ...prev, [key]: true }));
        setItems((prev) => [created, ...prev.filter((x) => x.materialCode !== created.materialCode)]);
        setMaterialCode('');
        setPerBoxCount('');
        setBoxLength('');
        setBoxWeight('');
        setNote('');
      } catch (e) {
        setError(e instanceof Error ? e.message : '提交失败');
      } finally {
        setSubmitting(false);
      }
    },
    [api, materialCode, parsed, decision, note, submittedKeys],
  );

  return (
    <div className="quantity-unit-review-page" data-testid="quantity-unit-review-page">
      <header className="quantity-unit-review-page__header">
        <h1>物料数量与单位复核</h1>
        <p className="quantity-unit-review-page__note">
          复核对象是物料主数据的包装计量（每箱数量 / 箱长 / 箱重）；老系统没有「单笔数量+单位」记录。
        </p>
      </header>
      <form className="quantity-unit-review-page__form" onSubmit={(e) => void handleSubmit(e)}>
        <label>
          物料编码
          <input
            type="text"
            name="materialCode"
            value={materialCode}
            onChange={(e) => setMaterialCode(e.target.value)}
            placeholder="请输入物料编码"
          />
        </label>
        <label>
          每箱数量
          <input
            type="number"
            name="perBoxCount"
            value={perBoxCount}
            onChange={(e) => setPerBoxCount(e.target.value)}
            placeholder="每箱装多少"
            min="0"
            step="any"
          />
        </label>
        <label>
          箱长(mm)
          <input
            type="number"
            name="boxLength"
            value={boxLength}
            onChange={(e) => setBoxLength(e.target.value)}
            min="0"
            step="any"
          />
        </label>
        <label>
          箱重(kg)
          <input
            type="number"
            name="boxWeight"
            value={boxWeight}
            onChange={(e) => setBoxWeight(e.target.value)}
            min="0"
            step="any"
          />
        </label>
        <label>
          审核结论
          <select name="decision" value={decision} onChange={(e) => setDecision(e.target.value as 'approve' | 'reject')}>
            <option value="approve">通过</option>
            <option value="reject">驳回</option>
          </select>
        </label>
        <label>
          备注
          <input type="text" name="note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="可选" />
        </label>
        <button type="submit" disabled={submitting}>
          {submitting ? '提交中…' : '提交复核'}
        </button>
      </form>
      {error ? (
        <div className="quantity-unit-review-page__error" role="alert" data-testid="error-message">
          {error}
        </div>
      ) : null}
      <section className="quantity-unit-review-page__list">
        <h2>复核记录</h2>
        {loading ? <p>加载中…</p> : null}
        {!loading && items.length === 0 ? <p>暂无记录</p> : null}
        {items.length > 0 ? (
          <table>
            <thead>
              <tr>
                <th>物料编码</th>
                <th>物料名称</th>
                <th>每箱数量</th>
                <th>缺失计量项</th>
                <th>状态</th>
                <th>审核时间</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} data-testid={`row-${item.id}`}>
                  <td>{item.materialCode}</td>
                  <td>{item.materialName}</td>
                  <td>{item.perBoxCount}</td>
                  <td>{item.missingUnits.length ? item.missingUnits.join('、') : '—'}</td>
                  <td>{item.reviewed ? (item.decision === 'reject' ? '已驳回' : '已通过') : '待复核'}</td>
                  <td>{item.updatedAt ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </section>
    </div>
  );
}

export default QuantityUnitReviewPage;

// ── 真服务接线（M4-映射台账：GET page/quantityUnitReview + POST …/submit）──────
// 改造后页面字段与服务端 1:1；形状做「有 code 按信封、无 code 视为 data」加法兼容。
export interface HttpQuantityUnitReviewApiOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

export function createHttpQuantityUnitReviewApi(
  options: HttpQuantityUnitReviewApiOptions,
): QuantityUnitReviewApi {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl.replace(/\/+$/, '');

  async function call(path: string, init?: RequestInit): Promise<unknown> {
    let res: Response;
    try { res = await fetchImpl(`${baseUrl}${path}`, init); }
    catch (err) { throw new Error(`网络请求失败：${err instanceof Error ? err.message : String(err)}`); }
    let body: unknown;
    try { body = await res.json(); } catch { throw new Error('响应不是合法 JSON'); }
    const o = (body ?? {}) as Record<string, unknown>;
    if (typeof o.code === 'number') {
      if (o.code !== 0) throw new Error(String(o.message ?? `业务错误码 ${o.code}`));
      return o.data;
    }
    if (!res.ok) throw new Error(String(o.message ?? `服务端错误：HTTP ${res.status}`));
    return body;
  }

  const toItem = (r: Record<string, unknown>): QuantityUnitReviewItem => {
    // 服务端把审核结论放在 item.review 子对象里（review: null 表示未审），
    // 提交接口则直接返回扁平字段；两种都认，避免「审过了仍显示未审」。
    const rev = (r.review && typeof r.review === 'object' ? r.review : {}) as Record<string, unknown>;
    const raw = r.decision ?? rev.decision;
    const decision = raw == null ? null : String(raw);
    const reviewedAt = r.reviewedAt ?? rev.reviewedAt ?? rev.createdAt;
    return {
      id: String(r.id ?? r.materialCode ?? ''),
      materialCode: String(r.materialCode ?? r.id ?? ''),
      materialName: String(r.materialName ?? ''),
      perBoxCount: typeof r.perBoxCount === 'number' ? r.perBoxCount : Number(r.perBoxCount ?? 0),
      missingUnits: Array.isArray(r.missingUnits) ? r.missingUnits.map(String) : [],
      decision: decision === 'approve' || decision === 'reject' ? decision : null,
      reviewed: Boolean(r.reviewed) || decision !== null,
      updatedAt: reviewedAt == null ? null : String(reviewedAt),
    };
  };

  return {
    async list(): Promise<QuantityUnitReviewItem[]> {
      const data = await call('/api/tnet/page/quantityUnitReview') as Record<string, unknown>;
      const raw = Array.isArray(data.items) ? data.items as Array<Record<string, unknown>> : [];
      return raw.map(toItem);
    },
    async submit(input: QuantityUnitReviewSubmitInput): Promise<QuantityUnitReviewItem> {
      const validation = validateQuantityUnitInput({ ...input, decision: input.decision });
      if (!validation.ok) throw new Error(validation.message ?? '参数非法');
      const data = await call('/api/tnet/page/quantityUnitReview/submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          materialCode: input.materialCode.trim(),
          perBoxCount: input.perBoxCount,
          boxLength: input.boxLength,
          boxWeight: input.boxWeight,
          decision: input.decision,
          note: input.note,
        }),
      }) as Record<string, unknown>;
      return toItem({ materialName: '', missingUnits: [], reviewed: true, ...data });
    },
  };
}
