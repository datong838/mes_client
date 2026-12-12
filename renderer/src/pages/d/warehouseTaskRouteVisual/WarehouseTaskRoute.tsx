// @ts-nocheck — 视觉稿移植（九十六节）· 数据版接线（2026-12-09）
import React, {useEffect, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './warehouseTaskRoute.css';

// 收货、库存与发货（导航型页面 + 真实待办规模）
// 数据来源：GET /api/tnet/page/warehouseTaskRoute → items[]（老库入库待办 + 出库待办，实测 13,092 条）
//   taskType(inbound|outbound) / documentNo / partyCode / amount / occurredOn / statusRaw / done
// 本页原本只做导航，按纪律服务必须调：把每步的**真实未完成待办数**放到状态位，不展示单据明细。
// 库存环节老库没有独立的库存任务单，状态显示"进入后核对"，不编数。
const API = '/api/tnet/page/warehouseTaskRoute';

const steps = [
  {id: 'warehouse', number: '01', label: '收货', title: '办理收货', description: '选择收货单，核对到货资料和实收情况。', document: '收货单、采购单及随货资料', todo: '核对供应商、物料、到货数量和包装情况。', next: '按收货情况查看待检及后续核对。', action: '进入收货工作区'},
  {id: 'inventory', number: '02', label: '库存', title: '核对库存', description: '选择库存批次，核对库位和数量，办理领退或移位。', document: '库存批次、库位及领退资料', todo: '核对物料、批次、库位与可用数量。', next: '根据实际事项进入领退或移位查看。', action: '进入库存工作区'},
  {id: 'shipping', number: '03', label: '发货', title: '办理发货', description: '选择发货单，核对发货资料和实际出库情况。', document: '发货单、客户及拣配资料', todo: '核对客户、批次、发货数量和包装情况。', next: '核对发货与运输交接资料。', action: '进入发货工作区'},
];
const checks = [['batch', '收货单或到货资料'], ['standard', '库存批次与库位'], ['sample', '发货单与出库资料']];

export default function WarehouseTaskRoute({onOpen, onBack}) {
  const [ready, setReady] = useWorkspaceState('warehouse-route-preparation', {});
  const [stats, setStats] = useState({inbound: 0, outbound: 0});
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true); setErr('');
    // 只取 1 条：本页不列单据，卡片数字用后端全量分项（stats）。2026-12-10 前拉 200 条
    // 再内存过滤 taskType，13,092 条待办只数到 200 条。
    fetch(`${API}?pageSize=1`)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(d => { if (alive) { setTotal(d.total || 0); setStats(d.stats || {inbound: 0, outbound: 0}); } })
      .catch(e => { if (alive) setErr(String(e.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const count = checks.filter(([id]) => ready[id]).length;
  const statusOf = id => {
    if (loading) return '读取中';
    if (id === 'warehouse') return `待办 ${stats.inbound} 张`;
    if (id === 'shipping') return `待办 ${stats.outbound} 张`;
    return '进入后核对';
  };

  return <main className="warehouse-route" aria-labelledby="warehouse-route-title">
    <header className="warehouse-route-header">
      <div>
        <p className="warehouse-route-eyebrow">仓储工作台 / 收货、库存与发货</p>
        <h1 id="warehouse-route-title">收货、库存与发货</h1>
        <p>{err ? `读取失败：${err}` : loading ? '正在读取仓储待办…' : `未完成待办 ${total} 张（全库：入库 ${stats.inbound} / 出库 ${stats.outbound}）· 选择事项进入工作区核对资料。`}</p>
      </div>
      {onBack && <button type="button" className="warehouse-route-back" onClick={onBack}>返回我的工作</button>}
    </header>

    <details className="warehouse-route-prepare">
      <summary><span><strong>办理前准备</strong><small>收货单、库存与发货资料</small></span><b>{count} / {checks.length} 项已勾选</b></summary>
      <div>
        <p>根据手头资料勾选，方便进入工作区前检查。</p>
        <ul>{checks.map(([id, label]) => <li key={id}><label><input type="checkbox" checked={!!ready[id]} onChange={event => setReady(previous => ({...previous, [id]: event.target.checked}))} /><span>{label}</span></label></li>)}</ul>
        <small>勾选仅用于整理准备情况，进入工作区后仍需选择并核对具体单据。</small>
      </div>
    </details>

    <div className="warehouse-route-note"><strong>进入后选择单据</strong><span>收货单、库存批次和发货单分别核对；上方数字是待办规模，不是已核对数量。</span></div>

    <section className="warehouse-route-flow" aria-label="仓储工作入口">
      {steps.map(step => <article className="warehouse-route-card" key={step.id}>
        <span className="warehouse-route-number">{step.number}</span>
        <p className="warehouse-route-eyebrow">{step.label}</p>
        <h2>{step.title}</h2>
        <span className="warehouse-route-status">{statusOf(step.id)}</span>
        <p>{step.description}</p>
        <details className="warehouse-route-task">
          <summary>查看本环节资料与下一步</summary>
          <dl>
            <div><dt>所需资料</dt><dd>{step.document}</dd></div>
            <div><dt>进入后核对</dt><dd>{step.todo}</dd></div>
            <div><dt>下一步</dt><dd>{step.next}</dd></div>
          </dl>
        </details>
        <div className="warehouse-route-check">进入工作区后重新选择对应单据</div>
        <a href={`#${step.id}`} onClick={() => onOpen?.(step.id)}>{step.action}<span aria-hidden="true">→</span></a>
      </article>)}
    </section>

    <aside className="warehouse-route-next"><strong>继续办理</strong><p>各工作区分别选择单据并核对当前资料；收货、库存和发货情况分别查看。</p></aside>
  </main>;
}
