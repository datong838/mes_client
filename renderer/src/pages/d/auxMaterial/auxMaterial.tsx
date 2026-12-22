import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { liveClient } from '../../../lib/liveClient.js';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * T-D-auxMaterial
 * 页面：辅料领用与入库（模块 TNET / 域 page）
 *
 * 说明：
 * - 本文件同时包含 handler（入参校验 + 编排）、service（业务规则）、repo（数据访问）。
 * - 数据访问通过 T-D2-api-client 提供的类型化 HTTP 客户端接真 API（不 mock）。
 * - 所有错误均带明确错误码，便于上层展示与测试断言。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type AuxMaterialKind = 'receive' | 'issue';

export interface AuxMaterialRecord {
  id: string;
  kind: AuxMaterialKind;
  materialCode: string;
  materialName: string;
  quantity: number;
  unit: string;
  operator: string;
  occurredAt: string;
  remark?: string;
}

export interface AuxMaterialListQuery {
  kind?: AuxMaterialKind;
  keyword?: string;
  page?: number;
  pageSize?: number;
}

export interface AuxMaterialListResult {
  items: AuxMaterialRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AuxMaterialCreateInput {
  kind: AuxMaterialKind;
  materialCode: string;
  materialName: string;
  quantity: number;
  unit: string;
  operator: string;
  remark?: string;
  /** 幂等键：重复提交同一 requestId 时服务端应返回同一条记录 */
  requestId: string;
}

export type AuxMaterialErrorCode =
  | 'INVALID_KIND'
  | 'INVALID_MATERIAL_CODE'
  | 'INVALID_MATERIAL_NAME'
  | 'INVALID_QUANTITY'
  | 'INVALID_UNIT'
  | 'INVALID_OPERATOR'
  | 'INVALID_REQUEST_ID'
  | 'INVALID_PAGE'
  | 'INVALID_PAGE_SIZE'
  | 'HTTP_ERROR';

export class AuxMaterialError extends Error {
  public readonly code: AuxMaterialErrorCode;
  public readonly status?: number;

  constructor(code: AuxMaterialErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'AuxMaterialError';
    this.code = code;
    this.status = status;
  }
}

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（来自 T-D2-api-client 的约定形状）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

/** 默认客户端：从全局注入（T-D2-api-client 在应用启动时挂载到 window.__MES_HTTP__） */
export function resolveDefaultHttpClient(): HttpClient {
  const g = globalThis as unknown as { __MES_HTTP__?: HttpClient };
  // 2026-12-03：全仓搜索无任何地方写入 window.__MES_HTTP__（桌面壳也没注入），
  // 所以「等壳注入」这条路径必然抛错、页面永远初始化失败。
  // 改为：壳若注入就用壳的实例，否则回落到内置 fetch 客户端（同一套 /api/tnet 契约）。
  if (g.__MES_HTTP__) return g.__MES_HTTP__;
  return liveClient as HttpClient;
}

// ---------------------------------------------------------------------------
// repo：数据访问
// ---------------------------------------------------------------------------

export interface AuxMaterialRepo {
  list(query: AuxMaterialListQuery): Promise<AuxMaterialListResult>;
  create(input: AuxMaterialCreateInput): Promise<AuxMaterialRecord>;
}

export function createAuxMaterialRepo(http: HttpClient): AuxMaterialRepo {
  const BASE = '/api/tnet/page/aux-material';
  return {
    async list(query) {
      const data = await http.get<AuxMaterialListResult>(BASE, {
        kind: query.kind,
        keyword: query.keyword,
        page: query.page,
        pageSize: query.pageSize,
      });
      return data;
    },
    async create(input) {
      const data = await http.post<AuxMaterialRecord>(BASE, input);
      return data;
    },
  };
}

// ---------------------------------------------------------------------------
// service：业务规则
// ---------------------------------------------------------------------------

export interface AuxMaterialService {
  list(query: AuxMaterialListQuery): Promise<AuxMaterialListResult>;
  create(input: AuxMaterialCreateInput): Promise<AuxMaterialRecord>;
}

export function createAuxMaterialService(repo: AuxMaterialRepo): AuxMaterialService {
  return {
    async list(query) {
      const normalized = validateListQuery(query);
      return repo.list(normalized);
    },
    async create(input) {
      const normalized = validateCreateInput(input);
      return repo.create(normalized);
    },
  };
}

// ---------------------------------------------------------------------------
// handler：入参校验 + 编排
// ---------------------------------------------------------------------------

const KINDS: readonly AuxMaterialKind[] = ['receive', 'issue'];

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

export function validateListQuery(query: AuxMaterialListQuery): Required<Pick<AuxMaterialListQuery, 'page' | 'pageSize'>> &
  AuxMaterialListQuery {
  if (query.kind !== undefined && !KINDS.includes(query.kind)) {
    throw new AuxMaterialError('INVALID_KIND', `invalid kind: ${String(query.kind)}`);
  }
  const page = query.page ?? 1;
  if (!Number.isInteger(page) || page < 1) {
    throw new AuxMaterialError('INVALID_PAGE', `invalid page: ${String(query.page)}`);
  }
  const pageSize = query.pageSize ?? 20;
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new AuxMaterialError('INVALID_PAGE_SIZE', `invalid pageSize: ${String(query.pageSize)}`);
  }
  const keyword = query.keyword?.trim();
  return {
    kind: query.kind,
    keyword: keyword && keyword.length > 0 ? keyword : undefined,
    page,
    pageSize,
  };
}

export function validateCreateInput(input: AuxMaterialCreateInput): AuxMaterialCreateInput {
  if (!KINDS.includes(input.kind)) {
    throw new AuxMaterialError('INVALID_KIND', `invalid kind: ${String(input.kind)}`);
  }
  if (!isNonEmptyString(input.materialCode)) {
    throw new AuxMaterialError('INVALID_MATERIAL_CODE', 'materialCode is required');
  }
  if (!isNonEmptyString(input.materialName)) {
    throw new AuxMaterialError('INVALID_MATERIAL_NAME', 'materialName is required');
  }
  if (typeof input.quantity !== 'number' || !Number.isFinite(input.quantity) || input.quantity <= 0) {
    throw new AuxMaterialError('INVALID_QUANTITY', `invalid quantity: ${String(input.quantity)}`);
  }
  if (!isNonEmptyString(input.unit)) {
    throw new AuxMaterialError('INVALID_UNIT', 'unit is required');
  }
  if (!isNonEmptyString(input.operator)) {
    throw new AuxMaterialError('INVALID_OPERATOR', 'operator is required');
  }
  if (!isNonEmptyString(input.requestId)) {
    throw new AuxMaterialError('INVALID_REQUEST_ID', 'requestId is required');
  }
  const remark = input.remark?.trim();
  return {
    kind: input.kind,
    materialCode: input.materialCode.trim(),
    materialName: input.materialName.trim(),
    quantity: input.quantity,
    unit: input.unit.trim(),
    operator: input.operator.trim(),
    remark: remark && remark.length > 0 ? remark : undefined,
    requestId: input.requestId.trim(),
  };
}

/** 生成幂等键（同一表单提交复用同一个 requestId） */
export function createRequestId(): string {
  const g = globalThis as unknown as { crypto?: { randomUUID?: () => string } };
  if (g.crypto?.randomUUID) {
    return g.crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface AuxMaterialPageProps {
  /** 可注入的 HTTP 客户端（测试/宿主注入）；缺省从全局解析 */
  http?: HttpClient;
}

interface FormState {
  kind: AuxMaterialKind;
  materialCode: string;
  materialName: string;
  quantity: string;
  unit: string;
  operator: string;
  remark: string;
}

const EMPTY_FORM: FormState = {
  kind: 'receive',
  materialCode: '',
  materialName: '',
  quantity: '',
  unit: '',
  operator: '',
  remark: '',
};

export function AuxMaterialPage(props: AuxMaterialPageProps): React.ReactElement {
  const [service, setService] = useState<AuxMaterialService | null>(null);
  const [initError, setInitError] = useState<string | null>(null);

  const [items, setItems] = useState<AuxMaterialRecord[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [listError, setListError] = useState<string | null>(null);

  const [filterKind, setFilterKind] = useState<'' | AuxMaterialKind>('');
  const [keyword, setKeyword] = useState<string>('');

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [requestId, setRequestId] = useState<string>(() => createRequestId());
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitOk, setSubmitOk] = useState<string | null>(null);

  // 2026-12-22 前后承接链样式（全站 .doc-chain-links 范式；本页无独立 css，惰性注入）。
  useEffect(() => {
    const el = document.createElement('style');
    el.textContent =
      '.aux-material-page .doc-chain-links{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 8px;font-size:11.5px}' +
      '.aux-material-page .doc-chain-links a{color:#27489c;text-decoration:none;white-space:nowrap}' +
      '.aux-material-page .doc-chain-links a:hover{text-decoration:underline}';
    document.head.append(el);
    return () => el.remove();
  }, []);

  useEffect(() => {
    try {
      const http = props.http ?? resolveDefaultHttpClient();
      const repo = createAuxMaterialRepo(http);
      setService(createAuxMaterialService(repo));
      setInitError(null);
    } catch (err) {
      setInitError(err instanceof Error ? err.message : String(err));
    }
  }, [props.http]);

  const loadList = useCallback(
    async (svc: AuxMaterialService) => {
      setLoading(true);
      setListError(null);
      try {
        const result = await svc.list({
          kind: filterKind === '' ? undefined : filterKind,
          keyword: keyword.trim() === '' ? undefined : keyword.trim(),
          page: 1,
          pageSize: 20,
        });
        setItems(result.items);
        setTotal(result.total);
      } catch (err) {
        setListError(err instanceof Error ? err.message : String(err));
      } finally {
        setLoading(false);
      }
    },
    [filterKind, keyword],
  );

  useEffect(() => {
    if (service) {
      void loadList(service);
    }
  }, [service, loadList]);

  const onFieldChange = useCallback(
    (field: keyof FormState) =>
      (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const value = e.target.value;
        setForm((prev) => ({ ...prev, [field]: value }));
      },
    [],
  );

  const onSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!service || submitting) {
        return;
      }
      setSubmitting(true);
      setSubmitError(null);
      setSubmitOk(null);
      try {
        const created = await service.create({
          kind: form.kind,
          materialCode: form.materialCode,
          materialName: form.materialName,
          quantity: Number(form.quantity),
          unit: form.unit,
          operator: form.operator,
          remark: form.remark,
          requestId,
        });
        setSubmitOk(`已提交：${created.materialName} x ${created.quantity}${created.unit}`);
        setForm(EMPTY_FORM);
        // 提交成功后轮换幂等键，避免下一次新单据被误判为重复
        setRequestId(createRequestId());
        await loadList(service);
      } catch (err) {
        if (err instanceof AuxMaterialError) {
          setSubmitError(`[${err.code}] ${err.message}`);
        } else {
          setSubmitError(err instanceof Error ? err.message : String(err));
        }
      } finally {
        setSubmitting(false);
      }
    },
    [service, submitting, form, requestId, loadList],
  );

  const kindLabel = useMemo(
    () => (kind: AuxMaterialKind) => (kind === 'receive' ? '入库' : '领用'),
    [],
  );

  if (initError) {
    return (
      <div className="aux-material-page" data-testid="aux-material-page">
        <h2>辅料领用与入库</h2>
        <p className="error" data-testid="init-error">
          初始化失败：{initError}
        </p>
      </div>
    );
  }

  return (
    <div className="aux-material-page" data-testid="aux-material-page">
      {/* 2026-12-22 前后承接（锚 WH-02 领退段）：收发台账与链导航前后节点自洽
          （上=暂收实收 WH-01，下=截点盘点 WH-03）；领用差异查物料耗用。 */}
      <div className="doc-chain-links">
        <a href="#/page/receiving">← 去暂收实收</a>
        <a href="#/page/stocktake">月底盘料去截点盘点 →</a>
      </div>
      <ProtoPage
        eyebrow="辅料领用与入库"
        title="辅料领用与入库"
        hint={
          <>
            辅料（包装、扎带、油品）的收发台账。<strong>辅料不按 BOM 消耗，最容易漏账</strong>——
            主料有重量差异会查，辅料往往「用完就没了」。
          </>
        }
        tabs={[
          { label: '辅料领用与入库（本步骤）', path: '/x/aux-material', current: true },
          { label: '物料耗用', path: '/stock/material-consumption' },
          { label: '收货管理', path: '/page/receiving' },
          { label: '库存总览', path: '/stock/inventory' },
        ]}
        steps={[
          { title: '到货暂收', owner: '收货岗' },
          { title: '检验判定', owner: '质检' },
          { title: '上架入库', owner: '仓库' },
          { title: '领用出库', owner: '仓库', state: 'current' },
          { title: '发货出库', owner: '仓库' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '单据', value: `${total} 条` },
              {
                label: '本页入库',
                value: `${items.filter((i) => i.kind === 'receive').length} 条`,
                tone: 'green',
              },
              {
                label: '本页领用',
                value: `${items.filter((i) => i.kind === 'issue').length} 条`,
                tone: 'amber',
              },
            ]}
          />
        }
      >
        <ProtoSection title="新建单据" bleed={false} meta="入库 / 领用">
        <form onSubmit={onSubmit}>
          <label>
            类型
            <select value={form.kind} onChange={onFieldChange('kind')} data-testid="field-kind">
              <option value="receive">入库</option>
              <option value="issue">领用</option>
            </select>
          </label>
          <label>
            物料编码
            <input
              value={form.materialCode}
              onChange={onFieldChange('materialCode')}
              data-testid="field-material-code"
            />
          </label>
          <label>
            物料名称
            <input
              value={form.materialName}
              onChange={onFieldChange('materialName')}
              data-testid="field-material-name"
            />
          </label>
          <label>
            数量
            <input
              type="number"
              value={form.quantity}
              onChange={onFieldChange('quantity')}
              data-testid="field-quantity"
            />
          </label>
          <label>
            单位
            <input value={form.unit} onChange={onFieldChange('unit')} data-testid="field-unit" />
          </label>
          <label>
            操作人
            <input
              value={form.operator}
              onChange={onFieldChange('operator')}
              data-testid="field-operator"
            />
          </label>
          <label>
            备注
            <textarea
              value={form.remark}
              onChange={onFieldChange('remark')}
              data-testid="field-remark"
            />
          </label>
          <button type="submit" disabled={submitting || !service} data-testid="submit-button">
            {submitting ? '提交中…' : '提交'}
          </button>
        </form>
        {submitError ? (
          <p className="error" data-testid="submit-error">
            {submitError}
          </p>
        ) : null}
        {submitOk ? (
          <p className="ok" data-testid="submit-ok">
            {submitOk}
          </p>
        ) : null}
        </ProtoSection>

        <ProtoSection
          title="单据列表"
          meta={`共 ${total} 条`}
          lead="入库与领用混在一张表里，用「类型」筛。领用没有对应工单时也要记，否则这批辅料就凭空消失了。"
        >
        <div className="toolbar">
          <label>
            类型筛选
            <select
              value={filterKind}
              onChange={(e) => setFilterKind(e.target.value as '' | AuxMaterialKind)}
              data-testid="filter-kind"
            >
              <option value="">全部</option>
              <option value="receive">入库</option>
              <option value="issue">领用</option>
            </select>
          </label>
          <label>
            关键字
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              data-testid="filter-keyword"
            />
          </label>
        </div>
        {loading ? <p data-testid="list-loading">加载中…</p> : null}
        {listError ? (
          <p className="error" data-testid="list-error">
            {listError}
          </p>
        ) : null}
        <table>
          <thead>
            <tr>
              <th>类型</th>
              <th>物料编码</th>
              <th>物料名称</th>
              <th>数量</th>
              <th>单位</th>
              <th>操作人</th>
              <th>时间</th>
              <th>备注</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.id} data-testid={`row-${it.id}`}>
                <td>{kindLabel(it.kind)}</td>
                <td>{it.materialCode}</td>
                <td>{it.materialName}</td>
                <td>{it.quantity}</td>
                <td>{it.unit}</td>
                <td>{it.operator || '来源缺失'}</td>
                <td>{it.occurredAt}</td>
                <td>{it.remark || '暂无备注'}</td>
              </tr>
            ))}
            {items.length === 0 && !loading ? (
              <tr>
                <td colSpan={8} data-testid="list-empty">
                  暂无数据
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>辅料也要核。</strong> 主料有重量差异会查，辅料常被当成「消耗品不用核」——这正是最容易漏账的地方。月底辅料突然不够，往往就是这里少了记录。
          </p>
          <p>
            <strong>领用不绑工单也要留人。</strong> 辅料通常是按班组领的，不落到具体工单。但「谁领的、哪天领的」必须记，否则出事找不到责任人。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default AuxMaterialPage;
