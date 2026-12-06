// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './quantityUnitReview.css';

const materials = [{id:'profile',name:'6063 型材',unit:'支',hint:'型材数量以整数支数填写。'}, {id:'bar',name:'6063 铝棒',unit:'千克',hint:'铝棒重量最多填写两位小数。'}];

export default function QuantityUnitReview() {
  const [selected,setSelected] = useState('profile');
  const [quantity,setQuantity] = useState('');
  const [preview,setPreview] = useState(null);
  const [touched,setTouched] = useState(false);
  const current = materials.find(item=>item.id===selected);
  const pattern = selected==='profile'?/^\d+$/:/^\d+(\.\d{1,2})?$/;
  const valid = quantity!=='' && pattern.test(quantity) && Number(quantity)>0 && Number.isFinite(Number(quantity));
  const choose = id => {setSelected(id);setQuantity('');setPreview(null);setTouched(false);};
  const error = quantity===''?'请填写数量。':selected==='profile'?'请输入大于 0 的整数支数。':'请输入大于 0、最多两位小数的千克数。';
  return <main className="qur-page">
    <header className="qur-header"><div><p>设计基础 / 数量与单位</p><h1>填写物料数量</h1><span>选择物料后，按对应单位填写并预览。</span></div><a href="#design-overview">返回设计总览</a></header>
    <div className="qur-notice">单位随物料固定，切换物料不进行单位换算，也不会提交数据。</div>
    <div className="qur-layout"><section className="qur-card"><h2>选择物料</h2><p>切换物料后重新填写数量。</p><div className="qur-options" aria-label="可选物料">{materials.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>choose(item.id)}><span>{item.name}</span><small>单位：{item.unit}</small></button>)}</div><label className="qur-field">数量 <span>（{current.unit}）</span><input type="text" inputMode={selected==='profile'?'numeric':'decimal'} value={quantity} aria-invalid={touched&&!valid} aria-describedby="qur-help" onBlur={()=>setTouched(true)} onChange={event=>{setQuantity(event.target.value);setPreview(null);}} placeholder={`输入${current.unit}数`} /></label><p id="qur-help" className={touched&&!valid?'qur-error':'qur-hint'}>{touched&&!valid?error:current.hint}</p><button className="qur-primary" type="button" onClick={()=>{setTouched(true);if(valid)setPreview({name:current.name,unit:current.unit,quantity});}}>预览数量</button></section>
      <section className="qur-card qur-preview" aria-live="polite"><div className="qur-preview-head"><div><p className="qur-kicker">物料数量 / 填写预览</p><h2>填写预览</h2></div><span>未提交</span></div>{preview ? <><dl><div><dt>物料</dt><dd>{preview.name}</dd></div><div><dt>数量</dt><dd>{preview.quantity} {preview.unit}</dd></div></dl><div className="qur-note"><strong>单位按物料显示</strong><p>本页只展示填写结果，不进行换算或提交。</p><a href="#material-selector-review">查看物料选择 →</a><small>各页面独立查看，进入后请重新选择物料。</small></div></> : <div className="qur-empty"><strong>填写后查看预览</strong><p>选择物料并输入有效数量，再点击“预览数量”。</p></div>}</section></div>
  </main>;
}
