// @ts-nocheck — 视觉稿移植（九十六节）
// 2026-12-10（Q68）：原来这页写死三条检验任务（JY-2026-036/039/032、批次 SH-2026-016/018、SC-2026-101、
// 6063 铝棒 1,000 千克、包装材料 A 120 件、铝型材 A-01 100 支、标准 JY-01/05/08）。
// 库里没有检验单：inspection 仅 1 行占位、inspection_result 0 行。
// 真的检验信息在报工完工明细的 qaState 字段上（produceFinishDetails 307,199 行，page/outputHistory 可读），
// 但 qaState 的枚举语义尚未确认（Q51 记录）——所以本页只显原值，不翻译成「合格/不合格/待检」。
import React, {useEffect, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../mobileTasksVisual/mobileTasks.css';
import '../mobileReceivingVisual/mobileReceiving.css';
import './mobileInspection.css';

const API = '/api/tnet/page/outputHistory?pageSize=8';

export default function MobileInspection({onOpen}){
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useWorkspaceState('mobile-inspection-filter', '全部');
  const [selected, setSelected] = useWorkspaceState('mobile-inspection-selected', '');
  const [notes, setNotes] = useWorkspaceState('mobile-inspection-notes', {});
  const [measurements, setMeasurements] = useWorkspaceState('mobile-inspection-demo-measurements', {});
  const [scanInput, setScanInput] = useWorkspaceState('mobile-inspection-scan-input', '');
  const [scanBatch, setScanBatch] = useWorkspaceState('mobile-inspection-scan-batch', '');

  useEffect(() => {
    let alive = true;
    fetch(API, {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => { if (alive) setData(d); })
      .catch((e) => { if (alive) { setError(String(e?.message || e)); setData({items: [], total: 0}); } });
    return () => { alive = false; };
  }, []);

  const rows = (data && data.items) || [];
  const total = data ? Number(data.total || 0) : 0;
  const visible = rows.filter((item) => (filter === '全部' || String(item.qaState) === filter)
    && (!scanBatch || String(item.reportNo).toLowerCase() === scanBatch.toLowerCase()));
  const current = rows.find((item) => item.id === selected);
  const currentIndex = visible.findIndex((item) => item.id === selected);
  const m = current ? (measurements[current.id] || {}) : {};
  const filled = ['name', 'value', 'unit'].filter((k) => (m[k] || '').trim()).length;

  const num = (v) => Number(v || 0).toLocaleString('zh-CN', {maximumFractionDigits: 3});
  const qaText = (v) => `qaState 原值 ${v === null || v === undefined || v === '' ? '(空)' : v}`;

  return <main className="mobile-tasks mobile-receiving">
    <header className="mobile-tasks-header">
      <div><p>质量工作 / 检验任务</p><h1>{current ? '产出记录详情' : '检验任务'}</h1><span>{current ? '核对产出记录与原始状态 · 本库没有检验单' : '按报工产出记录核对 · 库里没有检验单，只有产出上的 qaState 原值'}</span></div>
      {current ? <button type="button" onClick={()=>setSelected('')}>返回列表</button> : <a href="#workbench">返回工作台</a>}
    </header>

    {current ? <section className="mobile-task-detail">
      <div className="mobile-task-detail-top"><span>{qaText(current.qaState)}</span><small>{current.reportNo}</small></div>
      <h2>{current.productName || current.productCode}</h2>
      <p>产出单号 {current.reportNo} · 产品编码 {current.productCode}</p>
      <dl>
        <div><dt>产出数量</dt><dd>{num(current.outputQty)} {current.unit}</dd></div>
        <div><dt>产出件数</dt><dd>{current.outputPcs ?? '—'}</dd></div>
        <div><dt>产出日期</dt><dd>{current.reportDate || '未记录'}</dd></div>
        <div><dt>关联订单</dt><dd>{current.orderNo || '产出记录未挂订单'}</dd></div>
      </dl>

      <details className="mobile-inspection-record"><summary>查看原始状态与来源</summary>
        <dl>
          <div><dt>产出记录</dt><dd>{current.id}</dd></div>
          <div><dt>产线</dt><dd>{current.lineCode || '未记录'}</dd></div>
          <div><dt>qaState</dt><dd>{current.qaState === '' || current.qaState === null ? '(空)' : current.qaState}</dd></div>
          <div><dt>状态说明</dt><dd>qaState 枚举语义尚未确认（Q51 记录），本页不翻译成合格/不合格/待检</dd></div>
        </dl>
        <p>本库没有检验单表与检验结果表（inspection 1 行占位、inspection_result 0 行），所以这里没有检验单号、检验员与判定结论。</p>
      </details>

      <details className="mobile-inspection-record"><summary>填写测量记录 <span className="mobile-inspection-measure-status">{filled===0?'未填写':filled===3?'已填写 · 待核对':`填写中 ${filled}/3`}</span></summary>
        <p>填写一条测量记录，仅在本页核对，不生成检验结果（本库没有可写入的检验结果表）。</p>
        <label className="mobile-receiving-note">测量项目<input value={m.name||''} onChange={(e)=>setMeasurements((p)=>({...p,[current.id]:{...p[current.id],name:e.target.value}}))} placeholder="例如：长度"/></label>
        <label className="mobile-receiving-note">测量值<input inputMode="decimal" value={m.value||''} onChange={(e)=>setMeasurements((p)=>({...p,[current.id]:{...p[current.id],value:e.target.value}}))} placeholder="请输入测量值"/></label>
        <label className="mobile-receiving-note">单位<input value={m.unit||''} onChange={(e)=>setMeasurements((p)=>({...p,[current.id]:{...p[current.id],unit:e.target.value}}))} placeholder="例如：毫米"/></label>
        <div className="mobile-inspection-measure-preview" role="status"><strong>测量填写预览 · 未提交</strong>
          <dl>
            <div><dt>产出记录</dt><dd>{current.reportNo} · {current.productCode}</dd></div>
            <div><dt>测量项目</dt><dd>{(m.name||'').trim()||'未填写'}</dd></div>
            <div><dt>测量值</dt><dd>{(m.value||'').trim()||'未填写'}</dd></div>
            <div><dt>单位</dt><dd>{(m.unit||'').trim()||'未填写'}</dd></div>
          </dl>
          <small>只核对填写内容，不生成检验判定，也不落库。</small>
        </div>
        <div className="mobile-inspection-measure-check" role="status"><strong>填写核对</strong>
          <p>{['name','value','unit'].every((k)=>(m[k]||'').trim())?'项目、测量值和单位已填写，请核对。':`待填写：${[!(m.name||'').trim()&&'测量项目',!(m.value||'').trim()&&'测量值',!(m.unit||'').trim()&&'单位'].filter(Boolean).join('、')}`}</p>
          <small>当前填写不会提交检验结果。</small>
          <button type="button" onClick={()=>setMeasurements((p)=>({...p,[current.id]:{name:'',value:'',unit:''}}))}>清空本次填写</button>
        </div>
      </details>

      <section><h3>核对备注</h3>
        <label className="mobile-receiving-note">备注<input value={notes[current.id]||''} onChange={(e)=>setNotes((p)=>({...p,[current.id]:e.target.value}))} placeholder="例如：样品外观情况"/></label>
        <p>备注只在本页保存，不写入产出记录。</p>
      </section>

      <div className="mobile-inspection-switch" aria-label="切换筛选内产出记录">
        <button type="button" disabled={currentIndex<=0} onClick={()=>setSelected(visible[currentIndex-1].id)}>上一条</button>
        <span>{currentIndex+1} / {visible.length}</span>
        <button type="button" disabled={currentIndex<0||currentIndex>=visible.length-1} onClick={()=>setSelected(visible[currentIndex+1].id)}>下一条</button>
      </div>
      <small>进入检验工作区后需按真实批次重新选择；本页不预置批次号。</small>
      <a className="mobile-task-primary" href="#inspection" onClick={()=>onOpen?.('inspection')}>进入检验工作区 →</a>
    </section> : <>
      <section className="mobile-task-count">
        <div><span>库内产出记录</span><strong>{data ? num(total) : '…'}</strong></div>
        <div><span>本页显示</span><strong>{rows.length}</strong></div>
        <div><span>当前筛选</span><strong>{filter==='全部'?'全部 qaState':`qaState=${filter}`}</strong></div>
      </section>
      <nav className="mobile-task-filters" aria-label="按 qaState 原值筛选">
        {['全部','0','1','2'].map((name)=><button key={name} type="button" aria-pressed={filter===name} onClick={()=>setFilter(name)}>{name==='全部'?'全部':`qaState ${name}`}</button>)}
      </nav>

      <details className="mobile-inspection-record"><summary>按产出单号查找</summary>
        <p>输入产出单号（reportNo）定位记录；本库没有批次号可查。</p>
        <form onSubmit={(e)=>{e.preventDefault(); setFilter('全部'); setScanBatch(scanInput.trim());}}>
          <label className="mobile-receiving-note">产出单号<input value={scanInput} onChange={(e)=>setScanInput(e.target.value)} placeholder="例如 2026112106"/></label>
          <button type="submit">查找</button>
        </form>
        <p>快速选择（本页 {rows.length} 条）</p>
        <div>{rows.map((item)=><button type="button" key={item.reportNo+item.id} onClick={()=>{setScanInput(item.reportNo); setScanBatch(item.reportNo); setFilter('全部');}}>{item.reportNo}</button>)}</div>
        {scanBatch && <button type="button" onClick={()=>{setScanInput(''); setScanBatch('');}}>清除单号</button>}
      </details>

      <p role="status">{scanBatch?`产出单号 ${scanBatch} · `:'全部产出记录 · '}共 {visible.length} 项{error?`（读取失败：${error}）`:''}</p>

      <section className="mobile-task-list" aria-label="产出记录">
        {visible.map((item)=><button key={item.id} type="button" className="mobile-task-card" onClick={()=>setSelected(item.id)}>
          <span className="mobile-task-card-top"><strong>{item.productName || item.productCode}</strong><em>{qaText(item.qaState)}</em></span>
          <span className="mobile-task-document">{item.reportNo} · 产品 {item.productCode}</span>
          <span className="mobile-task-document">产出 {num(item.outputQty)} {item.unit} · {item.reportDate}</span>
          <span className="mobile-task-document">备注{notes[item.id]?.trim() ? '已填' : '未填'} · 测量记录 {['name','value','unit'].filter((k)=>(measurements[item.id]?.[k]||'').trim()).length}/3 项</span>
          <span className="mobile-task-footer"><small>产线 {item.lineCode || '—'} · 订单 {item.orderNo || '未挂'}</small><b>查看详情 ›</b></span>
        </button>)}
        {!visible.length && <div className="mobile-task-empty mobile-inspection-empty">
          <strong>没有符合条件的产出记录</strong>
          <p>{error ? `产出记录读取失败：${error}` : '请检查产出单号或 qaState 筛选。'}</p>
          <button type="button" onClick={()=>{setScanInput(''); setScanBatch(''); setFilter('全部');}}>清除筛选，查看全部</button>
        </div>}
      </section>
    </>}

    <nav className="mobile-task-bottom" aria-label="质量工作导航"><a href="#mobile-inspection" aria-current="page" onClick={()=>setSelected('')}>检验任务</a><a href="#mobile-tasks">交接任务</a><a href="#workbench">我的工作</a></nav>
  </main>;
}
