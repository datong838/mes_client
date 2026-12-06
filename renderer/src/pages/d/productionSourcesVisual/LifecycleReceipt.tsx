// @ts-nocheck — 视觉稿移植（八十五节）
import React from 'react';
import OnDemandOriginal from './OnDemandOriginal';
import {lifecycleEvents} from './executionLifecycleModel';
import './executionLifecycle.css';

// 最近一次登记回执：说明这次记了什么、写到哪张表、下一步是什么。
// 只读展示，不改写任何记录。
const stamp = value => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('zh-CN', {timeZone: 'Asia/Shanghai', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false}).format(date);
};

export default function LifecycleReceipt({shown, historyCount = 0, activeCount = 0, me = '现场记录岗', nextLabel = ''}) {
  if (!shown) return null;
  const label = lifecycleEvents.find(e => e.key === shown.eventKey)?.label || shown.eventKey;
  const p = shown.business?.payload || shown.payload || {};
  const when = p.occurredAt || p.clearedAt || p.endedAt || p.observedAt || '';
  const reason = shown.business?.reason || '—';
  return <div className="lifecycle-receipt" role="status">
    <div className="lifecycle-receipt-head">
      <div><small>最近一次登记回执</small><strong>{label} 已登记</strong></div>
      <span className="lifecycle-receipt-id">{shown.id || '—'}</span>
    </div>
    <dl className="lifecycle-receipt-facts">
      <div><dt>办理动作</dt><dd>{label}</dd></div>
      <div><dt>事实时刻</dt><dd>{stamp(when)}</dd></div>
      <div><dt>业务日</dt><dd>{shown.business?.businessDate || '—'}</dd></div>
      <div><dt>办理人</dt><dd>{me} · 现场记录岗</dd></div>
      <div className="is-wide"><dt>事实说明</dt><dd>{reason}</dd></div>
    </dl>
    <div className="lifecycle-receipt-where">
      <p><strong>写到哪了</strong></p>
      <ol>
        <li>页下方「原阶段与清空记录」表新增第 {historyCount} 行，保留原编号与回执。</li>
        <li>「本单占用」清单同步更新：当前本单活跃占用 {activeCount} 项。</li>
        <li>本次待办自动切到{nextLabel ? `「${nextLabel}」` : '「本段已无现场动作」'}，同一动作不重复登记。</li>
      </ol>
      <p className="lifecycle-receipt-none">未写入：材料耗用、报工产出、工资；也没有向设备下发任何指令。</p>
    </div>
    <div className="sources-actions">
      <button type="button" className="button" onClick={() => document.querySelector('.lifecycle-history')?.scrollIntoView({behavior: 'smooth', block: 'start'})}>查看记录表</button>
    </div>
    <OnDemandOriginal label="核本次登记原回执（含原编号）" value={shown}>
      <dl className="sources-facts">
        <div><dt>办理动作</dt><dd>{label}</dd></div>
        <div><dt>事实时刻</dt><dd>{stamp(when)}</dd></div>
        <div><dt>业务日</dt><dd>{shown.business?.businessDate || '—'}</dd></div>
        <div><dt>说明</dt><dd>{reason}</dd></div>
        <div><dt>原编号</dt><dd>{shown.id || '—'}</dd></div>
      </dl>
    </OnDemandOriginal>
  </div>;
}
