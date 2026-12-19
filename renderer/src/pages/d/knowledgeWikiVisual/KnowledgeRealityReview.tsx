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
      aria-label="岗位知识库当前记录"
    >
      <div className="ui-panel-head">
        <h3>岗位知识库当前记录（只读查看）</h3>
      </div>
      {loading ? (
        <p className="kw-reality-note">正在读取当前记录…</p>
      ) : error ? (
        <p className="kw-reality-empty">当前记录暂时读不到，请稍后再试。</p>
      ) : !summary && scopeTotal === null ? (
        <p className="kw-reality-empty">当前记录暂时读不到，请稍后再试。</p>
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
            <p className="kw-reality-empty">当前没有知识库文章（{reason || '知识文章 0 条'}）；页面按当前记录只读显示，不补 0 不编数。</p>
          ) : null}
          {note ? <p className="kw-reality-note">{note}</p> : null}
          <p className="kw-reality-foot">以上数据取自本页现有业务记录，仅供核对，不会修改任何数据。</p>
        </>
      )}
    </section>
  );
}
