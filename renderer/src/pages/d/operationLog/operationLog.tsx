import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

export interface OperationLogItem {
  id: string;
  operator: string;
  action: string;
  target: string;
  detail: string;
  ip: string;
  createdAt: string;
}

export interface OperationLogQuery {
  keyword?: string;
  action?: string;
  page: number;
  pageSize: number;
}

export interface OperationLogPage {
  items: OperationLogItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class OperationLogApiError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'OperationLogApiError';
    this.code = code;
  }
}

export interface OperationLogApiClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
}

export const OPERATION_LOG_ENDPOINT = '/api/tnet/page/operationLog';

export function validateQuery(input: OperationLogQuery): ApiErrorShape | null {
  if (!Number.isInteger(input.page) || input.page < 1) {
    return { code: 'E_INVALID_PAGE', message: 'page 必须为 >=1 的整数' };
  }
  if (!Number.isInteger(input.pageSize) || input.pageSize < 1 || input.pageSize > 200) {
    return { code: 'E_INVALID_PAGE_SIZE', message: 'pageSize 必须为 1..200 的整数' };
  }
  if (input.keyword !== undefined && input.keyword.length > 128) {
    return { code: 'E_INVALID_KEYWORD', message: 'keyword 长度不能超过 128' };
  }
  if (input.action !== undefined && input.action.length > 64) {
    return { code: 'E_INVALID_ACTION', message: 'action 长度不能超过 64' };
  }
  return null;
}

export async function fetchOperationLog(
  client: OperationLogApiClient,
  query: OperationLogQuery,
): Promise<OperationLogPage> {
  const invalid = validateQuery(query);
  if (invalid) {
    throw new OperationLogApiError(invalid.code, invalid.message);
  }
  const raw = await client.get<OperationLogPage>(OPERATION_LOG_ENDPOINT, {
    keyword: query.keyword,
    action: query.action,
    page: query.page,
    pageSize: query.pageSize,
  });
  if (!raw || !Array.isArray(raw.items)) {
    throw new OperationLogApiError('E_BAD_RESPONSE', '操作日志接口返回格式非法');
  }
  return raw;
}

export interface OperationLogPageProps {
  client: OperationLogApiClient;
  initialPageSize?: number;
}

export function OperationLogPageView(props: OperationLogPageProps): JSX.Element {
  const { client, initialPageSize = 20 } = props;
  const [keyword, setKeyword] = useState<string>('');
  const [action, setAction] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(initialPageSize);
  const [data, setData] = useState<OperationLogPage | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchOperationLog(client, {
        keyword: keyword.trim() === '' ? undefined : keyword.trim(),
        action: action.trim() === '' ? undefined : action.trim(),
        page,
        pageSize,
      });
      setData(result);
    } catch (e) {
      if (e instanceof OperationLogApiError) {
        setError({ code: e.code, message: e.message });
      } else {
        setError({ code: 'E_NETWORK', message: e instanceof Error ? e.message : '网络异常' });
      }
    } finally {
      setLoading(false);
    }
  }, [client, keyword, action, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo<number>(() => {
    if (!data || data.pageSize <= 0) return 1;
    return Math.max(1, Math.ceil(data.total / data.pageSize));
  }, [data]);

  const onSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>): void => {
      e.preventDefault();
      setPage(1);
      void load();
    },
    [load],
  );

  return (
    <div className="tnet-operation-log" data-testid="operation-log-page">
      <ProtoPage
        eyebrow="SYS-08 / 操作日志"
        title="操作日志"
        hint={
          <>
            谁、在什么时候、对什么、做了什么。<strong>日志是只读的，改不了也删不了</strong>——这是追溯的最后一道依据。
            要查「这单是谁改的」，靠的就是这里。
          </>
        }
        tabs={[
          { label: '操作日志（本步骤）', path: '/page/operation-log', current: true },
          { label: '职务体系', path: '/page/job-system' },
          { label: '用户与权限浏览', path: '/system/role-browse' },
          { label: '账号与任务路由', path: '/page/admin-task-route' },
        ]}
        steps={[
          { title: '建职务', owner: '人事' },
          { title: '定岗位', owner: '人事' },
          { title: '配人员', owner: '人事' },
          { title: '发薪核算', owner: '财务' },
          { title: '归档', owner: '人事', state: 'current' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '日志', value: `${data?.total ?? 0} 条` },
              { label: '本页显示', value: `${data?.items.length ?? 0} 行` },
            ]}
          />
        }
      >
        <form className="toolbar" onSubmit={onSubmit}>
        <input
          aria-label="关键字"
          placeholder="操作人 / 目标 / 详情"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <input
          aria-label="操作类型"
          placeholder="操作类型"
          value={action}
          onChange={(e) => setAction(e.target.value)}
        />
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </form>
      {error ? (
        <div className="notice" role="alert" data-testid="operation-log-error">
          <span>[{error.code}] {error.message}</span>
        </div>
      ) : null}

        <ProtoSection
          title="操作记录"
          meta={`共 ${data?.total ?? 0} 条`}
          lead={
            <>
              按时间倒序看「最近谁动过什么」。追问题时从最新一条往前倒推，比按操作人查更快。
              <br />
              <strong>IP 一列恒为空</strong>：现有系统 czrz 表没有 IP 列，不是漏抓——要看来源只能靠操作人账号。
            </>
          }
        >
          <div className="table-scroll">
      <table className="tnet-operation-log__table">
        <thead>
          <tr>
            <th>时间</th>
            <th>操作人</th>
            <th>操作</th>
            <th>目标</th>
            <th>详情</th>
            <th>IP（现有系统无）</th>
          </tr>
        </thead>
        <tbody>
          {data && data.items.length > 0 ? (
            data.items.map((item) => (
              <tr key={item.id} data-testid="operation-log-row">
                <td>{item.createdAt || '来源缺失'}</td>
                <td>{item.operator || '来源缺失'}</td>
                <td>{item.action || '来源缺失'}</td>
                <td>{item.target}</td>
                <td>{item.detail || '来源缺失'}</td>
                <td>{item.ip || '来源缺失'}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={6} className="tnet-operation-log__empty">
                {loading ? '加载中…' : '暂无数据'}
              </td>
            </tr>
          )}
        </tbody>
      </table>
          </div>
      <footer className="tnet-operation-log__pager">
        <button type="button" disabled={loading || page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span data-testid="operation-log-pager">
          第 {page} / {totalPages} 页，共 {data ? data.total : 0} 条
        </span>
        <button
          type="button"
          disabled={loading || page >= totalPages}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>日志不能当唯一证据。</strong> 它记的是「系统里发生了什么」，不是「事实是什么」。有人线下改过纸单，日志里不会有。
          </p>
          <p>
            <strong>详情栏是查问题的关键。</strong> 同一个「修改」动作，改了哪个字段、从什么改成什么，都写在详情里。没有详情的日志只能定位到人，定位不到错。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default OperationLogPageView;
