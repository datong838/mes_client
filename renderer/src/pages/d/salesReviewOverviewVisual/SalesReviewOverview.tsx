// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import './salesReviewOverview.css';

const cards=[
 {number:'01',title:'客户需求',description:'明远门窗预测 300 支、华辰制造样品 10 支等需求，按用途跟进交期。',href:'#sales-demand-demo',action:'查看客户需求'},
 {number:'02',title:'报价编制',description:'查看 BJ-2026-053 报价 ¥ 200,000、数量 10 吨，进入报价工作区。',href:'#quotation',action:'查看报价工作区'},
 {number:'03',title:'订单与分批交付',description:'跟进 XS-2026-018 订单 20 吨、第一批 12 吨已发与分批安排。',href:'#order-journey',action:'查看订单跟进'},
 {number:'04',title:'订单变更',description:'对照 XS-2026-018 第二批 8 吨交期 11 月 28 日与拟调整 12 月 5 日。',href:'#order-change-preview',action:'查看变更对照'},
 {number:'05',title:'客户工程确认',description:'查看华辰制造铝型材 A-01 图纸第 3 / 4 版壁厚意见与核对待办。',href:'#customer-confirm-demo',action:'查看客户确认'},
 {number:'06',title:'履约风险',description:'查看欠交批次、受影响订单与销售跟单、计划岗位的跟进待办。',href:'#sales-risk-overview',action:'查看履约风险'},
];
export default function SalesReviewOverview(){return <main className="sales-review">
 <header><div><p>销售工作 / 协同总览</p><h1>销售与客户协同</h1><span>从客户需求到订单交付，查看销售和相关岗位的工作画面。</span></div><a href="#workbench">返回我的工作</a></header>
 <section className="sr-intro"><div><small>销售协同 · 客户到交付</small><h2>从客户需求到订单交付</h2><p>按环节查看客户单据、当前状态和下一步办理，各页面的资料独立准备。</p></div><div className="sr-flow"><a href="#sales-demand-demo">客户需求</a><b>→</b><a href="#quotation">报价</a><b>→</b><a href="#sales-orders">订单</a><b>→</b><a href="#order-journey">交付跟进</a></div></section>
 <div className="sr-heading"><div><h2>选择工作环节</h2><p>各工作区需分别选择单据，进入后请重新选择对应单据。</p></div><span>6 个工作环节</span></div>
 <section className="sr-grid">{cards.map(card=><article key={card.number}><small>{card.number} / 销售工作</small><h3>{card.title}</h3><p>{card.description}</p><a href={card.href}>{card.action} <span aria-hidden="true">→</span></a></article>)}</section>
 <section className="sr-more"><h2>更多销售工作画面</h2><p>按业务展开相关单据与办理画面。</p><div className="sr-groups"><details><summary>需求与报价</summary><div><a href="#customer-demand-draft-demo">填写客户需求草稿 →</a><a href="#quote-entry-demo">填写报价明细 →</a><a href="#demand-conversion-demo">需求转单准备 →</a><a href="#quote-review-demo">报价审阅 →</a><a href="#quote-adoption-demo">报价部分采纳 →</a></div></details><details><summary>订单与交付</summary><div><a href="#order-delivery-change-draft-demo">填写交期调整草稿 →</a><a href="#order-batch-planning-demo">预览分批交期 →</a><a href="#order-change-scope-demo">第二批交期调整 →</a></div></details></div></section><p className="sr-foot">以下为本页业务资料，不提交真实业务；页面不发送客户消息，也不改变真实订单状态。</p>
 </main>}
