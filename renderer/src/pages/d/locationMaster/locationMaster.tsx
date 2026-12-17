import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * D.page.locationMaster
 * 库位主数据页面（模块 TNET / 域 page）
 *
 * 通过 T-D2-api-client 提供的类型化 HTTP 客户端访问真实 API（不 mock）。
 * 页面职责：
 *  - 列表查询（分页 + 关键字）
 *  - 新建库位
 *  - 停用（退役）库位
 *  - 错误码展示、幂等提交保护
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface LocationMasterRecord {
  id: string;
  code: string;
  name: string;
  warehouseCode: string;
  zoneCode: string;
  status: 'ACTIVE' | 'RETIRED';
  updatedAt: string;
}

export interface LocationMasterListQuery {
  keyword?: string;
  page: number;
  pageSize: number;
}

export interface LocationMasterListResult {
  items: LocationMasterRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CreateLocationMasterInput {
  code: string;
  name: string;
  warehouseCode: string;
  zoneCode: string;
}

export interface RetireLocationMasterInput {
  id: string;
  reason: string;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现）。 */
export interface ApiClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

/** 业务错误码。 */
export type LocationMasterErrorCode =
  | 'INVALID_ARGUMENT'
  | 'DUPLICATE_CODE'
  | 'NOT_FOUND'
  | 'ALREADY_RETIRED'
  | 'NETWORK_ERROR'
  | 'UNKNOWN';

export class LocationMasterError extends Error {
  public readonly code: LocationMasterErrorCode;

  constructor(code: LocationMasterErrorCode, message: string) {
    super(message);
    this.name = 'LocationMasterError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

const CODE_PATTERN = /^[A-Z0-9][A-Z0-9_-]{1,31}$/;

export function validateListQuery(query: LocationMasterListQuery): void {
  if (!Number.isInteger(query.page) || query.page < 1) {
    throw new LocationMasterError('INVALID_ARGUMENT', 'page 必须为 >= 1 的整数');
  }
  if (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200) {
    throw new LocationMasterError('INVALID_ARGUMENT', 'pageSize 必须为 1..200 的整数');
  }
  if (query.keyword !== undefined && query.keyword.length > 64) {
    throw new LocationMasterError('INVALID_ARGUMENT', 'keyword 长度不得超过 64');
  }
}

export function validateCreateInput(input: CreateLocationMasterInput): void {
  if (!CODE_PATTERN.test(input.code)) {
    throw new LocationMasterError(
      'INVALID_ARGUMENT',
      'code 必须为 2..32 位大写字母/数字/下划线/中划线',
    );
  }
  if (input.name.trim().length === 0 || input.name.length > 64) {
    throw new LocationMasterError('INVALID_ARGUMENT', 'name 必须为 1..64 个字符');
  }
  if (input.warehouseCode.trim().length === 0) {
    throw new LocationMasterError('INVALID_ARGUMENT', 'warehouseCode 不能为空');
  }
  if (input.zoneCode.trim().length === 0) {
    throw new LocationMasterError('INVALID_ARGUMENT', 'zoneCode 不能为空');
  }
}

export function validateRetireInput(input: RetireLocationMasterInput): void {
  if (input.id.trim().length === 0) {
    throw new LocationMasterError('INVALID_ARGUMENT', 'id 不能为空');
  }
  if (input.reason.trim().length === 0 || input.reason.length > 200) {
    throw new LocationMasterError('INVALID_ARGUMENT', 'reason 必须为 1..200 个字符');
  }
}

// ---------------------------------------------------------------------------
// Service 层（业务编排，依赖注入 ApiClient）
// ---------------------------------------------------------------------------

export interface LocationMasterService {
  list(query: LocationMasterListQuery): Promise<LocationMasterListResult>;
  create(input: CreateLocationMasterInput): Promise<LocationMasterRecord>;
  retire(input: RetireLocationMasterInput): Promise<LocationMasterRecord>;
}

/**
 * 2026-12-04 修正：真实接口 `page/locationMaster/list` 返回
 * `{ items:[{ id, code, name, storeName, startRow.., enabled, source }] }`——
 * 没有 warehouseCode/zoneCode/status/updatedAt，页面照类型直读 → 仓库/库区/状态/更新时间 四列全空白。
 * 归一：storeName→仓库；enabled→ACTIVE/RETIRED；老库没有库区与更新时间，留空由页面显示「来源缺失」。
 */
export function normalizeListResult(input: unknown): LocationMasterListResult {
  const raw = (input ?? {}) as Record<string, unknown>;
  const itemsRaw = Array.isArray(raw.items) ? (raw.items as unknown[]) : [];
  const items: LocationMasterRecord[] = itemsRaw.map((it) => {
    const r = (it ?? {}) as Record<string, unknown>;
    const enabled = r.enabled;
    return {
      id: String(r.id ?? r.code ?? ''),
      code: String(r.code ?? ''),
      name: String(r.name ?? ''),
      warehouseCode: String(r.storeName ?? r.warehouseCode ?? ''),
      zoneCode: String(r.zoneCode ?? ''),
      status: enabled === false ? 'RETIRED' : 'ACTIVE',
      updatedAt: String(r.updatedAt ?? ''),
    };
  });
  return {
    items,
    total: Number(raw.total ?? items.length),
    page: Number(raw.page ?? 1),
    pageSize: Number(raw.pageSize ?? items.length),
  };
}

interface RawApiError {
  code?: string;
  message?: string;
}

function mapApiError(err: unknown): LocationMasterError {
  if (err instanceof LocationMasterError) {
    return err;
  }
  const raw = err as RawApiError | undefined;
  const code = raw?.code;
  const message = raw?.message ?? '请求失败';
  switch (code) {
    case 'DUPLICATE_CODE':
      return new LocationMasterError('DUPLICATE_CODE', message);
    case 'NOT_FOUND':
      return new LocationMasterError('NOT_FOUND', message);
    case 'ALREADY_RETIRED':
      return new LocationMasterError('ALREADY_RETIRED', message);
    case 'INVALID_ARGUMENT':
      return new LocationMasterError('INVALID_ARGUMENT', message);
    default:
      return new LocationMasterError('UNKNOWN', message);
  }
}

export function createLocationMasterService(client: ApiClient): LocationMasterService {
  return {
    async list(query) {
      validateListQuery(query);
      try {
        const result = await client.get<unknown>(
          '/api/tnet/page/locationMaster/list',
          {
            keyword: query.keyword,
            page: query.page,
            pageSize: query.pageSize,
          },
        );
        return normalizeListResult(result);
      } catch (err) {
        throw mapApiError(err);
      }
    },

    async create(input) {
      validateCreateInput(input);
      try {
        const record = await client.post<LocationMasterRecord>(
          '/api/tnet/page/locationMaster/create',
          input,
        );
        return record;
      } catch (err) {
        throw mapApiError(err);
      }
    },

    async retire(input) {
      validateRetireInput(input);
      try {
        const record = await client.post<LocationMasterRecord>(
          '/api/tnet/page/locationMaster/retire',
          input,
        );
        return record;
      } catch (err) {
        throw mapApiError(err);
      }
    },
  };
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface LocationMasterPageProps {
  client: ApiClient;
}

export function LocationMasterPage(props: LocationMasterPageProps): JSX.Element {
  const service = useMemo(() => createLocationMasterService(props.client), [props.client]);

  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const [items, setItems] = useState<LocationMasterRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState<CreateLocationMasterInput>({
    code: '',
    name: '',
    warehouseCode: '',
    zoneCode: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await service.list({ keyword: keyword || undefined, page, pageSize });
      setItems(result.items);
      setTotal(result.total);
    } catch (err) {
      const e = err as LocationMasterError;
      setError(`${e.code}: ${e.message}`);
    } finally {
      setLoading(false);
    }
  }, [service, keyword, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const onCreate = useCallback(async () => {
    if (submitting) {
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await service.create(form);
      setForm({ code: '', name: '', warehouseCode: '', zoneCode: '' });
      await load();
    } catch (err) {
      const e = err as LocationMasterError;
      setError(`${e.code}: ${e.message}`);
    } finally {
      setSubmitting(false);
    }
  }, [service, form, submitting, load]);

  const onRetire = useCallback(
    async (record: LocationMasterRecord) => {
      setError(null);
      try {
        await service.retire({ id: record.id, reason: '页面手动停用' });
        await load();
      } catch (err) {
        const e = err as LocationMasterError;
        setError(`${e.code}: ${e.message}`);
      }
    },
    [service, load],
  );

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="location-master-page" data-testid="location-master-page">

      <ProtoPage
        eyebrow="WH-07 / 库位主数据"
        title="库位主数据"
        hint={
          <>
            库位是「这支料落在哪个架子上」。<strong>库位停用不等于清空</strong>——停用的库位里如果还有料，先要移库。
            仓库 / 库区 / 库位三层是逐级收窄的定位。
          </>
        }
        tabs={[
          { label: '库位主数据（本步骤）', path: '/page/location-master', current: true },
          { label: '收货管理', path: '/page/receiving' },
          { label: '理论订单库存', path: '/page/theoretical-stock' },
          { label: '仓储任务路线', path: '/page/warehouse-task-route' },
        ]}
        steps={[
          { title: '到货暂收', owner: '收货岗' },
          { title: '检验判定', owner: '质检' },
          { title: '上架入库', owner: '仓库', state: 'current' },
          { title: '库存管理', owner: '仓库' },
          { title: '发货出库', owner: '仓库' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '库位', value: `${total} 个` },
              {
                label: '本页已停用',
                value: `${items.filter((i) => i.status === 'RETIRED').length} 个`,
                tone: 'amber',
              },
              { label: '本页显示', value: `${items.length} 个` },
            ]}
          />
        }
      >
        <div className="toolbar">
        <input
          aria-label="关键字"
          placeholder="编码 / 名称 / 仓库"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
        />
        <button type="button" onClick={() => void load()} disabled={loading}>
          查询
        </button>
        </div>

      {error !== null && (
        <div className="notice" role="alert">
          <span>{error}</span>
        </div>
      )}

        <ProtoSection title="新建库位" bleed={false} meta="编码 / 名称 / 仓库 / 库区">

        <input
          aria-label="库位编码"
          placeholder="编码"
          value={form.code}
          onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
        />
        <input
          aria-label="库位名称"
          placeholder="名称"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <input
          aria-label="仓库编码"
          placeholder="仓库编码"
          value={form.warehouseCode}
          onChange={(e) => setForm({ ...form, warehouseCode: e.target.value })}
        />
        <input
          aria-label="库区编码"
          placeholder="库区编码"
          value={form.zoneCode}
          onChange={(e) => setForm({ ...form, zoneCode: e.target.value })}
        />
        <button type="button" onClick={() => void onCreate()} disabled={submitting}>
          {submitting ? '提交中…' : '创建'}
        </button>
        </ProtoSection>

        <ProtoSection
          title="库位清单"
          meta={`共 ${total} 条`}
          lead="停用是「以后不再往里放」，不是「清空」。已停用库位仍有库存时，账上会变成找不到位置的料——移库之后才能停。"
        >
          <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>编码</th>
              <th>名称</th>
              <th>仓库</th>
              <th>库区</th>
              <th>状态</th>
              <th>更新时间（现有数据没有）</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.map((record) => (
              <tr key={record.id}>
                <td>{record.code}</td>
                <td>{record.name}</td>
                <td>{record.warehouseCode || '来源缺失'}</td>
                <td>{record.zoneCode || '来源缺失'}</td>
                <td>{statusLabel(record.status)}</td>
                <td>{record.updatedAt || '—'}</td>
                <td>
                  <button
                    type="button"
                    disabled={record.status === 'RETIRED'}
                    onClick={() => void onRetire(record)}
                  >
                    停用
                  </button>
                </td>
              </tr>
            ))}
            {items.length === 0 && !loading && (
              <tr>
                <td colSpan={7}>暂无数据</td>
              </tr>
            )}
          </tbody>
        </table>
          </div>

      <footer className="location-master-page__pager">
        <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
          上一页
        </button>
        <span>
          {page} / {totalPages}（共 {total} 条）
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>库位只是位置，不代表有料。</strong> 有库位不等于有库存，有库存也不一定在这个库位——实物和账要看批次绑定。
          </p>
          <p>
            <strong>停用要先清空。</strong> 库位停用前应确保无库存；硬停会留下「无库位的库存」，盘点和发货都定位不到。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default LocationMasterPage;
