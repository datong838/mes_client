import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * 工艺路线清单（老库 pubgyxx）
 *
 * 数据口径（2026-12-03 对齐服务端）：老库工艺表 pubgyxx 的 91 行就是「工艺路线」本体，
 * 没有「草稿态 / 提交态」，也没有工序明细子表，服务端注释写得很明确：
 *   page/processRouteDraft ← pubgyxx，无草稿态，本页只读。
 *
 * 所以这页只做清单：工艺代号 / 名称 / 别名 / 分类 / 单件工期 / 部门组 / 是否停用。
 * 之前的「新建草稿 + 逐道工序编辑 + 保存」没有任何后端承接，已删除，
 * 不拿假写入骗操作（要做工艺维护，得先有工序子表的存储设计）。
 */

export interface ProcessRouteRow {
  id: string;
  code: string;
  name: string;
  alias: string;
  order: number;
  category: string;
  costDays: number;
  deptGroup: string;
  stopped: boolean;
}

export interface ProcessRouteListResult {
  items: ProcessRouteRow[];
  total: number;
  note?: string;
}

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number>): Promise<T>;
}

export const PROCESS_ROUTE_API = '/api/tnet/page/processRouteDraft';

export const ERROR_CODES = {
  NETWORK: 'E_NETWORK',
  SERVER: 'E_SERVER',
} as const;

export type ProcessRouteErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export interface ProcessRouteError {
  code: ProcessRouteErrorCode;
  message: string;
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: ProcessRouteError };

/** 默认客户端：走浏览器 fetch，接真 API，不做 mock。 */
export function createFetchHttpClient(baseUrl = ''): HttpClient {
  const join = (path: string, query?: Record<string, string | number>): string => {
    const url = path.startsWith('http') ? path : `${baseUrl}${path}`;
    if (!query) return url;
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined || v === '') continue;
      params.append(k, String(v));
    }
    const qs = params.toString();
    return qs ? `${url}${url.includes('?') ? '&' : '?'}${qs}` : url;
  };

  return {
    async get<T>(path: string, query?: Record<string, string | number>): Promise<T> {
      const res = await fetch(join(path, query), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }
      return (await res.json()) as T;
    },
  };
}

export interface ProcessRouteRepo {
  list(keyword: string): Promise<ProcessRouteListResult>;
}

export function createProcessRouteRepo(http: HttpClient, basePath = PROCESS_ROUTE_API): ProcessRouteRepo {
  return {
    async list(keyword: string): Promise<ProcessRouteListResult> {
      const data = await http.get<ProcessRouteListResult>(
        basePath,
        keyword.trim() === '' ? { page: 1, pageSize: 200 } : { keyword: keyword.trim(), page: 1, pageSize: 200 },
      );
      return { items: data.items ?? [], total: data.total ?? 0, note: data.note };
    },
  };
}

export interface ProcessRouteHandler {
  load(keyword: string): Promise<Result<ProcessRouteListResult>>;
}

export function createProcessRouteHandler(repo: ProcessRouteRepo): ProcessRouteHandler {
  return {
    async load(keyword: string): Promise<Result<ProcessRouteListResult>> {
      try {
        const result = await repo.list(keyword);
        return { ok: true, value: result };
      } catch (err) {
        return {
          ok: false,
          error: {
            code: ERROR_CODES.NETWORK,
            message: err instanceof Error ? err.message : '加载工艺路线失败',
          },
        };
      }
    },
  };
}

export interface ProcessRouteDraftPageProps {
  handler?: ProcessRouteHandler;
}

export function ProcessRouteDraftPage(props: ProcessRouteDraftPageProps): React.ReactElement {
  const handler = useMemo<ProcessRouteHandler>(
    () => props.handler ?? createProcessRouteHandler(createProcessRouteRepo(createFetchHttpClient())),
    [props.handler],
  );

  const [rows, setRows] = useState<readonly ProcessRouteRow[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [keyword, setKeyword] = useState<string>('');
  const [error, setError] = useState<ProcessRouteError | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const refresh = useCallback(
    async (kw: string): Promise<void> => {
      setLoading(true);
      const res = await handler.load(kw);
      setLoading(false);
      if (res.ok) {
        setRows(res.value.items);
        setTotal(res.value.total);
        setError(null);
      } else {
        setError(res.error);
      }
    },
    [handler],
  );

  useEffect(() => {
    void refresh('');
  }, [refresh]);

  return (
    <div data-testid="process-route-page">
      <ProtoPage
        eyebrow="ENG-03 / 工艺路线清单"
        title="工艺路线清单"
        hint={
          <>
            老库工艺表 pubgyxx 全量清单（工艺路线本体），只读。
            工序明细暂无结构化数据源——不编一串看起来像工序的假明细。
          </>
        }
        tabs={[
          { label: '工艺路线（本步骤）', path: '/page/process-route-draft', current: true },
          { label: '设计总览', path: '/page/design-overview' },
          { label: '产品规格', path: '/page/product-specification' },
          { label: '版本对照', path: '/master/version-comparison' },
        ]}
        stepLabel={{ title: '工程链', note: '设计 → 工艺编制 → 规格定稿 → 版本冻结 → 释放' }}
        steps={[
          { title: '设计立项', owner: '工程', state: 'done' },
          { title: '工艺编制', owner: '工艺', state: 'current' },
          { title: '规格定稿', owner: '工程' },
          { title: '版本冻结', owner: '工程' },
          { title: '释放工单', owner: '计划' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '工艺路线', value: `${total} 条` },
              {
                label: '停用',
                value: `${rows.filter((r) => r.stopped).length} 条`,
                tone: 'amber',
              },
            ]}
          />
        }
      >
      <ProtoSection
        title="工艺路线"
        meta={`共 ${total} 条`}
        lead="只读清单：工艺代号、名称、顺序、分类、单件工期。工艺路线决定后续排产的工序顺序，改它要慎重——已释放的工单不追新工艺。"
      >
      <div className="toolbar">
        <input
          aria-label="关键字"
          placeholder="工艺代号 / 名称 / 别名"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void refresh(keyword);
          }}
        />
        <button type="button" onClick={() => void refresh(keyword)} disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
        <span className="process-route-page__total" data-testid="process-route-total">
          共 {total} 条
        </span>
      </div>

      {error !== null ? (
        <div className="notice" role="alert" data-testid="process-route-error">
          <span>
            [{error.code}] {error.message}
          </span>
        </div>
      ) : null}

      <div className="table-scroll">
      <table className="process-route-page__table">
        <thead>
          <tr>
            <th>工艺代号</th>
            <th>名称</th>
            <th>别名</th>
            <th className="number">顺序</th>
            <th>分类</th>
            <th className="number">单件工期(天)</th>
            <th>部门组</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={8} data-testid="process-route-empty">
                暂无数据
              </td>
            </tr>
          ) : (
            rows.map((r) => (
              <tr key={r.id || r.code} data-testid={`process-route-${r.code}`}>
                <td>{r.code}</td>
                <td>{r.name}</td>
                <td>{r.alias || '—'}</td>
                <td className="number">{r.order ?? 0}</td>
                <td>{r.category || '—'}</td>
                <td className="number">{r.costDays ?? 0}</td>
                <td>{r.deptGroup || '—'}</td>
                <td>{r.stopped ? '停用' : '启用'}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>
      </ProtoSection>

      <ProtoSection title="这页的口径" bleed={false} meta="2 条">
        <p>
          <strong>已释放工单不追新工艺。</strong> 工单释放时冻结当版工艺路线；后来工艺改版，这张工单仍按开工时那版走。否则同一批货前后工序不一致。
        </p>
        <p>
          <strong>工序明细没有结构化源。</strong> 老库只有工艺路线本体（pubgyxx），没有逐道工序的明细表。这里不编造工序行——要工序明细，先补数据源。
        </p>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default ProcessRouteDraftPage;
