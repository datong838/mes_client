// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import '../documentJourneyVisual/documentSurface.css';
import './importPreviewDemo.css';

const rows = [
   {id:'2',code:'WL-2026-001',name:'6063 铝棒',unit:'千克',status:'有效 · 案例',hint:'物料编号、名称和单位均已填写。'},
   {id:'3',code:'WL-2026-002',name:'包装膜',unit:'未填写',status:'待修正 · 案例',hint:'缺少计量单位，请在原文件中补充后重新核对。'},
   {id:'4',code:'未填写',name:'保护胶带',unit:'卷',status:'待修正 · 案例',hint:'缺少物料编号，请在原文件中补充后重新核对。'},
 ];
const mappings = [['物料编码','物料编号'],['物料名称','物料名称'],['单位','计量单位']];

const importBatches=[
 {id:'imp0442',no:'IMP-2026-0442',name:'物料主数据 · 6063 铝棒',note:'第 3、4 行缺必填项',amount:'待修正 2 行',amountNote:'共 48 行',owner:'数据管理员 吴敏',status:'待修正',tone:'danger'},
 {id:'imp0439',no:'IMP-2026-0439',name:'物料主数据 · 包装材料',note:'列映射正确，待确认后提交',amount:'有效 36 行',amountNote:'待提交',owner:'数据管理员 吴敏',status:'待提交',tone:'warn'},
 {id:'imp0421',no:'IMP-2026-0421',name:'物料主数据 · 标准件',note:'11-06 已导入并核对',amount:'有效 120 行',amountNote:'已入库',owner:'数据管理员 吴敏',status:'已完成',tone:'done'},
];

export default function ImportPreviewDemo() {
  const [selected,setSelected] = useState('2');
  const [filter,setFilter] = useState('all');
  const [active,setActive] = useState('imp0442');
  const [restored,setRestored] = useState(false);
  const [corrections,setCorrections] = useState({'3':'','4':''});
  const visible=rows.filter(item=>filter==='all'||item.status.startsWith('待修正'));
  const current = visible.find(item=>item.id===selected)||visible[0];
  const batch=importBatches.find(item=>item.id===active)||importBatches[0];
  return <main className="ipd-page">
    <header className="ipd-header"><div><p>系统管理 / 资料导入</p><h1>查看物料导入预览</h1><span>核对对照文件的列映射和逐行提示。</span></div><a href="#admin-task-route">返回系统管理路线</a></header>
    <section className="ipd-summary ipd-summary-wide"><div><span>对照文件</span><strong>物料资料对照.xlsx</strong><small>预置业务内容</small></div><div><span>有效行</span><strong>1 行</strong><small>仅为对照校验结果</small></div><div><span>待修正</span><strong>2 行</strong><small>需回到原文件核对</small></div><div><span>当前批次</span><strong>{batch.amount}</strong><small>{batch.owner} · {batch.status}</small></div></section>
    <div className="ipd-batches"><div className="ipd-batches-head"><h2>我的导入待办</h2><span>{importBatches.length} 批</span></div><div className="ipd-batch-list">{importBatches.map(item=><button type="button" key={item.id} aria-pressed={active===item.id} onClick={()=>{setActive(item.id);setRestored(false);}}><span className="ds-no">{item.no}</span><span className="ds-name"><strong>{item.name}</strong><small>{item.note}</small></span><span className="ds-amount">{item.amount}<small>{item.amountNote}</small></span><span className="ds-owner">{item.owner}</span><span className={`ds-state${item.tone?` is-${item.tone}`:''}`}>{item.status}</span></button>)}</div></div>
    <div className="ipd-notice">本次预览与逐行试填不会上传文件、执行导入或修改主数据；未确认的行仍为待修正。</div>
    <div className="ipd-layout"><section className="ipd-card"><h2>列映射</h2><p>左侧文件栏目对应右侧物料资料栏目。</p><dl className="ipd-mappings">{mappings.map(([source,target])=><div key={source}><dt>{source}</dt><dd>→　{target}</dd></div>)}</dl><div className="ipd-note"><strong>导入尚未执行</strong><p>预览与修正提示不代表正式资料已更新。</p></div></section>
      <section className="ipd-card ipd-detail"><div className="ipd-heading"><div><h2>逐行预览</h2><p>选择一行查看校验提示。</p></div><span>共 3 行</span></div><div className="ipd-filters" role="group" aria-label="筛选导入行"><button type="button" aria-pressed={filter==='all'} onClick={()=>setFilter('all')}>全部行</button><button type="button" aria-pressed={filter==='issues'} onClick={()=>setFilter('issues')}>待修正</button></div><div className="ipd-rows" aria-label="导入行">{visible.map(item=><button key={item.id} type="button" aria-pressed={current.id===item.id} onClick={()=>setSelected(item.id)}><span>第 {item.id} 行 · {item.name}</span><small>{item.status}</small></button>)}</div><div className="ipd-row-detail" aria-live="polite"><div className="ipd-detail-head"><h3>第 {current.id} 行</h3><span>{current.status}</span></div><dl><div><dt>物料编号</dt><dd>{current.code}</dd></div><div><dt>物料名称</dt><dd>{current.name}</dd></div><div><dt>计量单位</dt><dd>{current.unit}</dd></div></dl><div className="ipd-hint"><strong>校验提示</strong><p>{current.hint}</p></div>{current.id!=='2'&&<section className="ipd-correction"><h3>试填修正内容</h3><label>{current.id==='3'?'计量单位':'物料编号'}<input value={corrections[current.id]} onChange={event=>setCorrections(previous=>({...previous,[current.id]:event.target.value}))} placeholder={current.id==='3'?'例如：卷':'例如：WL-2026-003'} /></label><div className="ipd-correction-result" role="status"><strong>修正预览 · 第 {current.id} 行</strong><p>{current.id==='3'?'计量单位':'物料编号'}：{corrections[current.id].trim()||'未填写'}</p><small>仅页面预览，原文件及导入状态不变。</small></div></section>}</div><a className="ipd-link" href="#master-imports">查看资料导入工作区 →</a><small className="ipd-foot">进入工作区后请重新选择资料，页面不会自动带入。</small></section></div>
    <section className="ds-card ipd-exceptions"><header className="ds-card-head"><div><h2>例外与结果</h2><p>以下情形各自独立判定，不能用前一步的结果替代。</p></div></header><ul className="ds-notices"><li className="ds-notice is-danger"><strong>逐行修正，不整批覆盖</strong><p>IMP-2026-0442 只有第 3、4 行待修正；第 2 行已通过校验，不因整批重新提交而被改写。</p></li><li className="ds-notice is-warn"><strong>未确认前不写入主数据</strong><p>试填修正内容只在本页显示，原上传批次与主数据均不变，物料 WL-2026-002 尚未建档。</p></li><li className="ds-notice is-info"><strong>整批可恢复</strong><p>批次 {batch.no} 保留原上传记录；如需放弃本次导入，可由数据管理员整批恢复，恢复后回到导入前状态。</p></li><li className="ds-notice is-warn"><strong>缺单位不按千克补齐</strong><p>包装膜缺计量单位时保持空缺并标为待修正，不默认按千克或卷代入。</p></li></ul></section>
  </main>;
}
