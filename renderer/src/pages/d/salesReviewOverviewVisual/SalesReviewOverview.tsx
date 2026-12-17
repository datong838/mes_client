// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkbenchFacts} from '../shared/useWorkbenchFacts';
import './salesReviewOverview.css';

// 2026-12-10（Q68）：原来六张卡各写死一条编好的业务（客户预测 300 支 / 样品 10 支、BJ-2026-053 ¥200,000、
// XS-2026-018 20 吨已发 12 吨、第二批 8 吨 11-28→12-05、图纸第 3/4 版壁厚意见）。
// 这些单据库里都不存在（报价 0 张、订单是迁移快照、变更 0 条、客户确认 0 条），
// 所以卡片只说明「这一步办什么、现在有没有数据」，不写单号与金额。
const cards=(F=(k)=>'—',L=(k)=>'—')=>[
 {number:'01',title:'客户需求',description:'登记客户需求草稿：产品、数量、单位与期望交期。库里还没有需求单，草稿从空行开始填。',href:'#sales-demand-demo',action:'查看客户需求'},
 {number:'02',title:'报价编制',description:'按客户与产品填报价明细，预览金额。库里报价单 无，没有可审的报价。',href:'#quotation',action:'查看报价工作区'},
 {number:'03',title:'订单与分批交付',description:`订单 ${F('salesOrders')} 张是迁移快照（全部 draft），在制订单清单按未交量可查；分批交付在新库还没有承接表。`,href:'#order-journey',action:'查看订单跟进'},
 {number:'04',title:'订单变更',description:'订单变更要走变更申请/影响快照/关闭重开流水；库里变更 无记录，本环节暂无记录。',href:'#order-change-preview',action:'查看变更对照'},
 {number:'05',title:'客户工程确认',description:'客户图纸与规格确认：确认单只有草稿与归档、没有已确认的，客户字段全部缺失。',href:'#customer-confirm-demo',action:'查看客户确认'},
 {number:'06',title:'履约风险',description:`看欠交批次与受影响订单：发货通知 ${L('fhdnr')} 条、实发 ${L('xsfhdnr')} 行是真数，风险清单需按单核对。`,href:'#sales-risk-overview',action:'查看履约风险'},
];

export default function SalesReviewOverview(){
  // P10/F33：业务数字一律现算（workbench-facts），取不到显示「—」，禁止写死快照。
  const wfFacts = useWorkbenchFacts();
  const F = (k: string): string => { const v = wfFacts.facts?.[k]; return typeof v === 'number' ? v.toLocaleString('zh-CN') : '—'; };
  const L = (k: string): string => { const lk = wfFacts.facts?.legacyKinds; const v = lk && typeof lk === 'object' ? lk[k] : undefined; return typeof v === 'number' ? v.toLocaleString('zh-CN') : '—'; };
return <main className="sales-review">
 <header><div><p>销售工作 / 协同总览</p><h1>销售与客户协同</h1><span>从客户需求到订单交付，查看销售和相关岗位的工作画面。</span></div><a href="#workbench">返回我的工作</a></header>
 <section className="sr-intro"><div><small>销售协同 · 客户到交付</small><h2>从客户需求到订单交付</h2><p>按环节查看客户单据、当前状态和下一步办理，各页面的资料独立准备。</p></div><div className="sr-flow"><a href="#sales-demand-demo">客户需求</a><b>→</b><a href="#quotation">报价</a><b>→</b><a href="#sales-orders">订单</a><b>→</b><a href="#order-journey">交付跟进</a></div></section>
 <div className="sr-heading"><div><h2>选择工作环节</h2><p>各工作区需分别选择单据，进入后请重新选择对应单据。</p></div><span>6 个工作环节</span></div>
 <section className="sr-grid">{cards(F,L).map(card=><article key={card.number}><small>{card.number} / 销售工作</small><h3>{card.title}</h3><p>{card.description}</p><a href={card.href}>{card.action} <span aria-hidden="true">→</span></a></article>)}</section>
 <section className="sr-more"><h2>更多销售工作画面</h2><p>按业务展开相关单据与办理画面。</p><div className="sr-groups"><details><summary>需求与报价</summary><div><a href="#customer-demand-draft-demo">填写客户需求草稿 →</a><a href="#quote-entry-demo">填写报价明细 →</a><a href="#demand-conversion-demo">需求转单准备 →</a><a href="#quote-review-demo">报价审阅 →</a><a href="#quote-adoption-demo">报价部分采纳 →</a></div></details><details><summary>订单与交付</summary><div><a href="#order-delivery-change-draft-demo">填写交期调整草稿 →</a><a href="#order-batch-planning-demo">预览分批交期 →</a><a href="#order-change-scope-demo">第二批交期调整 →</a></div></details></div></section><p className="sr-foot">本页只做环节导航，不提交业务、不发送客户消息、不改订单状态；各环节的真实数字以对应页面为准。</p>
 </main>}
