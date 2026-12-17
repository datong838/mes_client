// @ts-nocheck — 视觉稿移植（岗位档案，2026-12-10 新增）
/**
 * 岗位档案（老库 pubJobStation 39 岗位 + employeeStation 1,276 在岗记录）
 *
 * 数据来源：GET /api/tnet/page/job-station
 *   · stationId / stationName / deptCode / deptName / workHours / shiftStartHour / shiftEndHour
 *   · fixedSalary（**39 个全为 0 → 接口返回 null**）/ salaryType / produceRatio / testRatio
 *   · stationLevel / promotionStationId / allowRestDays / headcount（在岗人数）
 *   · summary：39 岗位 / 12 部门 / 1,276 在岗记录 / 覆盖 1,007 人（共 4,030）/ 覆盖 11 岗位
 *
 * 事实边界（不补零、不编）：
 *   · **fixedSalary 39 个岗位全为 0 —— 老库从未填过薪资**，故显示「未设置」，绝不显示 0 元
 *   · **employeeStation.dataType 含义未确认**（1: 1,019 条 / 0: 257 条）→ 不用于过滤，不影响 headcount
 *   · headcount 只覆盖 11/39 岗位、1,007/4,030 人 → **不是全员**，页面显式说明
 *   · 0 人的岗位照常列出：「没有在岗记录」≠「没有这个岗位」
 *   · 本页与「按岗位浏览」（review-role-browse）不是一回事：那个是系统角色导航，这个是人事岗位档案
 */
import React, {useEffect, useMemo, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../../../components/visualShared/reportPage.css';

const API = '/api/tnet/page/job-station';
const num = (v) => (v === null || v === undefined ? '—' : Number(v).toLocaleString('zh-CN'));
const pct = (v) => (v === null || v === undefined ? '—' : `${(Number(v) * 100).toFixed(0)}%`);

export default function JobStation() {
  const [onlyStaffed, setOnlyStaffed] = useWorkspaceState('js.onlystaffed.v1', false);
  const [rows, setRows] = useState([]);
  const [sum, setSum] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [selected, setSelected] = useState('');

  const load = React.useCallback(() => {
    let alive = true;
    setLoading(true); setErr('');
    fetch(`${API}?pageSize=200`)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d) => { if (!alive) return; setRows(d.items || []); setSum(d); })
      .catch((e) => { if (alive) setErr(String(e.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);
  const reload = React.useCallback(() => { loadRef.current(); }, []);
  const loadRef = React.useRef(load);
  loadRef.current = load;
  useEffect(() => load(), [load]);

  const shown = useMemo(
    () => (onlyStaffed ? rows.filter((x) => x.headcount > 0) : rows),
    [rows, onlyStaffed],
  );
  const current = shown.find((x) => x.stationId === selected) || shown[0] || null;
  const staffed = rows.filter((x) => x.headcount > 0).length;
  const totalHead = rows.reduce((s, x) => s + (x.headcount || 0), 0);

  return <div className="rp">
    <header className="rp-head">
      <div>
        <p className="eyebrow">HR-01 · 岗位编制</p>
        <h1>岗位档案</h1>
        <p className="rp-sub">
          现有数据 <b>pubJobStation</b> {num(sum?.summary?.stations)} 个岗位（含工时、班次、提成比例、级别、晋升岗位、可休天数），
          在岗人数来自 <b>employeeStation</b> 的 {num(sum?.summary?.assignmentRecords)} 条记录。
          <b>固定工资字段现有数据从未填写（{num(sum?.summary?.stations)} 个全为 0）</b>，故显示「未设置」。
        </p>
      </div>
      <div className="rp-sum" role="group" aria-label="岗位总览">
        <div><span>岗位数</span><strong>{num(sum?.summary?.stations)}</strong><small>{num(sum?.summary?.departments)} 个部门</small></div>
        <div><span>在岗记录</span><strong>{num(sum?.summary?.assignmentRecords)}</strong><small>employeeStation 原值</small></div>
        <div><span>覆盖员工</span><strong>{num(sum?.summary?.coveredEmployees)}</strong>
          <small>占在册 {num(sum?.summary?.employeeTotal)} 人的 {sum ? Math.round((sum.summary.coveredEmployees / sum.summary.employeeTotal) * 100) : '—'}%</small></div>
        <div><span>有在岗的岗位</span><strong>{num(sum?.summary?.coveredStations)} / {num(sum?.summary?.stations)}</strong><small>只覆盖部分岗位，非全员</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <div className="rp-chips" role="group" aria-label="筛选">
        <button type="button" className="rp-chip" aria-pressed={onlyStaffed} onClick={() => setOnlyStaffed(true)}>
          只看有在岗<strong>{staffed}</strong>
        </button>
        <button type="button" className="rp-chip" aria-pressed={!onlyStaffed} onClick={() => setOnlyStaffed(false)}>
          全部岗位<strong>{rows.length}</strong>
        </button>
      </div>
      <span className="rp-muted">
        合计在岗 {num(totalHead)} 人（按岗位去重后可能略高于覆盖人数，因一人可能挂多岗）。
        employeeStation 的 dataType 含义现有数据未标明，本页不用于过滤。
      </span>
    </div>

    {/* F27 ⑤：岗位在线维护（details 折叠面板——需要时新增/编辑岗位，不再新开发） */}
    <details className="rp-block" data-testid="position-maintain">
      <summary>岗位在线维护（新增 / 编辑 · 写审计）</summary>
      <PositionMaintain onDone={reload} />
    </details>

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          <table className="rp-table">
            <colgroup><col style={{width: '24%'}} /><col style={{width: '16%'}} /><col style={{width: '11%'}} /><col style={{width: '10%'}} /><col style={{width: '11%'}} /><col style={{width: '12%'}} /></colgroup>
            <thead><tr><th>岗位</th><th>部门</th><th>在岗人数</th><th>工时</th><th>提成比例</th><th>可休天数</th></tr></thead>
            <tbody>
              {shown.map((x) => <tr key={x.stationId} className={current && x.stationId === current.stationId ? 'is-selected' : ''}>
                <td><button type="button" className="rp-key" onClick={() => setSelected(x.stationId)}>{x.stationName || `岗位 ${x.stationId}`}</button></td>
                <td>{x.deptName || x.deptCode || '—'}</td>
                <td className="is-num">{x.headcount ? num(x.headcount) : '无记录'}</td>
                <td className="is-num">{x.workHours ?? '—'}</td>
                <td className="is-num">{pct(x.produceRatio)}</td>
                <td className="is-num">{x.allowRestDays ?? '—'}</td>
              </tr>)}
            </tbody>
          </table>
          {loading && <p className="empty-state">正在读取岗位档案…</p>}
          {!loading && err && <p className="empty-state">读取失败：{err}（未用本地假数据替代）</p>}
          {!loading && !err && !shown.length && <p className="empty-state">没有读到岗位。</p>}
        </div>
      </section>

      <aside className="rp-detail">
        {!current ? <p className="empty-state">左侧选一个岗位查看详情。</p> : <>
          <div className="rp-detail-head">
            <div>
              <p className="eyebrow">岗位 {current.stationId} · {current.deptName || current.deptCode || '—'}</p>
              <h2>{current.stationName || '—'}</h2>
            </div>
            <span className="rp-muted">在岗 {current.headcount ? num(current.headcount) : '无记录'}</span>
          </div>
          <div className="rp-facts">
            <div><span>工时 / 天</span><strong>{current.workHours ?? '—'}</strong></div>
            <div><span>班次</span><strong>
              {current.shiftStartHour ?? '—'}:00 ~ {current.shiftEndHour ?? '—'}:00
            </strong></div>
            <div><span>固定工资</span><strong>{current.fixedSalary === null ? `未设置（现有该字段 ${num(sum?.summary?.stations)} 个岗位全为 0）` : `${money(current.fixedSalary)} 元`}</strong></div>
            <div><span>工资类型</span><strong>{current.salaryType || '—'}</strong></div>
            <div><span>生产提成比例</span><strong>{pct(current.produceRatio)}</strong></div>
            <div><span>质检提成比例</span><strong>{pct(current.testRatio)}</strong></div>
            <div><span>岗位级别</span><strong>{current.stationLevel || '—'}</strong></div>
            <div><span>晋升岗位</span><strong>{current.promotionStationId || '—'}</strong></div>
            <div><span>可休天数</span><strong>{current.allowRestDays ?? '—'}</strong></div>
          </div>
          <div className="rp-block">
            <p className="rp-block-head">口径说明</p>
            <p className="rp-muted">
              在岗人数只覆盖 {num(sum?.summary?.coveredStations)} / {num(sum?.summary?.stations)} 个岗位、{num(sum?.summary?.coveredEmployees)} / {num(sum?.summary?.employeeTotal)} 人，<b>不是全员</b>；
              没有在岗记录的岗位照常列出，因为「没有记录」不等于「没有这个岗位」。
              固定工资字段在 {num(sum?.summary?.stations)} 个岗位里全部为 0，属现有数据未维护，显示「未设置」而不是 0 元。
            </p>
          </div>
        </>}
      </aside>
    </div>
  </div>;
}

function money(v) {
  return Number(v).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2});
}

/** F27 ⑤：岗位在线维护面板（POST page/org-catalog/position；成功后回调刷新）。 */
function PositionMaintain({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState('');
  const [departmentCode, setDepartmentCode] = useState('0299');
  const [group, setGroup] = useState('operator');
  const [status, setStatus] = useState('active');
  const [editName, setEditName] = useState(''); // 编辑模式：已有岗位名
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const GROUPS = [
    ['sales', '销售/客服'], ['tech', '技术'], ['quality', '质量'], ['production', '生产管理'],
    ['foreman', '班组长'], ['operator', '操作工'], ['mold', '模具'], ['purchasing', '采购'],
    ['warehouse', '仓管'], ['finance', '财务'], ['management', '公司管理'], ['hr', '人事'],
    ['statistics', '统计'], ['logistics', '后勤'],
  ];
  const DEPTS = [
    ['0299', '车间工种（一线岗默认）'], ['0201', '制造科'], ['020101', '制造一科(挤压)'],
    ['020102', '制造二科(加工)'], ['020103', '制造三科(喷涂)'], ['020104', '制造四科(全检)'],
    ['0202', '技术科'], ['0204', '品质科'], ['0205', '仓库'], ['0203', '业务科'], ['0206', '财务科'],
  ];

  const post = async (body: Record<string, unknown>) => {
    setBusy(true); setMsg('');
    try {
      const r = await fetch('/api/tnet/page/org-catalog/position', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(`${d.code || r.status}: ${d.message || '失败'}`);
      setMsg(`✅ ${body.action === 'create' ? '已新增' : '已更新'}：${d.name || d.id}${d.changed ? `（${JSON.stringify(d.changes)}）` : ''}`);
      onDone();
    } catch (e) {
      setMsg(`❌ ${String((e as Error).message || e)}`);
    } finally {
      setBusy(false);
    }
  };

  return <div style={{ display: 'grid', gap: 8 }}>
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
      <label>新增岗位名 <input value={name} onChange={(e) => setName(e.target.value)} placeholder="如：包装工" /></label>
      <label>部门 <select value={departmentCode} onChange={(e) => setDepartmentCode(e.target.value)}>
        {DEPTS.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
      </select></label>
      <label>分组 <select value={group} onChange={(e) => setGroup(e.target.value)}>
        {GROUPS.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
      </select></label>
      <label>状态 <select value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="active">active（在用）</option>
        <option value="draft">draft（草稿）</option>
        <option value="retired">retired（停用）</option>
      </select></label>
      <button type="button" disabled={busy || !name.trim()} onClick={() => post({ action: 'create', name, departmentCode, group, status })}>新增</button>
    </div>
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
      <label>编辑已有岗位（按名） <input value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="输入现有岗位名" /></label>
      <label>改分组 <select value={group} onChange={(e) => setGroup(e.target.value)}>
        <option value="">（不变）</option>
        {GROUPS.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
      </select></label>
      <label>改状态 <select value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="">（不变）</option>
        <option value="active">active</option>
        <option value="retired">retired（停用）</option>
      </select></label>
      <button type="button" disabled={busy || !editName.trim()} onClick={() => post({ action: 'update', name: editName, group, status })}>按名更新</button>
    </div>
    {msg ? <p className="rp-muted" role="status">{msg}</p> : null}
    <p className="rp-muted">说明：按名更新需先在下方列表选中岗位后复制其名（id 更新走 API 直调）；每次操作写 position_audit_log 审计。</p>
  </div>;
}
