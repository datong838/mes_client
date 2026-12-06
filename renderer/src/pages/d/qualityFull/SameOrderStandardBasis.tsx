// @ts-nocheck — 视觉稿移植（八十九节）
import React from 'react';
import './sameOrderStandardBasis.css';
// Render only the verified task snapshot and separately verified submitted result.
// This view neither resolves missing standards nor changes any original receipt.
export default function SameOrderStandardBasis({plan,resultFacts,result}){
 if(!plan)return null;
 const known=resultFacts?.status==='known'&&result;
 return <section className="same-standard-basis" aria-labelledby="same-standard-basis-title">
  <header><div><h3 id="same-standard-basis-title">本单固定检验标准</h3><p>第{plan.revisionNo}版 · 原任务固定采用</p></div><span className="badge">判定依据待补核</span></header>
  <p>以下是开启本次检验时固定的原要求。{known?'实测范围检查已单独保留；尚未形成正式质量判定。':resultFacts?.status==='none'?'尚无已提交检验结果，不能提前判定。':'当前结果读取或原记录待核，不能据旧观察确认质量结论。'}</p>
  {plan.items.map(item=><section key={item.id} className="same-standard-item"><h4>{item.label} · {item.uomLabel}</h4><div className="same-standard-sources">{item.sources.map(source=>{
   const check=known?result.sourceChecks.find(x=>x.criterionSourceId===source.id):null;
   const uses=known?result.assessments.filter(x=>x.criterionSourceId===source.id):[];
   return <article key={source.id}><h5>{source.label.replace(/^合成/,'')}</h5><dl><div><dt>原壁厚要求</dt><dd>{source.lower}—{source.upper}{item.uomLabel}</dd></div><div><dt>原采样要求</dt><dd>至少{source.minimumSampleSize}件{source.required?' · 必检':''}</dd></div><div><dt>本次实测原值</dt><dd>{check?uses.map(x=>x.numericValue).join('、')+item.uomLabel:resultFacts?.status==='none'?'尚无已提交结果':'当前检验结果读取或原记录待核'}</dd></div><div><dt>数值范围检查</dt><dd>{check?(check.failedUses?`${check.failedUses}个用途超限 · ${check.actualSampleSize}件已提交`:`${check.actualSampleSize}件均在范围内`):'待核已提交结果'}</dd></div></dl>{check?.failedUses>0&&<p role="status" className="same-standard-exceedance">{uses.filter(x=>x.result==='fail').map(x=>x.numericValue).join('、')}{item.uomLabel}超出此来源范围，保留原值，待质量判定与后续处置。</p>}</article>;
  })}</div></section>)}
  <section className="same-standard-next" aria-label="固定标准待补核事项"><h4>下一步：质量标准编制岗补核原判定依据</h4><ol><li><strong>原标准解析记录待补核。</strong><details><summary>补核内容</summary><p>取得固定的解析政策、算法版本、编译条件和逐来源采样计划；不能只按两个上下限的交集直接判合格。</p></details></li><li><strong>每条来源的判定参与记录待补核。</strong><details><summary>补核内容</summary><p>核适用规则、强制要求及参与、仅记录、排除或豁免的原决定和批准。原“必检”表示采集要求，不能据此推定强制等级或自行排除车间控制要求。</p></details></li><li><strong>质量检验岗另核当前判定条件。</strong><details><summary>补核内容</summary><p>原标准依据齐备后，另核当前样件集合、完整原值与用途选择、检测人员及校准记录、判定用途权限。</p></details></li></ol><details><summary>原标准确需修订时怎样处理</summary><p>本次结果和原固定标准保持原件。须另走受控修订与独立批准，明确对本批结果的适用处理；发布新版不会自动替换本次检验依据，也不会自动重测或放行。</p></details></section>
  <a className="button" href="#inspection">查看本单原值与逐用途检查</a>
 </section>;
}
