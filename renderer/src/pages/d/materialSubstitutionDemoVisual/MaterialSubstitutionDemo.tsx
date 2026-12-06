// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './materialSubstitutionDemo.css';

const materials = [
  {id:'original',label:'原材料',name:'6063 铝棒 A',version:'用料清单第 3 版',scope:'铝型材 A-01 · 现行在制任务',status:'现行版本 · 已生效',detail:'现有在制任务按用料清单第 3 版核对 6063 铝棒 A 的规格与质量条件。',next:'查看原用料资料，核对当前生产任务。'},
  {id:'draft',label:'拟替代材料',name:'6063 铝棒 B',version:'用料清单第 4 版草稿',scope:'拟用于铝型材 A-01 · 具体范围待确认',status:'待确认 · 未生效',detail:'拟替代材料的规格、质量条件和适用范围尚待相关岗位核对。',next:'由产品工程、质量和计划岗位核对后再讨论后续安排。'},
];

export default function MaterialSubstitutionDemo() {
  const [selected,setSelected] = useWorkspaceState('material-substitution-selected','original'),[draft,setDraft]=useWorkspaceState('material-substitution-draft',{reason:'',scope:''}),[preview,setPreview]=useWorkspaceState('material-substitution-preview',false);
  const current = materials.find(item=>item.id===selected);
  return <main className="msd-page">
    <header className="msd-header"><div><p>产品工程 / 材料替代</p><h1>查看材料替代对照</h1><span>对照用料清单第 3 版（原材料）与第 4 版草稿（拟替代），查看版本与适用范围；在制任务继续按原版跟进。</span></div><a href="#engineering-journey">返回工程跟进</a></header>
    <div className="msd-notice">材料、版本与范围取自第 4 版草稿，待核对。</div>
    <section className="msd-summary"><div><span>产品</span><strong>铝型材 A-01</strong><small>材料替代 · 第 4 版草稿</small></div><div><span>原材料</span><strong>6063 铝棒 A</strong><small>用料清单第 3 版</small></div><div><span>拟替代材料</span><strong>6063 铝棒 B</strong><small>第 4 版草稿 · 待确认</small></div></section>
    <div className="msd-layout"><section className="msd-card"><h2>选择材料</h2><p>分别查看现行版本与未生效草稿。</p><div className="msd-options" aria-label="材料对照">{materials.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label}</span><small>{item.name}</small></button>)}</div><details className="msd-impact"><summary>并列核对材料版本</summary><div className="msd-facts">{materials.map(item=><div key={item.id}><dt>{item.label} · {item.name}</dt><dd>{item.version}</dd><p>{item.scope}</p><small>{item.status}</small></div>)}</div></details><div className="msd-reminder"><strong>在制任务</strong><p>在制任务仍按用料清单第 3 版跟进，未生效草稿不改动在制任务。</p></div></section>
      <section className="msd-card msd-detail" aria-live="polite"><div className="msd-detail-head"><div><p className="msd-kicker">铝型材 A-01 / {current.label}</p><h2>{current.name}</h2></div><span>{current.status}</span></div><dl className="msd-facts"><div><dt>资料版本</dt><dd>{current.version}</dd></div><div><dt>适用范围</dt><dd>{current.scope}</dd></div></dl><div className="msd-description"><strong>材料说明</strong><p>{current.detail}</p></div>{selected==='draft'&&<section className="msd-draft"><h3>填写替代草稿</h3><p>原材料：6063 铝棒 A；拟替代：6063 铝棒 B。</p><label>替代原因<textarea rows="3" value={draft.reason} onChange={event=>{setDraft(previous=>({...previous,reason:event.target.value}));setPreview(false);}} placeholder="填写拟替代原因" /></label><label>拟适用范围<input value={draft.scope} onChange={event=>{setDraft(previous=>({...previous,scope:event.target.value}));setPreview(false);}} placeholder="填写产品或任务范围" /></label><button type="button" onClick={()=>setPreview(true)}>预览替代草稿</button>{preview&&<div className="msd-draft-preview" role="status"><strong>替代草稿 · 未生效</strong><p>原材料：6063 铝棒 A</p><p>拟替代：6063 铝棒 B</p><p>原因：{draft.reason.trim()||'未填写'}</p><p>范围：{draft.scope.trim()||'未填写'}</p><small>预览不写入正式资料，不提交或更改用料。</small></div>}</section>}<details className="msd-impact" open><summary>查看替代事项与待核岗位</summary><ul><li><strong>产品工程：</strong>核对拟替代材料的规格及用料清单。</li><li><strong>质量：</strong>核对材料的质量条件。</li><li><strong>计划：</strong>核对拟适用的产品或任务范围。</li></ul><p>在制任务继续按原资料跟进；拟替代内容尚待确认。</p></details><div className="msd-next"><h3>下一步</h3><p>{current.next}</p><a href="#engineering-change">查看工程变更工作区 →</a><small>进入工作区后请重新选择资料，页面不会自动带入。</small></div></section></div>
  </main>;
}
