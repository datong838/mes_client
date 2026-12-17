// @ts-nocheck — 视觉稿移植（九十五节）
import React,{useState} from 'react';
import './shopStartCheck.css';
import {useShopStartCheck} from './useShopStartCheck';

/**
 * 生产开工前核对
 *
 * 设计的 3 个核对项（人员 / 设备 / 材料）保持不变；
 * 其中「设备」「材料」接老库真实计数（pubsbxx / clxx），「模具在册」并进材料项附注；
 * **「当班人员」老库没有任何来源** → 如实写「来源缺失」，不拿别的数凑。
 */
export default function ShopStartCheck(){
 const {by,loading,error}=useShopStartCheck();
 // 2026-12-10 Q68：生产单与产品数量原来写死；改为读最近的真实生产单（page/mobile-tasks-reality）。
 const [order,setOrder]=useState(null);
 React.useEffect(()=>{let alive=true;fetch('/api/tnet/page/mobile-tasks-reality',{headers:{Accept:'application/json'}})
   .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
   .then(d=>{if(alive)setOrder((d?.orders||[])[0]||null);})
   .catch(()=>{});
  return()=>{alive=false;};},[]);
 const eq=by('EQ'), mold=by('MOLD'), mat=by('MAT');
 const checks=[
  {id:'people',name:'人员',detail:'来源缺失（现有数据没有当班人员核对数据）'},
  {id:'equipment',name:'设备',detail: loading?'正在读取设备台账…': error?`设备台账读取失败：${error}`: eq?`${eq.name} · ${eq.detail}`:'设备台账无记录'},
  {id:'material',name:'材料',detail: loading?'正在读取物料台账…': error?`物料台账读取失败：${error}`: `${mat?`${mat.name} · ${mat.detail}`:'物料台账无记录'}${mold?`；${mold.name} · ${mold.detail}`:''}`},
 ];
 const [checked,setChecked]=useState([]);
 const toggle=id=>setChecked(previous=>previous.includes(id)?previous.filter(item=>item!==id):[...previous,id]);
 return <main className="ssc-page"><header className="ssc-head"><div><p>生产现场 / 开工准备</p><h1>生产开工前核对</h1><span>逐项查看人员、设备和材料准备情况。</span></div><a href="#production-journey">返回生产跟进</a></header>
 <p className="ssc-note">参考业务对照；勾选仅用于本页预览，不开始生产，也不改变实际准备状态。设备与材料两行取自现有数据真实计数，人员一行现有数据没有来源。</p>
 <section className="ssc-summary"><div><span>生产单</span><strong>{order?.orderNo||'未取得'}</strong></div><div><span>产品与数量</span><strong>{order?`${order.itemName||order.itemCode} · 计划 ${Number(order.plannedQty||0).toLocaleString("zh-CN")}`:'未取得'}</strong></div><div><span>计划设备</span><strong>{eq?.name||'待核（设备台账）'}</strong></div></section>
 <section className="ssc-card"><div className="ssc-title"><div><h2>准备核对</h2><p>点击项目记录本页的核对情况。</p></div><strong aria-live="polite">{checked.length} / {checks.length} 项</strong></div>
 <div className="ssc-list">{checks.map(item=><label key={item.id} className={checked.includes(item.id)?'is-checked':''}><input type="checkbox" checked={checked.includes(item.id)} onChange={()=>toggle(item.id)}/><span><strong>{item.name}</strong><small>{item.detail}</small></span><em>{checked.includes(item.id)?'本页已勾选':'待核对'}</em></label>)}</div>
 <div className="ssc-progress" role="status"><strong>{checked.length===checks.length?'本页核对项已勾选':'仍有核对项待查看'}</strong><p>现场状态和正式开工需在对应工作区另行核对。</p></div></section></main>}
