// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10（Q68 · p029）：这页原来是编好的生产准备缺口 ——
// 生产单 SC-2026-101 / 6063 型材 100 支、材料「需求 1,000 千克 / 已确认 900 / 待确认 100」、
// 模具 MJ-2026-031、挤压机 EX-01「已列入 11 月 25 日计划」。
// 实测真况：
//   材料 → production/shortage-review 可直接算（老库物料需求明细 vs 出入库流水）：
//          窗口期缺料 68 项（合计 939.6）、含历史陈旧需求全量 2,599 项；
//   模具 → mold 10,924 副状态全 pending_qualification；试模 0 / 验收 0 / 寿命事件 0 / 保养 0；
//   设备 → equipment 102 台全 active；停机 0 / 保养执行 0 / 保养派工 0 / 派工占用 0。
// 所以三项都按真数写，生产单与设备号不再写死，改为「不绑定某一张生产单」。
import React, {useEffect, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './productionShortageReview.css';

const fmtN = (v: number) => Number(v || 0).toLocaleString('zh-CN');

type ShortItem = {id: string; materialCode: string; materialName: string; spec: string; requiredQty: number; availableQty: number; shortageQty: number; requiredAt: string};
type ShortSummary = {total: number; openCount: number; totalShortageQty: number; allTimeTotal: number; cutoff: string};
type Mold = {molds: number; uses: number; acceptances: number; lifeEvents: number; maintenances: number; byStatus: {status: string; count: number}[]};
type Equip = {devices: number; active: number; downtime: number; maintEvents: number; maintAssignments: number; assignments: number};

export default function ProductionShortageReview() {
  const [selected, setSelected] = useWorkspaceState('production-shortage-focus', 'material');
  const [items, setItems] = useState<ShortItem[] | null>(null);
  const [short, setShort] = useState<ShortSummary | null>(null);
  const [mold, setMold] = useState<Mold | null>(null);
  const [equip, setEquip] = useState<Equip | null>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    const get = (u: string) => fetch(u, {headers: {Accept: 'application/json'}}).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
    Promise.all([
      get('/api/tnet/production/shortage-review?pageSize=5'),
      get('/api/tnet/page/mold-trial-summary'),
      get('/api/tnet/page/equipment-reality-summary'),
    ]).then(([sr, md, eq]) => {
      if (!alive) return;
      setItems(Array.isArray(sr.items) ? sr.items : []);
      setShort(sr.summary || null);
      setMold(md.summary || null);
      setEquip(eq.summary || null);
    }).catch((e) => { if (alive) setErr(String(e.message || e)); });
    return () => { alive = false; };
  }, []);

  const pendingMold = mold ? (mold.byStatus.find((x) => x.status === 'pending_qualification')?.count ?? 0) : null;

  const list = [
    {
      id: 'material', name: '材料', status: short ? `${fmtN(short.openCount)} 项缺口` : '读取中',
      summary: short ? `窗口期内缺料物料 ${fmtN(short.total)} 项，缺口合计 ${short.totalShortageQty}` : '按物料需求明细与出入库流水对比',
      detail: short
        ? `缺口由「已批未买的物料需求明细」减去「入库 − 出库」得出：窗口期（${short.cutoff} 起）${fmtN(short.total)} 项、未处理 ${fmtN(short.openCount)} 项、缺口合计 ${short.totalShortageQty}。含历史陈旧需求则 ${fmtN(short.allTimeTotal)} 项 —— 后者把跨年未买的行一起算上，不能直接当催料清单。`
        : '正在按物料需求明细与出入库流水算缺口。',
      next: '采购岗位按物料核到货时间；缺口清单不等于催料单，也不等于已经下了采购单。',
      href: '#purchase-delivery-demo', action: '查看采购到货',
    },
    {
      id: 'mold', name: '模具', status: mold ? '资格待确认' : '读取中',
      summary: mold ? `台账 ${fmtN(mold.molds)} 副，全部待资格` : '模具资格与试模记录',
      detail: mold
        ? `mold 台账 ${fmtN(mold.molds)} 副，状态全部是 pending_qualification（待资格）；试模 ${fmtN(mold.uses)} 次、验收 ${fmtN(mold.acceptances)} 条、寿命事件 ${fmtN(mold.lifeEvents)} 条、保养 ${fmtN(mold.maintenances)} 条 —— 没有一副有通过资格的记录，所以「资格」这件事只能算未确认。`
        : '正在读模具台账。',
      next: '模具与质量岗位先做试模与验收，结果落库后才谈得上资格；台账条数不代表可用。',
      href: '#mold-life-demo', action: '查看模具',
    },
    {
      id: 'equipment', name: '设备', status: equip ? '只有台账' : '读取中',
      summary: equip ? `在册 ${fmtN(equip.devices)} 台，停机与派工都是 0` : '设备台账与可用性记录',
      detail: equip
        ? `equipment 台账 ${fmtN(equip.devices)} 台、状态 active ${fmtN(equip.active)} 台；停机 ${fmtN(equip.downtime)} 条、保养执行 ${fmtN(equip.maintEvents)} 条、保养派工 ${fmtN(equip.maintAssignments)} 条、派工占用 ${fmtN(equip.assignments)} 组 —— 没有停机与保养执行记录，也没有派工，所以判断不了某台设备在某一天是否可用。`
        : '正在读设备台账。',
      next: '设备岗先补停机与保养执行记录，计划侧才有可用性依据；「已在台账」不等于「当天能开工」。',
      href: '#dispatch-read-demo', action: '查看设备交接',
    },
  ];

  const current = list.find((item) => item.id === selected) || list[0];

  const checks = {
    material: {
      owner: '采购岗位',
      rows: (items || []).length === 0
        ? [['缺料物料', err ? '读取失败' : items === null ? '读取中…' : '窗口期内没有缺口物料'], ['口径', '已批未买需求 −（入库 − 出库）'], ['时间窗', short ? `${short.cutoff} 起` : '—'], ['跟进岗位', '采购岗位']]
        : (items || []).slice(0, 5).map((x) => [`${x.materialName || x.materialCode}${x.spec ? ` · ${x.spec}` : ''}`, `需求 ${fmtN(x.requiredQty)} / 可用 ${fmtN(x.availableQty)} / 缺口 ${fmtN(x.shortageQty)}`]),
    },
    mold: {
      owner: '模具及质量岗位',
      rows: [
        ['模具台账', mold ? `${fmtN(mold.molds)} 副` : '…'],
        ['待资格（pending_qualification）', pendingMold === null ? '…' : `${fmtN(pendingMold)} 副`],
        ['试模记录', mold ? `${fmtN(mold.uses)} 次` : '…'],
        ['验收记录', mold ? `${fmtN(mold.acceptances)} 条` : '…'],
        ['保养记录', mold ? `${fmtN(mold.maintenances)} 条` : '…'],
      ],
    },
    equipment: {
      owner: '班组及设备岗位',
      rows: [
        ['设备台账', equip ? `${fmtN(equip.devices)} 台（active ${fmtN(equip.active)}）` : '…'],
        ['停机记录', equip ? `${fmtN(equip.downtime)} 条` : '…'],
        ['保养执行', equip ? `${fmtN(equip.maintEvents)} 条` : '…'],
        ['派工占用', equip ? `${fmtN(equip.assignments)} 组` : '…'],
      ],
    },
  };

  return <main className="psr-page">
    <header className="psr-head"><div><p>生产计划 / 齐套缺口</p><h1>查看生产准备缺口</h1><span>分别核对材料、模具和设备。</span></div><a href="#planning-journey">返回计划跟进</a></header>
    <p className="psr-note">{err ? `缺料 / 模具 / 设备口径读取失败（${err}），本页不摆任何编造的生产单与设备号。` : '本页不绑定某一张生产单：缺料按物料算（老库物料需求明细），模具与设备按台账算。三项各自独立，不能互相替代。'}</p>

    <section className="psr-summary">
      <div><span>材料</span><strong>{short ? `${fmtN(short.openCount)} 项缺口` : '…'}</strong><small>{short ? `窗口期 ${fmtN(short.total)} 项 · 缺口合计 ${short.totalShortageQty}` : '按物料算缺口'}</small></div>
      <div><span>模具</span><strong>{mold ? `${fmtN(mold.molds)} 副` : '…'}</strong><small>{mold ? `全部待资格（${fmtN(pendingMold)} 副）· 试模 ${fmtN(mold.uses)} 次` : '只有台账'}</small></div>
      <div><span>设备</span><strong>{equip ? `${fmtN(equip.devices)} 台` : '…'}</strong><small>{equip ? `停机 ${fmtN(equip.downtime)} · 保养 ${fmtN(equip.maintEvents)} · 派工 ${fmtN(equip.assignments)}` : '只有台账'}</small></div>
    </section>

    <div className="psr-grid">
      <section className="psr-card">
        <h2>准备项目</h2>
        <div className="psr-options" role="group" aria-label="选择准备项目">
          {list.map((item) => <button key={item.id} type="button" aria-pressed={selected === item.id} onClick={() => setSelected(item.id)}>
            <span><strong>{item.name}</strong><small>{item.summary}</small></span><em>{item.status}</em>
          </button>)}
        </div>
      </section>

      <section className="psr-card" aria-live="polite">
        <div className="psr-title"><h2>{current.name}准备</h2><span>{current.status}</span></div>
        <p>{current.detail}</p>
        <details className="psr-checks" key={current.id}>
          <summary>查看{current.name}核对明细</summary>
          <dl>
            {checks[current.id].rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
            <div><dt>跟进岗位</dt><dd>{checks[current.id].owner}</dd></div>
          </dl>
        </details>
        <div className="psr-next"><strong>下一步</strong><p>{current.next}</p></div>
        <a className="psr-action" href={current.href}>{current.action} →</a>
        <a className="psr-workspace-link" href={current.id === 'material' ? '#purchase-order' : current.id === 'mold' ? '#tooling' : '#equipment'}>{current.id === 'material' ? '进入采购单工作区' : current.id === 'mold' ? '进入模具工作区' : '进入设备工作区'} →</a>
        <small>进入其他页面后请重新选择资料，不自动带入本页的核对结论。</small>
      </section>
    </div>
  </main>;
}
