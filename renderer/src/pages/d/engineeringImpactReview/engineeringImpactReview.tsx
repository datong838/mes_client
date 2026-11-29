import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface BomRevisionSummary {
  revisionId: string;
  revisionCode: string;
  productCode: string;
  productName: string;
  status: string;
  updatedAt: string;
}

export interface ImpactItem {
  impactId: string;
  category: 'BOM' | 'PROCESS' | 'COST' | 'QUALITY' | 'SUPPLY';
  targetCode: string;
  targetName: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  description: string;
  affectedCount: number;
}

export interface EngineeringImpactReview {
  revisionId: string;
  revisionCode: string;
  productCode: string;
  productName: string;
  generatedAt: string;
  summary: string;
  items: ImpactItem[];
}

export interface ApiError {
  code: string;
  message: string;
}

export interface ApiResult<T> {
  ok: boolean;
  data?: T;
  error?: ApiError;
}

export interface EngineeringImpactReviewApi {
  listBomRevisions(): Promise<ApiResult<BomRevisionSummary[]>>;
  getImpactReview(revisionId: string): Promise<ApiResult<EngineeringImpactReview>>;
}

export const ERROR_CODES = {
  INVALID_REVISION_ID: 'E_INVALID_REVISION_ID',
  NETWORK: 'E_NETWORK',
  SERVER: 'E_SERVER',
  EMPTY_RESULT: 'E_EMPTY_RESULT',
} as const;

const REVISION_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export function validateRevisionId(input: unknown): ApiError | null {
  if (typeof input !== 'string' || input.trim().length === 0) {
    return { code: ERROR_CODES.INVALID_REVISION_ID, message: '版本ID不能为空' };
  }
  if (!REVISION_ID_PATTERN.test(input)) {
    return { code: ERROR_CODES.INVALID_REVISION_ID, message: '版本ID格式非法' };
  }
  return null;
}

function createDefaultApi(): EngineeringImpactReviewApi {
  const base = '/api/engineering/bomRevision';
  const request = async <T,>(url: string): Promise<ApiResult<T>> => {
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) {
        return { ok: false, error: { code: ERROR_CODES.SERVER, message: `HTTP ${res.status}` } };
      }
      const body = (await res.json()) as ApiResult<T>;
      return body;
    } catch (err) {
      return {
        ok: false,
        error: { code: ERROR_CODES.NETWORK, message: err instanceof Error ? err.message : '网络错误' },
      };
    }
  };
  return {
    listBomRevisions: () => request<BomRevisionSummary[]>(`${base}/list`),
    getImpactReview: (revisionId: string) =>
      request<EngineeringImpactReview>(`${base}/${encodeURIComponent(revisionId)}/impactReview`),
  };
}

const SEVERITY_LABEL: Record<ImpactItem['severity'], string> = {
  HIGH: '高',
  MEDIUM: '中',
  LOW: '低',
};

const CATEGORY_LABEL: Record<ImpactItem['category'], string> = {
  BOM: 'BOM结构',
  PROCESS: '工艺',
  COST: '成本',
  QUALITY: '质量',
  SUPPLY: '供应',
};

export interface EngineeringImpactReviewPageProps {
  api?: EngineeringImpactReviewApi;
}

export function EngineeringImpactReviewPage(props: EngineeringImpactReviewPageProps): JSX.Element {
  const api = useMemo<EngineeringImpactReviewApi>(() => props.api ?? createDefaultApi(), [props.api]);
  const [revisions, setRevisions] = useState<BomRevisionSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [review, setReview] = useState<EngineeringImpactReview | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiError | null>(null);

  const loadRevisions = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await api.listBomRevisions();
    if (!result.ok || !result.data) {
      setError(result.error ?? { code: ERROR_CODES.EMPTY_RESULT, message: '未获取到版本列表' });
      setRevisions([]);
      setLoading(false);
      return;
    }
    setRevisions(result.data);
    if (result.data.length > 0) {
      setSelectedId((prev) => (prev && result.data!.some((r) => r.revisionId === prev) ? prev : result.data![0].revisionId));
    }
    setLoading(false);
  }, [api]);

  const loadReview = useCallback(
    async (revisionId: string) => {
      const invalid = validateRevisionId(revisionId);
      if (invalid) {
        setError(invalid);
        setReview(null);
        return;
      }
      setLoading(true);
      setError(null);
      const result = await api.getImpactReview(revisionId);
      if (!result.ok || !result.data) {
        setError(result.error ?? { code: ERROR_CODES.EMPTY_RESULT, message: '未获取到影响分析' });
        setReview(null);
        setLoading(false);
        return;
      }
      setReview(result.data);
      setLoading(false);
    },
    [api],
  );

  useEffect(() => {
    void loadRevisions();
  }, [loadRevisions]);

  useEffect(() => {
    if (selectedId) {
      void loadReview(selectedId);
    }
  }, [selectedId, loadReview]);

  const handleSelect = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedId(event.target.value);
  };

  const handleRefresh = () => {
    if (selectedId) {
      void loadReview(selectedId);
    } else {
      void loadRevisions();
    }
  };

  return (
    <div className="engineering-impact-review" data-testid="engineering-impact-review-page">
      <header className="eir-header">
        <h1>工程变更影响分析</h1>
        <div className="eir-toolbar">
          <label htmlFor="eir-revision-select">BOM版本：</label>
          <select
            id="eir-revision-select"
            data-testid="revision-select"
            value={selectedId}
            onChange={handleSelect}
            disabled={loading || revisions.length === 0}
          >
            {revisions.length === 0 ? <option value="">暂无版本</option> : null}
            {revisions.map((rev) => (
              <option key={rev.revisionId} value={rev.revisionId}>
                {rev.revisionCode} - {rev.productName}
              </option>
            ))}
          </select>
          <button type="button" data-testid="refresh-button" onClick={handleRefresh} disabled={loading}>
            刷新
          </button>
        </div>
      </header>

      {loading ? (
        <div className="eir-loading" data-testid="loading-indicator">
          加载中…
        </div>
      ) : null}

      {error ? (
        <div className="eir-error" data-testid="error-banner" role="alert">
          [{error.code}] {error.message}
        </div>
      ) : null}

      {review ? (
        <section className="eir-content" data-testid="review-content">
          <div className="eir-summary">
            <div>
              <strong>产品：</strong>
              {review.productCode} / {review.productName}
            </div>
            <div>
              <strong>版本：</strong>
              {review.revisionCode}
            </div>
            <div>
              <strong>生成时间：</strong>
              {review.generatedAt}
            </div>
            <p className="eir-summary-text">{review.summary}</p>
          </div>
          <table className="eir-table">
            <thead>
              <tr>
                <th>类别</th>
                <th>对象编码</th>
                <th>对象名称</th>
                <th>严重度</th>
                <th>影响数量</th>
                <th>说明</th>
              </tr>
            </thead>
            <tbody>
              {review.items.length === 0 ? (
                <tr>
                  <td colSpan={6} data-testid="empty-items">
                    无影响项
                  </td>
                </tr>
              ) : (
                review.items.map((item) => (
                  <tr key={item.impactId} data-testid={`impact-row-${item.impactId}`}>
                    <td>{CATEGORY_LABEL[item.category]}</td>
                    <td>{item.targetCode}</td>
                    <td>{item.targetName}</td>
                    <td className={`severity-${item.severity.toLowerCase()}`}>{SEVERITY_LABEL[item.severity]}</td>
                    <td>{item.affectedCount}</td>
                    <td>{item.description}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>
      ) : null}
    </div>
  );
}

export default EngineeringImpactReviewPage;
