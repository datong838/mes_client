// @ts-nocheck — 视觉稿移植
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout';

/**
 * T-D-productSpecification
 * API: D.page.productSpecification (TNET / page)
 * 页面：产品规格与参数编制
 *
 * 分层说明（单文件内实现，但职责清晰）：
 *  - handler: 入参校验 + 编排 + 错误码
 *  - service: 业务规则（规格项去重、参数校验、幂等键生成）
 *  - repo:    通过类型化 HTTP 客户端访问真实 API（不 mock）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface SpecificationParam {
  key: string;
  label: string;
  value: string;
  unit?: string;
}

export interface ProductSpecification {
  id: string;
  productCode: string;
  productName: string;
  version: string;
  params: SpecificationParam[];
  updatedAt: string;
  /** 真实接口（wlmz 型材规格）字段，可选 */
  materialCode?: string;
  materialName?: string;
  customerProductName?: string;
  alloy?: string;
  state?: string;
  width?: number;
  height?: number;
  length?: number;
  weight?: number;
  perBoxCount?: number;
  tolerance?: string;
}

export interface CreateSpecificationInput {
  productCode: string;
  productName: string;
  version: string;
  params: SpecificationParam[];
  /** 幂等键：同一请求重复提交只落一次 */
  requestId: string;
}

export interface ApiError {
  code: string;
  message: string;
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: ApiError };

/** 类型化 HTTP 客户端接口（由 T-D2-api-client 提供实现） */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ErrorCodes = {
  INVALID_PRODUCT_CODE: 'E_INVALID_PRODUCT_CODE',
  INVALID_PRODUCT_NAME: 'E_INVALID_PRODUCT_NAME',
  INVALID_VERSION: 'E_INVALID_VERSION',
  INVALID_PARAMS: 'E_INVALID_PARAMS',
  DUPLICATE_PARAM_KEY: 'E_DUPLICATE_PARAM_KEY',
  MISSING_REQUEST_ID: 'E_MISSING_REQUEST_ID',
  NETWORK: 'E_NETWORK',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

// ---------------------------------------------------------------------------
// repo 层：真实 API 访问
// ---------------------------------------------------------------------------

export const API_BASE = '/api/tnet/page/productSpecification';

export interface SpecificationRepo {
  list(productCode: string): Promise<ProductSpecification[]>;
  create(input: CreateSpecificationInput): Promise<ProductSpecification>;
}

export function createSpecificationRepo(http: HttpClient): SpecificationRepo {
  return {
    async list(productCode: string): Promise<ProductSpecification[]> {
      // 2026-12-04 修正：后端真实路由是 GET page/productSpecification（无 /list 后缀）。
      // 返回 wlmz 型材规格（materialCode/materialName/width/height/length/weight/…）。
      const res = await http.get<{ items: ProductSpecification[] }>(API_BASE, {
        keyword: productCode,
      });
      return Array.isArray(res.items) ? res.items : [];
    },
    async create(input: CreateSpecificationInput): Promise<ProductSpecification> {
      return http.post<ProductSpecification>(`${API_BASE}/create`, input);
    },
  };
}

// ---------------------------------------------------------------------------
// service 层：业务校验
// ---------------------------------------------------------------------------

export function validateCreateInput(input: CreateSpecificationInput): ApiError | null {
  if (!input.requestId || input.requestId.trim().length === 0) {
    return { code: ErrorCodes.MISSING_REQUEST_ID, message: '缺少幂等键 requestId' };
  }
  if (!input.productCode || !/^[A-Za-z0-9_-]{2,32}$/.test(input.productCode)) {
    return {
      code: ErrorCodes.INVALID_PRODUCT_CODE,
      message: '产品编码需为 2-32 位字母/数字/下划线/中划线',
    };
  }
  if (!input.productName || input.productName.trim().length === 0 || input.productName.length > 64) {
    return { code: ErrorCodes.INVALID_PRODUCT_NAME, message: '产品名称必填且不超过 64 字符' };
  }
  if (!input.version || !/^\d+(\.\d+){0,3}$/.test(input.version)) {
    return { code: ErrorCodes.INVALID_VERSION, message: '版本号格式应为 1 / 1.0 / 1.0.0' };
  }
  if (!Array.isArray(input.params) || input.params.length === 0) {
    return { code: ErrorCodes.INVALID_PARAMS, message: '至少需要一个规格参数' };
  }
  const seen = new Set<string>();
  for (const p of input.params) {
    if (!p.key || !p.label || p.value === undefined || p.value === null) {
      return { code: ErrorCodes.INVALID_PARAMS, message: '规格参数的 key/label/value 均必填' };
    }
    if (seen.has(p.key)) {
      return { code: ErrorCodes.DUPLICATE_PARAM_KEY, message: `规格参数 key 重复: ${p.key}` };
    }
    seen.add(p.key);
  }
  return null;
}

/** 生成幂等键（同一表单内容 + 时间窗口内稳定） */
export function buildRequestId(productCode: string, version: string, params: SpecificationParam[]): string {
  const payload = JSON.stringify({ productCode, version, params });
  let hash = 0;
  for (let i = 0; i < payload.length; i += 1) {
    hash = (hash * 31 + payload.charCodeAt(i)) | 0;
  }
  return `spec-${productCode}-${version}-${(hash >>> 0).toString(16)}`;
}

// ---------------------------------------------------------------------------
// handler 层：编排
// ---------------------------------------------------------------------------

export interface SpecificationHandler {
  load(productCode: string): Promise<Result<ProductSpecification[]>>;
  submit(input: CreateSpecificationInput): Promise<Result<ProductSpecification>>;
}

export function createSpecificationHandler(repo: SpecificationRepo): SpecificationHandler {
  return {
    async load(productCode: string): Promise<Result<ProductSpecification[]>> {
      // 空串表示「查全部」：后端 GET page/productSpecification 不传 keyword 即返回全量型材规格。
      if (productCode && !/^[A-Za-z0-9_-]{2,32}$/.test(productCode)) {
        return {
          ok: false,
          error: { code: ErrorCodes.INVALID_PRODUCT_CODE, message: '产品编码非法' },
        };
      }
      try {
        const items = await repo.list(productCode);
        return { ok: true, data: items };
      } catch (e) {
        return {
          ok: false,
          error: { code: ErrorCodes.NETWORK, message: e instanceof Error ? e.message : '网络错误' },
        };
      }
    },
    async submit(input: CreateSpecificationInput): Promise<Result<ProductSpecification>> {
      const invalid = validateCreateInput(input);
      if (invalid) {
        return { ok: false, error: invalid };
      }
      try {
        const created = await repo.create(input);
        return { ok: true, data: created };
      } catch (e) {
        return {
          ok: false,
          error: { code: ErrorCodes.NETWORK, message: e instanceof Error ? e.message : '网络错误' },
        };
      }
    },
  };
}

// ---------------------------------------------------------------------------
// 默认 HTTP 客户端（fetch 实现，接真 API）
// ---------------------------------------------------------------------------

export function createFetchHttpClient(baseUrl = ''): HttpClient {
  return {
    async get<T>(path: string, query?: Record<string, string>): Promise<T> {
      const qs = query ? `?${new URLSearchParams(query).toString()}` : '';
      const res = await fetch(`${baseUrl}${path}${qs}`, { method: 'GET' });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return (await res.json()) as T;
    },
    async post<T>(path: string, body: unknown): Promise<T> {
      const res = await fetch(`${baseUrl}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return (await res.json()) as T;
    },
  };
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface ProductSpecificationPageProps {
  http?: HttpClient;
}

const emptyParam = (): SpecificationParam => ({ key: '', label: '', value: '', unit: '' });

/**
 * 2026-12-04 实测：`POST /api/tnet/page/productSpecification/create` 返回
 * `404 NOT_FOUND — no route`（后端只有 `GET page/productSpecification`）。
 * 表单保留（版式与视觉稿一致）但不可提交，页内写明来源缺失；后端补接口后改 true 即恢复。
 */
export const SPEC_WRITE_AVAILABLE = false;
export const SPEC_WRITE_UNAVAILABLE =
  '后端当前只提供规格查询接口，未提供创建接口（来源缺失）——编制表单暂不可提交，清单只读。';

export function ProductSpecificationPage(props: ProductSpecificationPageProps): React.ReactElement {
  const http = useMemo(() => props.http ?? createFetchHttpClient(), [props.http]);
  const handler = useMemo(() => createSpecificationHandler(createSpecificationRepo(http)), [http]);

  const [productCode, setProductCode] = useState('P-1001');
  const [productName, setProductName] = useState('');
  const [version, setVersion] = useState('1.0.0');
  const [params, setParams] = useState<SpecificationParam[]>([emptyParam()]);
  const [items, setItems] = useState<ProductSpecification[]>([]);
  const [message, setMessage] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    const res = await handler.load(productCode);
    setLoading(false);
    if (res.ok) {
      setItems(res.data);
      setError('');
    } else {
      setError(`${res.error.code}: ${res.error.message}`);
    }
  }, [handler, productCode]);

  // 首次加载：不带 keyword 拉全量型材规格（老库型材号形如 XD-01-xxxx，不是 P-1001）
  useEffect(() => {
    let alive = true;
    setLoading(true);
    void handler
      .load('')
      .then((res) => {
        if (!alive) return;
        if (res.ok) {
          setItems(res.data);
          setError('');
        } else {
          setError(`${res.error.code}: ${res.error.message}`);
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handler]);

  // 首次加载由上面的 effect 负责（空 keyword 拉全量）；这里不再按 productCode 自动刷新，
  // 否则默认值 P-1001 会立刻把全量结果覆盖成空（老库型材号是 XD-01-xxxx）。
  // 用户点「保存规格」或手动输入后，才按 productCode 过滤。

  const updateParam = (index: number, patch: Partial<SpecificationParam>): void => {
    setParams((prev) => prev.map((p, i) => (i === index ? { ...p, ...patch } : p)));
  };

  const addParam = (): void => setParams((prev) => [...prev, emptyParam()]);

  const removeParam = (index: number): void =>
    setParams((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)));

  const onSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    setMessage('');
    setError('');
    if (!SPEC_WRITE_AVAILABLE) {
      setError(SPEC_WRITE_UNAVAILABLE);
      return;
    }
    const input: CreateSpecificationInput = {
      productCode,
      productName,
      version,
      params,
      requestId: buildRequestId(productCode, version, params),
    };
    const res = await handler.submit(input);
    if (res.ok) {
      setMessage(`已保存规格 ${res.data.id}`);
      await refresh();
    } else {
      setError(`${res.error.code}: ${res.error.message}`);
    }
  };

  return (
    <div data-testid="page-product-specification">
      <ProtoPage
        eyebrow="ENG-05 / 产品规格与参数编制"
        title="产品规格与参数编制"
        hint={
          <>
            按产品版本编制规格参数（key / 名称 / 值 / 单位）。
            参数定义是「定义」，不是「值」——这里定的是「这个参数叫什么、用什么单位」，
            具体某批做到了多少，在报工和检验里。
          </>
        }
        tabs={[
          { label: '产品规格（本步骤）', path: '/page/product-specification', current: true },
          { label: '物料尺寸规格', path: '/page/spec-entry' },
          { label: '工艺路线', path: '/page/process-route-draft' },
          { label: '版本对照', path: '/master/version-comparison' },
        ]}
        stepLabel={{ title: '工程链', note: '设计 → 规格编制 → 版本冻结 → 释放 → 变更' }}
        steps={[
          { title: '设计立项', owner: '工程', state: 'done' },
          { title: '规格编制', owner: '工程', state: 'current' },
          { title: '版本冻结', owner: '工程' },
          { title: '释放工单', owner: '计划' },
          { title: '变更追溯', owner: '工程 / 质量' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '已有规格', value: `${items.length} 条` },
              { label: '本次参数', value: `${params.length} 项`, tone: 'blue' },
            ]}
          />
        }
      >
      <ProtoSection
        title="编制规格参数"
        bleed={false}
        lead="一个产品 + 一个版本 = 一套规格参数。key 是参数定义（不是值），单位要和实际报工口径一致——定义错了，后面所有读数都歪。"
      >
      {!SPEC_WRITE_AVAILABLE && (
        <p className="source-missing-note" data-testid="spec-write-unavailable">
          {SPEC_WRITE_UNAVAILABLE}
        </p>
      )}
      <form onSubmit={(e) => void onSubmit(e)} data-testid="spec-form">
        <div className="field">
          <label htmlFor="productCode">产品编码</label>
          <input
            id="productCode"
            value={productCode}
            onChange={(e) => setProductCode(e.target.value)}
            placeholder="P-1001"
          />
        </div>
        <div className="field">
          <label htmlFor="productName">产品名称</label>
          <input
            id="productName"
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder="填写产品名称"
          />
        </div>
        <div className="field">
          <label htmlFor="version">版本号</label>
          <input id="version" value={version} onChange={(e) => setVersion(e.target.value)} />
        </div>

        <fieldset>
          <legend>规格参数</legend>
          {params.map((p, i) => (
            <div className="param-row" key={i} data-testid={`param-row-${i}`}>
              <input
                aria-label={`参数key-${i}`}
                value={p.key}
                onChange={(e) => updateParam(i, { key: e.target.value })}
                placeholder="key"
              />
              <input
                aria-label={`参数名称-${i}`}
                value={p.label}
                onChange={(e) => updateParam(i, { label: e.target.value })}
                placeholder="名称"
              />
              <input
                aria-label={`参数值-${i}`}
                value={p.value}
                onChange={(e) => updateParam(i, { value: e.target.value })}
                placeholder="值"
              />
              <input
                aria-label={`单位-${i}`}
                value={p.unit ?? ''}
                onChange={(e) => updateParam(i, { unit: e.target.value })}
                placeholder="单位"
              />
              <button type="button" onClick={() => removeParam(i)}>
                删除
              </button>
            </div>
          ))}
          <button type="button" onClick={addParam}>
            新增参数
          </button>
        </fieldset>

        <button
          type="submit"
          disabled={!SPEC_WRITE_AVAILABLE}
          title={SPEC_WRITE_AVAILABLE ? undefined : SPEC_WRITE_UNAVAILABLE}
        >
          保存规格{SPEC_WRITE_AVAILABLE ? '' : '（后端未提供接口）'}
        </button>
      </form>
      </ProtoSection>

      {message ? <p data-testid="success-message">{message}</p> : null}
      {error ? <p data-testid="error-message">{error}</p> : null}

      <ProtoSection
        title="已有规格"
        meta={`${items.length} 条`}
        lead="后端真实返回的是型材规格（wlmz）：物料号、名称、合金、长/宽/高、单重、每箱数量、长度公差。这是「这个型材的规格是什么」，工单用哪一版仍由释放时冻结决定。"
      >
        {loading ? <p>加载中…</p> : null}
        {items.length === 0 && !loading ? <p>暂无规格数据</p> : null}
        {items.length > 0 ? (
          <div className="table-scroll">
            <table data-testid="spec-list">
              <thead>
                <tr>
                  <th>物料号</th>
                  <th>名称</th>
                  <th>合金</th>
                  <th className="number">长(mm)</th>
                  <th className="number">宽</th>
                  <th className="number">高</th>
                  <th className="number">单重(kg)</th>
                  <th className="number">每箱</th>
                  <th>公差</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it) => (
                  <tr key={it.id}>
                    <td>{(it.materialCode || it.productCode || '').replace(/^[:：]+/, '')}</td>
                    <td>{it.materialName || it.productName}</td>
                    <td>{it.alloy || '—'}</td>
                    <td className="number">{it.length ?? '—'}</td>
                    <td className="number">{it.width ?? '—'}</td>
                    <td className="number">{it.height ?? '—'}</td>
                    <td className="number">{it.weight ?? '—'}</td>
                    <td className="number">{it.perBoxCount ?? '—'}</td>
                    <td>{it.tolerance || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </ProtoSection>

      <ProtoSection title="这页的口径" bleed={false} meta="2 条">
        <p>
          <strong>参数定义不是参数值。</strong> 这里编的是「这个参数叫什么、用什么单位、值应该是多少的标准」。某批实际做到多少，在报工与检验记录里，不在这页。
        </p>
        <p>
          <strong>单位口径要统一。</strong> 规格里写 mm、报工里记 cm，同一个数就会被算错。编制时就要和现场口径对齐。
        </p>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default ProductSpecificationPage;
