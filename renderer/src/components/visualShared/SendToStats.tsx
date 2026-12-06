// @ts-nocheck — 视觉稿通用件移植（八十六节）
// 「送去统计小助手」的通用入口：列表/报表页带条件跳到统计页，不复制数据、不落报表。
// 条件走 durable（跨页面 + 刷新后仍在），因为这是"带过去的一份条件"，不是某一屏的筛选。
// 用法：<SendToStats page="物料消耗" source="物料消耗" label="2026-11 · 按部门" />
import React from 'react';
// phosphor-icons 内联替换（八十六节）
const ChartBar=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true"><path d="M2 14h12M4 14V8M8 14V4M12 14v-4"/></svg>;
import {writeDurable} from './durableState';

export const STATS_CARRIED_KEY = 'qs.carried.v1';

export default function SendToStats({page, source, label, className = 'rp-link'}) {
  return <button type="button" className={className}
    title="把当前条件带到统计小助手做合计；只带条件，不带那一屏的数据"
    onClick={() => {
      writeDurable(STATS_CARRIED_KEY, {page, source, label, at: '11 月 20 日'});
      window.location.hash = '#quick-stats';
    }}>
    <ChartBar size={13} style={{verticalAlign: '-2px'}} /> 送去统计小助手
  </button>;
}
