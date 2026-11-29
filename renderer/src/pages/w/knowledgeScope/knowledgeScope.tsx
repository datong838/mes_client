import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface KnowledgeScopeItem {
  id: string;
  title: string;
  workshop: string;
  shift: string;
  author: string;
  updatedAt: string;
  summary: string;
  tags: string[];
}

export interface KnowledgeScopeApi {
  list(params: { workshop?: string; shift?: string; keyword?: string }): Promise<KnowledgeScopeItem[]>;
}

export interface KnowledgeScopeProps {
  api: KnowledgeScopeApi;
  initialWorkshop?: string;
  initialShift?: string;
}

export type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; code: string; message: string }
  | { status: 'ready'; items: KnowledgeScopeItem[] };

export const SHIFT_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: '', label: '全部班次' },
  { value: 'morning', label: '早班' },
  { value: 'afternoon', label: '中班' },
  { value: 'night', label: '夜班' },
];

export const WORKSHOP_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: '', label: '全部车间' },
  { value: 'workshop-a', label: '一车间' },
  { value: 'workshop-b', label: '二车间' },
  { value: 'workshop-c', label: '三车间' },
];

export interface ValidationResult {
  ok: boolean;
  code?: string;
  message?: string;
  value?: { workshop: string; shift: string; keyword: string };
}

export function validateQuery(input: {
  workshop?: string;
  shift?: string;
  keyword?: string;
}): ValidationResult {
  const workshop = (input.workshop ?? '').trim();
  const shift = (input.shift ?? '').trim();
  const keyword = (input.keyword ?? '').trim();

  if (workshop !== '' && !WORKSHOP_OPTIONS.some((o) => o.value === workshop)) {
    return { ok: false, code: 'E_INVALID_WORKSHOP', message: '车间参数非法' };
  }
  if (shift !== '' && !SHIFT_OPTIONS.some((o) => o.value === shift)) {
    return { ok: false, code: 'E_INVALID_SHIFT', message: '班次参数非法' };
  }
  if (keyword.length > 64) {
    return { ok: false, code: 'E_KEYWORD_TOO_LONG', message: '关键字长度不能超过 64 个字符' };
  }
  return { ok: true, value: { workshop, shift, keyword } };
}

export function KnowledgeScope(props: KnowledgeScopeProps): JSX.Element {
  const { api, initialWorkshop = '', initialShift = '' } = props;
  const [workshop, setWorkshop] = useState<string>(initialWorkshop);
  const [shift, setShift] = useState<string>(initialShift);
  const [keyword, setKeyword] = useState<string>('');
  const [state, setState] = useState<LoadState>({ status: 'idle' });
  const [reloadToken, setReloadToken] = useState<number>(0);

  const load = useCallback(async () => {
    const validation = validateQuery({ workshop, shift, keyword });
    if (!validation.ok || !validation.value) {
      setState({
        status: 'error',
        code: validation.code ?? 'E_INVALID_INPUT',
        message: validation.message ?? '参数非法',
      });
      return;
    }
    setState({ status: 'loading' });
    try {
      const items = await api.list(validation.value);
      setState({ status: 'ready', items });
    } catch (err) {
      const code = err instanceof Error && err.name ? err.name : 'E_API_FAILED';
      const message = err instanceof Error ? err.message : '加载知识范围失败';
      setState({ status: 'error', code, message });
    }
  }, [api, workshop, shift, keyword]);

  useEffect(() => {
    void load();
  }, [load, reloadToken]);

  const items = state.status === 'ready' ? state.items : [];
  const summary = useMemo(() => {
    if (state.status === 'loading') return '加载中…';
    if (state.status === 'error') return `加载失败：${state.message}`;
    if (state.status === 'ready') return `共 ${state.items.length} 条交班知识`;
    return '待加载';
  }, [state]);

  return (
    <section className="knowledge-scope-page" data-testid="knowledge-scope-page">
      <header className="knowledge-scope-header">
        <h1>车间交班知识</h1>
        <p className="knowledge-scope-summary" data-testid="knowledge-scope-summary">
          {summary}
        </p>
      </header>

      <form
        className="knowledge-scope-filters"
        onSubmit={(e) => {
          e.preventDefault();
          setReloadToken((n) => n + 1);
        }}
      >
        <label>
          车间
          <select
            data-testid="filter-workshop"
            value={workshop}
            onChange={(e) => setWorkshop(e.target.value)}
          >
            {WORKSHOP_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>

        <label>
          班次
          <select
            data-testid="filter-shift"
            value={shift}
            onChange={(e) => setShift(e.target.value)}
          >
            {SHIFT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>

        <label>
          关键字
          <input
            data-testid="filter-keyword"
            type="text"
            value={keyword}
            maxLength={64}
            placeholder="搜索标题/摘要/标签"
            onChange={(e) => setKeyword(e.target.value)}
          />
        </label>

        <button type="submit" data-testid="filter-submit">
          查询
        </button>
      </form>

      {state.status === 'error' ? (
        <div className="knowledge-scope-error" role="alert" data-testid="knowledge-scope-error">
          <span>{state.code}</span>
          <span>{state.message}</span>
          <button type="button" onClick={() => setReloadToken((n) => n + 1)}>
            重试
          </button>
        </div>
      ) : null}

      {state.status === 'ready' && items.length === 0 ? (
        <p className="knowledge-scope-empty" data-testid="knowledge-scope-empty">
          暂无交班知识
        </p>
      ) : null}

      <ul className="knowledge-scope-list" data-testid="knowledge-scope-list">
        {items.map((item) => (
          <li key={item.id} className="knowledge-scope-item" data-testid={`knowledge-item-${item.id}`}>
            <h2>{item.title}</h2>
            <p className="knowledge-scope-meta">
              <span>{item.workshop}</span>
              <span>{item.shift}</span>
              <span>{item.author}</span>
              <span>{item.updatedAt}</span>
            </p>
            <p className="knowledge-scope-body">{item.summary}</p>
            <ul className="knowledge-scope-tags">
              {item.tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default KnowledgeScope;
