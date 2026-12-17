import React from 'react';
import { useDocumentReality } from './useDocumentReality';

// N52 · DOC-01 文件与审阅 —— 真口径只读核对区。
// 集中只读展示 document-revision-reality + document-journey-summary + knowledgeTask 真数；
// 只读核对，不办理、不写任何业务状态（B08 纪律）。

const fmt = (v: number | null | undefined): string =>
  typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—';

export default function DocumentRealityReview() {
  const { loading, error, revision, journey, knowledgeTasks, reason, note } = useDocumentReality();

  return (
    <section
      className="doc-reality-review"
      data-testid="document-reality-review"
      aria-label="文件与审阅真口径核对"
    >
      <div className="ui-panel-head">
        <h3>文件与审阅真口径（只读核对）</h3>
      </div>
      {loading ? (
        <p className="doc-reality-note">正在读取文件与审阅真口径…</p>
      ) : error ? (
        <p className="doc-reality-empty">读取失败：{error}</p>
      ) : !revision && !journey ? (
        <p className="doc-reality-empty">文件与审阅真口径暂不可用。</p>
      ) : (
        <>
          <div className="doc-reality-grid">
            <div className="doc-reality-cell">
              <small>文档（新库）</small>
              <strong>{fmt(revision?.documents)}</strong>
            </div>
            <div className="doc-reality-cell">
              <small>非占位文档</small>
              <strong>{fmt(revision?.validDocuments)}</strong>
            </div>
            <div className="doc-reality-cell">
              <small>修订</small>
              <strong>{fmt(revision?.revisions)}</strong>
            </div>
            <div className="doc-reality-cell">
              <small>已发布</small>
              <strong>{fmt(revision?.published)}</strong>
            </div>
            <div className="doc-reality-cell">
              <small>老库文件</small>
              <strong>{fmt(journey?.files)}</strong>
            </div>
            <div className="doc-reality-cell">
              <small>待审</small>
              <strong>{fmt(journey?.pending)}</strong>
            </div>
            <div className="doc-reality-cell">
              <small>已审</small>
              <strong>{fmt(journey?.reviewed)}</strong>
            </div>
            <div className="doc-reality-cell">
              <small>审阅任务</small>
              <strong>{fmt(knowledgeTasks)}</strong>
            </div>
          </div>
          {reason ? <p className="doc-reality-note">{reason}</p> : null}
          {note ? <p className="doc-reality-note">{note}</p> : null}
          <p className="doc-reality-foot">
            来源：GET /api/tnet/page/document-revision-reality · /api/tnet/page/document-journey-summary ·
            /api/tnet/page/knowledgeTask · 只读核对，不写任何业务状态。
          </p>
        </>
      )}
    </section>
  );
}
