// @ts-nocheck — 视觉稿移植（九十六节）· 数据版接线（2026-12-09）
import React, {useEffect, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './engineeringTaskRoute.css';

// 客户工程、产品规格与工艺用料（导航型页面 + 真实在制规模）
// 数据来源：GET /api/tnet/page/engineeringTaskRoute → items[]
//   taskNo(订单号) / customerProject(客户项目) / productSpec(产品规格号) / processMaterial
//   / routeName(工艺路线) / status
// 本页原本是纯导航（"进入后核对"），按纪律服务必须调：这里只把每步的**真实在制数量**放到状态位，
// 不展示单据明细、不改变导航性质。
const API = '/api/tnet/page/engineeringTaskRoute';

const steps = [
  {id: 'customer-engineering', number: '01', label: '客户工程确认', title: '核对客户工程确认', description: '查看客户图纸、技术要求及确认范围。', action: '进入客户工程工作区'},
  {id: 'product-specification', number: '02', label: '产品规格', title: '编制产品规格', description: '选择产品资料，核对规格、参数和适用范围。', action: '进入产品规格工作区'},
  {id: 'engineering-bundle', number: '03', label: '工艺与用料', title: '编制工艺与用料', description: '选择工艺资料，核对工序、参数和用料清单。', action: '进入工艺与用料工作区'},
  {id: 'engineering-change', number: '04', label: '工程变更', title: '核对工程变更', description: '查看变更前后资料、适用范围与待核事项。', action: '进入工程变更工作区'},
];
const stepDetails = {
  'customer-engineering': {documents: ['客户图纸及版本', '技术要求与客户意见'], next: '核对意见对应的图纸和规格后，继续查看产品规格。'},
  'product-specification': {documents: ['产品规格及参数', '适用范围和资料版本'], next: '核对规格资料后，继续查看工序与用料。'},
  'engineering-bundle': {documents: ['工序路线及工位', '用料清单和工艺参数'], next: '核对工序及用料后，按需要查看工程变更。'},
  'engineering-change': {documents: ['现行资料与拟变更内容', '适用范围及需确认事项'], next: '整理差异和待核事项，交相关岗位继续核对。'},
};
const checks = [['batch', '客户图纸与技术要求'], ['standard', '产品规格及版本'], ['sample', '工序和用料资料']];

export default function EngineeringTaskRoute({onOpen, onBack}) {
  const [ready, setReady] = useWorkspaceState('engineering-route-preparation', {});
  const [stats, setStats] = useState({projects: 0, specs: 0, routes: 0, orders: 0});
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true); setErr('');
    // 只取 1 条：本页不展示单据明细，卡片上的「X 个项目 / X 个规格 / X 条路线」全部用后端
    // 全量去重数（stats）。2026-12-10 前这里拉 200 条再内存去重，19,959 行只看到 200 行，
    // 卡片数字严重低报而页面写「全库」——那是截断造假，不是展示策略。
    fetch(`${API}?pageSize=1`)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(d => {
        if (!alive) return;
        setTotal(d.total || 0);
        setStats(d.stats || {projects: 0, specs: 0, routes: 0, orders: 0});
      })
      .catch(e => { if (alive) setErr(String(e.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const count = checks.filter(([id]) => ready[id]).length;
  const statusOf = id => {
    if (loading) return '读取中';
    if (id === 'customer-engineering') return `${stats.projects} 个项目 / ${stats.orders} 张订单`;
    if (id === 'product-specification') return `${stats.specs} 个规格号`;
    if (id === 'engineering-bundle') return `${stats.routes} 条工艺路径（全库去重）`;
    return '无变更记录';
  };

  return <main className="engineering-route" aria-labelledby="engineering-route-title">
    <header className="engineering-route-header">
      <div>
        <p className="engineering-route-eyebrow">工程工作台 / 客户、产品与工艺</p>
        <h1 id="engineering-route-title">客户工程、产品规格与工艺用料</h1>
        <p>{err ? `读取失败：${err}` : loading ? '正在读取在制工程任务…' : `在制工程任务 ${total} 单（全库）· ${stats.projects} 个项目 / ${stats.specs} 个规格号 / ${stats.routes} 条工艺路径 · 选择事项并进入工作区核对资料。`}</p>
      </div>
      {onBack && <button type="button" className="engineering-route-back" onClick={onBack}>返回我的工作</button>}
    </header>

    <details className="engineering-route-prepare">
      <summary><span><strong>办理前准备</strong><small>客户、产品与工艺资料</small></span><b>{count} / {checks.length} 项已勾选</b></summary>
      <div>
        <p>根据手头资料勾选，方便进入工作区前检查。</p>
        <ul>{checks.map(([id, label]) => <li key={id}><label><input type="checkbox" checked={!!ready[id]} onChange={event => setReady(previous => ({...previous, [id]: event.target.checked}))} /><span>{label}</span></label></li>)}</ul>
        <small>勾选仅用于整理准备情况，进入工作区后仍需选择并核对具体资料。</small>
      </div>
    </details>

    <div className="engineering-route-note"><strong>进入后选择资料</strong><span>各工作区分别选择并核对资料；上方数字是在制任务的可选范围，不是已核对数量。</span></div>

    <section className="engineering-route-flow" aria-label="工程工作入口">
      {steps.map(step => <article className="engineering-route-card" key={step.id}>
        <span className="engineering-route-number">{step.number}</span>
        <p className="engineering-route-eyebrow">{step.label}</p>
        <h2>{step.title}</h2>
        <span className="engineering-route-status">{statusOf(step.id)}</span>
        <p>{step.description}</p>
        <p>需核对：{stepDetails[step.id].documents.join('、')}</p>
        <details className="engineering-route-documents">
          <summary>查看需核对资料和下一步</summary>
          <ul>{stepDetails[step.id].documents.map(item => <li key={item}>{item}</li>)}</ul>
          <p><strong>下一步：</strong>{stepDetails[step.id].next}</p>
        </details>
        <div className="engineering-route-check">进入工作区后重新选择对应资料</div>
        <a href={`#${step.id}`} onClick={() => onOpen?.(step.id)}>{step.action}<span aria-hidden="true">→</span></a>
      </article>)}
    </section>

    <aside className="engineering-route-next"><strong>继续办理</strong><p>客户工程、产品规格和工艺用料分别核对；本页不表示已沿用同一份资料。</p></aside>
  </main>;
}
