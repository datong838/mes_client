// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './customerConfirm.css';
import {useWorkspaceState,useWorkspaceNavigationState} from '../customerDemand/WorkspaceSession';
import {useSpecVersions} from './useSpecVersions';

export default function CustomerConfirm() {
  const [selected,setSelected] = useWorkspaceState('customer-confirm-version','');
  const navigate=useWorkspaceNavigationState();
  const [focus,setFocus] = useState('opinion');
  const [drafts,setDrafts] = useWorkspaceState('customer-confirm-drafts',{}),[preview,setPreview] = useState('');
  const [checked,setChecked] = useWorkspaceState('customer-confirm-checked',{});
  const {versions, meta, loading, error} = useSpecVersions();
  const current = versions.find(item=>item.id===selected) || versions[0] || null;
  if (!current) {
    return <main className="ccd-page">
      <header className="ccd-header"><div><p>客户与工程 / 资料确认</p><h1>查看客户工程资料</h1><span>选择图纸与规格版本，查看版本差异与内部核对。</span></div><a href="#sales-review-overview">返回销售协同</a></header>
      <div className="ccd-notice">{loading ? '正在读取现有数据规格版本…' : error ? `读取失败：${error}` : '现有数据没有可展示的多版本规格。'}</div>
    </main>;
  }
  return <main className="ccd-page">
    <header className="ccd-header"><div><p>客户与工程 / 资料确认</p><h1>查看客户工程资料</h1><span>选择规格版本，对照最近两版的合金、状态、长度、单重与膜厚。</span></div><a href="#sales-review-overview">返回销售协同</a></header>
    <div className="ccd-notice">版本数据来自现有规格版本表（product_spec_revision）；客户意见与确认记录现有数据没有，页面不编。查看不会修改规格或发布版本。</div>
    <section className="ccd-summary">
      <div><span>客户</span><strong>{meta?.customerCode || '来源缺失'}</strong><small>现有型材.khdm；中文名多数为空</small></div>
      <div><span>产品 / 规格</span><strong>{meta?.productName || '—'}</strong><small>{meta?.specCode || '—'}</small></div>
      <div><span>当前跟进</span><strong>{current.label}</strong><small>{current.status} · 生效 {current.date}</small></div>
    </section>
    <div className="ccd-layout"><section className="ccd-card"><h2>资料版本</h2><p>选择版本查看对应资料和意见。</p><div className="ccd-options" aria-label="资料版本">{versions.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label}</span><small>{item.status} · {item.date}</small><small>本页查看：{Number(!!checked[`${item.id}-drawing`])+Number(!!checked[`${item.id}-spec`])} / 2 项</small></button>)}</div></section>
      <section className="ccd-card ccd-detail" aria-live="polite"><div className="ccd-detail-head"><div><p className="ccd-kicker">{meta?.productName || meta?.specCode || "规格"} / {current.label}</p><h2>{current.label}资料</h2></div><span className="ccd-status">{current.status}</span></div><h3>图纸与规格</h3><dl className="ccd-files"><div><dt>资料日期</dt><dd>{current.date}</dd></div><div><dt>图纸</dt><dd>{current.drawing}</dd></div><div><dt>产品规格</dt><dd>{current.spec}</dd></div></dl><div className="ccd-review"><strong>资料查看记录 · {current.label}</strong>{[['drawing','图纸'],['spec','规格']].map(([key,label])=><label key={key} style={{display:'block',marginTop:8}}><input type="checkbox" checked={!!checked[`${current.id}-${key}`]} onChange={event=>{const value=event.target.checked;setChecked(previous=>({...previous,[`${current.id}-${key}`]:value}));}} /> 已查看{label}</label>)}<small>只标记当前页面查看情况，不代表客户确认。</small></div><details className="ccd-compare" open><summary>最近两版对照（{versions.map(v=>v.label).join(' / ')}）</summary><div className="ccd-compare-grid">{versions.map(version=><article key={version.id}><strong>{version.label}</strong><span>{version.status}</span><p>{version.drawing}</p><p>{version.spec}</p></article>)}</div><p>版本状态取自现有数据 product_spec_revision.status；「客户意见」现有数据没有记录，企业侧核对按最新一版执行。</p></details><section className="ccd-review" aria-label="客户工程反馈"><h3>反馈与确认跟进</h3><nav aria-label="跟进视角">{[['opinion','客户意见'],['internal','内部核对'],['todo','确认待办']].map(([id,label])=><button type="button" key={id} aria-pressed={focus===id} onClick={()=>setFocus(id)}>{label}</button>)}</nav><div className="ccd-review-content" aria-live="polite">{focus==='opinion'?<><strong>客户意见 · {current.label}</strong><p>{current.opinion}</p></>:focus==='internal'?<><strong>销售与产品工程核对 · {current.label}</strong><p>{current.follow}</p></>:<><strong>客户确认待办 · {current.label}</strong><p>{`核对 ${current.label} 的合金、状态、长度、单重与膜厚；客户确认记录现有数据没有，需线下确认。`}</p></>}</div></section><details className="ccd-draft" key={current.id}><summary>填写客户意见草稿</summary><p>针对 {current.label} 填写意见草稿，不替换已有客户意见。</p><label>意见内容<textarea rows="3" value={drafts[current.id]||''} onChange={event=>{const value=event.target.value;setDrafts(previous=>({...previous,[current.id]:value}));setPreview('');}} placeholder="填写待核对的客户意见" /></label><button type="button" onClick={()=>setPreview(current.id)}>预览意见草稿</button>{preview===current.id&&<div className="ccd-draft-preview" role="status"><strong>{current.label} · 意见草稿</strong><p>{drafts[current.id]?.trim()||'尚未填写意见。'}</p><small>仅预览草稿，不发送或提交客户确认。</small></div>}</details><div className="ccd-follow">{current.id==='v3'&&<a href="#drawing-spec-demo" onClick={()=>navigate('role-task-handoff',{
        href:'#drawing-spec-demo',roleName:'产品工程',title:'核对客户图纸',document:current.drawing,
        status:current.status,sourceLabel:'客户工程资料',returnHref:'#customer-confirm-demo',returnLabel:'返回客户工程资料',
      })}>打开{current.label}图纸 →</a>}
      <a href="#customer-engineering">查看工程工作区案例 →</a>
      <small>{current.status==='草稿'?`${current.label}为草稿，尚未发布；当前资料可在上方对照。`:'本版已发布，可在上方对照两版差异。'}</small></div></section></div>
  </main>;
}
