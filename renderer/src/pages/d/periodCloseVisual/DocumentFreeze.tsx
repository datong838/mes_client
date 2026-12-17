// @ts-nocheck — 视觉稿移植（九十三节）
import React, {useMemo, useState} from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;;
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {useFreezeMap, FREEZE_TYPES as TYPES, OPEN_PERIOD, CLOSED_PERIOD} from '../../../components/visualShared/documentFreeze';
import './documentFreeze.css';

// 单据冻结（老系统 TfrmLockBusiDoc 的锁/解锁）。
// 决策 C：期间结账是唯一的锁；单据级只叫「冻结」，只在未结账期间可设，
// 结账后自动失效且不可单独解冻。所以这页不是"绕过结账改单"的通道，
// 而是月结前「先停掉某类单据再核账」的临时闸门——只冻销售发货、采购照常，比整期锁更贴合节奏。
export default function DocumentFreeze() {
  const [period, setPeriod] = useWorkspaceState('dfz.period.v1', OPEN_PERIOD);
  const [frozen, setFrozen] = useFreezeMap();
  const [pending, setPending] = useState({});
  const [msg, setMsg] = useState('');
  const closed = period === CLOSED_PERIOD;

  const rows = useMemo(() => TYPES.map(t => {
    const entry = frozen[t.code];
    const active = !!entry && entry.period === period;
    return {...t, entry, state: closed ? 'invalid' : pending[t.code] ? 'pending' : active ? 'frozen' : 'open'};
  }), [closed, frozen, pending, period]);
  const frozenCount = closed ? 0 : rows.filter(r => r.state === 'frozen').length;

  const freeze = code => {
    if (closed) { setMsg(`${period} 已结账：结账是唯一的锁，不能再设单据冻结。`); return; }
    setFrozen({...frozen, [code]: {period: OPEN_PERIOD, by: '结算会计 陈静', at: '11 月 20 日 13:45'}});
    setPending({...pending, [code]: false});
    setMsg(`已冻结「${TYPES.find(t => t.code === code).name}」（${period}）。该类单据的编辑/删除/反审将被禁用，查询、打印与导出不受影响；结账后自动失效。`);
  };
  const unfreeze = code => {
    if (closed) { setMsg(`${period} 已结账：冻结已失效，且不可单独解冻。要改单请走有限重开。`); return; }
    const next = {...frozen}; delete next[code];
    setFrozen(next); setPending({...pending, [code]: false});
    setMsg(`已解冻「${TYPES.find(t => t.code === code).name}」，留两条日志（申请 + 解冻），解冻原因须在操作日志里补写。`);
  };

  return <section className="dfz" aria-label="单据冻结">
    <header className="dfz-head">
      <div>
        <h2>单据冻结</h2>
        <p>月结前先把某一类单据停下来再核账——只冻销售发货、采购照常。<b>冻结不是锁账</b>：它只在未结账期间生效，结账后自动失效且不能单独解冻；绕过结账改单请走「有限重开」。</p>
      </div>
      <label className="dfz-period">期间
        <select value={period} onChange={e => { setPeriod(e.target.value); setMsg(''); }}>
          <option value={OPEN_PERIOD}>2026 年 11 月（未结账）</option>
          <option value={CLOSED_PERIOD}>2026 年 10 月（现有数据没有结账记录）</option>
        </select>
      </label>
    </header>

    {msg && <p className="dfz-msg" role="status">{msg}</p>}

    {closed && <p className="dfz-msg is-warn"><Warning size={14} /> 现有数据没有任何期间结过账：下列冻结按未结账期间口径处理：下列冻结全部转为失效态，解冻按钮不可用。要改这一期的单据，只能在「有限重开」里按原批准的操作、对象与时限办理。</p>}

    <div className="dfz-grid">
      {rows.map(r => <article key={r.code} className={`dfz-card is-${r.state}`}>
        <header>
          <strong>{r.name}</strong>
          <span className={`dfz-tag is-${r.state}`}>
            {r.state === 'open' ? '未冻结' : r.state === 'frozen' ? '已冻结' : r.state === 'pending' ? '解冻申请中' : '已失效'}
          </span>
        </header>
        <p className="dfz-scope">{r.scope} · {r.risk}</p>
        {r.state === 'frozen' && <p className="dfz-meta">{r.entry?.by} · {r.entry?.at} 冻结<br />结账后自动失效</p>}
        {r.state === 'invalid' && <p className="dfz-meta">原冻结已于结账时失效；不可单独解冻</p>}
        {r.state === 'pending' && <p className="dfz-meta">解冻申请已提交，待期间负责人复核</p>}
        <div className="dfz-actions">
          {r.state === 'open' && <button type="button" className="dfz-btn is-primary" onClick={() => freeze(r.code)}>冻结</button>}
          {r.state === 'frozen' && <>
            <button type="button" className="dfz-btn is-primary" onClick={() => { setPending({...pending, [r.code]: true}); setMsg(`已提交「${r.name}」解冻申请，需期间负责人复核；结账后申请自动作废。`); }}>申请解冻</button>
            <button type="button" className="dfz-btn" onClick={() => unfreeze(r.code)}>直接解冻</button>
          </>}
          {r.state === 'pending' && <button type="button" className="dfz-btn" onClick={() => { setPending({...pending, [r.code]: false}); setMsg('已撤回解冻申请，冻结继续有效。'); }}>撤回申请</button>}
          {r.state === 'invalid' && <button type="button" className="dfz-btn" disabled title="已结账，冻结失效且不可单独解冻；改单走有限重开">解冻</button>}
        </div>
      </article>)}
    </div>

    <div className="dfz-foot">
      <p><b>冻结了多少：</b>{closed ? '0 类（已结账，全部失效）' : `${frozenCount} 类`}。被冻类型的编辑、删除、反审按钮在对应页面禁用并给出「X 于 Y 冻结（结账后自动失效）」，不隐藏按钮。</p>
      <p><b>这页不能干什么：</b>不阻断查询、打印与导出；不提供"结账后单独解某单"；不替代有限重开，也不改任何单据内容。企业不需要时由参数关闭整块能力。</p>
    </div>
  </section>;
}
