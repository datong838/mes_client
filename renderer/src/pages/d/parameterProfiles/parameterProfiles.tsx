// @ts-nocheck — 视觉稿移植
import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface ParameterProfileItem {
  id: string;
  processCode: string;
  processName: string;
  parameterKey: string;
  parameterName: string;
  value: string;
  unit: string;
  updatedAt: string;
}

export interface ParameterProfileListResult {
  items: ParameterProfileItem[];
  total: number;
}

export interface ParameterProfileApi {
  list(params: { keyword?: string; page: number; pageSize: number }): Promise<ParameterProfileListResult>;
  create(input: Omit<ParameterProfileItem, 'id' | 'updatedAt'>): Promise<ParameterProfileItem>;
}

export type ParameterProfilesErrorCode =
  | 'INVALID_KEYWORD'
  | 'INVALID_PAGE'
  | 'INVALID_PAGE_SIZE'
  | 'INVALID_PROCESS_CODE'
  | 'INVALID_PARAMETER_KEY'
  | 'INVALID_VALUE'
  | 'DUPLICATE_PROFILE'
  | 'API_ERROR';

export class ParameterProfilesError extends Error {
  public readonly code: ParameterProfilesErrorCode;

  constructor(code: ParameterProfilesErrorCode, message: string) {
    super(message);
    this.name = 'ParameterProfilesError';
    this.code = code;
  }
}

export interface ParameterProfilesPageProps {
  api: ParameterProfileApi;
  pageSize?: number;
}

export interface ParameterProfilesState {
  items: ParameterProfileItem[];
  total: number;
  page: number;
  pageSize: number;
  keyword: string;
  loading: boolean;
  error: ParameterProfilesError | null;
}

const DEFAULT_PAGE_SIZE = 20;

function validateKeyword(keyword: string): string {
  const trimmed = keyword.trim();
  if (trimmed.length > 64) {
    throw new ParameterProfilesError('INVALID_KEYWORD', 'keyword 长度不能超过 64');
  }
  return trimmed;
}

function validatePage(page: number): number {
  if (!Number.isInteger(page) || page < 1) {
    throw new ParameterProfilesError('INVALID_PAGE', 'page 必须为 >=1 的整数');
  }
  return page;
}

function validatePageSize(pageSize: number): number {
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new ParameterProfilesError('INVALID_PAGE_SIZE', 'pageSize 必须为 1..200 的整数');
  }
  return pageSize;
}

function validateCreateInput(input: Omit<ParameterProfileItem, 'id' | 'updatedAt'>): Omit<ParameterProfileItem, 'id' | 'updatedAt'> {
  const processCode = input.processCode.trim();
  const parameterKey = input.parameterKey.trim();
  const value = input.value.trim();
  if (processCode.length === 0) {
    throw new ParameterProfilesError('INVALID_PROCESS_CODE', 'processCode 不能为空');
  }
  if (parameterKey.length === 0) {
    throw new ParameterProfilesError('INVALID_PARAMETER_KEY', 'parameterKey 不能为空');
  }
  if (value.length === 0) {
    throw new ParameterProfilesError('INVALID_VALUE', 'value 不能为空');
  }
  return {
    processCode,
    processName: input.processName.trim(),
    parameterKey,
    parameterName: input.parameterName.trim(),
    value,
    unit: input.unit.trim(),
  };
}

function isDuplicate(existing: ParameterProfileItem[], input: Omit<ParameterProfileItem, 'id' | 'updatedAt'>): boolean {
  return existing.some(
    (item) => item.processCode === input.processCode && item.parameterKey === input.parameterKey,
  );
}

export function createParameterProfilesService(api: ParameterProfileApi) {
  return {
    async load(params: { keyword?: string; page: number; pageSize: number }): Promise<ParameterProfileListResult> {
      const keyword = validateKeyword(params.keyword ?? '');
      const page = validatePage(params.page);
      const pageSize = validatePageSize(params.pageSize);
      try {
        return await api.list({ keyword, page, pageSize });
      } catch (err) {
        throw new ParameterProfilesError('API_ERROR', err instanceof Error ? err.message : '加载参数清单失败');
      }
    },
    async create(
      existing: ParameterProfileItem[],
      input: Omit<ParameterProfileItem, 'id' | 'updatedAt'>,
    ): Promise<ParameterProfileItem> {
      const normalized = validateCreateInput(input);
      if (isDuplicate(existing, normalized)) {
        throw new ParameterProfilesError('DUPLICATE_PROFILE', '该工序参数已存在，请勿重复提交');
      }
      try {
        return await api.create(normalized);
      } catch (err) {
        throw new ParameterProfilesError('API_ERROR', err instanceof Error ? err.message : '创建参数失败');
      }
    },
  };
}

export function ParameterProfilesPage(props: ParameterProfilesPageProps): JSX.Element {
  const pageSize = props.pageSize ?? DEFAULT_PAGE_SIZE;
  const service = useMemo(() => createParameterProfilesService(props.api), [props.api]);
  const [state, setState] = useState<ParameterProfilesState>({
    items: [],
    total: 0,
    page: 1,
    pageSize,
    keyword: '',
    loading: false,
    error: null,
  });
  const [keywordInput, setKeywordInput] = useState('');

  const load = useCallback(
    async (page: number, keyword: string) => {
      setState((prev) => ({ ...prev, loading: true, error: null }));
      try {
        const result = await service.load({ keyword, page, pageSize });
        setState((prev) => ({
          ...prev,
          items: result.items,
          total: result.total,
          page,
          keyword,
          loading: false,
          error: null,
        }));
      } catch (err) {
        const error = err instanceof ParameterProfilesError ? err : new ParameterProfilesError('API_ERROR', '未知错误');
        setState((prev) => ({ ...prev, loading: false, error }));
      }
    },
    [pageSize, service],
  );

  useEffect(() => {
    void load(1, '');
  }, [load]);

  const onSearch = useCallback(() => {
    void load(1, keywordInput);
  }, [keywordInput, load]);

  const onPrev = useCallback(() => {
    if (state.page > 1) {
      void load(state.page - 1, state.keyword);
    }
  }, [load, state.keyword, state.page]);

  const onNext = useCallback(() => {
    if (state.page * state.pageSize < state.total) {
      void load(state.page + 1, state.keyword);
    }
  }, [load, state.keyword, state.page, state.pageSize, state.total]);

  return (
    <div className="parameter-profiles-page" data-testid="parameter-profiles-page">
      <header className="parameter-profiles-header">
        <h1>工序参数清单</h1>
        <div className="parameter-profiles-search">
          <input
            aria-label="搜索工序参数"
            placeholder="搜索工序编码 / 参数名"
            value={keywordInput}
            onChange={(e) => setKeywordInput(e.target.value)}
          />
          <button type="button" onClick={onSearch} disabled={state.loading}>
            查询
          </button>
        </div>
      </header>
      {state.error ? (
        <div className="parameter-profiles-error" role="alert" data-testid="parameter-profiles-error">
          [{state.error.code}] {state.error.message}
        </div>
      ) : null}
      <table className="parameter-profiles-table">
        <thead>
          <tr>
            <th>工序编码</th>
            <th>工序名称</th>
            <th>参数键</th>
            <th>参数名</th>
            <th>值</th>
            <th>单位</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>
          {state.items.length === 0 ? (
            <tr>
              <td colSpan={7} data-testid="parameter-profiles-empty">
                {state.loading ? '加载中…' : '暂无数据'}
              </td>
            </tr>
          ) : (
            state.items.map((item) => (
              <tr key={item.id} data-testid={`parameter-profile-row-${item.id}`}>
                <td>{item.processCode}</td>
                <td>{item.processName}</td>
                <td>{item.parameterKey}</td>
                <td>{item.parameterName}</td>
                <td>{item.value}</td>
                <td>{item.unit}</td>
                <td>{item.updatedAt}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      <footer className="parameter-profiles-pager">
        <button type="button" onClick={onPrev} disabled={state.loading || state.page <= 1}>
          上一页
        </button>
        <span data-testid="parameter-profiles-page-info">
          第 {state.page} 页 / 共 {state.total} 条
        </span>
        <button
          type="button"
          onClick={onNext}
          disabled={state.loading || state.page * state.pageSize >= state.total}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default ParameterProfilesPage;
