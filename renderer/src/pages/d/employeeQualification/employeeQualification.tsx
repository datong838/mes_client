import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * T-D-employeeQualification
 * API: D.page.employeeQualification (module TNET, domain page)
 *
 * 员工任职与岗位资格 页面。
 * 通过 T-D2-api-client 提供的类型化 HTTP 客户端访问真实后端接口（不 mock）。
 */

export interface EmployeeQualificationRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  position: string;
  qualificationName: string;
  qualificationLevel: string;
  issuedAt: string;
  expiresAt: string | null;
  status: 'valid' | 'expiring' | 'expired' | 'pending';
}

export interface EmployeeQualificationQuery {
  keyword?: string;
  department?: string;
  status?: EmployeeQualificationRecord['status'] | '';
  page?: number;
  pageSize?: number;
}

export interface EmployeeQualificationPageResult {
  items: EmployeeQualificationRecord[];
  total: number;
  page: number;
  pageSize: number;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现）。 */
export interface ApiClient {
  get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T>;
}

export const EMPLOYEE_QUALIFICATION_API = '/api/tnet/page/employeeQualification';

export class EmployeeQualificationError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'EmployeeQualificationError';
    this.code = code;
  }
}

const STATUS_LABELS: Record<EmployeeQualificationRecord['status'], string> = {
  valid: '有效',
  expiring: '即将到期',
  expired: '已过期',
  pending: '待审核',
};

const STATUS_OPTIONS: Array<{ value: EmployeeQualificationRecord['status'] | ''; label: string }> = [
  { value: '', label: '全部状态' },
  { value: 'valid', label: STATUS_LABELS.valid },
  { value: 'expiring', label: STATUS_LABELS.expiring },
  { value: 'expired', label: STATUS_LABELS.expired },
  { value: 'pending', label: STATUS_LABELS.pending },
];

const DEFAULT_PAGE_SIZE = 20;

/** 入参校验：非法参数抛出带错误码的异常。 */
export function validateQuery(query: EmployeeQualificationQuery): Required<Pick<EmployeeQualificationQuery, 'page' | 'pageSize'>> & EmployeeQualificationQuery {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
  if (!Number.isInteger(page) || page < 1) {
    throw new EmployeeQualificationError('E_INVALID_PAGE', '页码必须为大于等于 1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new EmployeeQualificationError('E_INVALID_PAGE_SIZE', '每页条数必须为 1-200 的整数');
  }
  if (query.status !== undefined && query.status !== '' && !(query.status in STATUS_LABELS)) {
    throw new EmployeeQualificationError('E_INVALID_STATUS', `未知的资格状态: ${String(query.status)}`);
  }
  return { ...query, page, pageSize };
}

/** 数据访问层：调用真实 API。 */
export async function fetchEmployeeQualifications(
  client: ApiClient,
  query: EmployeeQualificationQuery,
): Promise<EmployeeQualificationPageResult> {
  const valid = validateQuery(query);
  const params: Record<string, string | number | undefined> = {
    page: valid.page,
    pageSize: valid.pageSize,
  };
  if (valid.keyword && valid.keyword.trim() !== '') params.keyword = valid.keyword.trim();
  if (valid.department && valid.department.trim() !== '') params.department = valid.department.trim();
  if (valid.status) params.status = valid.status;

  const result = await client.get<EmployeeQualificationPageResult>(EMPLOYEE_QUALIFICATION_API, params);
  if (!result || !Array.isArray(result.items)) {
    throw new EmployeeQualificationError('E_BAD_RESPONSE', '接口返回数据格式不正确');
  }
  return result;
}

export interface EmployeeQualificationPageProps {
  client: ApiClient;
}

export function EmployeeQualificationPage({ client }: EmployeeQualificationPageProps): JSX.Element {
  const [keyword, setKeyword] = useState('');
  const [department, setDepartment] = useState('');
  const [status, setStatus] = useState<EmployeeQualificationRecord['status'] | ''>('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<EmployeeQualificationPageResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchEmployeeQualifications(client, {
        keyword,
        department,
        status,
        page,
        pageSize: DEFAULT_PAGE_SIZE,
      });
      setData(result);
    } catch (err) {
      const message = err instanceof EmployeeQualificationError ? `${err.code}: ${err.message}` : String(err);
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [client, keyword, department, status, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => {
    if (!data) return 1;
    return Math.max(1, Math.ceil(data.total / data.pageSize));
  }, [data]);

  const onSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    setPage(1);
    void load();
  };

  return (
    <div data-testid="employee-qualification-page">
      <ProtoPage
        eyebrow="HR-05 / 员工任职与岗位资格"
        title="员工任职与岗位资格"
        hint={
          <>
            按人看任职与岗位资格证书。资格有有效期——到期未续，这个人就不能再上那个岗。
            资格到限是硬约束，不是提醒。
          </>
        }
        tabs={[
          { label: '岗位资格（本步骤）', path: '/page/employee-qualification', current: true },
          { label: '人员任职与资格', path: '/page/people-qualifications' },
          { label: '任职历史', path: '/page/personnel-history' },
          { label: '人事发薪前走查', path: '/finance/people-review-walkthrough' },
        ]}
        stepLabel={{ title: '人事链', note: '任职登记 → 资格取证 → 到期复审 → 上岗 → 离岗' }}
        steps={[
          { title: '任职登记', owner: '人事', state: 'done' },
          { title: '资格取证', owner: '人事 / 车间', state: 'current' },
          { title: '到期复审', owner: '人事' },
          { title: '上岗', owner: '车间' },
          { title: '离岗', owner: '人事' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '资格记录', value: `${data?.total ?? 0} 条` },
              {
                label: '本页已过期',
                value: `${(data?.items ?? []).filter((r) => r.status === 'expired').length} 条`,
                tone: 'amber',
              },
            ]}
          />
        }
      >
      <ProtoSection
        title="员工资格清单"
        meta={`共 ${data?.total ?? 0} 条`}
        lead="资格名称、等级、颁发与到期日期。到期未续等于没有——排班时看的是资格是否在有效期内，不是有没有这条记录。"
      >
      <form className="employee-qualification-page__filters" onSubmit={onSubmit}>
        <label>
          关键字
          <input
            type="text"
            value={keyword}
            placeholder="姓名 / 工号 / 资格名称"
            onChange={(e) => setKeyword(e.target.value)}
          />
        </label>
        <label>
          部门
          <input type="text" value={department} onChange={(e) => setDepartment(e.target.value)} />
        </label>
        <label>
          状态
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as EmployeeQualificationRecord['status'] | '')}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </form>

      {error ? (
        <div className="notice" role="alert">
          <span>{error}</span>
        </div>
      ) : null}

      <div className="table-scroll">
      <table className="employee-qualification-page__table">
        <thead>
          <tr>
            <th>工号</th>
            <th>姓名</th>
            <th>部门</th>
            <th>岗位</th>
            <th>资格名称</th>
            <th>等级</th>
            <th>颁发日期（现有数据没有）</th>
            <th>到期日期（现有数据没有）</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          {data && data.items.length > 0 ? (
            data.items.map((row) => (
              <tr key={row.id} data-testid={`row-${row.id}`}>
                <td>{row.employeeId}</td>
                <td>{row.employeeName}</td>
                <td>{row.department}</td>
                <td>{row.position}</td>
                <td>{row.qualificationName}</td>
                <td>{row.qualificationLevel}</td>
                <td>{row.issuedAt || '—'}</td>
                <td>{row.expiresAt ?? '—'}</td>
                <td>{STATUS_LABELS[row.status] ?? (row.status || '来源缺失')}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={9}>{loading ? '加载中…' : '暂无数据'}</td>
            </tr>
          )}
        </tbody>
      </table>
      </div>

      <footer className="employee-qualification-page__pager">
        <button type="button" disabled={loading || page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {data?.total ?? 0} 条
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
          <strong>到期未续等于没有。</strong> 资格证书有有效期，过了到期日就不能再上对应岗位。排班看的是「资格是否在有效期内」，不是「有没有这条记录」。
        </p>
        <p>
          <strong>等级决定能干什么。</strong> 同一资格有等级差异，等级不够不能顶高级岗。这里如实显示等级，不做「大概能用」的推断。
        </p>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default EmployeeQualificationPage;
