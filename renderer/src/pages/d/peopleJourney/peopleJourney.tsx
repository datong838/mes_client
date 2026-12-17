import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * T-D-peopleJourney
 * API: D.page.peopleJourney (module TNET, domain page)
 *
 * 人员与薪资跟进页面。
 * 数据通过类型化 HTTP 客户端接真 API（T-D2-api-client 约定），不 mock。
 */

export interface PeopleJourneyRecord {
  id: string;
  employeeName: string;
  department: string;
  role: string;
  salaryBand: string;
  currentSalary: number;
  nextReviewDate: string;
  status: 'on_track' | 'at_risk' | 'overdue';
  note?: string;
}

export interface PeopleJourneyResponse {
  items: PeopleJourneyRecord[];
  total: number;
}

export interface PeopleJourneyQuery {
  department?: string;
  status?: PeopleJourneyRecord['status'];
  page?: number;
  pageSize?: number;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现）。 */
export interface HttpClient {
  get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T>;
}

export const PEOPLE_JOURNEY_API_PATH = '/api/tnet/page/peopleJourney';

export type ErrorCode =
  | 'INVALID_QUERY'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export class PeopleJourneyError extends Error {
  public readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'PeopleJourneyError';
    this.code = code;
  }
}

const VALID_STATUS: ReadonlyArray<PeopleJourneyRecord['status']> = [
  'on_track',
  'at_risk',
  'overdue',
];

/** 入参校验：handler 层职责。 */
export function validateQuery(query: PeopleJourneyQuery): PeopleJourneyQuery {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    throw new PeopleJourneyError('INVALID_QUERY', 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new PeopleJourneyError('INVALID_QUERY', 'pageSize 必须为 1..200 的整数');
  }
  if (query.status !== undefined && !VALID_STATUS.includes(query.status)) {
    throw new PeopleJourneyError('INVALID_QUERY', `非法 status: ${String(query.status)}`);
  }
  if (query.department !== undefined && query.department.trim() === '') {
    throw new PeopleJourneyError('INVALID_QUERY', 'department 不能为空字符串');
  }
  return {
    department: query.department?.trim(),
    status: query.status,
    page,
    pageSize,
  };
}

/** service 层：编排校验 + 调用 repo（HTTP 客户端）。 */
export async function fetchPeopleJourney(
  client: HttpClient,
  query: PeopleJourneyQuery,
): Promise<PeopleJourneyResponse> {
  const safe = validateQuery(query);
  const params: Record<string, string | number | undefined> = {
    page: safe.page,
    pageSize: safe.pageSize,
  };
  if (safe.department !== undefined) params.department = safe.department;
  if (safe.status !== undefined) params.status = safe.status;

  let raw: unknown;
  try {
    raw = await client.get<unknown>(PEOPLE_JOURNEY_API_PATH, params);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new PeopleJourneyError('NETWORK_ERROR', `请求人员跟进数据失败: ${message}`);
  }

  if (typeof raw === 'object' && raw !== null) {
    const rec = raw as Record<string, unknown>;
    if (Array.isArray(rec.items)) {
      rec.items = (rec.items as unknown[]).map((it) => {
        if (it === null || typeof it !== 'object') return it;
        const r = it as Record<string, unknown>;
        if (typeof r.status === 'string') return r;
        return { ...r, status: deriveStatus(r) };
      });
    }
  }
  if (!isPeopleJourneyResponse(raw)) {
    throw new PeopleJourneyError('SERVER_ERROR', '服务端返回数据结构非法');
  }
  return raw;
}

function isPeopleJourneyResponse(value: unknown): value is PeopleJourneyResponse {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  if (!Array.isArray(v.items)) return false;
  if (typeof v.total !== 'number') return false;
  return v.items.every(isPeopleJourneyRecord);
}

function isPeopleJourneyRecord(value: unknown): value is PeopleJourneyRecord {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'string' &&
    typeof v.employeeName === 'string' &&
    typeof v.department === 'string' &&
    typeof v.role === 'string' &&
    typeof v.salaryBand === 'string' &&
    typeof v.currentSalary === 'number' &&
    typeof v.nextReviewDate === 'string'
  );
}

/** 真实接口没有 status；按合同到期与在职状态派生跟进状态 */
export function deriveStatus(v: Record<string, unknown>): PeopleJourneyRecord['status'] {
  if (typeof v.status === 'string' && VALID_STATUS.includes(v.status as PeopleJourneyRecord['status'])) {
    return v.status as PeopleJourneyRecord['status'];
  }
  if (v.inJob === false) return 'overdue';
  if (v.contractExpiring === true) return 'at_risk';
  const end = typeof v.contractEndDate === 'string' ? v.contractEndDate.slice(0, 10) : '';
  if (end !== '') {
    const today = new Date().toISOString().slice(0, 10);
    if (end < today) return 'overdue';
  }
  return 'on_track';
}

const STATUS_LABEL: Record<PeopleJourneyRecord['status'], string> = {
  on_track: '正常跟进',
  at_risk: '存在风险',
  overdue: '已逾期',
};

const STATUS_COLOR: Record<PeopleJourneyRecord['status'], string> = {
  on_track: '#1a7f37',
  at_risk: '#b26a00',
  overdue: '#c62828',
};

export interface PeopleJourneyPageProps {
  client: HttpClient;
  initialQuery?: PeopleJourneyQuery;
}

export function PeopleJourneyPage(props: PeopleJourneyPageProps): JSX.Element {
  const { client, initialQuery } = props;
  const [query, setQuery] = useState<PeopleJourneyQuery>(initialQuery ?? { page: 1, pageSize: 20 });
  const [data, setData] = useState<PeopleJourneyResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<PeopleJourneyError | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchPeopleJourney(client, query);
      setData(res);
    } catch (err) {
      if (err instanceof PeopleJourneyError) {
        setError(err);
      } else {
        setError(new PeopleJourneyError('SERVER_ERROR', String(err)));
      }
    } finally {
      setLoading(false);
    }
  }, [client, query]);

  useEffect(() => {
    void load();
  }, [load]);

  const rows = useMemo(() => data?.items ?? [], [data]);

  return (
    <div data-testid="people-journey-page">
      <ProtoPage
        eyebrow="HR-02 / 人员与薪资跟进"
        title="人员与薪资跟进"
        hint={
          <>
            按人看薪资档位、当前薪资与下次评估。薪资是敏感数据，这页只做跟进——
            真正的发放与草算在工资计算与结算页，改了这里不改变已发布的工资单。
          </>
        }
        tabs={[
          { label: '薪资跟进（本步骤）', path: '/page/people-journey', current: true },
          { label: '岗位资格', path: '/page/employee-qualification' },
          { label: '薪资计算', path: '/finance/payroll-calculation' },
          { label: '工资结算', path: '/finance/payroll-settlement' },
        ]}
        stepLabel={{ title: '人事链', note: '任职 → 资格 → 薪资档位 → 草算 → 发薪' }}
        steps={[
          { title: '任职', owner: '人事', state: 'done' },
          { title: '资格', owner: '人事 / 车间', state: 'done' },
          { title: '薪资跟进', owner: '人事', state: 'current' },
          { title: '草算', owner: '人事 / 财务' },
          { title: '发薪', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '人员', value: `${data?.total ?? 0} 人` },
              {
                label: '有风险',
                value: `${rows.filter((r) => r.status === 'at_risk' || r.status === 'overdue').length} 人`,
                tone: 'amber',
              },
            ]}
          />
        }
      >
      <ProtoSection
        title="薪资跟进清单"
        meta={`共 ${data?.total ?? 0} 人`}
        lead="薪资档位与当前薪资分列：档位是制度，当前是实际。有风险/逾期说明跟进没到位，与工资是否已发是两回事。"
      >
      <div className="toolbar">
        <label htmlFor="pj-dept">部门</label>
        <input
          id="pj-dept"
          type="text"
          value={query.department ?? ''}
          onChange={(e) =>
            setQuery((q) => ({ ...q, department: e.target.value, page: 1 }))
          }
          placeholder="全部部门"
        />
        <label htmlFor="pj-st">状态</label>
        <select
          id="pj-st"
          value={query.status ?? ''}
          onChange={(e) =>
            setQuery((q) => ({
              ...q,
              status: e.target.value === '' ? undefined : (e.target.value as PeopleJourneyRecord['status']),
              page: 1,
            }))
          }
        >
          <option value="">全部</option>
          <option value="on_track">正常跟进</option>
          <option value="at_risk">存在风险</option>
          <option value="overdue">已逾期</option>
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </div>

      {error !== null && (
        <div className="notice" role="alert" data-testid="people-journey-error">
          <span>
            [{error.code}] {error.message}
          </span>
        </div>
      )}

      <div className="table-scroll">
      <table className="people-journey-table">
        <thead>
          <tr>
            <th>姓名</th>
            <th>部门</th>
            <th>岗位</th>
            <th>薪资档位</th>
            <th>当前薪资</th>
            <th>下次评估</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && !loading ? (
            <tr>
              <td colSpan={7} data-testid="people-journey-empty">
                暂无数据
              </td>
            </tr>
          ) : (
            rows.map((r) => (
              <tr key={r.id} data-testid={`people-journey-row-${r.id}`}>
                <td>{r.employeeName}</td>
                <td>{r.department}</td>
                <td>{r.role}</td>
                <td>{r.salaryBand}</td>
                <td>{r.currentSalary.toLocaleString()}</td>
                <td>{r.nextReviewDate}</td>
                <td style={{ color: STATUS_COLOR[r.status] }}>{STATUS_LABEL[r.status]}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>

      <footer className="people-journey-footer">
        共 {data?.total ?? 0} 条
      </footer>
      </ProtoSection>

      <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
        <p>
          <strong>档位是制度，当前是实际。</strong> 薪资档位是岗位对应的标准区间，当前薪资是这个人的实际数。两者不一致是常态，不用它判断对错。
        </p>
        <p>
          <strong>跟进状态与发薪是两回事。</strong> 「存在风险」说的是薪资评估跟进没到位，不代表工资没发。工资发没发，看工资结算页。
        </p>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default PeopleJourneyPage;
