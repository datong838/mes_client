// @ts-nocheck — 视觉稿移植（2026-12-07）：src/domains/customerCredit/CustomerCreditReviewWorkspace.jsx
// 客户信用审核：额度 / 账龄 / 占用 / 例外清单。
// 口径：本页只出「能不能接、按什么条件接」的结论，不代替报价与订单批准，也不代替财务核销。
//
// 移植差异仅两处：import 路径（../../shared/AiReviewLink.jsx → chainNav/AiReviewLink），
// 以及 .jsx → .ts。页面逻辑与文案逐行保持一致，双站全文可比。
import React from 'react';
import { AiWorkspaceReview } from '../../../components/chainNav/AiReviewLink';
import './customerCredit.css';

const customers={
 'CUS-A':{
  name:'华辰制造', code:'CUS-2026-0041', level:'A 类 · 年度框架客户', term:'账期 60 天', limit:16430000,
  open:7337772, inTransit:2518937,
  aging:[['0—30 天',3723645,0],['31—60 天',2299899,0],['61—90 天',985671,0],['90 天以上',328557,45]],
  transit:[['XS-2026-018 第二批','8.0 吨','¥1,007,575'],['XS-2026-022 交期调整中','6.0 吨','¥755,681'],['其他在办订单 3 张','—','¥755,681']],
  exceptions:[
   ['逾期','90 天以上未收 ¥328,557，最长超账期 45 天','先收回或提供担保后再放行新单'],
   ['担保','框架协议约定年度担保 ¥1,478,506，当前未续签','续签担保或按单笔特批'],
   ['账龄结构','61—90 天 ¥985,671 占比 13.4%，高于内控 10%','关注回款节奏，不阻断本单'],
  ],
  apply:{order:'XS-2026-031',qty:'109.5 吨',price:29500,note:'客户追加 44 吨后再次追加 65.5 吨，合并为 109.5 吨分批'},
 },
 'CUS-B':{
  name:'明远门窗', code:'CUS-2026-0058', level:'B 类 · 常规客户', term:'账期 30 天', limit:800000,
  open:640000, inTransit:220000,
  aging:[['0—30 天',400000,0],['31—60 天',240000,12],['61—90 天',0,0],['90 天以上',0,0]],
  transit:[['XS-2026-024 待确认','5 吨','¥148,000'],['其他在办订单 2 张','—','¥72,000']],
  exceptions:[
   ['超额度','已占用 ¥860,000，超额度 ¥60,000','先收款或降额接单'],
   ['逾期','31—60 天 ¥240,000，超账期 12 天','暂停新单，等回款'],
  ],
  apply:{order:'XS-2026-033',qty:'10 吨',price:29300,note:'常规补单，客户要求本月内交付'},
 },
 'CUS-C':{
  name:'远航科技', code:'CUS-2026-0072', level:'新客户 · 无授信', term:'未定账期', limit:0,
  open:0, inTransit:0,
  aging:[['0—30 天',0,0],['31—60 天',0,0],['61—90 天',0,0],['90 天以上',0,0]],
  transit:[['—','—','—']],
  exceptions:[
   ['无授信','无历史交易、无授信额度与账期','先款后货，或走信保/担保'],
   ['资料','营业执照与开票资料已收，法人授权书未到','补齐授权书再建档'],
  ],
  apply:{order:'XS-2026-035',qty:'6 吨',price:29700,note:'首单，客户希望月结 30 天'},
 },
};
const money=n=>'¥'+n.toLocaleString('zh-CN');
const verdict=(c)=>{
 const used=c.open+c.inTransit, available=c.limit-used, need=c.apply.qty?Number(c.apply.qty.replace(/[^\d.]/g,''))*c.apply.price:0;
 const overLimit=used+need>c.limit, over90=c.aging[3][1]>0, overdue=c.aging.some(a=>a[2]>0);
 if(c.limit===0)return {tone:'stop',label:'不可接 · 无授信',why:'无授信额度与账期，需先款后货或提供担保',need,available,used};
 if(overLimit)return {tone:'stop',label:'不可接 · 超额度',why:`本单 ${money(need)} 会使占用超过额度 ${money(c.limit)}`,need,available,used};
 if(over90||overdue)return {tone:'hold',label:'有条件通过',why:'额度内，但存在逾期或超账期，需先收款/担保',need,available,used};
 return {tone:'ok',label:'可通过',why:'额度与账龄均在内控范围内',need,available,used};
};
export default function CustomerCreditReviewWorkspace(){
 const [id,setId]=React.useState('CUS-A');
 const c=customers[id], v=verdict(c), used=v.used, available=c.limit-used;
 const agingTotal=c.aging.reduce((s,a)=>s+a[1],0);
 return <main className="credit-page">
  <header className="credit-head">
   <div><p className="credit-kicker">销售 / SAL-07 · 信用审核</p><h1>客户信用审核</h1>
    <p className="credit-sub">额度、账龄、占用、例外四项一起看；本页给结论与条件，不代报价/订单批准，也不做收款核销。</p></div>
   <label className="credit-pick">审核客户
    <select value={id} onChange={e=>setId(e.target.value)}>{Object.entries(customers).map(([k,x])=><option key={k} value={k}>{x.name} · {x.code}</option>)}</select>
   </label>
  </header>


  <section className="credit-verdict" data-tone={v.tone} aria-live="polite">
   <div><small>本单结论</small><strong>{v.label}</strong></div>
   <p>{v.why}</p>
   <dl><div><dt>申请单</dt><dd>{c.apply.order}</dd></div><div><dt>申请量</dt><dd>{c.apply.qty}</dd></div><div><dt>本单金额</dt><dd>{v.need?money(v.need):'—'}</dd></div><div><dt>本次审核后占用</dt><dd>{money(used+v.need)} / 额度 {c.limit?money(c.limit):'未授信'}</dd></div></dl>
  </section>

  <div className="credit-cards">
   <article><small>信用额度</small><strong>{c.limit?money(c.limit):'未授信'}</strong><span>{c.level} · {c.term}</span></article>
   <article><small>已占用</small><strong>{money(used)}</strong><span>未收款 {money(c.open)} ＋ 在途 {money(c.inTransit)}</span></article>
   <article data-tone={available<0?'bad':''}><small>可用额度</small><strong>{money(available)}</strong><span>{v.need?(available>=v.need?'够本单':'不足本单 '+money(v.need-available)):'尚未提交申请'}</span></article>
   <article><small>最长逾期</small><strong>{Math.max(...c.aging.map(a=>a[2]))} 天</strong><span>90 天以上 {money(c.aging[3][1])}</span></article>
  </div>

  <div className="credit-grid">
   <section className="surface"><h2>账龄结构</h2>
    <table><thead><tr><th>账龄区间</th><th>未收金额</th><th>超账期</th><th>占比</th></tr></thead>
     <tbody>{agingTotal===0?<tr><td colSpan={4}>无历史交易，暂无应收与账龄；首单按先款后货或担保办理。</td></tr>:<>{c.aging.map(([name,amt,late])=><tr key={name}><td>{name}</td><td>{money(amt)}</td><td className={late>0?'credit-late':''}>{late>0?late+' 天':'—'}</td><td>{((amt/agingTotal*100).toFixed(1)+'%')}</td></tr>)}
      <tr className="credit-total"><td>合计未收款</td><td>{money(agingTotal)}</td><td colSpan={2}>{agingTotal===c.open?'与已占用中的未收款一致':'与未收款不一致，需核'}</td></tr></>}
     </tbody></table>
    <p className="credit-note">账龄按开票日计；未开票的在途订单不计入账龄，单独计入占用。</p>
   </section>
   <section className="surface"><h2>占用构成</h2>
    <table><thead><tr><th>来源</th><th>数量</th><th>金额</th></tr></thead>
     <tbody>{c.transit.filter(([name])=>name!=='—').map(([name,qty,amt])=><tr key={name}><td>{name}</td><td>{qty}</td><td>{amt}</td></tr>)}
      {used===0&&<tr><td colSpan={3}>无在途订单占用</td></tr>}
      <tr><td>未收款（已开票）</td><td>—</td><td>{money(c.open)}</td></tr>
      <tr className="credit-total"><td>占用合计</td><td>—</td><td>{money(used)}</td></tr>
     </tbody></table>
    <p className="credit-note">在途占用按订单金额计，发货后转未收款；两者不重复计。</p>
   </section>
  </div>

  <section className="surface credit-exceptions"><h2>例外清单（{c.exceptions.length} 项）</h2>
   <table><thead><tr><th>类型</th><th>事实</th><th>建议动作</th></tr></thead>
    <tbody>{c.exceptions.map(([type,fact,act])=><tr key={type+fact}><td><span className="credit-tag">{type}</span></td><td>{fact}</td><td>{act}</td></tr>)}</tbody>
   </table>
   <p className="credit-note">例外汇总只列已核事实；没有事实的"感觉"不写进来。</p>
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
