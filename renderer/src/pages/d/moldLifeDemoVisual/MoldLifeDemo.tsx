// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './moldLifeDemo.css';

const records = {
  usage:[{date:'11 月 24 日',title:'挤压使用记录',detail:'挤压机 EX-01 · 生产单 SC-2026-026 · 本次 60 次 · 班组长王磊登记'}, {date:'11 月 20 日',title:'挤压使用记录',detail:'挤压机 EX-01 · 生产单 SC-2026-021 · 本次 80 次 · 班组长王磊登记'}],
  maintenance:[{date:'11 月 25 日',title:'维护提醒',detail:'累计 8,000 次，距维护参考值 10,000 次还差 2,000 次，请安排磨损检查。'}, {date:'11 月 10 日',title:'清洁检查',detail:'模具管理员张建国完成清洁与外观检查，记录已归档。'}],
};

export default function MoldLifeDemo() {
  const [view,setView] = useState('usage');
  const [date,setDate] = useState('');
  const [work,setWork] = useState('清洁与外观检查');
  return <main className="mld-page">
    <header className="mld-header"><div><p>模具工作 / 寿命与维护</p><h1>查看模具使用与维护</h1><span>查看 MJ-2026-031 的使用量、维护提醒与资格核对状态。</span></div><a href="#tooling-journey">返回模具跟进</a></header>
    <div className="mld-notice">以下为本页业务资料，不创建维护任务，也不改变模具资格。</div>
    <section className="mld-summary"><div><span>模具编号</span><strong>MJ-2026-031</strong><small>6063 型材 · 模具库 A 区 3 号架</small></div><div><span>累计使用</span><strong>8,000 次</strong><small>维护参考值 10,000 次 · 还差 2,000 次</small></div><div><span>适用资格</span><strong>尚未复核</strong><small>维护与使用量不改变资格</small></div></section>
    <div className="mld-layout"><section className="mld-card"><h2>使用与维护</h2><p>选择记录类型查看 MJ-2026-031 的记录。</p><div className="mld-options" aria-label="记录类型"><button type="button" aria-pressed={view==='usage'} onClick={()=>setView('usage')}><span>使用记录</span><small>按下机登记的生产使用情况</small></button><button type="button" aria-pressed={view==='maintenance'} onClick={()=>setView('maintenance')}><span>维护信息</span><small>提醒、检查记录与维护安排</small></button></div><div className="mld-reminder"><strong>维护提醒</strong><p>累计 8,000 / 参考 10,000 次</p><div className="mld-usage-track" role="img" aria-label="累计使用 8000 次，占维护参考值 80%"><span /></div><p>剩余可用 2,000 次 · 预警等级：注意（≥80% 参考值）；建议 11 月 25 日前由张建国检查磨损。</p><small>寿命预警只提示安排检查，不代表模具已停用或须报废；停用与退役按各自流程办理。</small></div></section>
      <section className="mld-card mld-detail" aria-live="polite"><div className="mld-detail-head"><div><p className="mld-kicker">模具 MJ-2026-031</p><h2>{view==='usage'?'使用记录':'维护信息'}</h2></div><span>{view==='usage'?'只读记录':'维护待安排'}</span></div><div className="mld-records">{records[view].map(item=><article key={item.date+item.title}><time>{item.date}</time><div><h3>{item.title}</h3><p>{item.detail}</p></div></article>)}</div>{view==='maintenance' && <section className="mld-plan"><h3>维护安排预览</h3><p>填写拟维护时间与检查内容，供交接时核对。</p><div className="mld-plan-fields"><label>计划维护日期<input type="date" value={date} onChange={event=>setDate(event.target.value)} /></label><label>维护内容<input value={work} onChange={event=>setWork(event.target.value)} placeholder="填写检查内容" /></label></div><div className="mld-plan-preview"><strong>安排预览</strong><p>{date || '日期待填写'} · {work.trim() || '维护内容待填写'}</p><small>仅为页面预览，不创建维护任务。</small></div></section>}<div className="mld-qualification"><strong>适用资格需单独核对</strong><p>维护提醒或使用量本身不改变资格；实际状态以模具工作区为准。</p></div><a className="mld-link" href="#tooling">查看模具工作区 →</a>{view==='maintenance'&&<a className="mld-link mld-maintenance-link" href="#tooling-lifecycle">查看模具维护工作区 →</a>}<small className="mld-hint">进入工作区后请重新选择模具，页面不会自动带入。</small></section></div>
  </main>;
}
