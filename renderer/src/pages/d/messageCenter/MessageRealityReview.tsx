import React from 'react';
import { useMessageReality } from './useMessageReality';

// N67 · PLN-03 任务消息 —— 待办提醒与消息数量核对。
// 展示各业务工作区的未办结待办聚合与协同任务数量；仅供查看，不发送、不改任何业务数据。

const fmt = (v: number | null | undefined): string =>
  typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—';

const TONE_LABEL: Record<string, string> = {
  warn: '待处理',
  wait: '待处理',
  info: '工作提醒',
};
const toneLabel = (tone: string): string =>
  TONE_LABEL[tone] || (/[\u4e00-\u9fff]/.test(tone) ? tone : '待跟进');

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
      aria-label="待办提醒与消息数量"
    >
      <div className="ui-panel-head">
        <h3>待办提醒与消息数量</h3>
      </div>
      {loading ? (
        <p className="msg-reality-note">正在汇总待办提醒数量…</p>
      ) : error ? (
        <p className="msg-reality-empty">获取失败：{error}</p>
      ) : (
        <>
          <div className="msg-reality-grid">
            <div className="msg-reality-cell">
              <small>会话</small>
              <strong>{fmt(conversationsTotal)}</strong>
            </div>
            <div className="msg-reality-cell">
              <small>待办提醒总量</small>
              <strong>{fmt(messageCenterTotal)}</strong>
            </div>
            <div className="msg-reality-cell">
              <small>协同任务待办</small>
              <strong>{fmt(reminderTasks)}</strong>
            </div>
            <div className="msg-reality-cell">
              <small>各工作区待办</small>
              <strong>{fmt(reminderFallback)}</strong>
            </div>
            <div className="msg-reality-cell">
              <small>合计</small>
              <strong>{fmt(reminderSum)}</strong>
            </div>
          </div>
          {messageItems.length > 0 ? (
            <div className="msg-reality-items">
              <small className="msg-reality-sub">四段待办聚合</small>
              {messageItems.map((i) => (
                <div className="msg-reality-item" key={i.id}>
                  <strong>{i.title}</strong>
                  <span>
                    {i.domain} · {fmt(i.count)} {i.unit} · {toneLabel(i.tone)}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
          <p className="msg-reality-note">
            当前没有独立的会话消息；以上是各业务工作区尚未办结事项的汇总提醒，不是聊天消息。提醒已读不等于已办。
          </p>
          {messageNote ? <p className="msg-reality-note">{messageNote}</p> : null}
          <p className="msg-reality-foot">
            以上为各业务工作区当前的实际单据数量，仅供查看，不会修改任何业务数据。
          </p>
        </>
      )}
    </section>
  );
}
