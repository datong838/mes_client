import React from 'react';
import { useMessageReality } from './useMessageReality';

// N67 · PLN-03 任务消息 —— 真口径只读核对区。
// 展示 conversations / page/messageCenter / reminder-summary 的真实聚合；
// 只读核对，不发送、不写任何业务状态。

const fmt = (v: number | null | undefined): string =>
  typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—';

export default function MessageRealityReview() {
  const {
    loading,
    error,
    conversationsTotal,
    messageCenterTotal,
    messageItems,
    reminderTasks,
    reminderFallback,
    reminderSum,
    messageNote,
  } = useMessageReality();

  return (
    <section
      className="msg-reality-review"
      data-testid="message-reality-review"
      aria-label="任务消息真口径底数核对"
    >
      <div className="ui-panel-head">
        <h3>任务消息真口径底数（只读核对）</h3>
      </div>
      {loading ? (
        <p className="msg-reality-note">正在读取待办提醒聚合底数…</p>
      ) : error ? (
        <p className="msg-reality-empty">读取失败：{error}</p>
      ) : (
        <>
          <div className="msg-reality-grid">
            <div className="msg-reality-cell">
              <small>会话（conversations）</small>
              <strong>{fmt(conversationsTotal)}</strong>
            </div>
            <div className="msg-reality-cell">
              <small>提醒聚合量</small>
              <strong>{fmt(messageCenterTotal)}</strong>
            </div>
            <div className="msg-reality-cell">
              <small>任务层待办</small>
              <strong>{fmt(reminderTasks)}</strong>
            </div>
            <div className="msg-reality-cell">
              <small>兜底层（同源悬单）</small>
              <strong>{fmt(reminderFallback)}</strong>
            </div>
            <div className="msg-reality-cell">
              <small>任务+兜底</small>
              <strong>{fmt(reminderSum)}</strong>
            </div>
          </div>
          {messageItems.length > 0 ? (
            <div className="msg-reality-items">
              <small className="msg-reality-sub">四段待办聚合（page/messageCenter）</small>
              {messageItems.map((i) => (
                <div className="msg-reality-item" key={i.id}>
                  <strong>{i.title}</strong>
                  <span>
                    {i.domain} · {fmt(i.count)} {i.unit} · {i.tone}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
          <p className="msg-reality-note">
            现有数据没有消息/通知表（会话 0 条）：这里是各域真实未完成事项的聚合提醒，不是消息流；发送≠送达≠已读≠已办。
          </p>
          {messageNote ? <p className="msg-reality-note">{messageNote}</p> : null}
          <p className="msg-reality-foot">
            来源：GET /api/tnet/conversations · /api/tnet/page/messageCenter ·
            /api/tnet/page/collaboration/views?view=reminder-summary · 只读核对，不写任何业务状态。
          </p>
        </>
      )}
    </section>
  );
}
