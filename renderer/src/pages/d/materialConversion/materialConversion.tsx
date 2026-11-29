import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.materialConversion
 * 页面：废铝换棒（scrap-to-bar）与独立材料转换（standalone conversion）。
 * 接真 API：通过注入的 http 客户端调用 T-materialConversion.adjustFacts 后端接口。
 */

export type MaterialConversionMode = 'scrapToBar' | 'standalone';

export interface MaterialConversionFact {
  id: string;
  mode: MaterialConversionMode;
  sourceMaterial: string;
  targetMaterial: string;
  sourceQty: number;
  targetQty: number;
  ratio: number;
  occurredAt: string;
  remark?: string;
}

export interface AdjustFactsRequest {
  mode: MaterialConversionMode;
  sourceMaterial: string;
  targetMaterial: string;
  sourceQty: number;
  targetQty: number;
  occurredAt: string;
  remark?: string;
  idempotencyKey: string;
}

export interface AdjustFactsResponse {
  ok: boolean;
  code: string;
  message?: string;
  fact?: MaterialConversionFact;
}

export interface TypedHttpClient {
  post<TReq, TRes>(path: string, body: TReq): Promise<TRes>;
  get<TRes>(path: string): Promise<TRes>;
}

export const ADJUST_FACTS_PATH = '/api/materialConversion/adjustFacts';
export const LIST_FACTS_PATH = '/api/materialConversion/adjustFacts';

export interface ValidationResult {
  ok: boolean;
  code: string;
  message?: string;
}

export function validateAdjustFactsRequest(input: AdjustFactsRequest): ValidationResult {
  if (!input || typeof input !== 'object') {
    return { ok: false, code: 'E_INVALID_INPUT', message: '请求体不能为空' };
  }
  if (input.mode !== 'scrapToBar' && input.mode !== 'standalone') {
    return { ok: false, code: 'E_INVALID_MODE', message: 'mode 必须为 scrapToBar 或 standalone' };
  }
  if (typeof input.sourceMaterial !== 'string' || input.sourceMaterial.trim() === '') {
    return { ok: false, code: 'E_INVALID_SOURCE_MATERIAL', message: '来源材料不能为空' };
  }
  if (typeof input.targetMaterial !== 'string' || input.targetMaterial.trim() === '') {
    return { ok: false, code: 'E_INVALID_TARGET_MATERIAL', message: '目标材料不能为空' };
  }
  if (input.sourceMaterial.trim() === input.targetMaterial.trim()) {
    return { ok: false, code: 'E_SAME_MATERIAL', message: '来源与目标材料不能相同' };
  }
  if (typeof input.sourceQty !== 'number' || !Number.isFinite(input.sourceQty) || input.sourceQty <= 0) {
    return { ok: false, code: 'E_INVALID_SOURCE_QTY', message: '来源数量必须为正数' };
  }
  if (typeof input.targetQty !== 'number' || !Number.isFinite(input.targetQty) || input.targetQty <= 0) {
    return { ok: false, code: 'E_INVALID_TARGET_QTY', message: '目标数量必须为正数' };
  }
  if (typeof input.occurredAt !== 'string' || Number.isNaN(Date.parse(input.occurredAt))) {
    return { ok: false, code: 'E_INVALID_OCCURRED_AT', message: '发生时间格式非法' };
  }
  if (typeof input.idempotencyKey !== 'string' || input.idempotencyKey.trim() === '') {
    return { ok: false, code: 'E_MISSING_IDEMPOTENCY_KEY', message: '缺少幂等键' };
  }
  return { ok: true, code: 'OK' };
}

export interface MaterialConversionPageProps {
  http: TypedHttpClient;
  initialMode?: MaterialConversionMode;
}

export function MaterialConversionPage(props: MaterialConversionPageProps): JSX.Element {
  const { http, initialMode = 'scrapToBar' } = props;
  const [mode, setMode] = useState<MaterialConversionMode>(initialMode);
  const [sourceMaterial, setSourceMaterial] = useState('');
  const [targetMaterial, setTargetMaterial] = useState('');
  const [sourceQty, setSourceQty] = useState('');
  const [targetQty, setTargetQty] = useState('');
  const [occurredAt, setOccurredAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [remark, setRemark] = useState('');
  const [facts, setFacts] = useState<MaterialConversionFact[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const ratio = useMemo(() => {
    const s = Number(sourceQty);
    const t = Number(targetQty);
    if (!Number.isFinite(s) || !Number.isFinite(t) || s <= 0 || t <= 0) return null;
    return Number((t / s).toFixed(4));
  }, [sourceQty, targetQty]);

  const loadFacts = useCallback(async () => {
    try {
      const res = await http.get<{ ok: boolean; code: string; data?: MaterialConversionFact[] }>(LIST_FACTS_PATH);
      if (res && res.ok && Array.isArray(res.data)) {
        setFacts(res.data);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载转换记录失败');
    }
  }, [http]);

  useEffect(() => {
    void loadFacts();
  }, [loadFacts]);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setError(null);
      const payload: AdjustFactsRequest = {
        mode,
        sourceMaterial: sourceMaterial.trim(),
        targetMaterial: targetMaterial.trim(),
        sourceQty: Number(sourceQty),
        targetQty: Number(targetQty),
        occurredAt: new Date(occurredAt).toISOString(),
        remark: remark.trim() === '' ? undefined : remark.trim(),
        idempotencyKey: `${mode}:${sourceMaterial.trim()}:${targetMaterial.trim()}:${sourceQty}:${targetQty}:${occurredAt}`,
      };
      const v = validateAdjustFactsRequest(payload);
      if (!v.ok) {
        setError(`${v.code}: ${v.message ?? ''}`);
        return;
      }
      setSubmitting(true);
      try {
        const res = await http.post<AdjustFactsRequest, AdjustFactsResponse>(ADJUST_FACTS_PATH, payload);
        if (!res.ok) {
          setError(`${res.code}: ${res.message ?? '提交失败'}`);
          return;
        }
        if (res.fact) {
          setFacts((prev) => [res.fact as MaterialConversionFact, ...prev]);
        } else {
          await loadFacts();
        }
        setSourceQty('');
        setTargetQty('');
        setRemark('');
      } catch (e) {
        setError(e instanceof Error ? e.message : '提交失败');
      } finally {
        setSubmitting(false);
      }
    },
    [mode, sourceMaterial, targetMaterial, sourceQty, targetQty, occurredAt, remark, http, loadFacts],
  );

  return (
    <div className="material-conversion-page" data-testid="material-conversion-page">
      <header className="material-conversion-page__header">
        <h1>材料转换</h1>
        <nav className="material-conversion-page__tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'scrapToBar'}
            data-testid="tab-scrap-to-bar"
            onClick={() => setMode('scrapToBar')}
          >
            废铝换棒
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'standalone'}
            data-testid="tab-standalone"
            onClick={() => setMode('standalone')}
          >
            独立材料转换
          </button>
        </nav>
      </header>

      <form className="material-conversion-page__form" onSubmit={onSubmit} data-testid="conversion-form">
        <label>
          来源材料
          <input
            data-testid="input-source-material"
            value={sourceMaterial}
            onChange={(e) => setSourceMaterial(e.target.value)}
            placeholder={mode === 'scrapToBar' ? '废铝' : '来源材料'}
          />
        </label>
        <label>
          目标材料
          <input
            data-testid="input-target-material"
            value={targetMaterial}
            onChange={(e) => setTargetMaterial(e.target.value)}
            placeholder={mode === 'scrapToBar' ? '铝棒' : '目标材料'}
          />
        </label>
        <label>
          来源数量
          <input
            data-testid="input-source-qty"
            type="number"
            min="0"
            step="0.0001"
            value={sourceQty}
            onChange={(e) => setSourceQty(e.target.value)}
          />
        </label>
        <label>
          目标数量
          <input
            data-testid="input-target-qty"
            type="number"
            min="0"
            step="0.0001"
            value={targetQty}
            onChange={(e) => setTargetQty(e.target.value)}
          />
        </label>
        <label>
          发生日期
          <input
            data-testid="input-occurred-at"
            type="date"
            value={occurredAt}
            onChange={(e) => setOccurredAt(e.target.value)}
          />
        </label>
        <label>
          备注
          <input data-testid="input-remark" value={remark} onChange={(e) => setRemark(e.target.value)} />
        </label>
        <div className="material-conversion-page__ratio" data-testid="ratio-preview">
          转换比例：{ratio === null ? '—' : ratio}
        </div>
        <button type="submit" disabled={submitting} data-testid="submit-button">
          {submitting ? '提交中…' : '提交转换'}
        </button>
      </form>

      {error ? (
        <div className="material-conversion-page__error" role="alert" data-testid="error-banner">
          {error}
        </div>
      ) : null}

      <table className="material-conversion-page__table" data-testid="facts-table">
        <thead>
          <tr>
            <th>模式</th>
            <th>来源</th>
            <th>目标</th>
            <th>来源数量</th>
            <th>目标数量</th>
            <th>比例</th>
            <th>发生时间</th>
          </tr>
        </thead>
        <tbody>
          {facts.length === 0 ? (
            <tr>
              <td colSpan={7}>暂无转换记录</td>
            </tr>
          ) : (
            facts.map((f) => (
              <tr key={f.id} data-testid={`fact-row-${f.id}`}>
                <td>{f.mode === 'scrapToBar' ? '废铝换棒' : '独立转换'}</td>
                <td>{f.sourceMaterial}</td>
                <td>{f.targetMaterial}</td>
                <td>{f.sourceQty}</td>
                <td>{f.targetQty}</td>
                <td>{f.ratio}</td>
                <td>{f.occurredAt}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default MaterialConversionPage;
