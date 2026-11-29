import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface ProductVersionRecord {
  id: string;
  productCode: string;
  productName: string;
  version: string;
  status: 'draft' | 'released' | 'archived';
  effectiveDate: string;
  owner: string;
  changeSummary: string;
}

export interface ProductVersionComparisonApi {
  listVersions(productCode: string): Promise<ProductVersionRecord[]>;
}

export type ComparisonField =
  | 'productName'
  | 'version'
  | 'status'
  | 'effectiveDate'
  | 'owner'
  | 'changeSummary';

export const COMPARISON_FIELDS: ReadonlyArray<{ key: ComparisonField; label: string }> = [
  { key: 'productName', label: '产品名称' },
  { key: 'version', label: '版本号' },
  { key: 'status', label: '状态' },
  { key: 'effectiveDate', label: '生效日期' },
  { key: 'owner', label: '负责人' },
  { key: 'changeSummary', label: '变更说明' },
];

export type ComparisonErrorCode =
  | 'INVALID_PRODUCT_CODE'
  | 'INVALID_SELECTION'
  | 'VERSION_NOT_FOUND'
  | 'API_FAILURE';

export interface ComparisonError {
  code: ComparisonErrorCode;
  message: string;
}

export interface ComparisonRow {
  field: ComparisonField;
  label: string;
  left: string;
  right: string;
  changed: boolean;
}

export interface ComparisonResult {
  left: ProductVersionRecord;
  right: ProductVersionRecord;
  rows: ComparisonRow[];
}

const STATUS_LABEL: Record<ProductVersionRecord['status'], string> = {
  draft: '草稿',
  released: '已发布',
  archived: '已归档',
};

const PRODUCT_CODE_PATTERN = /^[A-Za-z0-9_-]{2,32}$/;

export function validateProductCode(raw: string): ComparisonError | null {
  const value = raw.trim();
  if (!PRODUCT_CODE_PATTERN.test(value)) {
    return {
      code: 'INVALID_PRODUCT_CODE',
      message: '产品编码需为 2-32 位字母、数字、下划线或短横线',
    };
  }
  return null;
}

export function validateSelection(
  records: ReadonlyArray<ProductVersionRecord>,
  leftId: string,
  rightId: string,
): ComparisonError | null {
  if (!leftId || !rightId) {
    return { code: 'INVALID_SELECTION', message: '请选择两个版本进行对照' };
  }
  if (leftId === rightId) {
    return { code: 'INVALID_SELECTION', message: '对照的两个版本不能相同' };
  }
  const left = records.find((item) => item.id === leftId);
  const right = records.find((item) => item.id === rightId);
  if (!left || !right) {
    return { code: 'VERSION_NOT_FOUND', message: '所选版本不存在，请刷新后重试' };
  }
  return null;
}

function fieldValue(record: ProductVersionRecord, field: ComparisonField): string {
  if (field === 'status') {
    return STATUS_LABEL[record.status];
  }
  return record[field];
}

export function buildComparison(
  records: ReadonlyArray<ProductVersionRecord>,
  leftId: string,
  rightId: string,
): { result?: ComparisonResult; error?: ComparisonError } {
  const error = validateSelection(records, leftId, rightId);
  if (error) {
    return { error };
  }
  const left = records.find((item) => item.id === leftId) as ProductVersionRecord;
  const right = records.find((item) => item.id === rightId) as ProductVersionRecord;
  const rows: ComparisonRow[] = COMPARISON_FIELDS.map(({ key, label }) => {
    const leftValue = fieldValue(left, key);
    const rightValue = fieldValue(right, key);
    return { field: key, label, left: leftValue, right: rightValue, changed: leftValue !== rightValue };
  });
  return { result: { left, right, rows } };
}

export interface ProductVersionComparisonProps {
  api: ProductVersionComparisonApi;
  initialProductCode?: string;
}

export function ProductVersionComparison(props: ProductVersionComparisonProps): JSX.Element {
  const { api, initialProductCode = '' } = props;
  const [productCode, setProductCode] = useState<string>(initialProductCode);
  const [records, setRecords] = useState<ProductVersionRecord[]>([]);
  const [leftId, setLeftId] = useState<string>('');
  const [rightId, setRightId] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ComparisonError | null>(null);

  const loadVersions = useCallback(
    async (code: string): Promise<void> => {
      const codeError = validateProductCode(code);
      if (codeError) {
        setError(codeError);
        setRecords([]);
        setLeftId('');
        setRightId('');
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const list = await api.listVersions(code.trim());
        setRecords(list);
        setLeftId(list.length > 0 ? list[0].id : '');
        setRightId(list.length > 1 ? list[1].id : '');
      } catch (err) {
        setRecords([]);
        setLeftId('');
        setRightId('');
        setError({
          code: 'API_FAILURE',
          message: err instanceof Error ? err.message : '版本列表加载失败',
        });
      } finally {
        setLoading(false);
      }
    },
    [api],
  );

  useEffect(() => {
    if (initialProductCode.trim().length > 0) {
      void loadVersions(initialProductCode);
    }
  }, [initialProductCode, loadVersions]);

  const comparison = useMemo(() => {
    if (records.length === 0 || !leftId || !rightId) {
      return null;
    }
    const outcome = buildComparison(records, leftId, rightId);
    return outcome.result ?? null;
  }, [records, leftId, rightId]);

  const handleSubmit = useCallback(
    (event: React.FormEvent<HTMLFormElement>): void => {
      event.preventDefault();
      void loadVersions(productCode);
    },
    [loadVersions, productCode],
  );

  return (
    <section className="product-version-comparison" data-testid="product-version-comparison">
      <header className="product-version-comparison__header">
        <h1>产品资料版本对照</h1>
        <p className="product-version-comparison__hint">输入产品编码，选择两个版本查看字段差异。</p>
      </header>

      <form className="product-version-comparison__form" onSubmit={handleSubmit}>
        <label htmlFor="pvc-product-code">产品编码</label>
        <input
          id="pvc-product-code"
          name="productCode"
          value={productCode}
          placeholder="例如 PRD-001"
          onChange={(event) => setProductCode(event.target.value)}
        />
        <button type="submit" disabled={loading}>
          {loading ? '加载中…' : '查询版本'}
        </button>
      </form>

      {error ? (
        <div className="product-version-comparison__error" role="alert" data-testid="pvc-error">
          [{error.code}] {error.message}
        </div>
      ) : null}

      {records.length > 0 ? (
        <div className="product-version-comparison__selectors">
          <label htmlFor="pvc-left">基准版本</label>
          <select
            id="pvc-left"
            value={leftId}
            onChange={(event) => setLeftId(event.target.value)}
          >
            {records.map((item) => (
              <option key={item.id} value={item.id}>
                {item.version}（{STATUS_LABEL[item.status]}）
              </option>
            ))}
          </select>

          <label htmlFor="pvc-right">对比版本</label>
          <select
            id="pvc-right"
            value={rightId}
            onChange={(event) => setRightId(event.target.value)}
          >
            {records.map((item) => (
              <option key={item.id} value={item.id}>
                {item.version}（{STATUS_LABEL[item.status]}）
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {comparison ? (
        <table className="product-version-comparison__table" data-testid="pvc-table">
          <thead>
            <tr>
              <th>字段</th>
              <th>{comparison.left.version}</th>
              <th>{comparison.right.version}</th>
              <th>差异</th>
            </tr>
          </thead>
          <tbody>
            {comparison.rows.map((row) => (
              <tr
                key={row.field}
                className={row.changed ? 'is-changed' : ''}
                data-changed={row.changed ? 'true' : 'false'}
              >
                <td>{row.label}</td>
                <td>{row.left}</td>
                <td>{row.right}</td>
                <td>{row.changed ? '有差异' : '一致'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </section>
  );
}

export default ProductVersionComparison;
