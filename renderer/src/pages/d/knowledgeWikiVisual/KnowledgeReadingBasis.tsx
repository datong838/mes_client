// @ts-nocheck — 视觉稿移植（九十节）
import React from 'react';
const kinds={historical_reference:'历史参考',product_candidate:'产品候选资料',enterprise_policy:'企业制度',sop:'操作规程',case:'经验案例',faq:'常见问题',training:'培训资料'};
function factoryTime(value){
 const date=new Date(value);
 return Number.isNaN(date.getTime())?'原时间未填完整':new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(date);
}
export default function KnowledgeReadingBasis({body}){
 return <section className="wikiui-reading-basis" aria-label="本修订的适用说明">
  <dl>
   <div><dt>知识性质</dt><dd>{kinds[body.kind]||'按文章原版核对'}</dd></div>
   <div><dt>适用岗位与范围</dt><dd>{body.applicability}</dd></div>
   <div className="wikiui-reading-window"><dt>原文注明的适用时段 · 北京时间</dt><dd><time dateTime={body.from}>{factoryTime(body.from)}</time><span>至</span><time dateTime={body.until}>{factoryTime(body.until)}</time></dd></div>
  </dl>
 </section>;
}
