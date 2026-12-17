import { useEffect, useState } from 'react';

// N53 · DOC-02 岗位知识库 —— 真口径只读 hook（接 knowledge-reality + wiki-drafts + knowledgeScope）。
// 只读，不写任何业务状态；知识库 0 数据（kb_article 0 / kb_article_revision 0 / wiki 草稿 0），
// 真底数 knowledgeScope 22 份文件（待审 18 / 已审 4）。

export interface KnowledgeRealitySummary {
  articles: number;
  revisions: number;
  published: number;
}

export interface KnowledgeScopeFacet {
  state: string;
  count: number;
}

export interface KnowledgeRealityState {
  loading: boolean;
  error: string | null;
  summary: KnowledgeRealitySummary | null;
  available: boolean | null;
  reason: string | null;
  note: string | null;
  draftsTotal: number | null;
  scopeTotal: number | null;
  scopeFacets: KnowledgeScopeFacet[];
}

export function useKnowledgeReality(): KnowledgeRealityState {
  const [state, setState] = useState<KnowledgeRealityState>({
    loading: true,
    error: null,
    summary: null,
    available: null,
    reason: null,
    note: null,
    draftsTotal: null,
    scopeTotal: null,
    scopeFacets: [],
  });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (typeof fetch !== 'function') {
          if (alive) {
            setState({
              loading: false,
              error: '当前环境不支持请求',
              summary: null,
              available: null,
              reason: null,
              note: null,
              draftsTotal: null,
              scopeTotal: null,
              scopeFacets: [],
            });
          }
          return;
        }
        const [krRes, draftRes, scopeRes] = await Promise.all([
          fetch('/api/tnet/page/knowledge-reality'),
          fetch('/api/tnet/page/wiki-drafts'),
          fetch('/api/tnet/page/knowledgeScope'),
        ]);
        if (!krRes.ok) throw new Error(`knowledge-reality HTTP ${krRes.status}`);
        const krData = (await krRes.json()) as {
          summary?: KnowledgeRealitySummary;
          available?: boolean;
          reason?: string;
          note?: string;
        };
        const draftData = draftRes.ok ? ((await draftRes.json()) as { total?: number }) : null;
        const scopeData = scopeRes.ok
          ? ((await scopeRes.json()) as { total?: number; facets?: KnowledgeScopeFacet[] })
          : null;
        if (!alive) return;
        setState({
          loading: false,
          error: null,
          summary: krData.summary ?? null,
          available: typeof krData.available === 'boolean' ? krData.available : null,
          reason: krData.reason ?? null,
          note: krData.note ?? null,
          draftsTotal: typeof draftData?.total === 'number' ? draftData.total : null,
          scopeTotal: typeof scopeData?.total === 'number' ? scopeData.total : null,
          scopeFacets: Array.isArray(scopeData?.facets) ? scopeData.facets : [],
        });
      } catch (e) {
        if (alive) {
          setState({
            loading: false,
            error: e instanceof Error ? e.message : '读取失败',
            summary: null,
            available: null,
            reason: null,
            note: null,
            draftsTotal: null,
            scopeTotal: null,
            scopeFacets: [],
          });
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return state;
}
