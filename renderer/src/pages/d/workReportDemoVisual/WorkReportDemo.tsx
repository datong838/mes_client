// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './workReportDemo.css';

export default function WorkReportDemo() {
  const [draft,setDraft] = useState({quantity:'60',person:'张师傅',material:''});
  const [preview,setPreview] = useState(null);
  const update = (field,value) => {setDraft(previous=>({...previous,[field]:value}));setPreview(null);};
  const adjustQuantity = delta => {const value=Number(draft.quantity);update('quantity',String(Math.max(0,(Number.isFinite(value)?value:0)+delta)));};
  const valid = draft.quantity !== '' && Number(draft.quantity)>0 && draft.person.trim() && draft.material !== '' && Number(draft.material)>=0;
  return <main className="wrd-page">
    <header className="wrd-header"><div><p>生产现场 / 报工草稿</p><h1>填写本次报工</h1><span>填写本次数量和材料用量，预览后可继续核对。</span></div><a href="#production-journey">返回生产跟进</a></header>
    <div className="wrd-notice">以下为本页业务资料，不提交报工或执行真实交班；本页预览不会生成报工单或更新库存。</div>
    <section className="wrd-order"><div><span>生产单</span><strong>SC-2026-026</strong><small>6063 型材 · 挤压工序 · 一车间甲班</small></div><div><span>计划数量</span><strong>100 支</strong><small>挤压工序</small></div><div><span>当前状态</span><strong>草稿未提交</strong><small>填写后预览核对</small></div></section>
    <div className="wrd-layout"><section className="wrd-card"><h2>本次作业</h2><p>填写本次完成数量、作业人员和 6063 铝棒用量；代录人员请在劳动记录中单独登记。</p><div className="wrd-fields"><label>本次完成数量 <span>（支）</span><input type="number" min="1" step="1" inputMode="numeric" value={draft.quantity} onChange={event=>update('quantity',event.target.value)} placeholder="输入本次完成数量" /></label><div className="wrd-quantity-actions" role="group" aria-label="调整本次完成数量"><button type="button" onClick={()=>adjustQuantity(-1)}>− 1 支</button><button type="button" onClick={()=>adjustQuantity(1)}>+ 1 支</button><small>也可直接输入数量。</small></div><label>作业人员<select value={draft.person} onChange={event=>update('person',event.target.value)}><option>张师傅</option><option>李师傅</option><option>王师傅</option></select></label><label>6063 铝棒用量 <span>（千克）</span><input type="number" min="0" step="any" inputMode="decimal" value={draft.material} onChange={event=>update('material',event.target.value)} placeholder="输入本次材料用量" /></label></div><button className="wrd-primary" type="button" onClick={()=>setPreview({...draft})}>预览报工草稿</button>{!valid&&<p className="wrd-hint">{draft.quantity===''?'完成数量尚未填写。':Number(draft.quantity)<=0?'完成数量需大于 0。':''} {draft.material===''?'材料用量尚未填写。':Number(draft.material)<0?'材料用量不能小于 0。':''}</p>}</section>
      <section className="wrd-card wrd-preview" aria-live="polite"><div className="wrd-preview-head"><div><p className="wrd-kicker">生产单 SC-2026-026</p><h2>报工草稿预览</h2></div><span>草稿未提交</span></div>{preview ? <><dl><div><dt>产品 / 工序</dt><dd>6063 型材 / 挤压</dd></div><div><dt>计划数量</dt><dd>100 支</dd></div><div><dt>本次完成数量</dt><dd>{preview.quantity===''?'未填写':`${preview.quantity} 支`}</dd></div><div><dt>作业人员</dt><dd>{preview.person}</dd></div><div><dt>6063 铝棒用量</dt><dd>{preview.material===''?'未填写':`${preview.material} 千克`}</dd></div></dl><div className="wrd-note"><strong>请核对本次填写</strong><p>{valid?'这是预览，不会生成报工单或更新库存。':'尚有内容未填写或需核对；预览不会提交报工。'}</p></div></> : <div className="wrd-empty"><strong>填写后查看预览</strong><p>输入数量、人员和材料用量，再点击“预览报工草稿”。</p></div>}<a href="#reporting">查看报工工作区 →</a><small>进入工作区后请重新选择生产单；页面不会自动带入。</small></section></div>
  </main>;
}
