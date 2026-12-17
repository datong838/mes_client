// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10（Q68 · p030）：这页原来围绕一张编造的订单转 —— 订单 XS-2026-018、第一批 12 吨已发、
// 第二批 8 吨待安排，交接清单里也写死「XS-2026-018 · 第二批 8 吨」。
// 实测真况：库里没有通用交接表（只有委外直发的 subcontract_direct_handover，与本页无关），
// 所以「交接事项」本身没有记录可查；能查的是真实履约底数：
//   sales_order 31,734 张全部 draft、sales_order_line 29,701 行全部 open（新实体还没走变更/确认）；
//   未交订单 5,369 单（page/orderSecondDelivery/list）；
//   老库发货：发货通知 24,801 条、实发 31,661 行、发货单 20,823 张。
// 现在三个环节保留岗位分工语义，汇总条改成真数，交接清单不再绑定某一单。
import React, {useEffect, useState} from 'react';
import './taskHandoffTimeline.css';

const fmtN = (v) => Number(v || 0).toLocaleString('zh-CN');

const stages = [
  {id: 'sales', label: '销售跟单', status: '交期待核', title: '核对客户交付安排', detail: '销售跟单按订单核客户期望交期与已发/未发数量。库里未交订单是真数，但本系统订单全部是 draft 快照，没有「已确认订单」这个状态。', next: '交期核对完，把「可发数量 + 期望发货日」交仓储；这一段没有交接记录表，靠单号口头对齐。', href: '#order-journey', action: '查看订单跟进'},
  {id: 'warehouse', label: '仓储发货', status: '发货待安排', title: '核对发货准备', detail: '仓储按物料×部门仓看成品结存与待发量，再确认包装与装车条件。结存与待发量都是真数，可发上限 = min(待发量, 结存)。', next: '核对完可发数量与包装，把装车信息交物流；发货本身走现有数据发货通知，不在本页。', href: '#shipping', action: '查看发货工作区'},
  {id: 'logistics', label: '物流调度', status: '运输待核', title: '核对运输安排', detail: '物流按批次核车辆、承运时间与交接资料。库里没有运输计划表，也没有派车记录，所以运输安排无法在系统内核对。', next: '运输与签收按实际单据核对后再反馈销售跟单；本页不生成任何运输记录。', href: '#transport-delivery', action: '查看运输交付'},
];

// handoffChecks 的 items 文案（Q68）：原写死「未交 5,369 单」「实发 31,661 行」——
// P10/F33 改为组件内用真数插值（见下方 handoffChecksFor()），本常量只留非数字文案骨架。
const handoffChecksSkeleton = {
  sales: {from: '客户交期与订单安排', to: '仓储发货', items: [
    {t: (n) => `按未交订单清单核对交期（未交 ${n} 单是真数）`},
    {t: () => '确认已发与未发数量后交仓储核对备货'},
    {t: () => '注意：订单在新库全是 draft，别把快照当已确认订单'},
  ]},
  warehouse: {from: '销售跟单的交期安排', to: '物流调度', items: [
    {t: () => '按物料 × 部门仓核对结存与待发量'},
    {t: () => '可发上限取「待发量」与「结存」的较小值'},
    {t: () => '向物流提供可发数量与装车准备情况'},
  ]},
  logistics: {from: '仓储发货准备', to: '仓储与销售跟单', items: [
    {t: () => '核对车辆、承运时间及交接资料'},
    {t: () => '库里没有运输计划与派车记录，运输安排需线下核对'},
    {t: (n) => `签收与实发以现有发货表为准（实发 ${n} 行）`},
  ]},
};

export default function TaskHandoffTimeline() {
  const [selected, setSelected] = useState('sales');
  const [real, setReal] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/order-lifecycle-summary', {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => { if (alive) setReal(d.summary || null); })
      .catch((e) => { if (alive) setErr(String(e.message || e)); });
    return () => { alive = false; };
  }, []);

  const [pending, setPending] = useState(null);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/orderSecondDelivery/list?pageSize=1', {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => { if (alive) setPending(Number(d.total ?? 0)); })
      .catch(() => { if (alive) setPending(null); });
    return () => { alive = false; };
  }, []);

  const current = stages.find((item) => item.id === selected);
  const index = stages.findIndex((item) => item.id === selected);
  const dispatch = real?.dispatch;
  // P10/F33：文案数字全部现算（未交 pending / 实发 dispatch.execLines / 订单 real.orders），
  // 端点没就绪显示「…」，不回落写死快照。
  const numTxt = (v) => (typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '…');
  const handoffChecks = {
    sales: {...handoffChecksSkeleton.sales, items: handoffChecksSkeleton.sales.items.map(x=>x.t(numTxt(pending)))},
    warehouse: {...handoffChecksSkeleton.warehouse, items: handoffChecksSkeleton.warehouse.items.map(x=>x.t())},
    logistics: {...handoffChecksSkeleton.logistics, items: handoffChecksSkeleton.logistics.items.map(x=>x.t(numTxt(dispatch?.execLines)))},
  };

  return <main className="tht-page">
    <header className="tht-header"><div><p>我的工作 / 跨岗交接</p><h1>查看订单交接进展</h1><span>选择环节，查看交接内容、当前待核和下一步。</span></div><a href="#order-journey">返回订单跟进</a></header>

    <div className="tht-notice">{err
      ? `订单与发货口径读取失败（${err}），本页不摆任何编造的订单号与吨数。`
      : `库里没有通用交接表：跨岗交接这件事本身没有记录，本页只讲岗位分工与核对要点。订单 ${numTxt(real?.orders)} 张在新库全部是 draft 快照（sales_order_line 全部 open），履约事实只能看现有发货三张表。`}</div>

    <section className="tht-summary">
      <div><span>未交订单</span><strong>{pending === null ? '…' : `${fmtN(pending)} 单`}</strong><small>page/orderSecondDelivery 实测</small></div>
      <div><span>发货通知</span><strong>{dispatch ? `${fmtN(dispatch.notices)} 条` : '…'}</strong><small>{dispatch ? `实发 ${fmtN(dispatch.execLines)} 行 · 发货单 ${fmtN(dispatch.noticeHeaders)} 张` : '现有发货表'}</small></div>
      <div><span>本页交接记录</span><strong>无记录</strong><small>没有交接表，交接不落库</small></div>
    </section>

    <div className="tht-layout">
      <section className="tht-card">
        <h2>交接环节</h2>
        <p>按岗位查看交接事项。</p>
        <div className="tht-options" aria-label="订单交接环节">
          {stages.map((item, i) => <button key={item.id} type="button" aria-pressed={selected === item.id} onClick={() => { setSelected(item.id); if (window.matchMedia('(max-width: 700px)').matches) requestAnimationFrame(() => document.getElementById('handoff-timeline-detail')?.scrollIntoView({behavior: 'smooth', block: 'start'})); }}>
            <span>{String(i + 1).padStart(2, '0')}　{item.label}</span><small>{item.status}</small>
          </button>)}
        </div>
      </section>

      <section id="handoff-timeline-detail" className="tht-card tht-detail" aria-live="polite">
        <div className="tht-detail-head"><div><p className="tht-kicker">不指定订单 / {current.label}</p><h2>{current.title}</h2></div><span>{current.status}</span></div>
        <div className="tht-block"><strong>交接内容</strong><p>{current.detail}</p></div>
        <details className="tht-checklist" key={current.id}>
          <summary>查看本岗位交接清单</summary>
          <dl>
            <div><dt>订单与批次</dt><dd>不指定（未交 {pending === null ? '…' : fmtN(pending)} 单，需按单核对）</dd></div>
            <div><dt>当前责任岗位</dt><dd>{current.label}</dd></div>
            <div><dt>接收信息</dt><dd>{handoffChecks[current.id].from}</dd></div>
            <div><dt>下一协作岗位</dt><dd>{handoffChecks[current.id].to}</dd></div>
          </dl>
          <ul>{handoffChecks[current.id].items.map((item) => <li key={item}>{item}</li>)}</ul>
        </details>
        <div className="tht-next"><h3>下一步</h3><p>{current.next}</p><a href={current.href}>{current.action} →</a><small>进入工作区后请重新选择订单或单据，页面不会自动带入。</small></div>
        <div className="tht-switch"><span>继续查看其他岗位</span><div>
          {index > 0 && <button type="button" onClick={() => setSelected(stages[index - 1].id)}>上一环节 · {stages[index - 1].label}</button>}
          {index < stages.length - 1 && <button type="button" onClick={() => setSelected(stages[index + 1].id)}>下一环节 · {stages[index + 1].label}</button>}
        </div></div>
        <div className="tht-note"><strong>状态需分别核对</strong><p>各岗位处理状态需分别确认；本页不记录交接动作，也不改变订单与发货状态。</p></div>
      </section>
    </div>
  </main>;
}
