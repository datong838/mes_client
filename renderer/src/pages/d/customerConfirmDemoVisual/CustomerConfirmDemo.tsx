// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './customerConfirmDemo.css';
import {useWorkspaceState,useWorkspaceNavigationState} from '../customerDemand/WorkspaceSession';

const versions = [
  {id:'v3',label:'第 3 版',status:'已收到意见',drawing:'A-01-03 · 图纸第 3 版',spec:'规格第 3 版 · 壁厚 1.8 ± 0.2 mm',opinion:'客户提出壁厚需按新图纸调整，定尺长度需再次核对。',follow:'产品工程整理调整内容，并与销售核对客户提供的图纸。',date:'2026-11-10'},
  {id:'v4',label:'第 4 版草稿',status:'待内部核对',drawing:'A-01-04 · 图纸第 4 版草稿',spec:'规格第 4 版草稿 · 壁厚 2.0 ± 0.2 mm',opinion:'拟调整内容待客户查看；当前没有新的客户确认意见。',follow:'销售与产品工程核对图纸、规格及定尺长度后，再安排客户查看。',date:'2026-11-25'},
];

export default function CustomerConfirmDemo() {
  const [selected,setSelected] = useWorkspaceState('customer-confirm-version','v4');
  const navigate=useWorkspaceNavigationState();
  const [focus,setFocus] = useState('opinion');
  const [drafts,setDrafts] = useWorkspaceState('customer-confirm-drafts',{}),[preview,setPreview] = useState('');
  const [checked,setChecked] = useWorkspaceState('customer-confirm-checked',{});
  const current = versions.find(item=>item.id===selected);
  return <main className="ccd-page">
    <header className="ccd-header"><div><p>客户与工程 / 资料确认</p><h1>查看客户工程资料</h1><span>选择图纸与规格版本，查看壁厚意见、内部核对与客户确认待办。</span></div><a href="#sales-review-overview">返回销售协同</a></header>
    <div className="ccd-notice">以下为本页业务资料，不提交真实业务。</div>
    <section className="ccd-summary"><div><span>客户</span><strong>华辰制造</strong><small>客户工程资料 · 图纸与规格</small></div><div><span>产品</span><strong>铝型材 A-01</strong><small>图纸与规格</small></div><div><span>当前跟进</span><strong>核对第 4 版草稿</strong><small>内部核对后再安排客户查看</small></div></section>
    <div className="ccd-layout"><section className="ccd-card"><h2>资料版本</h2><p>选择版本查看对应资料和意见。</p><div className="ccd-options" aria-label="资料版本">{versions.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label}</span><small>{item.status} · {item.date}</small><small>本页查看：{Number(!!checked[`${item.id}-drawing`])+Number(!!checked[`${item.id}-spec`])} / 2 项</small></button>)}</div></section>
      <section className="ccd-card ccd-detail" aria-live="polite"><div className="ccd-detail-head"><div><p className="ccd-kicker">铝型材 A-01 / {current.label}</p><h2>{current.label}资料</h2></div><span className="ccd-status">{current.status}</span></div><h3>图纸与规格</h3><dl className="ccd-files"><div><dt>资料日期</dt><dd>{current.date}</dd></div><div><dt>图纸</dt><dd>{current.drawing}</dd></div><div><dt>产品规格</dt><dd>{current.spec}</dd></div></dl><div className="ccd-review"><strong>资料查看记录 · {current.label}</strong>{[['drawing','图纸'],['spec','规格']].map(([key,label])=><label key={key} style={{display:'block',marginTop:8}}><input type="checkbox" checked={!!checked[`${current.id}-${key}`]} onChange={event=>{const value=event.target.checked;setChecked(previous=>({...previous,[`${current.id}-${key}`]:value}));}} /> 已查看{label}</label>)}<small>只标记当前页面查看情况，不代表客户确认。</small></div><details className="ccd-compare" open><summary>对照第 3 版和第 4 版草稿</summary><div className="ccd-compare-grid">{versions.map(version=><article key={version.id}><strong>{version.label}</strong><span>{version.status}</span><p>{version.drawing}</p><p>{version.spec}</p></article>)}</div><p>第 4 版仍待内部核对，尚无新的客户确认意见。</p></details><section className="ccd-review" aria-label="客户工程反馈"><h3>反馈与确认跟进</h3><nav aria-label="跟进视角">{[['opinion','客户意见'],['internal','内部核对'],['todo','确认待办']].map(([id,label])=><button type="button" key={id} aria-pressed={focus===id} onClick={()=>setFocus(id)}>{label}</button>)}</nav><div className="ccd-review-content" aria-live="polite">{focus==='opinion'?<><strong>客户意见 · {current.label}</strong><p>{current.opinion}</p></>:focus==='internal'?<><strong>销售与产品工程核对 · {current.label}</strong><p>{current.follow}</p></>:<><strong>客户确认待办 · {current.label}</strong><p>{current.id==='v3'?'核对客户提出的壁厚和定尺意见，整理修订资料。':'先核对图纸及规格草稿，再安排客户查看；目前尚无新的客户确认。'}</p></>}</div></section><details className="ccd-draft" key={current.id}><summary>填写客户意见草稿</summary><p>针对 {current.label} 填写意见草稿，不替换已有客户意见。</p><label>意见内容<textarea rows="3" value={drafts[current.id]||''} onChange={event=>{const value=event.target.value;setDrafts(previous=>({...previous,[current.id]:value}));setPreview('');}} placeholder="填写待核对的客户意见" /></label><button type="button" onClick={()=>setPreview(current.id)}>预览意见草稿</button>{preview===current.id&&<div className="ccd-draft-preview" role="status"><strong>{current.label} · 意见草稿</strong><p>{drafts[current.id]?.trim()||'尚未填写意见。'}</p><small>仅预览草稿，不发送或提交客户确认。</small></div>}</details><div className="ccd-follow">{current.id==='v3'&&<a href="#drawing-spec-demo" onClick={()=>navigate('role-task-handoff',{
        href:'#drawing-spec-demo',roleName:'产品工程',title:'核对客户图纸',document:current.drawing,
        status:current.status,sourceLabel:'客户工程资料',returnHref:'#customer-confirm-demo',returnLabel:'返回客户工程资料',
      })}>打开第 3 版图纸 →</a>}
      <a href="#customer-engineering">查看工程工作区案例 →</a>
      <small>{current.id==='v4'?'第 4 版仍为草稿，当前资料可在上方对照。':'工程工作区案例用于查看办理方式。'}</small></div></section></div>
  </main>;
}
