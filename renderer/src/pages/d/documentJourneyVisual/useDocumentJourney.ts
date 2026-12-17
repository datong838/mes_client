// useDocumentJourney.ts —— 文件与知识跟进页的真实口径（2026-12-11 C4）
//
// 两个真端点，都在服务端：
//   GET page/knowledgeScope        → 老库 docFileDetails 22 行（文件清单：流程号/标题/版本/状态/文件名/上传人/上传时间）
//   GET page/document-journey-summary → 状态分布 + 知识文章数 + 受控输出数 + 最近上传 + 站点名
//
// 真库现状：文件 22 份（待审 18 / 已审 4，全 A0，2023-05-22 上传）；
//   kb_article 0 行（知识 0 篇）、report_output_job 0 行（受控输出 0 条）。
// 页面不编造任何单据号与人名：单号用真 key、责任岗用真上传人工号。
// 工号 → 姓名要回 employee 表匹配（端点算好 publishedByName / publishedByMatched）；
// 实测 22 份文件的 publishPerson 全是老系统工号「0574」，在 employee 4,030 行里 0 匹配，
// 因此页面显示「0574 · 员工主数据未收录」，不按同音/同部门猜一个人名。
import { useEffect, useState } from 'react';

export interface DocumentFileRow {
  id: string;
  flowId: string;
  caption: string;
  version: string;
  state: string;
  fileName: string;
  publishedBy: string;
  /** 老库 publishPerson 回 employee 表匹配到的真名；未收录为 null（不编造） */
  publishedByName: string | null;
  /** 工号是否在 employee 主数据里收录（2026-12-12 实测 22 份全是 0574、0 匹配） */
  publishedByMatched: boolean;
  uploadedAt: string;
}

export interface DocumentJourneyData {
  loading: boolean;
  error: string;
  files: DocumentFileRow[];
  pending: number;
  reviewed: number;
  articles: number;
  outputJobs: number;
  latestUpload: string;
  siteName: string;
}

const EMPTY: DocumentJourneyData = {
  loading: true, error: '', files: [], pending: 0, reviewed: 0,
  articles: 0, outputJobs: 0, latestUpload: '', siteName: '',
};

const n = (v: unknown): number => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
const s = (v: unknown): string => String(v ?? '');

export function useDocumentJourney(): DocumentJourneyData {
  const [d, setD] = useState<DocumentJourneyData>(EMPTY);
  useEffect(() => {
    let alive = true;
    const json = (url: string) =>
      fetch(url, { headers: { Accept: 'application/json' } })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
    Promise.all([
      json('/api/tnet/page/knowledgeScope?pageSize=200'),
      json('/api/tnet/page/document-journey-summary'),
    ])
      .then(([scope, sum]) => {
        if (!alive) return;
        const items = Array.isArray(scope?.items) ? scope.items : [];
        const files: DocumentFileRow[] = items.map((i: any) => ({
          id: s(i.id),
          flowId: s(i.flowId),
          caption: s(i.caption),
          version: s(i.version),
          state: s(i.state),
          fileName: s(i.fileName),
          publishedBy: s(i.publishedBy),
          publishedByName: typeof i.publishedByName === 'string' && i.publishedByName ? i.publishedByName : null,
          publishedByMatched: i.publishedByMatched === true,
          uploadedAt: s(i.uploadedAt),
        }));
        const x = sum?.summary ?? {};
        setD({
          loading: false, error: '', files,
          pending: n(x.pending), reviewed: n(x.reviewed),
          articles: n(x.articles), outputJobs: n(x.outputJobs),
          latestUpload: s(x.latestUpload), siteName: s(x.siteName),
        });
      })
      .catch((e: any) => { if (alive) setD({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return d;
}

export function describeDocumentJourney(d: DocumentJourneyData): string {
  if (d.loading) return '正在核对库里文件与知识记录…';
  if (d.error) return `文件与知识记录读取失败：${d.error}`;
  const n2 = (v: number) => Number(v || 0).toLocaleString('zh-CN');
  return `现有数据：文件 ${n2(d.files.length)} 份（待审 ${n2(d.pending)} / 已审 ${n2(d.reviewed)}）、`
    + `知识文章 ${n2(d.articles)} 篇、受控输出任务 ${n2(d.outputJobs)} 条；`
    + `最近上传 ${d.latestUpload || '—'}，站点 ${d.siteName || '未取得'}。`;
}
