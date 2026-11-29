import * as React from 'react';

export const IMPORT_PREVIEW_ENDPOINT = '/api/tnet/page/importPreview';
export const IMPORT_PREVIEW_PAGE_PATH = '/w/import-preview';
export const MAX_PAGE_SIZE = 200;

export type ImportPreviewSource = 'excel' | 'csv' | 'manual';
export type ImportPreviewRowStatus = 'ok' | 'warning' | 'error';
export type ImportPreviewErrorCode = 'INVALID_PARAMS' | 'NETWORK' | 'HTTP' | 'INVALID_RESPONSE';

const SOURCE_VALUES: readonly ImportPreviewSource[] = ['excel', 'csv', 'manual'];

export class ImportPreviewApiError extends Error {
  readonly code: ImportPreviewErrorCode;
  readonly status: number | undefined;

  constructor(code: ImportPreviewErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'ImportPreviewApiError';
    this.code = code;
    this.status = status;
  }
}

export interface ImportPreviewParams {
  source: ImportPreviewSource;
  batchId: string | undefined;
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
  total: number;
  okCount: number;
  warningCount: number;
  errorCount: number;
}

export interface ImportPreviewResult {
  batchId: string;
  fileName: string;
  total: number;
  source: ImportPreviewSource | undefined;
  generatedAt: string | undefined;
  rows: ImportPreviewRow[];
  summary: ImportPreviewSummary;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function invalidParams(message: string): ImportPreviewApiError {
  return new ImportPreviewApiError('INVALID_PARAMS', message);
}

function invalidResponse(message: string): ImportPreviewApiError {
  return new ImportPreviewApiError('INVALID_RESPONSE', message);
}

function optionalString(value: unknown, field: string): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value !== 'string') {
    throw invalidParams(`${field} 必须是字符串`);
  }
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}

function optionalPositiveInt(value: unknown, field: string, fallback: number): number {
  if (value === undefined || value === null) {
    return fallback;
  }
  const parsed = typeof value === 'string' ? Number(value) : value;
  if (typeof parsed !== 'number' || !Number.isInteger(parsed) || parsed < 1) {
    throw invalidParams(`${field} 必须是大于 0 的整数`);
  }
  return parsed;
}

function requiredString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw invalidResponse(`字段 ${field} 缺失或不是非空字符串`);
  }
  return value.trim();
}

function numericField(value: unknown, field: string): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) {
    return Number(value);
  }
  throw invalidResponse(`字段 ${field} 不是合法数字`);
}

function isSource(value: unknown): value is ImportPreviewSource {
  return typeof value === 'string' && (SOURCE_VALUES as readonly string[]).includes(value);
}

export function validateImportPreviewParams(input: unknown): ImportPreviewParams {
  if (!isRecord(input)) {
    throw invalidParams('参数必须是对象');
  }
  if (!isSource(input.source)) {
    throw invalidParams(`source 必须是 ${SOURCE_VALUES.join(' / ')} 之一`);
  }
  const batchId = optionalString(input.batchId, 'batchId');
  const materialCode = optionalString(input.materialCode, 'materialCode');
  if (batchId === undefined && materialCode === undefined) {
    throw invalidParams('batchId 与 materialCode 至少需要提供一个');
  }
  const page = optionalPositiveInt(input.page, 'page', 1);
  const pageSize = optionalPositiveInt(input.pageSize, 'pageSize', 20);
  if (pageSize > MAX_PAGE_SIZE) {
    throw invalidParams(`pageSize 不能超过 ${MAX_PAGE_SIZE}`);
  }
  return { source: input.source, batchId, materialCode, page, pageSize };
}

export function buildIdempotencyKey(params: ImportPreviewParams): string {
  return [
    params.source,
    params.batchId ?? '-',
    params.materialCode ?? '-',
    String(params.page),
    String(params.pageSize),
  ].join('|');
}

export function computeSummary(rows: readonly ImportPreviewRow[]): ImportPreviewSummary {
  let okCount = 0;
  let warningCount = 0;
  let errorCount = 0;
  for (const row of rows) {
    if (row.status === 'ok') {
      okCount += 1;
    } else if (row.status === 'warning') {
      warningCount += 1;
    } else {
      errorCount += 1;
    }
  }
  return { total: rows.length, okCount, warningCount, errorCount };
}

function parseRow(raw: unknown, index: number): ImportPreviewRow {
  if (!isRecord(raw)) {
    throw invalidResponse(`第 ${index + 1} 行不是对象`);
  }
  const status = raw.status;
  if (status !== 'ok' && status !== 'warning' && status !== 'error') {
    throw invalidResponse(`第 ${index + 1} 行 status 非法`);
  }
  const rowNo = typeof raw.rowNo === 'number' && Number.isInteger(raw.rowNo) ? raw.rowNo : index + 1;
  return {
    rowNo,
    status,
    materialCode: requiredString(raw.materialCode, 'materialCode'),
    materialName: requiredString(raw.materialName, 'materialName'),
    spec: typeof raw.spec === 'string' ? raw.spec : '',
    unit: typeof raw.unit === 'string' ? raw.unit : '',
    quantity: numericField(raw.quantity, 'quantity'),
    message: typeof raw.message === 'string' ? raw.message : '',
  };
}

export function parseImportPreviewResponse(raw: unknown): ImportPreviewResult {
  if (!isRecord(raw)) {
    throw invalidResponse('响应体不是对象');
  }
  const payload = isRecord(raw.data) ? raw.data : raw;
  const batchId = requiredString(payload.batchId, 'batchId');
  const rawRows = payload.rows;
  if (!Array.isArray(rawRows)) {
    throw invalidResponse('字段 rows 必须是数组');
  }
  const rows = rawRows.map((item, index) => parseRow(item, index));
  return {
    batchId,
    rows,
    summary: computeSummary(rows),
    fileName: typeof payload.fileName === 'string' ? payload.fileName : '',
    total:
      typeof payload.total === 'number' && Number.isFinite(payload.total)
        ? payload.total
        : rows.length,
    source: isSource(payload.source) ? payload.source : undefined,
    generatedAt: typeof payload.generatedAt === 'string' ? payload.generatedAt : undefined,
  };
}

export interface FetchInitLike {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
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
    throw new ImportPreviewApiError('NETWORK', '当前运行环境不支持 fetch，无法访问物料导入预览接口');
  }
  return candidate as FetchLike;
}

export interface ImportPreviewClientOptions {
  fetchImpl?: FetchLike;
  baseUrl?: string;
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
    if (existing !== undefined) {
      return existing;
    }
    const pending = this.execute(params, key);
    this.inflight.set(key, pending);
    try {
      return await pending;
    } finally {
      if (this.inflight.get(key) === pending) {
        this.inflight.delete(key);
      }
    }
  }

  private async execute(
    params: ImportPreviewParams,
    idempotencyKey: string,
  ): Promise<ImportPreviewResult> {
    const fetchImpl = this.fetchImpl ?? resolveGlobalFetch();
    const url = `${this.baseUrl}${IMPORT_PREVIEW_ENDPOINT}`;
    let response: HttpResponseLike;
    try {
      response = await fetchImpl(url, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-idempotency-key': idempotencyKey,
          'x-request-id': idempotencyKey,
        },
        body: JSON.stringify(params),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new ImportPreviewApiError('NETWORK', `请求物料导入预览接口失败：${message}`);
    }
    if (!response.ok) {
      throw new ImportPreviewApiError(
        'HTTP',
        `物料导入预览接口返回 HTTP ${response.status}`,
        response.status,
      );
    }
    let payload: unknown;
    try {
      payload = await response.json();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new ImportPreviewApiError('INVALID_RESPONSE', `响应不是合法 JSON：${message}`);
    }
    return parseImportPreviewResponse(payload);
  }
}

export function createImportPreviewClient(
  options: ImportPreviewClientOptions = {},
): ImportPreviewClient {
  return new ImportPreviewClient(options);
}

export const importPreviewRoute = {
  path: IMPORT_PREVIEW_PAGE_PATH,
  page: 'W.page.importPreview',
  module: 'TNET',
  title: '物料导入预览',
} as const;

export interface ImportPreviewPageProps {
  client?: ImportPreviewClient;
  initialMaterialCode?: string;
  initialBatchId?: string;
  initialSource?: ImportPreviewSource;
}

interface QueryForm {
  source: ImportPreviewSource;
  batchId: string;
  materialCode: string;
}

function toParams(form: QueryForm): ImportPreviewParams {
  const batchId = form.batchId.trim();
  const materialCode = form.materialCode.trim();
  return {
    source: form.source,
    batchId: batchId === '' ? undefined : batchId,
    materialCode: materialCode === '' ? undefined : materialCode,
    page: 1,
    pageSize: 20,
  };
}

const STATUS_LABEL: Record<ImportPreviewRowStatus, string> = {
  ok: '正常',
  warning: '警告',
  error: '错误',
};

export function ImportPreviewPage(props: ImportPreviewPageProps): React.ReactElement {
  const { client: injectedClient, initialBatchId, initialMaterialCode, initialSource } = props;
  const client = React.useMemo(
    () => injectedClient ?? new ImportPreviewClient(),
    [injectedClient],
  );
  const [form, setForm] = React.useState<QueryForm>({
    source: initialSource ?? 'excel',
    batchId: initialBatchId ?? '',
    materialCode: initialMaterialCode ?? '',
  });
  const [result, setResult] = React.useState<ImportPreviewResult | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState<boolean>(false);

  const runQuery = React.useCallback(
    async (nextForm: QueryForm) => {
      setLoading(true);
      setError(null);
      try {
        const next = await client.preview(toParams(nextForm));
        setResult(next);
      } catch (err) {
        setResult(null);
        if (err instanceof ImportPreviewApiError) {
          setError(`${err.code}：${err.message}`);
        } else {
          setError(err instanceof Error ? err.message : String(err));
        }
      } finally {
        setLoading(false);
      }
    },
    [client],
  );

  const bootstrapped = React.useRef<boolean>(false);
  React.useEffect(() => {
    if (bootstrapped.current) {
      return;
    }
    bootstrapped.current = true;
    const seedBatchId = (initialBatchId ?? '').trim();
    const seedMaterialCode = (initialMaterialCode ?? '').trim();
    if (seedBatchId === '' && seedMaterialCode === '') {
      return;
    }
    void runQuery({
      source: initialSource ?? 'excel',
      batchId: seedBatchId,
      materialCode: seedMaterialCode,
    });
  }, [initialBatchId, initialMaterialCode, initialSource, runQuery]);

  const summary = result === null ? null : result.summary;

  return (
    <section className="tnet-import-preview" data-page="W.page.importPreview">
      <header className="tnet-import-preview__header">
        <h1 className="tnet-import-preview__title">物料导入预览</h1>
        <p className="tnet-import-preview__desc">
          核对导入批次中的物料明细，确认警告与错误行后再执行正式导入。
        </p>
      </header>

      <form
        className="tnet-import-preview__form"
        onSubmit={(event) => {
          event.preventDefault();
          void runQuery(form);
        }}
      >
        <label className="tnet-import-preview__field">
          <span>数据来源</span>
          <select
            value={form.source}
            onChange={(event) => {
              setForm({ ...form, source: event.target.value as ImportPreviewSource });
            }}
          >
            <option value="excel">Excel</option>
            <option value="csv">CSV</option>
            <option value="manual">手工录入</option>
          </select>
        </label>
        <label className="tnet-import-preview__field">
          <span>批次号</span>
          <input
            value={form.batchId}
            placeholder="如 BATCH-20240101-001"
            onChange={(event) => {
              setForm({ ...form, batchId: event.target.value });
            }}
          />
        </label>
        <label className="tnet-import-preview__field">
          <span>物料编码</span>
          <input
            value={form.materialCode}
            placeholder="如 M-001"
            onChange={(event) => {
              setForm({ ...form, materialCode: event.target.value });
            }}
          />
        </label>
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询预览'}
        </button>
      </form>

      {error !== null ? (
        <p className="tnet-import-preview__error" role="alert">
          {error}
        </p>
      ) : null}

      {summary !== null && result !== null ? (
        <dl className="tnet-import-preview__summary" data-batch-id={result.batchId}>
          <div>
            <dt>批次</dt>
            <dd>{result.batchId}</dd>
          </div>
          <div>
            <dt>文件</dt>
            <dd>{result.fileName === '' ? '—' : result.fileName}</dd>
          </div>
          <div>
            <dt>总行数</dt>
            <dd>{summary.total}</dd>
          </div>
          <div>
            <dt>正常</dt>
            <dd>{summary.okCount}</dd>
          </div>
          <div>
            <dt>警告</dt>
            <dd>{summary.warningCount}</dd>
          </div>
          <div>
            <dt>错误</dt>
            <dd>{summary.errorCount}</dd>
          </div>
        </dl>
      ) : null}

      {result !== null ? (
        <table className="tnet-import-preview__table">
          <thead>
            <tr>
              <th>行号</th>
              <th>物料编码</th>
              <th>物料名称</th>
              <th>规格</th>
              <th>单位</th>
              <th>数量</th>
              <th>状态</th>
              <th>说明</th>
            </tr>
          </thead>
          <tbody>
            {result.rows.map((row) => (
              <tr key={`${row.rowNo}-${row.materialCode}`} data-status={row.status}>
                <td>{row.rowNo}</td>
                <td>{row.materialCode}</td>
                <td>{row.materialName}</td>
                <td>{row.spec === '' ? '—' : row.spec}</td>
                <td>{row.unit === '' ? '—' : row.unit}</td>
                <td>{row.quantity}</td>
                <td>{STATUS_LABEL[row.status]}</td>
                <td>{row.message === '' ? '—' : row.message}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="tnet-import-preview__empty">请输入批次号或物料编码后查询导入预览。</p>
      )}
    </section>
  );
}

export default ImportPreviewPage;
