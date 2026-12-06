// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './designAttachments.css';

const rows=[
 {id:'s1',no:'CG-2026-018',object:'采购到货 · 华辰铝业 6063 铝棒',state:'空列表',tone:'info',owner:'收货员 周敏',scope:'本厂 · 本月到货',due:'11-14 16:00',duty:'按单号重查到货差异',qty:'1,000 千克',sub:'到货差异核对',
  note:'暂收不等于已入库；清除条件后重查，岗位与状态条件保留。',action:'打开收货工作区',href:'#warehouse'},
 {id:'s2',no:'SH-2026-016',object:'收货单 · 8 吨铝棒到货明细',state:'加载中',tone:'info',owner:'收货员 周敏',scope:'本厂 · 收货单',due:'11-14 17:30',duty:'读取到货行与暂收数量',qty:'8 吨',sub:'暂收数量核对',
  note:'读取完成前不录实收数量；暂收不等于已入库。',action:'打开收货工作区',href:'#warehouse'},
 {id:'s3',no:'GZ-2026-011',object:'工资条 · 本人当月明细',state:'范围受限',tone:'warning',owner:'人事/薪资专员',scope:'仅本人可见',due:'11-15 10:00',duty:'核对本人可见范围',qty:'1 份',sub:'范围外金额记录',
  note:'只限本人查看；管理员看到的仍是范围受限，不显示范围外金额。',action:'打开人事薪资',href:'#people-journey'},
 {id:'s4',no:'BG-2026-021',object:'报工单 · 氧化线 96 支',state:'离线待同步',tone:'warning',owner:'班组长 何强',scope:'本机暂存',due:'11-14 18:00',duty:'恢复网络后核对回执',qty:'96 支',sub:'本班报工记录',
  note:'待同步不等于已报工成功；恢复后需核对系统回执。',action:'打开报工工作区',href:'#reporting'},
 {id:'s5',no:'CG-2026-018',object:'采购明细批量导入 · 12 行',state:'部分成功',tone:'warning',owner:'采购员 赵鹏',scope:'本厂 · 采购明细',due:'11-15 09:00',duty:'修正 3 行失败内容',qty:'12 行',sub:'失败行清单',
  note:'9 行成功不等于整单提交；失败行单独修正，成功行不重复生成。',action:'打开采购单',href:'#purchase-order'},
 {id:'s6',no:'BG-2026-112',object:'报工提交回执 · 已提交',state:'结果未知',tone:'danger',owner:'生产主管 郑浩',scope:'本班报工',due:'11-14 20:00',duty:'查看原回执再决定',qty:'1 笔',sub:'原提交回执',
  note:'结果未知时先查回执，不重复提交，也不按已成功计算当班产量。',action:'打开生产任务',href:'#production'},
 {id:'s7',no:'WJ-2026-008',object:'检验标准附件 · 来料检验标准.pdf',state:'失败后恢复',tone:'success',owner:'文控员 孙倩',scope:'文控 · 现行版本',due:'11-16 11:00',duty:'核对版本与用途后提交审阅',qty:'680 KB',sub:'附件版本记录',
  note:'重试沿用原文件名与用途，不重复建档；上传未完成前不替换已发布版本。',action:'打开文件审阅',href:'#document-review'},
 {id:'s8',no:'BJ-2026-014',object:'报价单 · 华辰制造 12 吨',state:'超时重新登录',tone:'warning',owner:'销售业务员 林悦',scope:'本人草稿',due:'11-15 14:00',duty:'登录后确认未保存内容',qty:'12 吨',sub:'未保存内容记录',
  note:'登录后回到原单据，未保存内容需再次确认。',action:'打开报价单',href:'#quotation'},
];
const stateOptions=['全部状态','空列表','加载中','范围受限','离线待同步','部分成功','结果未知','失败后恢复','超时重新登录'];

export default function DesignAttachments({onBack}) {
 const [status,setStatus]=useState('全部状态');
 const [keyword,setKeyword]=useState('');
 const [selected,setSelected]=useState(rows[0].id);
 const [attachment,setAttachment]=useState('empty');
 const list=rows.filter(r=>(status==='全部状态'||r.state===status)&&(!keyword.trim()||`${r.no}${r.object}${r.owner}${r.scope}`.toLowerCase().includes(keyword.trim().toLowerCase())));
 const current=list.find(r=>r.id===selected)||list[0];
 const pick=setSelected;
 const reset=()=>{setStatus('全部状态');setKeyword('');setSelected(rows[0].id);};
 const open=href=>{window.location.hash=href;};
 const detailLines=current?[[current.no+'-1',current.object,current.qty,current.state,current.tone],[current.no+'-2',current.sub,'1 项','待办理','info']]:[];
 return <main className="si-page">
  <header className="si-header"><div><p>工作界面 / 附件</p><h1>附件与上传</h1><span>按单据查看八类界面状态，选中行查看办理明细。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#design-overview')}>返回常用界面</button></header>
  <section className="si-section" aria-label="附件交互情形">
   <h2>检验标准附件 · WJ-2026-008</h2>
   <p>{attachment==='empty'?'选择案例文件，查看失败和重试的反馈。':'来料检验标准.pdf · 680 KB'}</p>
   <p role="status">{{
    empty:'尚未选择文件',ready:'文件待核对',failed:'上传失败：网络中断，已保留文件信息',
    recovered:'重试通过：文件待审阅，现行版本继续使用',
   }[attachment]}</p>
   <div className="si-actions">
    {attachment==='empty'&&<button type="button" onClick={()=>setAttachment('ready')}>选择案例附件</button>}
    {attachment==='ready'&&<button type="button" onClick={()=>setAttachment('failed')}>上传失败情形</button>}
    {attachment==='failed'&&<button type="button" onClick={()=>setAttachment('recovered')}>重试原附件</button>}
    {attachment!=='empty'&&<button type="button" onClick={()=>setAttachment('empty')}>移除案例附件</button>}
   </div>
  </section>
  <section className="si-section" aria-label="状态实例表">
   <div className="si-bar"><h2>状态实例</h2><span className="si-count" aria-live="polite">共 {list.length} 条</span></div>
   <div className="si-filter">
    <label>状态<select value={status} onChange={e=>setStatus(e.target.value)}>{stateOptions.map(t=><option key={t}>{t}</option>)}</select></label>
    <label>单号／对象<input value={keyword} onChange={e=>setKeyword(e.target.value)} placeholder="输入单号或对象"/></label>
    <button type="button" onClick={reset}>重置</button>
   </div>
   <div className="si-table-wrap"><table className="si-table"><thead><tr><th>单据号</th><th>业务对象</th><th>状态</th><th>责任岗位</th><th>可见范围</th><th>操作</th></tr></thead><tbody>{list.map(r=><tr key={r.id} className={current?.id===r.id?'is-selected':''} onClick={()=>pick(r.id)}>
    <td data-label="单据号"><strong>{r.no}</strong></td><td data-label="业务对象">{r.object}</td>
    <td data-label="状态"><span className="si-badge" data-tone={r.tone}>{r.state}</span></td><td data-label="责任岗位">{r.owner}</td><td data-label="可见范围">{r.scope}</td>
    <td data-label="操作"><button type="button" className="si-link" onClick={e=>{e.stopPropagation();pick(r.id);}}>查看 →</button></td>
   </tr>)}</tbody></table></div>
   {list.length===0&&<div className="si-empty"><strong>当前条件下没有单据</strong>清除单号或状态条件后重新查询。<button type="button" onClick={reset}>清除条件</button></div>}
   <p className="si-note">状态为界面呈现口径：暂收不等于已入库、待同步不等于已报工成功、结果未知不重复提交，办理以对应工作区记录为准。</p>
  </section>
  {current&&<section className="si-section" aria-label="单据办理明细" aria-live="polite">
   <div className="si-detail-head"><div><span className="si-docno">单据号 {current.no}</span><h2>{current.object}</h2></div><span className="si-badge" data-tone={current.tone}>{current.state}</span></div>
   <dl className="si-fieldgrid">{[
    ['关联单据',current.no],['业务对象',current.object],['责任岗位',current.owner],
    ['可见范围',current.scope],['交期',current.due],['当前办理',current.duty],
   ].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
   <div className="si-subhead"><h3>办理明细</h3><span>共 {detailLines.length} 条</span></div>
   <div className="si-table-wrap"><table className="si-table"><thead><tr><th>行号</th><th>对象</th><th>数量</th><th>状态</th><th>操作</th></tr></thead><tbody>{detailLines.map(([no,obj,qty,st,tone])=><tr key={no}>
    <td data-label="行号"><strong>{no}</strong></td><td data-label="对象">{obj}</td><td data-label="数量">{qty}</td>
    <td data-label="状态"><span className="si-badge" data-tone={tone}>{st}</span></td>
    <td data-label="操作"><button type="button" className="si-link" onClick={()=>open(current.href)}>打开 →</button></td>
   </tr>)}</tbody></table></div>
   <p className="si-note">{current.note}</p>
   <footer className="si-actions">
    <button type="button" onClick={()=>open(current.href)}>{current.action} →</button>
   </footer>
  </section>}
 </main>;
}
