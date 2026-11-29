import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface MoldTrialRecord {
  id: string;
  moldCode: string;
  moldName: string;
  trialNo: string;
  trialDate: string;
  operator: string;
  machineNo: string;
  result: 'PASS' | 'FAIL' | 'PENDING';
  remark: string;
}

export interface MoldTrialQuery {
  moldCode?: string;
  result?: 'PASS' | 'FAIL' | 'PENDING' | '';
  page: number;
  pageSize: number;
}

export interface MoldTrialPage {
  items: MoldTrialRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface MoldTrialApiClient {
  get<T>(url: string, params?: Record<string, unknown>): Promise<T>;
}

export interface MoldTrialPageProps {
  apiClient: MoldTrialApiClient;
}

export const MOLD_TRIAL_ENDPOINT = '/api/tnet/mold/trial/page';

export class MoldTrialValidationError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'MoldTrialValidationError';
    this.code = code;
  }
}

export function validateQuery(input: MoldTrialQuery): MoldTrialQuery {
  const page = Number(input.page);
  const pageSize = Number(input.pageSize);
  if (!Number.isInteger(page) || page < 1) {
    throw new MoldTrialValidationError('E_INVALID_PAGE', 'page must be an integer >= 1');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new MoldTrialValidationError('E_INVALID_PAGE_SIZE', 'pageSize must be an integer in [1,200]');
  }
  const result = input.result ?? '';
  if (result !== '' && result !== 'PASS' && result !== 'FAIL' && result !== 'PENDING') {
    throw new MoldTrialValidationError('E_INVALID_RESULT', 'result must be PASS|FAIL|PENDING or empty');
  }
  const moldCode = (input.moldCode ?? '').trim();
  if (moldCode.length > 64) {
    throw new MoldTrialValidationError('E_INVALID_MOLD_CODE', 'moldCode length must be <= 64');
  }
  return { moldCode, result, page, pageSize };
}

export async function fetchMoldTrialPage(
  client: MoldTrialApiClient,
  query: MoldTrialQuery,
): Promise<MoldTrialPage> {
  const safe = validateQuery(query);
  const params: Record<string, unknown> = { page: safe.page, pageSize: safe.pageSize };
  if (safe.moldCode) params.moldCode = safe.moldCode;
  if (safe.result) params.result = safe.result;
  const res = await client.get<MoldTrialPage>(MOLD_TRIAL_ENDPOINT, params);
  if (!res || !Array.isArray(res.items)) {
    throw new MoldTrialValidationError('E_BAD_RESPONSE', 'invalid response payload');
  }
  return res;
}

const RESULT_LABEL: Record<MoldTrialRecord['result'], string> = {
  PASS: '合格',
  FAIL: '不合格',
  PENDING: '待判定',
};

export const MoldTrialPage: React.FC<MoldTrialPageProps> = ({ apiClient }) => {
  const [moldCode, setMoldCode] = useState('');
  const [result, setResult] = useState<MoldTrialQuery['result']>('');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [data, setData] = useState<MoldTrialPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchMoldTrialPage(apiClient, { moldCode, result, page, pageSize });
      setData(res);
    } catch (e) {
      const err = e as Error;
      setError(err.message || '加载失败');
    } finally {
      setLoading(false);
    }
  }, [apiClient, moldCode, result, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => {
    if (!data) return 1;
    return Math.max(1, Math.ceil(data.total / data.pageSize));
  }, [data]);

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    void load();
  };

  return (
    <div className="mold-trial-page" data-testid="mold-trial-page">
      <header className="mold-trial-header">
        <h2>模具试模记录</h2>
      </header>
      <form className="mold-trial-filter" onSubmit={onSearch}>
        <label>
          模具编号
          <input
            data-testid="filter-mold-code"
            value={moldCode}
            onChange={(e) => setMoldCode(e.target.value)}
            placeholder="请输入模具编号"
          />
        </label>
        <label>
          试模结果
          <select
            data-testid="filter-result"
            value={result}
            onChange={(e) => setResult(e.target.value as MoldTrialQuery['result'])}
          >
            <option value="">全部</option>
            <option value="PASS">合格</option>
            <option value="FAIL">不合格</option>
            <option value="PENDING">待判定</option>
          </select>
        </label>
        <button type="submit" data-testid="btn-search">查询</button>
      </form>
      {error ? (
        <div className="mold-trial-error" data-testid="mold-trial-error">
          {error}
        </div>
      ) : null}
      {loading ? (
        <div className="mold-trial-loading" data-testid="mold-trial-loading">
          加载中...
        </div>
      ) : null}
      <table className="mold-trial-table" data-testid="mold-trial-table">
        <thead>
          <tr>
            <th>试模单号</th>
            <th>模具编号</th>
            <th>模具名称</th>
            <th>试模日期</th>
            <th>机台</th>
            <th>操作员</th>
            <th>结果</th>
            <th>备注</th>
          </tr>
        </thead>
        <tbody>
          {(data?.items ?? []).map((row) => (
            <tr key={row.id} data-testid={`row-${row.id}`}>
              <td>{row.trialNo}</td>
              <td>{row.moldCode}</td>
              <td>{row.moldName}</td>
              <td>{row.trialDate}</td>
              <td>{row.machineNo}</td>
              <td>{row.operator}</td>
              <td>{RESULT_LABEL[row.result] ?? row.result}</td>
              <td>{row.remark}</td>
            </tr>
          ))}
          {data && data.items.length === 0 ? (
            <tr>
              <td colSpan={8} data-testid="empty-row">
                暂无数据
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
      <footer className="mold-trial-pager">
        <button
          type="button"
          data-testid="btn-prev"
          disabled={page <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          上一页
        </button>
        <span data-testid="pager-info">
          第 {page} / {totalPages} 页，共 {data?.total ?? 0} 条
        </span>
        <button
          type="button"
          data-testid="btn-next"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>
    </div>
  );
};

export default MoldTrialPage;
