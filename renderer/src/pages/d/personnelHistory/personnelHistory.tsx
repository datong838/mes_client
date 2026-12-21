import React from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

export interface PersonnelHistoryRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  positionCode: string;
  positionName: string;
  departmentName: string;
  qualificationCode: string;
  /**
   * 2026-12-04 实测：后端 page/personnelHistory 返回的是**岗位调动历史**
   * {fromDepartment, toDepartment, transDate, note}，
   * 并没有 qualificationName / qualificationLevel / startDate / endDate / status。
   * 下面资格类字段改为可选（若后端以后补上仍可显示），调动字段新增。
   */
  qualificationName?: string;
  qualificationLevel?: string;
  startDate?: string;
  endDate?: string | null;
  status?: 'ACTIVE' | 'EXPIRED' | 'PENDING' | 'REVOKED';
  remark?: string;
  /** 真实调动字段 */
  fromDepartment?: string;
  toDepartment?: string;
  transDate?: string;
  note?: string;
}

export interface PersonnelHistoryQuery {
  keyword?: string;
  status?: PersonnelHistoryRecord['status'] | '';
  page?: number;
  pageSize?: number;
}

export interface PersonnelHistoryPage {
  items: PersonnelHistoryRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class PersonnelHistoryApiError extends Error {
  public readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'PersonnelHistoryApiError';
    this.code = code;
  }
}

export interface TypedHttpClient {
  get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T>;
}

export const PERSONNEL_HISTORY_ENDPOINT = '/api/tnet/page/personnelHistory';

const STATUS_VALUES: ReadonlyArray<PersonnelHistoryRecord['status']> = [
  'ACTIVE',
  'EXPIRED',
  'PENDING',
  'REVOKED',
];

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 200;

export function validateQuery(input: PersonnelHistoryQuery): PersonnelHistoryQuery {
  if (input == null || typeof input !== 'object') {
    throw new PersonnelHistoryApiError('INVALID_QUERY', '查询参数必须是对象');
  }

  const result: PersonnelHistoryQuery = {};

  if (input.keyword !== undefined && input.keyword !== null) {
    if (typeof input.keyword !== 'string') {
      throw new PersonnelHistoryApiError('INVALID_KEYWORD', 'keyword 必须是字符串');
    }
    const trimmed = input.keyword.trim();
    if (trimmed.length > 100) {
      throw new PersonnelHistoryApiError('INVALID_KEYWORD', 'keyword 长度不能超过 100');
    }
    if (trimmed.length > 0) {
      result.keyword = trimmed;
    }
  }

  if (input.status !== undefined && input.status !== null && input.status !== '') {
    if (typeof input.status !== 'string' || !STATUS_VALUES.includes(input.status)) {
      throw new PersonnelHistoryApiError('INVALID_STATUS', 'status 取值非法');
    }
    result.status = input.status;
  }

  if (input.page !== undefined && input.page !== null) {
    if (typeof input.page !== 'number' || !Number.isInteger(input.page) || input.page < 1) {
      throw new PersonnelHistoryApiError('INVALID_PAGE', 'page 必须是大于 0 的整数');
    }
    result.page = input.page;
  } else {
    result.page = DEFAULT_PAGE;
  }

  if (input.pageSize !== undefined && input.pageSize !== null) {
    if (
      typeof input.pageSize !== 'number' ||
      !Number.isInteger(input.pageSize) ||
      input.pageSize < 1 ||
      input.pageSize > MAX_PAGE_SIZE
    ) {
      throw new PersonnelHistoryApiError(
        'INVALID_PAGE_SIZE',
        `pageSize 必须是 1 到 ${MAX_PAGE_SIZE} 之间的整数`,
      );
    }
    result.pageSize = input.pageSize;
  } else {
    result.pageSize = DEFAULT_PAGE_SIZE;
  }

  return result;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asString(value: unknown, field: string): string {
  if (typeof value !== 'string') {
    throw new PersonnelHistoryApiError('INVALID_RESPONSE', `字段 ${field} 必须是字符串`);
  }
  return value;
}

function asOptionalString(value: unknown, field: string): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  return asString(value, field);
}

function asNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new PersonnelHistoryApiError('INVALID_RESPONSE', `字段 ${field} 必须是数字`);
  }
  return value;
}

function normalizeStatus(value: unknown): PersonnelHistoryRecord['status'] {
  if (typeof value !== 'string' || !STATUS_VALUES.includes(value as PersonnelHistoryRecord['status'])) {
    throw new PersonnelHistoryApiError('INVALID_RESPONSE', '字段 status 取值非法');
  }
  return value as PersonnelHistoryRecord['status'];
}

function normalizeRecord(raw: unknown): PersonnelHistoryRecord {
  if (!isRecord(raw)) {
    throw new PersonnelHistoryApiError('INVALID_RESPONSE', '记录必须是对象');
  }
  // 2026-12-04：真实接口是岗位调动历史，资格类字段不存在 → 只有三要素必填，其余宽松。
  const record: PersonnelHistoryRecord = {
    id: asString(raw.id, 'id'),
    employeeId: asString(raw.employeeId, 'employeeId'),
    employeeName: asString(raw.employeeName, 'employeeName'),
    positionCode: asOptionalString(raw.positionCode, 'positionCode') ?? '',
    positionName: asOptionalString(raw.positionName, 'positionName') ?? '',
    departmentName: asOptionalString(raw.departmentName, 'departmentName') ?? '',
    qualificationCode: asOptionalString(raw.qualificationCode, 'qualificationCode') ?? '',
  };
  const qualName = asOptionalString(raw.qualificationName, 'qualificationName');
  if (qualName !== undefined) record.qualificationName = qualName;
  const qualLevel = asOptionalString(raw.qualificationLevel, 'qualificationLevel');
  if (qualLevel !== undefined) record.qualificationLevel = qualLevel;
  const startDate = asOptionalString(raw.startDate, 'startDate');
  if (startDate !== undefined) record.startDate = startDate;
  if (raw.endDate === undefined || raw.endDate === null) {
    record.endDate = null;
  } else {
    record.endDate = asOptionalString(raw.endDate, 'endDate') ?? null;
  }
  if (raw.status !== undefined && raw.status !== null) {
    record.status = normalizeStatus(raw.status);
  }
  const remark = asOptionalString(raw.remark, 'remark');
  if (remark !== undefined) record.remark = remark;
  // 真实调动字段
  const fromDepartment = asOptionalString(raw.fromDepartment, 'fromDepartment');
  if (fromDepartment !== undefined) record.fromDepartment = fromDepartment;
  const toDepartment = asOptionalString(raw.toDepartment, 'toDepartment');
  if (toDepartment !== undefined) record.toDepartment = toDepartment;
  const transDate = asOptionalString(raw.transDate, 'transDate');
  if (transDate !== undefined) record.transDate = transDate;
  const note = asOptionalString(raw.note, 'note');
  if (note !== undefined) record.note = note;
  return record;
}

export function normalizePage(raw: unknown): PersonnelHistoryPage {
  if (!isRecord(raw)) {
    throw new PersonnelHistoryApiError('INVALID_RESPONSE', '响应必须是对象');
  }
  const itemsRaw = raw.items;
  if (!Array.isArray(itemsRaw)) {
    throw new PersonnelHistoryApiError('INVALID_RESPONSE', '字段 items 必须是数组');
  }
  const items = itemsRaw.map((item) => normalizeRecord(item));
  return {
    items,
    total: asNumber(raw.total, 'total'),
    page: asNumber(raw.page, 'page'),
    pageSize: asNumber(raw.pageSize, 'pageSize'),
  };
}

export async function fetchPersonnelHistory(
  client: TypedHttpClient,
  query: PersonnelHistoryQuery,
): Promise<PersonnelHistoryPage> {
  if (client == null || typeof client.get !== 'function') {
    throw new PersonnelHistoryApiError('INVALID_CLIENT', 'HTTP 客户端不可用');
  }
  const validated = validateQuery(query);
  const params: Record<string, string | number | undefined> = {
    page: validated.page,
    pageSize: validated.pageSize,
  };
  if (validated.keyword !== undefined) {
    params.keyword = validated.keyword;
  }
  if (validated.status !== undefined) {
    params.status = validated.status;
  }
  let raw: unknown;
  try {
    raw = await client.get<unknown>(PERSONNEL_HISTORY_ENDPOINT, params);
  } catch (err) {
    if (err instanceof PersonnelHistoryApiError) {
      throw err;
    }
    const message = err instanceof Error ? err.message : '请求失败';
    throw new PersonnelHistoryApiError('NETWORK_ERROR', message);
  }
  return normalizePage(raw);
}

export interface PersonnelHistoryPageProps {
  client: TypedHttpClient;
  /** F109 人事族合并：在 PeopleFollowWorkspace 内嵌时撤旧跨页页签与自写人事链 */
  embedded?: boolean;
}

const STATUS_LABEL: Record<NonNullable<PersonnelHistoryRecord['status']>, string> = {
  ACTIVE: '在任',
  EXPIRED: '已过期',
  PENDING: '待生效',
  REVOKED: '已撤销',
};

const STATUS_OPTIONS: ReadonlyArray<{ value: PersonnelHistoryQuery['status']; label: string }> = [
  { value: '', label: '全部状态' },
  { value: 'ACTIVE', label: '在任' },
  { value: 'EXPIRED', label: '已过期' },
  { value: 'PENDING', label: '待生效' },
  { value: 'REVOKED', label: '已撤销' },
];

export function PersonnelHistoryPageView(props: PersonnelHistoryPageProps): JSX.Element {
  const { client } = props;
  const [keyword, setKeyword] = React.useState<string>('');
  const [status, setStatus] = React.useState<PersonnelHistoryQuery['status']>('');
  const [page, setPage] = React.useState<number>(DEFAULT_PAGE);
  const [pageSize] = React.useState<number>(DEFAULT_PAGE_SIZE);
  const [data, setData] = React.useState<PersonnelHistoryPage | null>(null);
  const [loading, setLoading] = React.useState<boolean>(false);
  const [error, setError] = React.useState<ApiErrorShape | null>(null);

  const load = React.useCallback(
    async (nextPage: number): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const query: PersonnelHistoryQuery = {
          keyword: keyword.trim(),
          status,
          page: nextPage,
          pageSize,
        };
        const result = await fetchPersonnelHistory(client, query);
        setData(result);
        setPage(result.page);
      } catch (err) {
        if (err instanceof PersonnelHistoryApiError) {
          setError({ code: err.code, message: err.message });
        } else {
          const message = err instanceof Error ? err.message : '加载失败';
          setError({ code: 'UNKNOWN_ERROR', message });
        }
      } finally {
        setLoading(false);
      }
    },
    [client, keyword, status, pageSize],
  );

  React.useEffect(() => {
    void load(DEFAULT_PAGE);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const total = data ? data.total : 0;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div data-testid="personnel-history-page">
      <ProtoPage
        eyebrow="岗位调动历史"
        title="任职与岗位资格"
        hint={
          <>
            现有记录的是岗位调动历史：谁在什么时间从哪个部门调到哪个部门。
            这页没有「资格证书 + 有效期」这套表，要看资格准入去「岗位资格」页。
          </>
        }
        tabs={props.embedded ? undefined : [
          { label: '任职历史（本步骤）', path: '/page/personnel-history', current: true },
          { label: '任职资格', path: '/page/people-qualifications' },
          { label: '岗位资格', path: '/page/employee-qualification' },
          { label: '薪资跟进', path: '/page/people-journey' },
        ]}
        stepLabel={props.embedded ? undefined : { title: '人事链', note: '任职 → 资格 → 有效期 → 复审 → 离岗' }}
        steps={props.embedded ? undefined : [
          { title: '任职登记', owner: '人事', state: 'done' },
          { title: '资格取证', owner: '人事', state: 'done' },
          { title: '有效期管理', owner: '人事', state: 'current' },
          { title: '到期复审', owner: '人事 / 车间' },
          { title: '离岗归档', owner: '人事' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '调动记录', value: `${total} 条` },
              { label: '口径', value: '岗位调动历史', tone: 'blue' },
            ]}
          />
        }
      >
      <ProtoSection
        title="任职调动历史"
        meta={`共 ${total} 条`}
        lead="现有记录的是**岗位调动**：谁在什么时间从哪个部门调到哪个部门。这里没有「资格证书 + 有效期」这套表，所以不出那几列——不摆假列。"
      >
      <div className="toolbar">
        <label htmlFor="ph-kw">搜索</label>
        <input
          id="ph-kw"
          type="text"
          placeholder="员工姓名 / 工号 / 岗位"
          value={keyword}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setKeyword(e.target.value)}
          data-testid="filter-keyword"
        />
        <label htmlFor="ph-st">状态</label>
        <select
          id="ph-st"
          value={status === undefined ? '' : status}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
            setStatus(e.target.value as PersonnelHistoryQuery['status'])
          }
          data-testid="filter-status"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.label} value={opt.value === undefined ? '' : opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => {
            void load(DEFAULT_PAGE);
          }}
          disabled={loading}
          data-testid="btn-search"
        >
          查询
        </button>
      </div>

      {error ? (
        <div className="notice" role="alert" data-testid="error-banner">
          <span>
            [{error.code}] {error.message}
          </span>
        </div>
      ) : null}

      {loading ? (
        <div data-testid="loading">加载中…</div>
      ) : null}

      <div className="table-scroll">
      <table className="personnel-history-table" data-testid="history-table">
        <thead>
          <tr>
            <th>员工</th>
            <th>工号</th>
            <th>部门</th>
            <th>岗位（现有数据没有岗位表）</th>
            <th>原部门</th>
            <th>新部门</th>
            <th>调动日期</th>
            <th>资格代码（现有数据没有）</th>
            <th>备注</th>
          </tr>
        </thead>
        <tbody>
          {data && data.items.length > 0 ? (
            data.items.map((item) => (
              <tr key={item.id} data-testid={`row-${item.id}`}>
                <td>{item.employeeName}</td>
                <td>{item.employeeId}</td>
                <td>{item.departmentName || '—'}</td>
                <td>
                  {item.positionName || '—'}
                  {item.positionCode ? `（${item.positionCode}）` : ''}
                </td>
                <td>{item.fromDepartment || '—'}</td>
                <td>{item.toDepartment || '—'}</td>
                <td>{item.transDate || '—'}</td>
                <td>{item.qualificationCode || '—'}</td>
                <td>{item.note || (item.remark === undefined ? '—' : item.remark)}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={9} data-testid="empty-row">
                {loading ? '加载中…' : '暂无数据'}
              </td>
            </tr>
          )}
        </tbody>
      </table>
      </div>

      <footer className="personnel-history-pager">
        <span data-testid="total-count">共 {total} 条</span>
        <button
          type="button"
          disabled={loading || page <= 1}
          onClick={() => {
            void load(page - 1);
          }}
          data-testid="btn-prev"
        >
          上一页
        </button>
        <span data-testid="page-indicator">
          第 {page} / {totalPages} 页
        </span>
        <button
          type="button"
          disabled={loading || page >= totalPages}
          onClick={() => {
            void load(page + 1);
          }}
          data-testid="btn-next"
        >
          下一页
        </button>
      </footer>
      </ProtoSection>

      <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
        <p>
          <strong>这页是调动历史，不是资格证台账。</strong> 现有数据只有「从哪个部门调到哪个部门、哪天调的」，没有证书编号与有效期。要做资格准入，得看「岗位资格」页，或先补资格证表。
        </p>
        <p>
          <strong>历史不能覆盖。</strong> 每次调动新增一条记录，不覆盖旧记录。要查「他当年在哪个岗」，靠的就是这些留痕。
        </p>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default PersonnelHistoryPageView;
