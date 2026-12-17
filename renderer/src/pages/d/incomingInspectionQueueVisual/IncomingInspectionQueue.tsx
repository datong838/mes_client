// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10（Q68 · p036）：这页原来三个检验批次全是编的 ——
// JY-2026-036（6063 铝棒 1,000 千克 / 华源材料）、JY-2026-037（包装膜 100 卷）、
// JY-2026-038（6061 铝棒 500 千克 / 恒新材料），页头还写着「本次案例，非老系统线上数据」。
// 实测真况：inspection 1 行（探针）/ inspection_result 0 行 —— 来料检验单一条都没有；
// 老系统把检验记在报工完工明细的 qaState 上（那是完工检验，不是来料）。
// 来料侧真实存在的只有收货事实：收货单 4,610 张 / 明细 9,808 行 / 批次 6,413 个，
// 但这三样都没有「检验状态」字段，所以本页没有任何「待检 / 检验中」批次可列。
import React, {useEffect, useState} from 'react';
import './incomingInspectionQueue.css';

const fmtN = (v) => Number(v || 0).toLocaleString('zh-CN');

export default function IncomingInspectionQueue() {
  const [filter, setFilter] = useState('全部');
  const [query, setQuery] = useState('');
  const [real, setReal] = useState(null);
  const [recv, setRecv] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    const get = (u) => fetch(u, {headers: {Accept: 'application/json'}}).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
    Promise.all([get('/api/tnet/page/quality-reality-summary'), get('/api/tnet/page/receiving-summary')])
      .then(([q, r]) => { if (alive) { setReal(q.summary || null); setRecv(r.summary || null); } })
      .catch((e) => { if (alive) setErr(String(e.message || e)); });
    return () => { alive = false; };
  }, []);

  // 没有检验任务表 → 批次列表为空；筛选与搜索控件保留（它们对将来接真数据有用）
  const batches = [];
  const visible = batches.filter((b) => (filter === '全部' || b.status === filter) && `${b.id} ${b.material} ${b.supplier}`.includes(query.trim()));

  return <main className="iiq-page">
    <header className="iiq-head"><div><p>质量工作台 / 来料检验</p><h1>来料检验任务</h1><span>筛选批次并查看检验待办。</span></div><a href="#quality-journey">返回质量跟进</a></header>

    <p className="iiq-note">{err
      ? `质量与收货口径读取失败（${err}），本页不摆任何编造的检验批次。`
      : `现有数据口径：检验单 ${real ? fmtN(real.inspections) : '…'} 行（探针）、检验结果 ${real ? fmtN(real.inspectionResults) : '…'} 行 —— 来料检验任务 0 条。来料侧只有收货事实：收货单 ${recv ? fmtN(recv.receipts) : '…'} 张、明细 ${recv ? fmtN(recv.receiptLines) : '…'} 行、批次 ${recv ? fmtN(recv.lots) : '…'} 个，但这三样都没有「检验状态」字段。`}</p>

    <div className="iiq-grid">
      <section className="iiq-card">
        <div className="iiq-title"><h2>检验批次</h2><span>{visible.length} 批</span></div>
        <div className="iiq-filters" role="group" aria-label="筛选检验状态">{['全部', '待检', '检验中'].map((value) => <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>{value}</button>)}</div>
        <label className="iiq-search">查找检验批次<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="输入批次、物料或供应商"/></label>
        <div className="iiq-list">
          {!visible.length && <div className="iiq-empty">
            <p>没有检验批次：库里没有来料检验单（inspection_result 无记录），也没有把收货批次标记成「待检 / 检验中」的字段。</p>
            <button type="button" onClick={() => {setQuery(''); setFilter('全部');}}>清除筛选</button>
          </div>}
        </div>
      </section>

      <section className="iiq-card" aria-live="polite">
        <div className="iiq-title"><h2>没有批次可查</h2><span>无记录</span></div>
        <dl>
          <div><dt>检验批次</dt><dd>无</dd></div>
          <div><dt>物料</dt><dd>无</dd></div>
          <div><dt>数量</dt><dd>无</dd></div>
          <div><dt>供应商</dt><dd>无</dd></div>
          <div><dt>待办</dt><dd>先有来料检验单与批次检验状态，才有待办</dd></div>
        </dl>
        <p className="iiq-note" style={{margin: '0 0 10px'}}>
          要开出这一页，需要三样东西同时存在：① 来料检验单（谁在什么时候检了哪一批）；
          ② 批次与检验单的绑定；③ 判定结果（合格 / 不合格 / 让步接收）。
          现在只有收货批次（{recv ? fmtN(recv.lots) : '…'} 个），① ② ③ 都没有。
        </p>
        <a className="iiq-action" href="#inspection-samples-demo">查看另一组样品测量对照 →</a>
        <small>另一页面为独立对照，不承接此批次。</small>
      </section>
    </div>
  </main>;
}
