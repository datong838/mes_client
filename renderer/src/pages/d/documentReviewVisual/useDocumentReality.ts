import { useEffect, useState } from 'react';

// N52 · DOC-01 文件与审阅 —— 真口径只读 hook（接 document-revision-reality + document-journey-summary + knowledgeTask）。
// 只读，不写任何业务状态；document 2 行都 draft（1 行 LEGACY 锚点）、已发布 0、老库文件 22 份待审 18。

export interface DocumentRealitySummary {
  documents: number;
  validDocuments: number;
  revisions: number;
  published: number;
}

export interface DocumentJourneySummary {
  files: number;
  pending: number;
  reviewed: number;
  articles: number;
  outputJobs: number;
  documents: number;
  latestUpload?: string;
}

export interface DocumentRealityState {
  loading: boolean;
  error: string | null;
  revision: DocumentRealitySummary | null;
  journey: DocumentJourneySummary | null;
  knowledgeTasks: number | null;
  reason: string | null;
  note: string | null;
}

export function useDocumentReality(): DocumentRealityState {
  const [state, setState] = useState<DocumentRealityState>({
    loading: true,
    error: null,
    revision: null,
    journey: null,
    knowledgeTasks: null,
    reason: null,
    note: null,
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
              revision: null,
              journey: null,
              knowledgeTasks: null,
              reason: null,
              note: null,
            });
          }
          return;
        }
        const [revRes, journeyRes, taskRes] = await Promise.all([
          fetch('/api/tnet/page/document-revision-reality'),
          fetch('/api/tnet/page/document-journey-summary'),
          fetch('/api/tnet/page/knowledgeTask'),
        ]);
        if (!revRes.ok) throw new Error(`document-revision-reality HTTP ${revRes.status}`);
        const revData = (await revRes.json()) as {
          summary?: DocumentRealitySummary;
          reason?: string;
          note?: string;
        };
        const journeyData = journeyRes.ok
          ? ((await journeyRes.json()) as { summary?: DocumentJourneySummary; note?: string })
          : null;
        const taskData = taskRes.ok ? ((await taskRes.json()) as { total?: number }) : null;
        if (!alive) return;
        setState({
          loading: false,
          error: null,
          revision: revData.summary ?? null,
          journey: journeyData?.summary ?? null,
          knowledgeTasks: typeof taskData?.total === 'number' ? taskData.total : null,
          reason: revData.reason ?? null,
          note: revData.note ?? journeyData?.note ?? null,
        });
      } catch (e) {
        if (alive) {
          setState({
            loading: false,
            error: e instanceof Error ? e.message : '读取失败',
            revision: null,
            journey: null,
            knowledgeTasks: null,
            reason: null,
            note: null,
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
