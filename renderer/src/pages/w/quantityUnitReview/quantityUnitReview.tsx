import React, { useCallback, useEffect, useMemo, useState } from 'react';

export type QuantityUnit = 'PCS' | 'KG' | 'M' | 'L' | 'BOX';

export interface QuantityUnitReviewItem {
  id: string;
  materialCode: string;
  materialName: string;
  quantity: number;
  unit: QuantityUnit;
  reviewed: boolean;
  updatedAt: string;
}

export interface QuantityUnitReviewApi {
  list(): Promise<QuantityUnitReviewItem[]>;
  submit(input: { materialCode: string; quantity: number; unit: QuantityUnit }): Promise<QuantityUnitReviewItem>;
}

export type ErrorCode =
  | 'INVALID_MATERIAL_CODE'
  | 'INVALID_QUANTITY'
  | 'INVALID_UNIT'
  | 'DUPLICATE_SUBMISSION'
  | 'API_ERROR';

export interface ValidationResult {
  ok: boolean;
  code?: ErrorCode;
  message?: string;
}

const VALID_UNITS: readonly QuantityUnit[] = ['PCS', 'KG', 'M', 'L', 'BOX'];

export function validateQuantityUnitInput(input: {
  materialCode: string;
  quantity: number;
  unit: string;
}): ValidationResult {
  const code = input.materialCode.trim();
  if (code.length === 0) {
    return { ok: false, code: 'INVALID_MATERIAL_CODE', message: '物料编码不能为空' };
  }
  if (!Number.isFinite(input.quantity) || input.quantity <= 0) {
    return { ok: false, code: 'INVALID_QUANTITY', message: '物料数量必须为正数' };
  }
  if (!VALID_UNITS.includes(input.unit as QuantityUnit)) {
    return { ok: false, code: 'INVALID_UNIT', message: '计量单位不合法' };
  }
  return { ok: true };
}

export function buildSubmissionKey(input: {
  materialCode: string;
  quantity: number;
  unit: string;
}): string {
  return `${input.materialCode.trim()}|${input.quantity}|${input.unit}`;
}

export interface QuantityUnitReviewPageProps {
  api: QuantityUnitReviewApi;
}

export function QuantityUnitReviewPage(props: QuantityUnitReviewPageProps): JSX.Element {
  const { api } = props;
  const [items, setItems] = useState<QuantityUnitReviewItem[]>([]);
  const [materialCode, setMaterialCode] = useState<string>('');
  const [quantity, setQuantity] = useState<string>('');
  const [unit, setUnit] = useState<QuantityUnit>('PCS');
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

  const parsedQuantity = useMemo<number>(() => {
    const n = Number(quantity);
    return Number.isFinite(n) ? n : NaN;
  }, [quantity]);

  const handleSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      setError('');
      const validation = validateQuantityUnitInput({ materialCode, quantity: parsedQuantity, unit });
      if (!validation.ok) {
        setError(validation.message ?? '参数非法');
        return;
      }
      const key = buildSubmissionKey({ materialCode, quantity: parsedQuantity, unit });
      if (submittedKeys[key]) {
        setError('重复提交：该物料数量已提交');
        return;
      }
      setSubmitting(true);
      try {
        const created = await api.submit({
          materialCode: materialCode.trim(),
          quantity: parsedQuantity,
          unit,
        });
        setSubmittedKeys((prev) => ({ ...prev, [key]: true }));
        setItems((prev) => [created, ...prev]);
        setMaterialCode('');
        setQuantity('');
      } catch (e) {
        setError(e instanceof Error ? e.message : '提交失败');
      } finally {
        setSubmitting(false);
      }
    },
    [api, materialCode, parsedQuantity, submittedKeys, unit],
  );

  return (
    <div className="quantity-unit-review-page" data-testid="quantity-unit-review-page">
      <header className="quantity-unit-review-page__header">
        <h1>物料数量与单位复核</h1>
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
          物料数量
          <input
            type="number"
            name="quantity"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="请输入物料数量"
            min="0"
            step="any"
          />
        </label>
        <label>
          计量单位
          <select name="unit" value={unit} onChange={(e) => setUnit(e.target.value as QuantityUnit)}>
            {VALID_UNITS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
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
                <th>数量</th>
                <th>单位</th>
                <th>状态</th>
                <th>更新时间</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} data-testid={`row-${item.id}`}>
                  <td>{item.materialCode}</td>
                  <td>{item.materialName}</td>
                  <td>{item.quantity}</td>
                  <td>{item.unit}</td>
                  <td>{item.reviewed ? '已复核' : '待复核'}</td>
                  <td>{item.updatedAt}</td>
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
