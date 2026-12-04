import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * D.page.productVersionComparison —— 型材工艺版本对照
 *
 * 2026-12-02 以老库为准改造（接线台账 §6.4）：
 *   服务端一条物料行带 `versions[]`，每个版本是**排模号（wlPmNo.pmNO）**及其工艺参数
 *   （bestTccd 最佳退刀长度 / fixLength 定尺长度 / surThickness 表面厚度 / heatTreat 热处理 /
 *   lenErrScope 长度公差 / cutFlag 切断标记 / stopFlag 停用标记）。
 *   原页面按「版本号 + 状态 + 生效日期 + 负责人 + 变更说明」设计——这些字段老库没有，
 *   改为按版本摊平、对照真实工艺参数，不编造发布状态与负责人。
 */

export interface ProductVersionRecord {
  /** `${materialCode}|${pmNo}` */
  id: string;
  productCode: string;
  productName: string;
  /** 排模号（同图纸的多个工艺版本） */
  version: string;
  moldCode: string;
  materialType: string;
  bestTccd: number | null;
  fixLength: number | null;
  surThickness: number | null;
  heatTreat: string;
  lenErrScope: string;
  cutFlag: number | null;
  stopFlag: number | null;
}

export interface ProductVersionComparisonApi {
  listVersions(productCode: string): Promise<ProductVersionRecord[]>;
}

export type ComparisonField =
  | 'productName'
  | 'version'
  | 'moldCode'
  | 'materialType'
  | 'bestTccd'
  | 'fixLength'
  | 'surThickness'
  | 'heatTreat'
  | 'lenErrScope'
  | 'cutFlag'
  | 'stopFlag';

export const COMPARISON_FIELDS: ReadonlyArray<{ key: ComparisonField; label: string }> = [
  { key: 'productName', label: '产品名称' },
  { key: 'version', label: '排模号（版本）' },
  { key: 'moldCode', label: '模具号' },
  { key: 'materialType', label: '物料类别' },
  { key: 'bestTccd', label: '最佳退刀长度' },
  { key: 'fixLength', label: '定尺长度' },
  { key: 'surThickness', label: '表面厚度' },
  { key: 'heatTreat', label: '热处理' },
  { key: 'lenErrScope', label: '长度公差' },
  { key: 'cutFlag', label: '切断标记' },
  { key: 'stopFlag', label: '停用标记' },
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

// 物料号可能带前导冒号（实测 1 行 :XD-01-0444），放行冒号
const PRODUCT_CODE_PATTERN = /^[:A-Za-z0-9_-]{2,64}$/;

export function validateProductCode(raw: string): ComparisonError | null {
  const value = raw.trim();
  if (!PRODUCT_CODE_PATTERN.test(value)) {
    return {
      code: 'INVALID_PRODUCT_CODE',
      message: '物料编码需为 2-64 位字母、数字、下划线、短横线或冒号',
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

function displayValue(record: ProductVersionRecord, field: ComparisonField): string {
  const v = record[field];
  if (v === null || v === undefined || v === '') return '—';
  return String(v);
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
    const leftValue = displayValue(left, key);
    const rightValue = displayValue(right, key);
    return { field: key, label, left: leftValue, right: rightValue, changed: leftValue !== rightValue };
  });
  return { result: { left, right, rows } };
}

/** 服务端一条物料带 versions[]，这里摊平成"每版本一行"。 */
export function flattenVersions(raw: Array<Record<string, unknown>>): ProductVersionRecord[] {
  const out: ProductVersionRecord[] = [];
  for (const item of raw) {
    const materialCode = String(item.materialCode ?? item.id ?? '');
    const versions = Array.isArray(item.versions) ? item.versions as Array<Record<string, unknown>> : [];
    if (versions.length === 0) {
      out.push({
        id: `${materialCode}|`,
        productCode: materialCode,
        productName: String(item.materialName ?? ''),
        version: '',
        moldCode: String(item.moldCode ?? ''),
        materialType: String(item.materialType ?? ''),
        bestTccd: null, fixLength: null, surThickness: null,
        heatTreat: '', lenErrScope: '', cutFlag: null, stopFlag: null,
      });
      continue;
    }
    for (const v of versions) {
      const pmNo = String(v.pmNo ?? '');
      out.push({
        id: `${materialCode}|${pmNo}`,
        productCode: materialCode,
        productName: String(item.materialName ?? ''),
        version: pmNo,
        moldCode: String(item.moldCode ?? ''),
        materialType: String(item.materialType ?? ''),
        bestTccd: v.bestTccd == null ? null : Number(v.bestTccd),
        fixLength: v.fixLength == null ? null : Number(v.fixLength),
        surThickness: v.surThickness == null ? null : Number(v.surThickness),
        heatTreat: String(v.heatTreat ?? ''),
        lenErrScope: String(v.lenErrScope ?? ''),
        cutFlag: v.cutFlag == null ? null : Number(v.cutFlag),
        stopFlag: v.stopFlag == null ? null : Number(v.stopFlag),
      });
    }
  }
  return out;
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
    <section data-testid="product-version-comparison">
      <ProtoPage
        eyebrow="ENG-02 / 产品工艺版本对照"
        title="产品工艺版本对照"
        hint={
          <>
            输入型材物料号，对照同一物料下不同排模号（工艺版本）的参数差异。
            参数定义是「定义」，不是「值」——比的是一版和一版之间定义变了什么，不是这一批实际做到了多少。
          </>
        }
        tabs={[
          { label: '版本对照（本步骤）', path: '/master/version-comparison', current: true },
          { label: '客户工程档案', path: '/engineering/customer-products' },
          { label: '排模号版本', path: '/engineering/design-versions' },
          { label: '主数据导入', path: '/master/imports' },
        ]}
        stepLabel={{ title: '工程链', note: '草稿 → 版本冻结 → 对照 → 释放 → 变更' }}
        steps={[
          { title: '技术草稿', owner: '工程', state: 'done' },
          { title: '版本冻结', owner: '工程', state: 'done' },
          { title: '版本对照', owner: '工程 / 计划', state: 'current' },
          { title: '释放工单', owner: '计划' },
          { title: '变更追溯', owner: '工程 / 质量' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '物料', value: productCode || '未查询' },
              { label: '版本数', value: `${records.length} 版` },
              {
                label: '差异字段',
                value: comparison ? `${comparison.rows.filter((r) => r.changed).length} 项` : '—',
                tone: 'amber',
              },
            ]}
          />
        }
      >
      <ProtoSection title="选择版本" bleed={false} lead="先按物料查出版本，再选基准与对比两版。只存草稿不发正式技术版——对照看的是哪一版有效、哪一版只是草稿。">
      <form className="product-version-comparison__form" onSubmit={handleSubmit}>
        <label htmlFor="pvc-product-code">物料编码</label>
        <input
          id="pvc-product-code"
          name="productCode"
          value={productCode}
          placeholder="例如 XD-01-0001"
          onChange={(event) => setProductCode(event.target.value)}
        />
        <button type="submit" disabled={loading}>
          {loading ? '加载中…' : '查询版本'}
        </button>
      </form>

      {error ? (
        <div className="notice" role="alert" data-testid="pvc-error">
          <span>[{error.code}] {error.message}</span>
        </div>
      ) : null}

      {records.length > 0 ? (
        <div className="product-version-comparison__selectors">
          <label htmlFor="pvc-left">基准版本</label>
          <select id="pvc-left" value={leftId} onChange={(event) => setLeftId(event.target.value)}>
            {records.map((item) => (
              <option key={item.id} value={item.id}>
                {item.productCode} · {item.version || '（无排模号）'}
              </option>
            ))}
          </select>

          <label htmlFor="pvc-right">对比版本</label>
          <select id="pvc-right" value={rightId} onChange={(event) => setRightId(event.target.value)}>
            {records.map((item) => (
              <option key={item.id} value={item.id}>
                {item.productCode} · {item.version || '（无排模号）'}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      </ProtoSection>

      {comparison ? (
        <ProtoSection
          title="版本差异"
          meta={`${comparison.rows.filter((r) => r.changed).length} 项有差异`}
          lead="逐字段比两版定义。「有差异」不等于「改错了」——要能回答改过之后和上一版差多少，这一步就是基准。"
        >
        <div className="table-scroll">
        <table className="product-version-comparison__table" data-testid="pvc-table">
          <thead>
            <tr>
              <th>字段</th>
              <th>{comparison.left.version || '（无排模号）'}</th>
              <th>{comparison.right.version || '（无排模号）'}</th>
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
        </div>
        </ProtoSection>
      ) : null}
      </ProtoPage>
    </section>
  );
}

export default ProductVersionComparison;

// ── 真服务接线（GET page/productVersionComparison?wlxh=…）──────────────────────
export interface HttpProductVersionComparisonApiOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

export function createHttpProductVersionComparisonApi(
  options: HttpProductVersionComparisonApiOptions,
): ProductVersionComparisonApi {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl.replace(/\/+$/, '');

  return {
    async listVersions(productCode: string): Promise<ProductVersionRecord[]> {
      const invalid = validateProductCode(productCode);
      if (invalid) throw new Error(invalid.message);
      const qs = new URLSearchParams({ wlxh: productCode.trim(), pageSize: '50' });

      let res: Response;
      try { res = await fetchImpl(`${baseUrl}/api/tnet/page/productVersionComparison?${qs.toString()}`, { headers: { Accept: 'application/json' } }); }
      catch (err) { throw new Error(`网络请求失败：${err instanceof Error ? err.message : String(err)}`); }
      let body: unknown;
      try { body = await res.json(); } catch { throw new Error('响应不是合法 JSON'); }
      const o = (body ?? {}) as Record<string, unknown>;
      const payload = typeof o.code === 'number'
        ? (o.code === 0 ? o.data : (() => { throw new Error(String(o.message ?? `业务错误码 ${o.code}`)); })())
        : body;
      if (!res.ok) throw new Error(String(o.message ?? `服务端错误：HTTP ${res.status}`));

      const p = (payload ?? {}) as Record<string, unknown>;
      const raw = Array.isArray(p.items) ? p.items as Array<Record<string, unknown>> : [];
      return flattenVersions(raw);
    },
  };
}
