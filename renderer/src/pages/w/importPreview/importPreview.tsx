import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * W.page.importPreview — 物料导入暂存区
 *
 * 2026-12-05 重写（清单第二十节）：
 *  - 原页面按「导入批次校验」建模：POST 一个批次号，返回 ok/warning/error 三类行。
 *    真实接口是 **GET** `page/importPreview`，返回的是**老库暂存区**的物料清单
 *    （`source` 可选 temp_order / tempMjxx / temp_store / temp_sbxx 四张暂存表），
 *    每行只有 `rowNo/materialCode/materialName/spec/unit/quantity/status='staged'`。
 *  - 因此：POST 改 GET；「批次号」改为「来源（订单/模具/物料/设备）」；
 *    「正常/警告/错误」三项计数改为**真实可算的三项**（总行数 / 本页行数 / 本页缺规格数）。
 *  - 没有「校验结果」就如实说「已暂存待确认」，不假装做过校验。
 */

export const IMPORT_PREVIEW_ENDPOINT = '/api/tnet/page/importPreview';
export const IMPORT_PREVIEW_PAGE_PATH = '/w/import-preview';
export const MAX_PAGE_SIZE = 200;

/** 暂存区来源（后端 temp_order / tempMjxx / temp_store / temp_sbxx） */
export type ImportPreviewSource = 'order' | 'mold' | 'store' | 'device';

export const SOURCE_LABEL: Record<ImportPreviewSource, string> = {
  order: '订单暂存',
  mold: '模具暂存',
  store: '物料暂存',
  device: '设备暂存',
};

export type ImportPreviewRowStatus = 'staged';

export interface ImportPreviewParams {
  source: ImportPreviewSource;
  keyword: string | undefined;
  materialCode: string | undefined;
  page: number;
  pageSize: number;
}

export interface ImportPreviewRow {
  rowNo: number;
  materialCode: string;
  materialName: string;
  spec: string;
  unit: string;
  quantity: number;
  status: ImportPreviewRowStatus;
  message: string;
}

export interface ImportPreviewSummary {
  /** 后端返回的总行数（不限于本页） */
  total: number;
  /** 本页行数 */
  pageRows: number;
  /** 本页缺规格的行数（真实可算，替代原来的「警告」） */
  missingSpec: number;
  /** 本页缺单位的行数 */
  missingUnit: number;
}

export interface ImportPreviewResult {
  rows: ImportPreviewRow[];
  total: number;
  page: number;
  pageSize: number;
  source: ImportPreviewSource;
  summary: ImportPreviewSummary;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export type ImportPreviewErrorCode = 'INVALID_PARAMS' | 'INVALID_RESPONSE' | 'NETWORK' | 'HTTP';

export class ImportPreviewApiError extends Error {
  public readonly code: ImportPreviewErrorCode;
  public readonly status: number;
  constructor(code: ImportPreviewErrorCode, message: string, status = 0) {
    super(message);
    this.name = 'ImportPreviewApiError';
    this.code = code;
    this.status = status;
  }
}

// ---------------------------------------------------------------------------
// 入参校验
// ---------------------------------------------------------------------------

const SOURCES: readonly ImportPreviewSource[] = ['order', 'mold', 'store', 'device'];

function isSource(v: unknown): v is ImportPreviewSource {
  return typeof v === 'string' && (SOURCES as readonly string[]).includes(v);
}

export function validateImportPreviewParams(raw: unknown): ImportPreviewParams {
  if (!isRecord(raw)) {
    throw new ImportPreviewApiError('INVALID_PARAMS', '查询参数必须是对象');
  }
  const source = raw.source ?? 'store';
  if (!isSource(source)) {
    throw new ImportPreviewApiError('INVALID_PARAMS', `source 必须是 ${SOURCES.join(' / ')}`);
  }
  const page = raw.page ?? 1;
  if (typeof page !== 'number' || !Number.isInteger(page) || page < 1) {
    throw new ImportPreviewApiError('INVALID_PARAMS', 'page 必须是大于 0 的整数');
  }
  const pageSize = raw.pageSize ?? 20;
  if (
    typeof pageSize !== 'number' ||
    !Number.isInteger(pageSize) ||
    pageSize < 1 ||
    pageSize > MAX_PAGE_SIZE
  ) {
    throw new ImportPreviewApiError('INVALID_PARAMS', `pageSize 必须是 1..${MAX_PAGE_SIZE} 的整数`);
  }
  const keyword =
    typeof raw.keyword === 'string' && raw.keyword.trim() !== '' ? raw.keyword.trim() : undefined;
  const materialCode =
    typeof raw.materialCode === 'string' && raw.materialCode.trim() !== ''
      ? raw.materialCode.trim()
      : undefined;
  return { source, keyword, materialCode, page, pageSize };
}

export function buildIdempotencyKey(params: ImportPreviewParams): string {
  return `import-preview:${params.source}:${params.keyword ?? ''}:${params.materialCode ?? ''}:${params.page}:${params.pageSize}`;
}

// ---------------------------------------------------------------------------
// 响应解析
// ---------------------------------------------------------------------------

function numOf(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

export function parseImportPreviewRow(raw: unknown, idx: number): ImportPreviewRow {
  const r = (raw ?? {}) as Record<string, unknown>;
  return {
    rowNo: typeof r.rowNo === 'number' && Number.isInteger(r.rowNo) ? r.rowNo : idx + 1,
    materialCode: String(r.materialCode ?? ''),
    materialName: String(r.materialName ?? ''),
    spec: typeof r.spec === 'string' ? r.spec : '',
    unit: typeof r.unit === 'string' ? r.unit : '',
    quantity: numOf(r.quantity),
    status: 'staged',
    message: typeof r.message === 'string' ? r.message : '',
  };
}

export function computeSummary(
  rows: readonly ImportPreviewRow[],
  total = rows.length,
): ImportPreviewSummary {
  return {
    total,
    pageRows: rows.length,
    missingSpec: rows.filter((r) => r.spec.trim() === '').length,
    missingUnit: rows.filter((r) => r.unit.trim() === '').length,
  };
}

export function parseImportPreviewResponse(
  raw: unknown,
  fallbackSource: ImportPreviewSource = 'store',
): ImportPreviewResult {
  if (!isRecord(raw)) {
    throw new ImportPreviewApiError('INVALID_RESPONSE', '响应体不是对象');
  }
  const payload = isRecord(raw.data) ? raw.data : raw;
  const items = Array.isArray(payload.items)
    ? (payload.items as unknown[])
    : Array.isArray(payload.rows)
      ? (payload.rows as unknown[])
      : null;
  if (items === null) {
    throw new ImportPreviewApiError('INVALID_RESPONSE', '响应缺少 items / rows 数组');
  }
  const rows = items.map((x, i) => parseImportPreviewRow(x, i));
  const total = numOf(payload.total) || rows.length;
  return {
    rows,
    total,
    page: numOf(payload.page) || 1,
    pageSize: numOf(payload.pageSize) || rows.length,
    source: isSource(payload.source) ? payload.source : fallbackSource,
    summary: computeSummary(rows, total),
  };
}

// ---------------------------------------------------------------------------
// 客户端（GET + 同键并发去重）
// ---------------------------------------------------------------------------

export interface FetchInitLike {
  method?: string;
  headers?: Record<string, string>;
}

export interface HttpResponseLike {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}

export type FetchLike = (url: string, init?: FetchInitLike) => Promise<HttpResponseLike>;

function resolveGlobalFetch(): FetchLike {
  const candidate = (globalThis as unknown as { fetch?: unknown }).fetch;
  if (typeof candidate !== 'function') {
    throw new ImportPreviewApiError('NETWORK', '当前运行环境不支持 fetch');
  }
  return candidate as FetchLike;
}

export interface ImportPreviewClientOptions {
  fetchImpl?: FetchLike;
  baseUrl?: string;
}

function buildQuery(params: ImportPreviewParams): string {
  const usp = new URLSearchParams({
    source: params.source,
    page: String(params.page),
    pageSize: String(params.pageSize),
  });
  if (params.keyword) usp.set('keyword', params.keyword);
  if (params.materialCode) usp.set('materialCode', params.materialCode);
  return usp.toString();
}

export class ImportPreviewClient {
  private readonly fetchImpl: FetchLike | undefined;
  private readonly baseUrl: string;
  private readonly inflight = new Map<string, Promise<ImportPreviewResult>>();

  constructor(options: ImportPreviewClientOptions = {}) {
    this.fetchImpl = options.fetchImpl;
    this.baseUrl = (options.baseUrl ?? '').replace(/\/+$/, '');
  }

  isRequestPending(idempotencyKey: string): boolean {
    return this.inflight.has(idempotencyKey);
  }

  async preview(rawParams: unknown): Promise<ImportPreviewResult> {
    const params = validateImportPreviewParams(rawParams);
    const key = buildIdempotencyKey(params);
    const existing = this.inflight.get(key);
    if (existing !== undefined) return existing;
    const pending = this.execute(params);
    this.inflight.set(key, pending);
    try {
      return await pending;
    } finally {
      if (this.inflight.get(key) === pending) this.inflight.delete(key);
    }
  }

  private async execute(params: ImportPreviewParams): Promise<ImportPreviewResult> {
    const fetchImpl = this.fetchImpl ?? resolveGlobalFetch();
    const url = `${this.baseUrl}${IMPORT_PREVIEW_ENDPOINT}?${buildQuery(params)}`;
    let response: HttpResponseLike;
    try {
      // 2026-12-05：后端是 GET（原来页面用 POST，实测 405）
      response = await fetchImpl(url, { method: 'GET', headers: { accept: 'application/json' } });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new ImportPreviewApiError('NETWORK', `请求暂存区接口失败：${message}`);
    }
    if (!response.ok) {
      throw new ImportPreviewApiError('HTTP', `暂存区接口返回 HTTP ${response.status}`, response.status);
    }
    let payload: unknown;
    try {
      payload = await response.json();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new ImportPreviewApiError('INVALID_RESPONSE', `响应不是合法 JSON：${message}`);
    }
    return parseImportPreviewResponse(payload, params.source);
  }
}

export function createImportPreviewClient(options: ImportPreviewClientOptions = {}): ImportPreviewClient {
  return new ImportPreviewClient(options);
}

export const importPreviewRoute = {
  path: IMPORT_PREVIEW_PAGE_PATH,
  page: 'W.page.importPreview',
  module: 'TNET',
  title: '物料导入暂存区',
} as const;

// ---------------------------------------------------------------------------
// 页面
// ---------------------------------------------------------------------------

export interface ImportPreviewPageProps {
  client?: ImportPreviewClient;
  initialSource?: ImportPreviewSource;
  initialKeyword?: string;
  initialMaterialCode?: string;
}

interface QueryForm {
  source: ImportPreviewSource;
  keyword: string;
  materialCode: string;
}

export function ImportPreviewPage(props: ImportPreviewPageProps): React.ReactElement {
  const client = useMemo(
    () => props.client ?? createImportPreviewClient({ baseUrl: '' }),
    [props.client],
  );
  const [form, setForm] = useState<QueryForm>({
    source: props.initialSource ?? 'store',
    keyword: props.initialKeyword ?? '',
    materialCode: props.initialMaterialCode ?? '',
  });
  const [page, setPage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportPreviewResult | null>(null);

  const runQuery = useCallback(
    async (q: QueryForm, targetPage: number): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const res = await client.preview({
          source: q.source,
          keyword: q.keyword,
          materialCode: q.materialCode,
          page: targetPage,
          pageSize: 20,
        });
        setResult(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
        setResult(null);
      } finally {
        setLoading(false);
      }
    },
    [client],
  );

  useEffect(() => {
    void runQuery(form, 1);
    // 仅在来源变化时按第一页重新拉取
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.source]);

  const totalPages = Math.max(1, Math.ceil((result?.total ?? 0) / (result?.pageSize || 20)));
  const summary = result?.summary ?? null;

  return (
    <section
      className="tnet-import-preview"
      data-page="W.page.importPreview"
      data-testid="import-preview-page"
    >
      <ProtoPage
        eyebrow="PU-11 / 物料导入暂存区"
        title="物料导入暂存区"
        hint={
          <>
            这里显示的是<strong>现有系统暂存表</strong>里的待导入数据（订单 / 模具 / 物料 / 设备四类来源），
            不是「上传文件后解析出来的预览」——所以没有「校验通过/失败」这类结论，只有「已暂存待确认」。
          </>
        }
        tabs={[
          { label: '导入暂存区（本步骤）', path: '/stock/import-preview', current: true },
          { label: '库位主数据', path: '/page/location-master', },
          { label: '物料消耗', path: '/page/material-consumption' },
          { label: '物料收发', path: '/stock/material-flow' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '暂存行', value: `${result?.total ?? 0} 行` },
              { label: '本页', value: `${result?.rows.length ?? 0} 行` },
              { label: '本页缺规格', value: `${summary?.missingSpec ?? 0} 行`, tone: 'amber' },
            ]}
          />
        }
      >
        <ProtoSection
          title="暂存明细"
          meta={result ? `${SOURCE_LABEL[result.source]} · 共 ${result.total} 行` : '加载中'}
          lead="缺规格/缺单位的行会在导入主数据时被挡下，这里是提前看一眼。数量为 0 的行不一定是错——暂存表里本来就允许占位。"
        >
          <div className="toolbar">
            <select
              aria-label="来源"
              value={form.source}
              onChange={(e) => {
                setForm({ ...form, source: e.target.value as ImportPreviewSource });
                setPage(1);
              }}
            >
              {SOURCES.map((s) => (
                <option key={s} value={s}>
                  {SOURCE_LABEL[s]}
                </option>
              ))}
            </select>
            <input
              aria-label="关键字"
              placeholder="编码 / 名称 / 客户产品码"
              value={form.keyword}
              onChange={(e) => setForm({ ...form, keyword: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setPage(1);
                  void runQuery(form, 1);
                }
              }}
            />
            <input
              aria-label="物料编码"
              placeholder="精确物料编码（可选）"
              value={form.materialCode}
              onChange={(e) => setForm({ ...form, materialCode: e.target.value })}
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setPage(1);
                void runQuery(form, 1);
              }}
            >
              {loading ? '查询中…' : '查询'}
            </button>
          </div>

          {error !== null ? (
            <div className="notice" role="alert" data-testid="import-preview-error">
              <span>{error}</span>
            </div>
          ) : null}

          {summary !== null && result !== null ? (
            <div className="notice" data-testid="import-preview-summary">
              <span>
                共 {summary.total} 行 · 本页 {summary.pageRows} 行 · 缺规格 {summary.missingSpec} 行 · 缺单位{' '}
                {summary.missingUnit} 行
              </span>
            </div>
          ) : null}

          {result !== null ? (
            <div className="table-scroll">
              <table
                className="tnet-import-preview__table data-table"
                data-testid="import-preview-table"
              >
                <thead>
                  <tr>
                    <th>行号</th>
                    <th>物料编码</th>
                    <th>物料名称</th>
                    <th>规格</th>
                    <th>单位</th>
                    <th>数量</th>
                    <th>状态</th>
                    <th>说明（无校验结果）</th>
                  </tr>
                </thead>
                <tbody>
                  {result.rows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="empty">
                        该来源下没有匹配的暂存数据
                      </td>
                    </tr>
                  ) : (
                    result.rows.map((row) => (
                      <tr key={`${row.rowNo}-${row.materialCode}`} data-status={row.status}>
                        <td>{row.rowNo}</td>
                        <td>{row.materialCode || '来源缺失'}</td>
                        <td>{row.materialName || '来源缺失'}</td>
                        <td>{row.spec === '' ? '来源缺失' : row.spec}</td>
                        <td>{row.unit === '' ? '来源缺失' : row.unit}</td>
                        <td>{row.quantity}</td>
                        <td>已暂存待确认</td>
                        <td>{row.message === '' ? '—' : row.message}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="tnet-import-preview__empty">选择来源后自动加载暂存明细。</p>
          )}

          <footer className="pager">
            <span>共 {result?.total ?? 0} 行</span>
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => {
                const next = Math.max(1, page - 1);
                setPage(next);
                void runQuery(form, next);
              }}
            >
              上一页
            </button>
            <span>
              第 {page} / {totalPages} 页
            </span>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => {
                const next = Math.min(totalPages, page + 1);
                setPage(next);
                void runQuery(form, next);
              }}
            >
              下一页
            </button>
          </footer>
        </ProtoSection>
      </ProtoPage>
    </section>
  );
}

export default ImportPreviewPage;
