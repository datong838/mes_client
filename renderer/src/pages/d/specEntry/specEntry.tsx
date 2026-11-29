import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.specEntry —— 填写产品规格 页面（模块 TNET，域 page）
 *
 * 依赖约定：
 *  - T-D2-api-client：类型化 HTTP 客户端接真 API（通过注入的 apiClient 使用，不 mock）
 *  - T-D1-shell：desktop shell（main/preload）
 *  - T-F1-workbench-home：workbench-home 框架入口
 *
 * 本文件同时包含：
 *  - handler 层：入参校验 + 编排 + 错误码
 *  - service 层：业务规则（规格值校验、幂等键生成）
 *  - repo 层：数据访问（调用真实 HTTP 客户端）
 */

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------
export const SpecEntryErrorCode = {
  INVALID_PRODUCT_ID: 'E_SPEC_INVALID_PRODUCT_ID',
  INVALID_SPEC_NAME: 'E_SPEC_INVALID_SPEC_NAME',
  INVALID_SPEC_VALUE: 'E_SPEC_INVALID_SPEC_VALUE',
  DUPLICATE_SUBMIT: 'E_SPEC_DUPLICATE_SUBMIT',
  API_FAILURE: 'E_SPEC_API_FAILURE',
} as const;

export type SpecEntryErrorCodeType =
  (typeof SpecEntryErrorCode)[keyof typeof SpecEntryErrorCode];

export class SpecEntryError extends Error {
  public readonly code: SpecEntryErrorCodeType;
  public readonly details?: Record<string, unknown>;

  constructor(
    code: SpecEntryErrorCodeType,
    message: string,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'SpecEntryError';
    this.code = code;
    this.details = details;
  }
}

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------
export interface SpecEntryInput {
  productId: string;
  specName: string;
  specValue: string;
  unit?: string;
  remark?: string;
}

export interface SpecEntryRecord {
  id: string;
  productId: string;
  specName: string;
  specValue: string;
  unit?: string;
  remark?: string;
  createdAt: string;
}

export interface SpecEntryResult {
  ok: true;
  record: SpecEntryRecord;
  idempotentReplay: boolean;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现）。 */
export interface ApiClient {
  post<TResponse>(path: string, body: unknown, headers?: Record<string, string>): Promise<TResponse>;
  get<TResponse>(path: string, headers?: Record<string, string>): Promise<TResponse>;
}

// ---------------------------------------------------------------------------
// repo 层：数据访问（真实 HTTP）
// ---------------------------------------------------------------------------
export interface SpecEntryRepo {
  createSpec(
    input: SpecEntryInput,
    idempotencyKey: string,
  ): Promise<SpecEntryRecord>;
  listSpecs(productId: string): Promise<SpecEntryRecord[]>;
}

export function createSpecEntryRepo(api: ApiClient): SpecEntryRepo {
  return {
    async createSpec(input, idempotencyKey) {
      const res = await api.post<{ record: SpecEntryRecord }>(
        '/api/tnet/spec-entry',
        input,
        { 'Idempotency-Key': idempotencyKey },
      );
      if (!res || typeof res !== 'object' || !res.record) {
        throw new SpecEntryError(
          SpecEntryErrorCode.API_FAILURE,
          '服务端返回结构非法',
        );
      }
      return res.record;
    },
    async listSpecs(productId) {
      const res = await api.get<{ records: SpecEntryRecord[] }>(
        `/api/tnet/spec-entry?productId=${encodeURIComponent(productId)}`,
      );
      if (!res || !Array.isArray(res.records)) {
        throw new SpecEntryError(
          SpecEntryErrorCode.API_FAILURE,
          '服务端返回结构非法',
        );
      }
      return res.records;
    },
  };
}

// ---------------------------------------------------------------------------
// service 层：业务规则
// ---------------------------------------------------------------------------
const PRODUCT_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const SPEC_NAME_MAX = 64;
const SPEC_VALUE_MAX = 256;
const UNIT_MAX = 16;
const REMARK_MAX = 512;

export function validateSpecEntryInput(input: SpecEntryInput): void {
  if (!input || typeof input !== 'object') {
    throw new SpecEntryError(
      SpecEntryErrorCode.INVALID_PRODUCT_ID,
      '入参必须为对象',
    );
  }
  if (typeof input.productId !== 'string' || !PRODUCT_ID_RE.test(input.productId)) {
    throw new SpecEntryError(
      SpecEntryErrorCode.INVALID_PRODUCT_ID,
      '产品编号非法（1-64 位字母数字下划线连字符）',
      { productId: input.productId },
    );
  }
  if (
    typeof input.specName !== 'string' ||
    input.specName.trim().length === 0 ||
    input.specName.length > SPEC_NAME_MAX
  ) {
    throw new SpecEntryError(
      SpecEntryErrorCode.INVALID_SPEC_NAME,
      `规格名称非法（1-${SPEC_NAME_MAX} 字符）`,
    );
  }
  if (
    typeof input.specValue !== 'string' ||
    input.specValue.trim().length === 0 ||
    input.specValue.length > SPEC_VALUE_MAX
  ) {
    throw new SpecEntryError(
      SpecEntryErrorCode.INVALID_SPEC_VALUE,
      `规格值非法（1-${SPEC_VALUE_MAX} 字符）`,
    );
  }
  if (input.unit !== undefined && input.unit.length > UNIT_MAX) {
    throw new SpecEntryError(
      SpecEntryErrorCode.INVALID_SPEC_VALUE,
      `单位过长（最多 ${UNIT_MAX} 字符）`,
    );
  }
  if (input.remark !== undefined && input.remark.length > REMARK_MAX) {
    throw new SpecEntryError(
      SpecEntryErrorCode.INVALID_SPEC_VALUE,
      `备注过长（最多 ${REMARK_MAX} 字符）`,
    );
  }
}

/** 幂等键：由业务字段稳定派生，重复提交同一内容命中同一键。 */
export function buildIdempotencyKey(input: SpecEntryInput): string {
  const raw = [
    input.productId,
    input.specName.trim(),
    input.specValue.trim(),
    (input.unit ?? '').trim(),
    (input.remark ?? '').trim(),
  ].join('\u0001');
  let hash = 0x811c9dc5;
  for (let i = 0; i < raw.length; i += 1) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `spec-${hash.toString(16).padStart(8, '0')}`;
}

// ---------------------------------------------------------------------------
// handler 层：入参校验 + 编排 + 错误码
// ---------------------------------------------------------------------------
export interface SubmitSpecEntryDeps {
  repo: SpecEntryRepo;
  /** 已提交过的幂等键集合（进程内去重，模拟服务端幂等语义）。 */
  submittedKeys?: Set<string>;
}

export async function handleSubmitSpecEntry(
  rawInput: SpecEntryInput,
  deps: SubmitSpecEntryDeps,
): Promise<SpecEntryResult> {
  validateSpecEntryInput(rawInput);

  const input: SpecEntryInput = {
    productId: rawInput.productId,
    specName: rawInput.specName.trim(),
    specValue: rawInput.specValue.trim(),
    unit: rawInput.unit?.trim() || undefined,
    remark: rawInput.remark?.trim() || undefined,
  };

  const key = buildIdempotencyKey(input);
  const submitted = deps.submittedKeys ?? new Set<string>();
  if (submitted.has(key)) {
    throw new SpecEntryError(
      SpecEntryErrorCode.DUPLICATE_SUBMIT,
      '重复提交：相同规格已提交',
      { idempotencyKey: key },
    );
  }

  let record: SpecEntryRecord;
  try {
    record = await deps.repo.createSpec(input, key);
  } catch (err) {
    if (err instanceof SpecEntryError) {
      throw err;
    }
    throw new SpecEntryError(
      SpecEntryErrorCode.API_FAILURE,
      err instanceof Error ? err.message : '接口调用失败',
    );
  }

  submitted.add(key);
  return { ok: true, record, idempotentReplay: false };
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------
export interface SpecEntryPageProps {
  apiClient: ApiClient;
  /** 预填产品编号（可选）。 */
  initialProductId?: string;
}

export function SpecEntryPage(props: SpecEntryPageProps): JSX.Element {
  const { apiClient, initialProductId } = props;

  const repo = useMemo(() => createSpecEntryRepo(apiClient), [apiClient]);
  const submittedKeys = useMemo(() => new Set<string>(), []);

  const [productId, setProductId] = useState<string>(initialProductId ?? '');
  const [specName, setSpecName] = useState<string>('');
  const [specValue, setSpecValue] = useState<string>('');
  const [unit, setUnit] = useState<string>('');
  const [remark, setRemark] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [records, setRecords] = useState<SpecEntryRecord[]>([]);

  const refresh = useCallback(
    async (pid: string): Promise<void> => {
      if (!PRODUCT_ID_RE.test(pid)) {
        setRecords([]);
        return;
      }
      try {
        const list = await repo.listSpecs(pid);
        setRecords(list);
      } catch {
        setRecords([]);
      }
    },
    [repo],
  );

  useEffect(() => {
    if (initialProductId) {
      void refresh(initialProductId);
    }
  }, [initialProductId, refresh]);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      setError('');
      setSubmitting(true);
      try {
        const result = await handleSubmitSpecEntry(
          { productId, specName, specValue, unit, remark },
          { repo, submittedKeys },
        );
        setRecords((prev) => [result.record, ...prev]);
        setSpecName('');
        setSpecValue('');
        setUnit('');
        setRemark('');
      } catch (err) {
        if (err instanceof SpecEntryError) {
          setError(`${err.code}: ${err.message}`);
        } else {
          setError(
            `${SpecEntryErrorCode.API_FAILURE}: ${
              err instanceof Error ? err.message : '未知错误'
            }`,
          );
        }
      } finally {
        setSubmitting(false);
      }
    },
    [productId, specName, specValue, unit, remark, repo, submittedKeys],
  );

  return (
    <div className="page-spec-entry" data-testid="page-spec-entry">
      <header className="page-spec-entry__header">
        <h1>填写产品规格</h1>
        <p className="page-spec-entry__hint">
          模块 TNET · 域 page · 接口 D.page.specEntry
        </p>
      </header>

      <form className="page-spec-entry__form" onSubmit={onSubmit}>
        <label className="field">
          <span>产品编号</span>
          <input
            name="productId"
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            placeholder="如 P-1001"
            required
          />
        </label>

        <label className="field">
          <span>规格名称</span>
          <input
            name="specName"
            value={specName}
            onChange={(e) => setSpecName(e.target.value)}
            placeholder="如 长度"
            required
          />
        </label>

        <label className="field">
          <span>规格值</span>
          <input
            name="specValue"
            value={specValue}
            onChange={(e) => setSpecValue(e.target.value)}
            placeholder="如 120"
            required
          />
        </label>

        <label className="field">
          <span>单位</span>
          <input
            name="unit"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="如 mm"
          />
        </label>

        <label className="field">
          <span>备注</span>
          <textarea
            name="remark"
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
            placeholder="可选"
          />
        </label>

        <div className="page-spec-entry__actions">
          <button type="submit" disabled={submitting}>
            {submitting ? '提交中…' : '提交规格'}
          </button>
          <button
            type="button"
            onClick={() => {
              void refresh(productId);
            }}
          >
            刷新列表
          </button>
        </div>

        {error ? (
          <p className="page-spec-entry__error" role="alert" data-testid="spec-entry-error">
            {error}
          </p>
        ) : null}
      </form>

      <section className="page-spec-entry__list">
        <h2>已填写规格</h2>
        {records.length === 0 ? (
          <p className="empty">暂无规格记录</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>规格名称</th>
                <th>规格值</th>
                <th>单位</th>
                <th>备注</th>
                <th>创建时间</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id} data-testid="spec-entry-row">
                  <td>{r.specName}</td>
                  <td>{r.specValue}</td>
                  <td>{r.unit ?? '-'}</td>
                  <td>{r.remark ?? '-'}</td>
                  <td>{r.createdAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

export default SpecEntryPage;
