import React from 'react';
import { useKnowledgeReality } from './useKnowledgeReality';

// N53 · DOC-02 岗位知识库 —— 真口径只读核对区。
// 集中只读展示 knowledge-reality + wiki-drafts + knowledgeScope 真数；
// 只读核对，不办理、不写任何业务状态（B08 纪律）。

const fmt = (v: number | null | undefined): string =>
  typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—';

export default function KnowledgeRealityReview() {
  const { loading, error, summary, available, reason, note, draftsTotal, scopeTotal, scopeFacets } =
    useKnowledgeReality();

  return (
    <section
      className="kw-reality-review"
      data-testid="knowledge-reality-review"
      aria-label="岗位知识库真口径核对"
    >
      <div className="ui-panel-head">
        <h3>岗位知识库真口径（只读核对）</h3>
      </div>
      {loading ? (
        <p className="kw-reality-note">正在读取岗位知识库真口径…</p>
      ) : error ? (
        <p className="kw-reality-empty">读取失败：{error}</p>
      ) : !summary && scopeTotal === null ? (
        <p className="kw-reality-empty">岗位知识库真口径暂不可用。</p>
      ) : (
        <>
          <div className="kw-reality-grid">
            <div className="kw-reality-cell">
              <small>知识库文章</small>
              <strong>{fmt(summary?.articles)}</strong>
            </div>
            <div className="kw-reality-cell">
              <small>文章修订</small>
              <strong>{fmt(summary?.revisions)}</strong>
            </div>
            <div className="kw-reality-cell">
              <small>已发布</small>
              <strong>{fmt(summary?.published)}</strong>
            </div>
            <div className="kw-reality-cell">
              <small>Wiki 草稿</small>
              <strong>{fmt(draftsTotal)}</strong>
            </div>
            <div className="kw-reality-cell">
              <small>可检索文件</small>
              <strong>{fmt(scopeTotal)}</strong>
            </div>
            {scopeFacets.map((f) => (
              <div className="kw-reality-cell" key={f.state}>
                <small>{f.state}</small>
                <strong>{fmt(f.count)}</strong>
              </div>
            ))}
          </div>
          {available === false ? (
            <p className="kw-reality-empty">知识库现无数据（{reason || 'kb_article 0 行'}）；页面按真口径只读显示，不补 0 不编数。</p>
          ) : null}
          {note ? <p className="kw-reality-note">{note}</p> : null}
          <p className="kw-reality-foot">
            来源：GET /api/tnet/page/knowledge-reality · /api/tnet/page/wiki-drafts · /api/tnet/page/knowledgeScope ·
            只读核对，不写任何业务状态。
          </p>
        </>
      )}
    </section>
  );
}
