// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './taskPreparation.css';
import {useTaskPreparation} from './useTaskPreparation';

/**
 * 生产任务准备情况
 *
 * 真实来源：/api/tnet/page/task-preparation
 *   列表模式拿一张真实的「待备产」单（有订货量、完工 0，实测 35 张），
 *   再按 orderNo 取该单的三项核对真实计数：
 *     资料 = 订单明细行数 + 已排产工艺行数（工艺 0 道 = 还没排产，这正是「待备产」的原因）
 *     设备 = pubsbxx 在用 / 总台数
 *     人员 = employee 在职人数
 * 版式不变；设备与人员是**全局计数**，页面写明「不是本单专属占用」。
 */
export default function TaskPreparation({onBack}){
 const {order, check, loading, error} = useTaskPreparation();
 const [selected,setSelected]=useState('documents');
 const [notes,setNotes]=useState({});const [shown,setShown]=useState({});
 const no = order?.orderNo || '';
 const src = loading ? '正在读取现有待备产单…' : error ? `读取失败：${error}` : '';
 const items = [
  {id:'documents',name:'生产资料',
   status: check ? (check.docReady ? '资料齐' : '工艺未排') : '待核对',
   detail: check
     ? `本单订单明细 ${check.orderLines} 行；已排产工艺 ${check.routeSteps} 道。${check.routeSteps===0?'工艺还没排，所以这一单还停在「待备产」。':'工艺已排，可交班组核对适用资料。'}`
     : (src || '待核对'),
   owner:'产品工程师',
   next:'工程岗位确认本次适用资料后交班组查看。',
   checks: check
     ? [`订单明细 ${check.orderLines} 行（现有客户订单行 按单号统计）。`,`已排产工艺 ${check.routeSteps} 道（khddcpzpgxb 按单号统计）；0 道表示未排产。`]
     : ['正在核对订单明细与工艺路线。'],
   href:'#engineering-bundle',action:'查看工艺与用料'},
  {id:'equipment',name:'设备准备',
   status: check ? `在用 ${check.equipOn} / ${check.equipAll} 台` : '待现场确认',
   detail: check
     ? `现有设备台账 ${check.equipAll} 台，其中在用 ${check.equipOn} 台。这是全厂计数，不是本单专属占用；具体用哪台需现场确认。`
     : (src || '待现场确认'),
   owner:'设备岗位 / 班组长',
   next:'设备岗位与班组核对设备和模具准备情况。',
   checks: check ? [`设备台账 ${check.equipAll} 台，在用 ${check.equipOn} 台（pubsbxx syzt）。`,'本单实际使用哪台设备需现场确认，现有数据没有按单占机记录。'] : ['正在读取设备台账。'],
   href:'#equipment',action:'查看设备工作区'},
  {id:'people',name:'人员安排',
   status: check ? `在职 ${check.staffActive.toLocaleString('zh-CN')} 人` : '待确认',
   detail: check
     ? `新库员工主档在职 ${check.staffActive.toLocaleString('zh-CN')} 人。这是全厂在职人数；本单当班人员安排现有数据没有记录，需班组长确认。`
     : (src || '待确认'),
   owner:'班组长',
   next:'班组长核对当班人员及任务安排。',
   checks: check ? [`在职员工 ${check.staffActive.toLocaleString('zh-CN')} 人（employee.status=active）。`,'现有数据没有「按单派工到人」的记录，当班名单需班组长确认。'] : ['正在读取员工主档。'],
   href:'#shop-floor',action:'查看现场任务'},
 ];
 const current=items.find(item=>item.id===selected)||items[0];
 return <main className="task-preparation-demo"><header className="tp-head"><div><p>生产工作台 / 办理前准备</p><h1>生产任务准备情况</h1><span>查看资料、设备和人员的准备状态。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#workbench')}>返回我的工作</button></header>
 <section className="tp-summary">
   <div><span>生产单</span><strong>{loading?'…':(no||'—')}</strong><small>{order?'现有待备产单（有订货量、完工 0）':'—'}</small></div>
   <div><span>订货量</span><strong>{loading?'…':(order?`${order.plannedQty.toLocaleString('zh-CN')}（单位未标）`:'—')}</strong><small>{order?.dueOn?`交期 ${order.dueOn}`:'交期未填'}</small></div>
   <div><span>准备状态</span><strong>{loading?'…':(check?(check.docReady?'资料齐':'工艺未排'):'待核对')}</strong><small>三项分别查看</small></div>
 </section>
 <p className="tp-note">以下为真实核对：资料按本单统计，设备与人员是全厂计数，不是本单专属占用；查看和切换不会修改真实任务或开始生产。{src?`（${src}）`:''}</p>
 <div className="tp-grid"><section className="tp-panel"><h2>准备项目</h2><p>选择项目查看责任岗位和下一步。</p><div className="tp-options" role="group" aria-label="选择准备项目">{items.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span><strong>{item.name}</strong><small>{item.owner}</small></span><em>{item.status}</em></button>)}</div></section>
 <section className="tp-panel" aria-live="polite"><div className="tp-title"><div><p className="tp-kicker">生产单 {no||'—'}</p><h2>{current.name}</h2></div><span className="tp-status">{current.status}</span></div><p>{current.detail}</p><dl className="tp-facts"><div><dt>责任岗位</dt><dd>{current.owner}</dd></div><div><dt>当前状态</dt><dd>{current.status}</dd></div></dl><details className="tp-check" key={current.id}><summary>展开{current.name}核对内容</summary><ul>{current.checks.map(c=><li key={c}>{c}</li>)}</ul></details><section className="tp-feedback"><h3>待核反馈</h3><label>{current.name}核对说明<textarea rows="3" value={notes[current.id]||''} onChange={event=>{const value=event.target.value;setNotes(previous=>({...previous,[current.id]:value}));setShown(previous=>({...previous,[current.id]:false}));}} placeholder="填写需跟进的事项"/></label><button type="button" onClick={()=>setShown(previous=>({...previous,[current.id]:true}))}>查看反馈草稿</button>{shown[current.id]&&<div className="tp-feedback-preview" role="status"><strong>反馈草稿 · 未提交</strong><p>{notes[current.id]?.trim()||'尚未填写核对说明'}</p></div>}<small>反馈仅保留在本页，不改变准备状态或发送任务。</small></section><div className="tp-next"><strong>下一步</strong><p>{current.next}</p></div><small>进入工作区后请重新选择生产单和资料；各页面对照独立。</small><a href={current.href}>{current.action} <span aria-hidden="true">→</span></a></section></div></main>;
}
