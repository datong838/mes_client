import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.specEntry —— 物料尺寸规格录入
 *
 * 业务位置：工程/报价的前置数据。物料主档 wlmz 里只有生产尺寸（produceWidth/Height/Length、
 * productWeight、lenErrScope 公差、heatTreat 热处理），报价、切割方案、装箱计算都读这一套规格；
 * 规格缺项或填错，后面报价与用料就会算错，所以这页是「先补规格、再谈报价」的入口。
 *
 * 数据契约（服务端 quote-supplier.page.ts 已核实）：
 *  - GET  /api/tnet/spec-entry?keyword&page&pageSize
 *        返回 items: materialCode, materialName, width, height, length, weight, tolerance, heatTreat
 *  - POST /api/tnet/spec-entry  body: {materialCode, width, height, length, weight, tolerance}
 *        物料必须存在于 wlmz，否则 404 MATERIAL_NOT_FOUND；写入新 kind specEntry（键=物料编码）
 *
 * 说明：老库没有「规格名 + 规格值 + 单位」这种键值表，本页不造这张表，
 * 按真实存在的「尺寸 + 重量 + 公差」模型做录入与查看。
 */

export const SpecEntryErrorCode = {
  INVALID_MATERIAL_CODE: 'E_SPEC_INVALID_MATERIAL_CODE',
  INVALID_DIMENSION: 'E_SPEC_INVALID_DIMENSION',
  DUPLICATE_SUBMIT: 'E_SPEC_DUPLICATE_SUBMIT',
  API_FAILURE: 'E_SPEC_API_FAILURE',
} as const;

export type SpecEntryErrorCodeType =
  (typeof SpecEntryErrorCode)[keyof typeof SpecEntryErrorCode];

export class SpecEntryError extends Error {
  public readonly code: SpecEntryErrorCodeType;
  public readonly details?: Record<string, unknown>;

  constructor(code: SpecEntryErrorCodeType, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = 'SpecEntryError';
    this.code = code;
    this.details = details;
  }
}

/** 物料规格（服务端 spec-entry 列表行） */
export interface MaterialSpecRow {
  readonly materialCode: string;
  readonly materialName: string;
  /** 生产宽(mm) */
  readonly width: number;
  /** 生产高(mm) */
  readonly height: number;
  /** 生产长(mm) */
  readonly length: number;
  /** 单支重量(kg) */
  readonly weight: number;
  /** 长度公差（老库 lenErrScope 原值，无字典时照原样显示） */
  readonly tolerance: string;
  /** 热处理要求（老库 heatTreat 原值） */
  readonly heatTreat: string;
}

export interface SpecEntryInput {
  readonly materialCode: string;
  readonly width: number;
  readonly height: number;
  readonly length: number;
  readonly weight: number;
  readonly tolerance: string;
}

export interface SpecListQuery {
  readonly keyword?: string;
  readonly page?: number;
  readonly pageSize?: number;
}

export interface SpecListPage {
  readonly items: readonly MaterialSpecRow[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现）。 */
export interface ApiClient {
  post<TResponse>(path: string, body: unknown, headers?: Record<string, string>): Promise<TResponse>;
  get<TResponse>(path: string, headers?: Record<string, string>): Promise<TResponse>;
}

export interface SpecEntryRepo {
  listSpecs(query: SpecListQuery): Promise<SpecListPage>;
  saveSpec(input: SpecEntryInput): Promise<MaterialSpecRow>;
}

const SPEC_API = '/api/tnet/spec-entry';

function num(v: unknown): number {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
}

function text(v: unknown): string {
  return v === undefined || v === null ? '' : String(v);
}

export function parseSpecRow(raw: unknown): MaterialSpecRow {
  const r = (raw ?? {}) as Record<string, unknown>;
  return {
    materialCode: text(r['materialCode'] ?? r['id']),
    materialName: text(r['materialName']),
    width: num(r['width']),
    height: num(r['height']),
    length: num(r['length']),
    weight: num(r['weight']),
    tolerance: text(r['tolerance']),
    heatTreat: text(r['heatTreat']),
  };
}

export function createSpecEntryRepo(api: ApiClient): SpecEntryRepo {
  return {
    async listSpecs(query: SpecListQuery): Promise<SpecListPage> {
      const params = new URLSearchParams();
      if (query.keyword?.trim()) params.set('keyword', query.keyword.trim());
      params.set('page', String(query.page ?? 1));
      params.set('pageSize', String(query.pageSize ?? 20));
      const res = await api.get<Record<string, unknown>>(`${SPEC_API}?${params.toString()}`);
      const raw = Array.isArray(res?.['items'])
        ? (res['items'] as unknown[])
        : Array.isArray(res?.['records'])
          ? (res['records'] as unknown[])
          : null;
      if (!raw) {
        throw new SpecEntryError(SpecEntryErrorCode.API_FAILURE, '服务端返回结构非法（缺少 items）');
      }
      const items = raw.map(parseSpecRow);
      return {
        items,
        total: typeof res?.['total'] === 'number' ? (res['total'] as number) : items.length,
        page: typeof res?.['page'] === 'number' ? (res['page'] as number) : (query.page ?? 1),
        pageSize:
          typeof res?.['pageSize'] === 'number' ? (res['pageSize'] as number) : (query.pageSize ?? 20),
      };
    },
    async saveSpec(input: SpecEntryInput): Promise<MaterialSpecRow> {
      const res = await api.post<Record<string, unknown>>(SPEC_API, {
        materialCode: input.materialCode.trim(),
        width: input.width,
        height: input.height,
        length: input.length,
        weight: input.weight,
        tolerance: input.tolerance.trim(),
      });
      if (!res || typeof res !== 'object') {
        throw new SpecEntryError(SpecEntryErrorCode.API_FAILURE, '服务端返回结构非法');
      }
      return parseSpecRow(res);
    },
  };
}

/* ------------------------------ 校验 ------------------------------ */

export interface ValidationResult {
  readonly ok: boolean;
  readonly code?: string;
  readonly message?: string;
}

export function validateSpecInput(input: SpecEntryInput): ValidationResult {
  const code = input.materialCode.trim();
  if (code.length === 0) {
    return { ok: false, code: SpecEntryErrorCode.INVALID_MATERIAL_CODE, message: '物料编码不能为空' };
  }
  const dims: Array<[string, number]> = [
    ['宽', input.width],
    ['高', input.height],
    ['长', input.length],
    ['单支重量', input.weight],
  ];
  for (const [label, v] of dims) {
    if (!Number.isFinite(v) || v < 0) {
      return {
        ok: false,
        code: SpecEntryErrorCode.INVALID_DIMENSION,
        message: `${label}必须是不小于 0 的数字`,
      };
    }
  }
  if (input.weight === 0) {
    // 重量为 0 会让装箱与计价算成 0，老库大量存在这个空洞，录入时必须拦
    return {
      ok: false,
      code: SpecEntryErrorCode.INVALID_DIMENSION,
      message: '单支重量不能为 0（装箱与计价会算错）',
    };
  }
  return { ok: true };
}

/** 幂等键：同一物料同一组尺寸重复提交视为同一次操作 */
export function makeIdempotencyKey(input: SpecEntryInput): string {
  return [
    input.materialCode.trim(),
    input.width,
    input.height,
    input.length,
    input.weight,
    input.tolerance.trim(),
  ].join('|');
}

export interface SpecEntryPageProps {
  readonly apiClient?: ApiClient;
  readonly client?: ApiClient;
  readonly http?: ApiClient;
  /** 预填物料编码（可选） */
  readonly initialProductId?: string;
}

const PAGE_SIZE = 20;

export function SpecEntryPage(props: SpecEntryPageProps): JSX.Element {
  const api: ApiClient = (props.apiClient ?? props.client ?? props.http) as ApiClient;
  const repo = useMemo(() => createSpecEntryRepo(api), [api]);

  const [keyword, setKeyword] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [data, setData] = useState<SpecListPage>({ items: [], total: 0, page: 1, pageSize: PAGE_SIZE });
  const [listError, setListError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  const [materialCode, setMaterialCode] = useState<string>(props.initialProductId ?? '');
  const [width, setWidth] = useState<string>('');
  const [height, setHeight] = useState<string>('');
  const [length, setLength] = useState<string>('');
  const [weight, setWeight] = useState<string>('');
  const [tolerance, setTolerance] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [notice, setNotice] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setListError('');
    try {
      setData(await repo.listSpecs({ keyword, page, pageSize: PAGE_SIZE }));
    } catch (err) {
      setListError(err instanceof Error ? err.message : '加载失败');
      setData({ items: [], total: 0, page, pageSize: PAGE_SIZE });
    } finally {
      setLoading(false);
    }
  }, [page, keyword, repo]);

  useEffect(() => {
    void load();
  }, [load]);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      setFormError('');
      setNotice('');
      const input: SpecEntryInput = {
        materialCode,
        width: Number(width || 0),
        height: Number(height || 0),
        length: Number(length || 0),
        weight: Number(weight || 0),
        tolerance,
      };
      const check = validateSpecInput(input);
      if (!check.ok) {
        setFormError(check.message ?? '参数非法');
        return;
      }
      setSubmitting(true);
      try {
        const saved = await repo.saveSpec(input);
        setNotice(`物料 ${saved.materialCode} 规格已保存（长 ${saved.length} / 重 ${saved.weight}kg）`);
        setKeyword(saved.materialCode);
        setPage(1);
        await load();
      } catch (err) {
        setFormError(err instanceof Error ? err.message : '保存失败');
      } finally {
        setSubmitting(false);
      }
    },
    [height, keyword, length, load, materialCode, tolerance, weight, width, repo],
  );

  const totalPages = Math.max(1, Math.ceil(data.total / Math.max(1, data.pageSize)));
  const missingWeight = data.items.filter((r) => r.weight === 0).length;

  return (
    <div className="spec-entry-page" data-testid="spec-entry-page">
      <header className="page-header">
        <h1>物料尺寸规格录入</h1>
        <p className="page-desc">
          规格来自物料主档 wlmz 的生产尺寸：宽 / 高 / 长 / 单支重量 / 长度公差 / 热处理。
          报价、切割方案与装箱都读这一套数，重量为 0 会让计价算成 0，所以录入时直接拦。
        </p>
      </header>

      <form className="spec-entry-form" onSubmit={onSubmit} data-testid="spec-form">
        <label>
          物料编码
          <input
            value={materialCode}
            onChange={(e) => setMaterialCode(e.target.value)}
            placeholder="如 XD-01-0001"
            data-testid="material-code"
          />
        </label>
        <label>
          宽(mm)
          <input value={width} onChange={(e) => setWidth(e.target.value)} inputMode="decimal" />
        </label>
        <label>
          高(mm)
          <input value={height} onChange={(e) => setHeight(e.target.value)} inputMode="decimal" />
        </label>
        <label>
          长(mm)
          <input value={length} onChange={(e) => setLength(e.target.value)} inputMode="decimal" />
        </label>
        <label>
          单支重量(kg)
          <input value={weight} onChange={(e) => setWeight(e.target.value)} inputMode="decimal" />
        </label>
        <label>
          长度公差
          <input
            value={tolerance}
            onChange={(e) => setTolerance(e.target.value)}
            placeholder="老库 lenErrScope 原值，可空"
          />
        </label>
        <button type="submit" disabled={submitting} data-testid="submit-spec">
          {submitting ? '保存中…' : '保存规格'}
        </button>
      </form>

      {formError ? (
        <p className="error" role="alert" data-testid="form-error">
          {formError}
        </p>
      ) : null}
      {notice ? (
        <p className="notice" data-testid="page-notice">
          {notice}
        </p>
      ) : null}

      <section className="spec-entry-list">
        <div className="spec-entry-list__toolbar">
          <input
            aria-label="关键字"
            value={keyword}
            placeholder="物料编码 / 名称"
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
          />
          <button type="button" onClick={() => void load()} disabled={loading}>
            {loading ? '查询中…' : '查询'}
          </button>
          <span data-testid="spec-summary">
            共 {data.total} 条 · 本页缺重量 {missingWeight} 条
          </span>
        </div>

        {listError ? (
          <p className="error" role="alert">
            {listError}
          </p>
        ) : null}

        <table className="spec-entry-table">
          <thead>
            <tr>
              <th>物料编码</th>
              <th>物料名称</th>
              <th className="number">宽(mm)</th>
              <th className="number">高(mm)</th>
              <th className="number">长(mm)</th>
              <th className="number">单支重量(kg)</th>
              <th>长度公差</th>
              <th>热处理</th>
            </tr>
          </thead>
          <tbody>
            {data.items.length === 0 ? (
              <tr>
                <td colSpan={8} data-testid="spec-empty">
                  {loading ? '加载中…' : '暂无物料规格'}
                </td>
              </tr>
            ) : (
              data.items.map((row) => (
                <tr key={row.materialCode} data-testid={`spec-row-${row.materialCode}`}>
                  <td>{row.materialCode || '—'}</td>
                  <td>{row.materialName || '—'}</td>
                  <td className="number">{row.width || '—'}</td>
                  <td className="number">{row.height || '—'}</td>
                  <td className="number">{row.length || '—'}</td>
                  <td className="number">
                    {row.weight ? row.weight : <span className="tag-warn">缺</span>}
                  </td>
                  <td>{row.tolerance || '—'}</td>
                  <td>{row.heatTreat || '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <footer className="pager">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            上一页
          </button>
          <span>
            第 {page} / {totalPages} 页，共 {data.total} 条
          </span>
          <button
            type="button"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((p) => p + 1)}
          >
            下一页
          </button>
        </footer>
      </section>
    </div>
  );
}

export default SpecEntryPage;
