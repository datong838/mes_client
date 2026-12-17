// @ts-nocheck — 视觉稿移植（2026-12-07）：src/domains/customerCredit/CustomerCreditReviewWorkspace.jsx
// 客户信用审核：额度 / 账龄 / 占用 / 例外清单。
// 口径：本页只出「能不能接、按什么条件接」的结论，不代替报价与订单批准，也不代替财务核销。
//
// 2026-12-10（Q68）：原来这里有三家编好的客户（额度 1,643 万 / 800 千 / 0，账龄四档金额、
// 在途订单 XS-2026-018 / 022 / 031 / 033 / 035，超额度 ¥60,000，责任岗周宁/林明）。
// 库里 credit_policy_revision 0 行、也没有额度与账龄表 —— 信用政策一次都没发布过，
// 所以本页不能给出任何额度、占用或结论，只能说明要算出这些数需要哪几张表。
import React from 'react';
import { AiWorkspaceReview } from '../../../components/chainNav/AiReviewLink';
import './customerCredit.css';
import {useFinanceReality,describeFinance} from '../shared/useFinanceReality';

// 三种判断形态（只描述规则，不带任何金额）
const shapes=[
 {id:'ok',name:'情形一 · 额度内且无逾期',tone:'ok',
  rule:'占用（未收款 + 在途）加本单金额不超过额度，且四档账龄都没有超账期 → 可通过。',
  need:['已发布的信用政策（额度、账期、担保要求）','客户未收款与在途占用的真实金额','按开票日算的四档账龄']},
 {id:'hold',name:'情形二 · 额度内但有逾期',tone:'hold',
  rule:'额度够，但存在超账期或 90 天以上未收 → 有条件通过：先收款或提供担保再放行。',
  need:['同上三项','逾期事实与担保函的原件引用']},
 {id:'stop',name:'情形三 · 无授信或超额度',tone:'stop',
  rule:'没有授信额度与账期，或本单会使占用超过额度 → 不可接：先款后货、降额接单或走担保。',
  need:['授信审批记录（现在没有）','本单金额与当前占用的对比']},
];

export default function CustomerCreditReviewWorkspace(){
 const real=useFinanceReality();
 const [id,setId]=React.useState('ok');
 const shape=shapes.find(x=>x.id===id)||shapes[0];
 return <main className="credit-page">
  <header className="credit-head">
   <div><p className="credit-kicker">销售 / SAL-07 · 信用审核</p><h1>客户信用审核</h1>
    <p className="credit-sub">额度、账龄、占用、例外四项一起看；本页给结论与条件，不代报价/订单批准，也不做收款核销。</p></div>
   <label className="credit-pick">选择判断形态
    <select value={id} onChange={e=>setId(e.target.value)}>{shapes.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select>
   </label>
  </header>

  <section className="credit-verdict" data-tone="stop" aria-live="polite">
   <div><small>本页结论</small><strong>无法判断 · 缺信用政策</strong></div>
   <p>{describeFinance(real,'credit')}</p>
   <dl>
    <div><dt>信用政策</dt><dd>{real.loading?'…':real.creditPolicies} 个</dd></div>
    <div><dt>可识别客户</dt><dd>{real.loading?'…':real.customers} 个</dd></div>
    <div><dt>额度 / 占用</dt><dd>没有政策就没有额度可算</dd></div>
    <div><dt>账龄</dt><dd>没有应收计息记录，算不出四档</dd></div>
   </dl>
  </section>

  <div className="credit-cards">
   <article><small>信用额度</small><strong>未编制</strong><span>credit_policy_revision 无记录</span></article>
   <article><small>已占用</small><strong>未编制</strong><span>没有未收款与在途金额来源</span></article>
   <article><small>可用额度</small><strong>无法计算</strong><span>额度 − 占用 两项都缺</span></article>
   <article><small>最长逾期</small><strong>无记录</strong><span>receivable_interest_run 尚无记录</span></article>
  </div>

  <div className="credit-grid">
   <section className="surface"><h2>账龄结构</h2>
    <table><thead><tr><th>账龄区间</th><th>未收金额</th><th>超账期</th><th>占比</th></tr></thead>
     <tbody><tr><td colSpan={4}>没有应收与账龄数据：需要「按客户按发票日」的应收余额表，本库还没有这张表的记录。</td></tr></tbody></table>
    <p className="credit-note">账龄按开票日计；未开票的在途订单不计入账龄，单独计入占用。</p>
   </section>
   <section className="surface"><h2>占用构成</h2>
    <table><thead><tr><th>来源</th><th>数量</th><th>金额</th></tr></thead>
     <tbody><tr><td colSpan={3}>没有在途订单占用可列：本系统订单全部是 draft 迁移快照，没有「在途」口径。</td></tr></tbody></table>
    <p className="credit-note">在途占用按订单金额计，发货后转未收款；两者不重复计。</p>
   </section>
  </div>

  <section className="surface credit-exceptions"><h2>{shape.name} · 判断规则与所需资料</h2>
   <table><thead><tr><th>判断规则</th><th>落地需要哪些数据</th></tr></thead>
    <tbody><tr><td>{shape.rule}</td><td><ul>{shape.need.map((x,i)=><li key={i}>{x}</li>)}</ul></td></tr></tbody>
   </table>
   <p className="credit-note">规则本身是确定的；算不出来是因为上面这些数据一项都没有，而不是"暂时没算"。</p>
  </section>

  <details className="credit-ai ai-block"><summary><span>AI 辅助核对 · 客户信用</span><small>只核事实，不给信用结论</small></summary>
   <ol><li><strong>对口径：</strong>额度 − 占用 = 可用；占用里未收款与在途分开计，不重复。</li><li><strong>对账龄：</strong>四档合计 = 未收款，标出最长超账期天数。</li><li><strong>对例外：</strong>每条例外都要有事实依据；本单金额是否使占用超额度。</li></ol>
   <AiWorkspaceReview ws="credit" group="sales" role="销售主管"/>
   <p className="credit-note">AI 只做交叉核对与提示；是否赊销由销售主管按权限批准，本页不代签。</p>
  </details>

  <section className="surface credit-boundary">
   <h2>这一页不做什么</h2>
   <ul>
    <li><strong>不批准价格与承诺</strong>：审价与交期承诺在报价单/<a href="#sales-orders">订单与分批交付</a>办理。</li>
    <li><strong>不做收款与核销</strong>：到账、核销与账龄更新在<a href="#finance">资金与债务核销</a>办理。</li>
    <li><strong>不改客户主档</strong>：额度与账期变更走客户主档受控变更，不在本页直接改。</li>
   </ul>
   <p className="credit-note">本次审核结论会随报价/订单一起留痕：谁看的、什么时候、按什么条件放行。</p>
  </section>
 </main>;
}
