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

  useEffect(() => {
    let alive = true;
    setLoading(true); setErr('');
    fetch(`${API}?pageSize=200`)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d) => { if (!alive) return; setRows(d.items || []); setSum(d); })
      .catch((e) => { if (alive) setErr(String(e.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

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
          老库 <b>pubJobStation</b> 39 个岗位（含工时、班次、提成比例、级别、晋升岗位、可休天数），
          在岗人数来自 <b>employeeStation</b> 的 1,276 条记录。
          <b>固定工资字段老库从未填写（39 个全为 0）</b>，故显示「未设置」。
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
        employeeStation 的 dataType 含义老库未标明，本页不用于过滤。
      </span>
    </div>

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
            <div><span>固定工资</span><strong>{current.fixedSalary === null ? '未设置（老库该字段 39 个岗位全为 0）' : `${money(current.fixedSalary)} 元`}</strong></div>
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
              在岗人数只覆盖 11 / 39 个岗位、1,007 / 4,030 人，<b>不是全员</b>；
              没有在岗记录的岗位照常列出，因为「没有记录」不等于「没有这个岗位」。
              固定工资字段在 39 个岗位里全部为 0，属老库未维护，显示「未设置」而不是 0 元。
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
