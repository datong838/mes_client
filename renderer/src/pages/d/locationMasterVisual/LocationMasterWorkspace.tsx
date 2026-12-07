// @ts-nocheck — 视觉稿移植（2026-12-07）：src/domains/locationMaster/LocationMasterWorkspace.jsx
import React, {useMemo, useState} from 'react';
import Pager from '../../../components/visualShared/Pager';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './locationMaster.css';
import {WAREHOUSES} from '../../../components/visualShared/locationData';

// 图标：本侧未装 @phosphor-icons/react，按既有移植口径内联 svg（形状语义等价，不影响文案与结构）。
const CheckCircle=({size=16})=><svg width={size} height={size} viewBox='0 0 16 16' fill='none' stroke='currentColor' strokeWidth='1.4' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'><circle cx='8' cy='8' r='6.2'/><path d='M5.2 8.2l2 2 3.6-3.8'/></svg>;
const Warning=({size=16})=><svg width={size} height={size} viewBox='0 0 16 16' fill='none' stroke='currentColor' strokeWidth='1.4' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'><path d='M8 2.2l6 10.8H2z'/><path d='M8 6.4v3.2'/><circle cx='8' cy='11.4' r='.7' fill='currentColor'/></svg>;


// 库位主数据：仓库 → 库区 → 库位三层，动作只有「新增 / 停用 / 启用 / 合并 / 撤销合并」。
// 边界：这里只维护库位身份与归属，不直接改库存数量（数量走收货、移库、盘点）。

// 仓库/库区结构来自 shared/locationData：选择器与主数据共用一份，避免两处各写一套。
const zoneOf = code => WAREHOUSES.flatMap(w => w.zones.map(z => ({...z, wh: w.id, whName: w.name}))).find(z => z.id === code);

const seed = () => [
  {code: 'R-AB-01', wh: 'WH-01', zone: 'R-AB', type: '悬臂架', cap: 12, capUnit: '托', attr: '重货 / 常温', state: '在用', since: '2025-03-01',
    occ: [{batch: 'LB-2026-016', material: '6063 铝棒 φ120', qty: 8.6, unit: '吨'}],
    refs: [{no: 'RC-2026-018', kind: '收货单'}, {no: 'LL-2026-042', kind: '领料单'}],
    log: [{at: '2025-03-01 09:12', act: '新增', by: '仓管 周敏', note: '原料仓启用，首批划线建档'}]},
  {code: 'R-AB-02', wh: 'WH-01', zone: 'R-AB', type: '悬臂架', cap: 12, capUnit: '托', attr: '重货 / 常温', state: '在用', since: '2025-03-01',
    occ: [{batch: 'LB-2026-021', material: '6061 铝棒 φ100', qty: 7.2, unit: '吨'}],
    refs: [{no: 'RC-2026-024', kind: '收货单'}], log: [{at: '2025-03-01 09:20', act: '新增', by: '仓管 周敏', note: '同批建档'}]},
  {code: 'R-AB-03', wh: 'WH-01', zone: 'R-AB', type: '地堆', cap: 8, capUnit: '托', attr: '重货 / 常温', state: '在用', since: '2025-03-01', occ: [], refs: [], log: [{at: '2025-03-01 09:26', act: '新增', by: '仓管 周敏', note: ''}]},
  {code: 'R-AB-04', wh: 'WH-01', zone: 'R-AB', type: '地堆', cap: 8, capUnit: '托', attr: '重货 / 常温', state: '停用', since: '2025-03-01', occ: [],
    refs: [], log: [{at: '2026-09-18 16:40', act: '停用', by: '仓管 周敏', note: '地坪沉降，待修缮'}]},
  {code: 'R-AB-05', wh: 'WH-01', zone: 'R-AB', type: '地堆', cap: 8, capUnit: '托', attr: '重货 / 常温', state: '已合并', mergedInto: 'R-AB-03', since: '2025-03-01', occ: [], mergedOcc: [],
    refs: [], log: [{at: '2026-06-02 10:05', act: '合并', by: '主数据 李伟', note: '并入 R-AB-03，历史库存不迁移'}]},
  {code: 'R-XC-01', wh: 'WH-01', zone: 'R-XC', type: '货架', cap: 40, capUnit: '托', attr: '防潮', state: '在用', since: '2025-03-01',
    occ: [{batch: 'XC-2026-031', material: '6063 型材坯 6m', qty: 42, unit: '托'}],
    refs: [{no: 'RC-2026-031', kind: '收货单'}], log: [{at: '2025-03-01 10:02', act: '新增', by: '仓管 周敏', note: ''}]},
  {code: 'R-XC-02', wh: 'WH-01', zone: 'R-XC', type: '货架', cap: 40, capUnit: '托', attr: '防潮', state: '在用', since: '2025-03-01', occ: [], refs: [], log: [{at: '2025-03-01 10:04', act: '新增', by: '仓管 周敏', note: ''}]},
  {code: 'R-XC-03', wh: 'WH-01', zone: 'R-XC', type: '货架', cap: 32, capUnit: '托', attr: '防潮', state: '在用', since: '2025-03-01', occ: [], refs: [], log: [{at: '2025-03-01 10:06', act: '新增', by: '仓管 周敏', note: ''}]},
  {code: 'R-FL-01', wh: 'WH-01', zone: 'R-FL', type: '货架', cap: 24, capUnit: '托', attr: '常温 / 小件', state: '在用', since: '2025-03-01',
    occ: [{batch: 'FL-2026-008', material: '包装膜 / 护角', qty: 6, unit: '托'}], refs: [{no: 'LL-2026-039', kind: '领料单'}],
    log: [{at: '2025-03-01 10:20', act: '新增', by: '仓管 周敏', note: ''}]},
  {code: 'R-FL-02', wh: 'WH-01', zone: 'R-FL', type: '货架', cap: 24, capUnit: '托', attr: '常温 / 小件', state: '在用', since: '2025-03-01', occ: [], refs: [], log: [{at: '2025-03-01 10:22', act: '新增', by: '仓管 周敏', note: ''}]},
  {code: 'W-EX-01', wh: 'WH-02', zone: 'W-EX', type: '在制架', cap: 20, capUnit: '托', attr: '在制 / 防碰伤', state: '在用', since: '2025-03-05',
    occ: [{batch: 'XS-2026-041-01', material: '挤压在制 华辰', qty: 6, unit: '托'}], refs: [{no: 'PM-2026-017', kind: '生产任务'}],
    log: [{at: '2025-03-05 08:40', act: '新增', by: '仓管 何静', note: ''}]},
  {code: 'W-EX-02', wh: 'WH-02', zone: 'W-EX', type: '在制架', cap: 20, capUnit: '托', attr: '在制 / 防碰伤', state: '在用', since: '2025-03-05', occ: [], refs: [], log: [{at: '2025-03-05 08:42', act: '新增', by: '仓管 何静', note: ''}]},
  {code: 'W-EX-03', wh: 'WH-02', zone: 'W-EX', type: '在制架', cap: 16, capUnit: '托', attr: '在制 / 防碰伤', state: '在用', since: '2025-03-05', occ: [], refs: [], log: [{at: '2025-03-05 08:44', act: '新增', by: '仓管 何静', note: ''}]},
  {code: 'W-OX-01', wh: 'WH-02', zone: 'W-OX', type: '挂具位', cap: 30, capUnit: '挂', attr: '氧化在制 / 防划伤', state: '在用', since: '2025-03-05',
    occ: [{batch: 'XS-2026-052-02', material: '氧化在制 恒达', qty: 12, unit: '挂'}], refs: [{no: 'PM-2026-023', kind: '生产任务'}],
    log: [{at: '2025-03-05 09:10', act: '新增', by: '仓管 何静', note: ''}]},
  {code: 'W-OX-02', wh: 'WH-02', zone: 'W-OX', type: '挂具位', cap: 30, capUnit: '挂', attr: '氧化在制 / 防划伤', state: '在用', since: '2025-03-05', occ: [], refs: [], log: [{at: '2025-03-05 09:12', act: '新增', by: '仓管 何静', note: ''}]},
  {code: 'W-PT-01', wh: 'WH-02', zone: 'W-PT', type: '挂具位', cap: 28, capUnit: '挂', attr: '喷涂在制 / 防尘', state: '在用', since: '2025-03-05', occ: [], refs: [], log: [{at: '2025-03-05 09:30', act: '新增', by: '仓管 何静', note: ''}]},
  {code: 'W-PT-02', wh: 'WH-02', zone: 'W-PT', type: '挂具位', cap: 28, capUnit: '挂', attr: '喷涂在制 / 防尘', state: '在用', since: '2025-03-05', occ: [], refs: [], log: [{at: '2025-03-05 09:32', act: '新增', by: '仓管 何静', note: ''}]},
  {code: 'W-PK-01', wh: 'WH-02', zone: 'W-PK', type: '地堆', cap: 18, capUnit: '托', attr: '包装在制', state: '在用', since: '2025-03-05', occ: [], refs: [], log: [{at: '2025-03-05 09:50', act: '新增', by: '仓管 何静', note: ''}]},
  {code: 'W-PK-02', wh: 'WH-02', zone: 'W-PK', type: '地堆', cap: 18, capUnit: '托', attr: '包装在制', state: '在用', since: '2025-03-05', occ: [], refs: [], log: [{at: '2025-03-05 09:52', act: '新增', by: '仓管 何静', note: ''}]},
  {code: 'F-DS-01', wh: 'WH-03', zone: 'F-DS', type: '货架', cap: 36, capUnit: '托', attr: '成品 / 防潮', state: '在用', since: '2025-03-08',
    occ: [{batch: 'XS-2026-041', material: '成品 华辰 6m', qty: 12, unit: '托'}], refs: [{no: 'FH-2026-012', kind: '发货通知'}],
    log: [{at: '2025-03-08 14:10', act: '新增', by: '仓管 周敏', note: ''}]},
  {code: 'F-DS-02', wh: 'WH-03', zone: 'F-DS', type: '货架', cap: 36, capUnit: '托', attr: '成品 / 防潮', state: '在用', since: '2025-03-08', occ: [], refs: [], log: [{at: '2025-03-08 14:12', act: '新增', by: '仓管 周敏', note: ''}]},
  {code: 'F-DS-03', wh: 'WH-03', zone: 'F-DS', type: '货架', cap: 30, capUnit: '托', attr: '成品 / 防潮', state: '在用', since: '2025-03-08', occ: [], refs: [], log: [{at: '2025-03-08 14:14', act: '新增', by: '仓管 周敏', note: ''}]},
  {code: 'F-QC-01', wh: 'WH-03', zone: 'F-QC', type: '待检区', cap: 20, capUnit: '托', attr: '待检 / 不发货', state: '在用', since: '2025-03-08',
    occ: [{batch: 'XS-2026-047', material: '待检成品 明远', qty: 3, unit: '托'}], refs: [{no: 'JY-2026-009', kind: '检验任务'}],
    log: [{at: '2025-03-08 14:20', act: '新增', by: '仓管 周敏', note: ''}]},
  {code: 'F-QC-02', wh: 'WH-03', zone: 'F-QC', type: '待检区', cap: 20, capUnit: '托', attr: '待检 / 不发货', state: '在用', since: '2025-03-08', occ: [], refs: [], log: [{at: '2025-03-08 14:22', act: '新增', by: '仓管 周敏', note: ''}]},
  {code: 'F-RT-01', wh: 'WH-03', zone: 'F-RT', type: '暂存区', cap: 12, capUnit: '托', attr: '退回 / 待判定', state: '在用', since: '2025-04-11', occ: [], refs: [], log: [{at: '2025-04-11 11:05', act: '新增', by: '仓管 周敏', note: ''}]},
  {code: 'H-IS-01', wh: 'WH-05', zone: 'H-IS', type: '隔离区', cap: 10, capUnit: '托', attr: '隔离 / 需批准放行', state: '在用', since: '2025-05-06',
    occ: [{batch: 'XS-2026-038', material: '隔离品 色差', qty: 2, unit: '托'}], refs: [{no: 'NC-2026-004', kind: '不合格处置'}],
    log: [{at: '2025-05-06 15:30', act: '新增', by: '质量 郑洁', note: '隔离区单独建档'}]},
  {code: 'H-IS-02', wh: 'WH-05', zone: 'H-IS', type: '隔离区', cap: 10, capUnit: '托', attr: '隔离 / 需批准放行', state: '停用', since: '2025-05-06', occ: [], refs: [], log: [{at: '2026-08-20 09:15', act: '停用', by: '质量 郑洁', note: '并入 H-IS-01 管理'}]},
  {code: 'S-SC-01', wh: 'WH-06', zone: 'S-SC', type: '地堆', cap: 40, capUnit: '托', attr: '废料 / 露天', state: '在用', since: '2025-05-06',
    occ: [{batch: 'SC-2026-014', material: '废铝屑', qty: 9, unit: '托'}], refs: [{no: 'SC-2026-006', kind: '废料入库'}],
    log: [{at: '2025-05-06 16:00', act: '新增', by: '仓管 何静', note: ''}]},
];

const toneOf = state => (state === '在用' ? 'ok' : state === '停用' ? 'off' : 'merged');
const occText = row => (row.occ.length ? `${row.occ.reduce((s, o) => s + o.qty, 0)} ${row.occ[0].unit}` : '空');
const PAGESIZE = 10;

export default function LocationMasterWorkspace() {
  const [rows, setRows] = useState(seed);
  const [zone, setZone] = useWorkspaceState('lm.zone.v1', 'ALL');
  // 筛选是「这一屏在看什么」，不是用户偏好：按共享件约定放会话态，刷新回默认，不写持久层。
  const [stateFilter, setStateFilter] = useWorkspaceState('lm.state.v1', '全部');
  const [keyword, setKeyword] = useWorkspaceState('lm.keyword.v1', '');
  const [selected, setSelected] = useWorkspaceState('lm.selected.v1', 'R-AB-01');
  const [page, setPage] = useState(1);
  const [pending, setPending] = useState(null);   // {kind, target?}
  const [form, setForm] = useState(null);         // 新增表单
  const [toast, setToast] = useState('');

  const current = rows.find(r => r.code === selected) || rows[0];
  const zones = WAREHOUSES.flatMap(w => w.zones.map(z => ({...z, whName: w.name})));

  const filtered = useMemo(() => rows.filter(row => {
    if (zone !== 'ALL' && row.zone !== zone) return false;
    if (stateFilter !== '全部' && row.state !== stateFilter) return false;
    const kw = keyword.trim().toLowerCase();
    if (kw && ![row.code, row.type, row.attr, ...row.occ.map(o => o.material)].join(' ').toLowerCase().includes(kw)) return false;
    return true;
  }), [rows, zone, stateFilter, keyword]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGESIZE));
  const pageNo = Math.min(page, pages);
  const visible = filtered.slice((pageNo - 1) * PAGESIZE, pageNo * PAGESIZE);

  const counts = {
    total: rows.length,
    inUse: rows.filter(r => r.state === '在用').length,
    off: rows.filter(r => r.state === '停用').length,
    merged: rows.filter(r => r.state === '已合并').length,
    occupied: rows.filter(r => r.occ.length).length,
  };

  const resetFilters = () => { setStateFilter('全部'); setKeyword(''); setZone('ALL'); setPage(1); };
  const filtersOn = stateFilter !== '全部' || !!keyword.trim() || zone !== 'ALL';

  const log = (row, act, note) => ({...row, log: [...row.log, {at: '2026-11-20 12:30', act, by: '主数据 李伟', note}]});
  const replace = next => setRows(prev => prev.map(r => (r.code === next.code ? next : r)));

  // 停用：有存货就不让停——不是隐藏按钮，是禁用并写清原因。
  const canStop = current && current.state === '在用' && current.occ.length === 0;

  const doStop = () => {
    replace(log({...current, state: '停用'}, '停用', '人工停用，库位腾空后办理'));
    setPending(null); setToast(`${current.code} 已停用，仍可查询历史引用`);
  };
  const doResume = () => {
    replace(log({...current, state: '在用'}, '启用', '恢复在用'));
    setToast(`${current.code} 已恢复在用`);
  };
  const doMerge = () => {
    const target = rows.find(r => r.code === pending.target);
    const moved = current.occ;
    const nextTarget = {...target, occ: [...target.occ, ...moved], log: [...target.log, {at: '2026-11-20 12:30', act: '接收合并', by: '主数据 李伟', note: `接收 ${current.code} 的 ${moved.length} 条存货归属`}]};
    const nextSource = log({...current, state: '已合并', mergedInto: target.code, occ: [], mergedOcc: moved}, '合并', `并入 ${target.code}；只改归属，数量不迁移`);
    setRows(prev => prev.map(r => r.code === nextTarget.code ? nextTarget : (r.code === nextSource.code ? nextSource : r)));
    setPending(null); setToast(`${current.code} 已并入 ${target.code}：${moved.length} 条存货改归属，数量不变`);
  };
  const doUnmerge = () => {
    const target = rows.find(r => r.code === current.mergedInto);
    const back = current.mergedOcc || [];
    const nextTarget = target ? {...target, occ: target.occ.filter(o => !back.includes(o)), log: [...target.log, {at: '2026-11-20 12:30', act: '撤销合并', by: '主数据 李伟', note: `退回 ${current.code} 的存货归属`}]} : null;
    const nextSource = log({...current, state: '在用', mergedInto: undefined, occ: back, mergedOcc: []}, '撤销合并', `从 ${current.mergedInto} 退回归属`);
    setRows(prev => prev.map(r => (r.code === nextSource.code ? nextSource : (nextTarget && r.code === nextTarget.code ? nextTarget : r))));
    setToast(`${current.code} 已恢复，存货归属退回`);
  };

  const create = e => {
    e.preventDefault();
    const code = (form.code || '').trim().toUpperCase();
    if (!code) return setToast('请填写库位编码');
    if (rows.some(r => r.code === code)) return setToast(`${code} 已存在，不能重复建档`);
    const wh = code.split('-')[0];
    const zoneId = `${wh}-${(code.split('-')[1] || '').toUpperCase()}`;
    if (!zones.some(z => z.id === zoneId)) return setToast(`库区 ${zoneId} 不存在，先在仓库下建库区`);
    const row = {code, wh: code.split('-')[0], zone: zoneId, type: form.type || '地堆', cap: Number(form.cap) || 0, capUnit: form.capUnit || '托',
      attr: form.attr || '常温', state: '在用', since: '2026-11-20', occ: [], refs: [], log: [{at: '2026-11-20 12:30', act: '新增', by: '主数据 李伟', note: form.note || ''}]};
    setRows(prev => [row, ...prev]); setSelected(code); setForm(null); setToast(`${code} 已建档，可收货`);
  };

  const exportCsv = () => {
    const head = ['库位', '仓库', '库区', '类型', '容量', '属性', '状态', '当前占用', '合并到'];
    const body = filtered.map(r => [r.code, zoneOf(r.zone)?.whName || '', zoneOf(r.zone)?.name || '', r.type, `${r.cap} ${r.capUnit}`, r.attr, r.state, occText(r), r.mergedInto || '']);
    const csv = [head, ...body].map(line => line.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([`\ufeff${csv}`], {type: 'text/csv;charset=utf-8'}));
    const a = document.createElement('a'); a.href = url; a.download = '库位主数据.csv'; a.click(); URL.revokeObjectURL(url);
    setToast(`已导出 ${filtered.length} 条（当前筛选口径）`);
  };

  return <div className="lm">
    <header className="lm-head">
      <div>
        <p className="eyebrow">WH-01 · 仓储主数据</p>
        <h1>库位主数据</h1>
        <p className="lm-sub">按仓库 → 库区 → 库位建档与维护；停用前必须腾空，合并只改归属不改数量。当前口径：一厂 5 个仓库 / 12 个库区 / {counts.total} 个库位。</p>
      </div>
      <div className="lm-sum" role="group" aria-label="库位概况">
        <div><span>库位</span><strong>{counts.total}</strong><small>在用 {counts.inUse} · 停用 {counts.off} · 合并 {counts.merged}</small></div>
        <div><span>有存货</span><strong>{counts.occupied}</strong><small>停用前须清零或移库</small></div>
        <div><span>库区</span><strong>{zones.length}</strong><small>{WAREHOUSES.length} 个仓库</small></div>
      </div>
    </header>

    <div className="lm-layout">
      <aside className="lm-rail" aria-label="按仓库与库区筛选">
        <button type="button" className="lm-rail-all" aria-pressed={zone === 'ALL'} onClick={() => { setZone('ALL'); setPage(1); }}>全部库位<strong>{rows.length}</strong></button>
        {WAREHOUSES.map(w => <div className="lm-wh" key={w.id}>
          <p className="lm-wh-name">{w.name}<small>{w.id}</small></p>
          {w.zones.map(z => {
            const n = rows.filter(r => r.zone === z.id).length;
            return <button type="button" key={z.id} className="lm-zone" aria-pressed={zone === z.id} onClick={() => { setZone(z.id); setPage(1); }}>
              <span>{z.name}</span><em>{n}</em>
            </button>;
          })}
        </div>)}
      </aside>

      <section className="lm-list">
        <div className="lm-bar">
          <div className="lm-chips" role="group" aria-label="按状态筛选">
            {['全部', '在用', '停用', '已合并'].map(s => <button type="button" key={s} className="lm-chip" aria-pressed={stateFilter === s}
              onClick={() => { setStateFilter(s); setPage(1); }}>{s}{s === '全部' ? <strong>{rows.length}</strong> : <strong>{rows.filter(r => r.state === s).length}</strong>}</button>)}
          </div>
          <label className="lm-search">查库位 / 类型 / 存货
            <input value={keyword} onChange={e => { setKeyword(e.target.value); setPage(1); }} placeholder="如 R-AB-01、悬臂架、6063" />
          </label>
          <button type="button" className="button lm-btn" onClick={() => setForm(form ? null : {code: '', type: '地堆', cap: '', capUnit: '托', attr: '常温', note: ''})}>{form ? '收起新增' : '新增库位'}</button>
          <button type="button" className="lm-link" onClick={exportCsv}>导出 CSV</button>
        </div>

        {form && <form className="lm-form" onSubmit={create}>
          <p><strong>新增库位</strong><small>编码规则：仓库-库区-序号，如 R-XC-04；库区必须已存在。</small></p>
          <label>编码<input value={form.code} onChange={e => setForm({...form, code: e.target.value})} placeholder="R-XC-04" /></label>
          <label>类型<select value={form.type} onChange={e => setForm({...form, type: e.target.value})}>
            {['地堆', '货架', '悬臂架', '在制架', '挂具位', '待检区', '暂存区', '隔离区'].map(t => <option key={t}>{t}</option>)}
          </select></label>
          <label>容量<input value={form.cap} onChange={e => setForm({...form, cap: e.target.value})} inputMode="numeric" placeholder="24" /></label>
          <label>单位<select value={form.capUnit} onChange={e => setForm({...form, capUnit: e.target.value})}><option>托</option><option>挂</option><option>吨</option></select></label>
          <label>属性<input value={form.attr} onChange={e => setForm({...form, attr: e.target.value})} placeholder="防潮 / 重货" /></label>
          <button type="submit" className="button primary lm-btn">建档</button>
        </form>}

        <div className="lm-scroll">
          <table className="lm-table">
            <colgroup><col style={{width: '19%'}} /><col style={{width: '12%'}} /><col style={{width: '10%'}} /><col style={{width: '28%'}} /><col style={{width: '14%'}} /><col style={{width: '17%'}} /></colgroup>
            <thead><tr><th>库位</th><th>类型</th><th>容量</th><th>当前占用</th><th>状态</th><th>最近单据</th></tr></thead>
            <tbody>{visible.map(row => <tr key={row.code} className={row.code === current?.code ? 'is-selected' : ''}>
              <td><button type="button" className="lm-code" onClick={() => { setSelected(row.code); setPending(null); }}>
                <strong>{row.code}</strong><small>{zoneOf(row.zone)?.name}</small>
              </button></td>
              <td>{row.type}</td>
              <td>{row.cap} {row.capUnit}</td>
              <td>{row.occ.length ? row.occ.map(o => <span key={o.batch} className="lm-occ">{o.material} · {o.qty} {o.unit}</span>) : <span className="lm-empty-occ">空</span>}</td>
              <td><span className={`lm-badge is-${toneOf(row.state)}`}>{row.state}</span>{row.mergedInto && <small className="lm-merge-to">→ {row.mergedInto}</small>}</td>
              <td>{row.refs.length ? row.refs[0].no : '—'}</td>
            </tr>)}</tbody>
          </table>
          {!visible.length && <p className="empty-state">当前筛选没有库位，<button type="button" className="link" onClick={resetFilters}>清除筛选</button></p>}
        </div>
        <Pager page={pageNo} pages={pages} total={filtered.length} size={PAGESIZE} unit="个" label="库位分页" onChange={setPage} />
        <p className="lm-count">共 {filtered.length} 个库位 · 本页 {visible.length} 个{filtersOn ? ' · 已按库区/状态/关键词收窄' : ''}</p>
      </section>

      <aside className="lm-detail" aria-label="库位详情">
        {!current ? <p className="empty-state">左侧选一个库位</p> : <>
          <header className="lm-detail-head">
            <div><small>{zoneOf(current.zone)?.whName} · {zoneOf(current.zone)?.name}</small><strong>{current.code}</strong></div>
            <span className={`lm-badge is-${toneOf(current.state)}`}>{current.state}</span>
          </header>
          <dl className="lm-facts">
            <div><dt>类型 / 容量</dt><dd>{current.type} · {current.cap} {current.capUnit}</dd></div>
            <div><dt>属性</dt><dd>{current.attr}</dd></div>
            <div><dt>启用日期</dt><dd>{current.since}</dd></div>
            <div><dt>当前占用</dt><dd>{current.occ.length ? `${current.occ.length} 批 · ${occText(current)}` : '空库位'}</dd></div>
            {current.mergedInto && <div><dt>合并到</dt><dd>{current.mergedInto}（只改归属，数量未迁移）</dd></div>}
          </dl>

          {current.occ.length > 0 && <div className="lm-block">
            <p className="lm-block-head"><strong>占用明细</strong><small>只读，数量在收货/移库/盘点里改</small></p>
            <ul className="lm-occ-list">{current.occ.map(o => <li key={o.batch}><strong>{o.batch}</strong><span>{o.material}</span><em>{o.qty} {o.unit}</em></li>)}</ul>
          </div>}

          <div className="lm-block">
            <p className="lm-block-head"><strong>被这些单据引用</strong><small>停用前先确认没有未结引用</small></p>
            {current.refs.length ? <ul className="lm-ref-list">{current.refs.map(r => <li key={r.no}>{r.no}<span>{r.kind}</span></li>)}</ul> : <p className="lm-muted">暂无未结单据引用。</p>}
          </div>

          <div className="lm-actions">
            {current.state === '在用' && <>
              <button type="button" className="button lm-btn" disabled={!canStop} onClick={() => setPending({kind: 'stop'})}>停用</button>
              <button type="button" className="button lm-btn" onClick={() => setPending({kind: 'merge', target: ''})}>合并到…</button>
            </>}
            {current.state === '停用' && <button type="button" className="button primary lm-btn" onClick={doResume}>恢复启用</button>}
            {current.state === '已合并' && <button type="button" className="button lm-btn" onClick={() => setPending({kind: 'unmerge'})}>撤销合并</button>}
          </div>
          {current.state === '在用' && current.occ.length > 0 && <p className="lm-warn"><Warning size={16} />还有 {current.occ.length} 批存货（{occText(current)}），停用按钮已禁用：先移库或在盘点里清零，再停用。</p>}

          {pending?.kind === 'stop' && <div className="lm-confirm" role="alertdialog" aria-label="确认停用">
            <p><strong>停用 {current.code}？</strong><small>停用后不能再作为收货/领料目标，历史引用与履历保留，可随时恢复。</small></p>
            <div><button type="button" className="button lm-btn" onClick={() => setPending(null)}>取消</button><button type="button" className="button primary lm-btn" onClick={doStop}>确认停用</button></div>
          </div>}

          {pending?.kind === 'merge' && <div className="lm-confirm" role="alertdialog" aria-label="确认合并">
            <p><strong>把 {current.code} 并入哪个库位？</strong><small>只把 {current.occ.length} 条存货的归属改到目标库位，数量不变；源库位转为「已合并」，可撤销。</small></p>
            <label>目标库位（同库区）<select value={pending.target} onChange={e => setPending({...pending, target: e.target.value})}>
              <option value="">选择目标</option>
              {rows.filter(r => r.zone === current.zone && r.code !== current.code && r.state === '在用').map(r => <option key={r.code} value={r.code}>{r.code}</option>)}
            </select></label>
            <div><button type="button" className="button lm-btn" onClick={() => setPending(null)}>取消</button><button type="button" className="button primary lm-btn" disabled={!pending.target} onClick={doMerge}>确认合并</button></div>
          </div>}

          {pending?.kind === 'unmerge' && <div className="lm-confirm" role="alertdialog" aria-label="确认撤销合并">
            <p><strong>撤销 {current.code} → {current.mergedInto} 的合并？</strong><small>存货归属退回源库位，目标库位扣回对应批次；数量不变。</small></p>
            <div><button type="button" className="button lm-btn" onClick={() => setPending(null)}>取消</button><button type="button" className="button primary lm-btn" onClick={doUnmerge}>确认撤销</button></div>
          </div>}

          <details className="lm-log">
            <summary>变更履历（{current.log.length}）</summary>
            <ul>{[...current.log].reverse().map((h, i) => <li key={i}><strong>{h.act}</strong><span>{h.at} · {h.by}</span>{h.note && <small>{h.note}</small>}</li>)}</ul>
          </details>

          <details className="lm-log">
            <summary>这页不能干什么</summary>
            <ul>
              <li><strong>不改库存数量</strong><span>数量只由收货、领退、移库、盘点产生；合并只改归属。</span></li>
              <li><strong>不删库位</strong><span>有历史引用的库位只能停用，保证单据可追溯。</span></li>
              <li><strong>不跨仓合并</strong><span>合并限同一库区内，避免货权与承担部门混乱。</span></li>
            </ul>
          </details>
        </>}
      </aside>
    </div>

    {toast && <div className="lm-toast" role="status"><CheckCircle size={18} />{toast}<button type="button" onClick={() => setToast('')}>知道了</button></div>}
  </div>;
}
