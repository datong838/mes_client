import { useEffect, useState } from 'react';

// N58 · ADM-02 主资料与受控导入 —— 真口径只读 hook
// （接 masterImports + master-imports-board）。
// 只读，不写任何业务状态；主资料台账真（法人 1/场地 1/标签 53），受控导入模板 0、导入草稿 0、退役 0。

export interface MasterImportsSummary {
  legalEntities: number;
  legalEntityName?: string;
  sites: number;
  partners: number;
  employees: number;
  labelTemplates: number;
  importTemplates: number;
  manifestRevisions: number;
  manifestItems: number;
  openingBatches: number;
  importDrafts: number;
  retirements: number;
}

export interface MasterImportsState {
  loading: boolean;
  error: string | null;
  summary: MasterImportsSummary | null;
  evidence: string | null;
  stagedSources: number | null;
  boardLegalEntities: number | null;
  boardSites: number | null;
}

export function useMasterImportsReality(): MasterImportsState {
  const [state, setState] = useState<MasterImportsState>({
    loading: true,
    error: null,
    summary: null,
    evidence: null,
    stagedSources: null,
    boardLegalEntities: null,
    boardSites: null,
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
              evidence: null,
              stagedSources: null,
              boardLegalEntities: null,
              boardSites: null,
            });
          }
          return;
        }
        const [mRes, boardRes] = await Promise.all([
          fetch('/api/tnet/page/masterImports'),
          fetch('/api/tnet/page/master-imports-board', { headers: { Accept: 'application/json' } }),
        ]);
        if (!boardRes.ok) throw new Error(`master-imports-board HTTP ${boardRes.status}`);
        const board = (await boardRes.json()) as {
          summary?: MasterImportsSummary;
          evidence?: string;
          sources?: unknown[];
          legalEntities?: unknown[];
          sites?: unknown[];
        };
        if (mRes.ok) await mRes.json();
        if (!alive) return;
        setState({
          loading: false,
          error: null,
          summary: board.summary ?? null,
          evidence: board.evidence ?? null,
          stagedSources: Array.isArray(board.sources) ? board.sources.length : null,
          boardLegalEntities: Array.isArray(board.legalEntities) ? board.legalEntities.length : null,
          boardSites: Array.isArray(board.sites) ? board.sites.length : null,
        });
      } catch (e) {
        if (alive) {
          setState({
            loading: false,
            error: e instanceof Error ? e.message : '读取失败',
            summary: null,
            evidence: null,
            stagedSources: null,
            boardLegalEntities: null,
            boardSites: null,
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
