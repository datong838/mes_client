// @ts-nocheck — 视觉稿移植（九十一节）
import React from 'react';
import {canonical} from './governanceModel';
const content=({idempotencyKey,...body})=>body;
export default function GovernanceInputBasis({request,fixtureKey,effect,history,pending}){
 if(pending)return <section className="cg-input-basis cg-input-changed" aria-label="当前填写与原输入"><h3>本次办理结果待核</h3><p>请只查询同一次原尝试。当前填写已保留，过去的原回执不表示这次已经成功。</p></section>;
 const original=history.find(h=>h.fixtureKey===fixtureKey&&h.effect===effect);
 if(!original)return <section className="cg-input-basis" aria-label="当前填写与原输入"><h3>本任务尚无已知原办理结果</h3><p>当前填写与查阅资料不代表已经保存、通过审核或正式生效。其他任务的原回执不替代本任务。</p></section>;
 const same=canonical(content(request))===canonical(content(original.request));
 return <section className={`cg-input-basis${same?'':' cg-input-changed'}`} aria-label="当前填写与原输入"><h3>{same?'当前填写与本任务上次原输入相同':'当前填写与本任务上次原输入不同'}</h3><p>{same?'上次原结果仍按当时输入解释，继续办理前须核当前条件。':'上次原结果继续保留；当前填写没有由该原回执确认。'}</p><p>这里只对照填写内容；来源是否完整、当前岗位许可和批准效力仍须分别核对。草稿、校验报告、独立审核与正式发布各有原结果。</p></section>;
}
