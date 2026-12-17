// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useEffect, useState } from "react";
import "./laborEntry.css";

/**
 * 登记作业工时（带写通道）
 *
 * 真实来源：
 *   · 作业人员名单 ← /api/tnet/page/peopleJourney（老库岗位记录 1,026 条，带姓名）
 *   · 当前生产单 ← /api/tnet/page/task-preparation（真实的待备产单）
 *   · 保存草稿   ← POST /api/tnet/labor-entry/draft → 落 labor_entry_draft
 *   · 最近草稿   ← GET  /api/tnet/labor-entry/drafts
 *
 * 刻意不写生产表：labor_entry / labor_entry_data 各 455,534 行，写一条要双表同 id/created_at，
 * 且 report_id 必须指向真实 production_report、employee_id 必须指向 employee。
 * 这里先把人名与单号按文本存草稿，等确认真实报工单与员工后再由受控命令转入。
 */
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// PAGE_TRUNCATION_OK: 这里的 pageSize=200 在 fetchAllPeople 里循环翻页，直到取满 total 为止，
// 不是只拉一页（下拉必须能选到全部 1,026 人）。
export default function LaborEntry() {
  const [hours, setHours] = useState("");
  const [worker, setWorker] = useState("");
  const [recorder, setRecorder] = useState("");
  const [orderNo, setOrderNo] = useState("");
  const [people, setPeople] = useState([]);
  const [peopleTotal, setPeopleTotal] = useState(0);
  const [drafts, setDrafts] = useState([]);
  const [draftTotal, setDraftTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState("");
  const [preview, setPreview] = useState(null);

  const loadDrafts = () =>
    fetch("/api/tnet/labor-entry/drafts?limit=20")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d) { setDrafts(d.items || []); setDraftTotal(d.total || 0); } })
      .catch(() => {});

  // 人员名单要**全量**：端点单页上限 200，1,026 人只取第一页会有 826 人不在下拉里，
  // 选不到就等于强迫用户挑错人。逐页取到 total 为止（6 次请求，一次性）。
  const fetchAllPeople = async () => {
    // F26/P1：选人下拉不再按姓名去重（老库 57 组真重名会被并成一个人），改按工号唯一；
    // option 显示「工号 · 姓名 · 部门」区分同名者；离职中心（部门名含「离职」）默认不列。
    const people = [];
    const seen = new Set();
    let page = 1;
    let total = 0;
    for (; page <= 50; page += 1) {
      const r = await fetch(`/api/tnet/page/peopleJourney?page=${page}&pageSize=200`);
      if (!r.ok) break;
      const d = await r.json();
      total = Number(d?.total || 0);
      const got = (d?.items || []).filter((x) => x.id && x.employeeName);
      for (const x of got) {
        if (seen.has(x.id)) continue;
        seen.add(x.id);
        if (String(x.department || '').includes('离职')) continue; // P1：离职中心默认不列
        people.push(`${x.id} · ${x.employeeName} · ${x.department}`);
      }
      if (!got.length || seen.size >= total) break;
    }
    return { names: people, total };
  };

  useEffect(() => {
    let alive = true;
    setLoading(true); setError("");
    Promise.all([
      fetchAllPeople().catch(() => ({ names: [], total: 0 })),
      fetch("/api/tnet/page/task-preparation?pageSize=1").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/tnet/labor-entry/drafts?limit=20").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ])
      .then(([p, t, d]) => {
        if (!alive) return;
        const names = p.names;
        setPeopleTotal(p.total || names.length);
        setPeople(names);
        setWorker(names[0] || "");
        setRecorder(names[1] || names[0] || "");
        setOrderNo((t?.items || [])[0]?.orderNo || "");
        if (d) { setDrafts(d.items || []); setDraftTotal(d.total || 0); }
      })
      .catch((e) => { if (alive) setError(String(e?.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const numeric = Number(hours);
  const valid = hours !== "" && Number.isFinite(numeric) && numeric > 0 && numeric <= 24 && /^\d+(\.\d{1,2})?$/.test(hours) && worker && recorder && orderNo;

  const submit = async () => {
    setSaving(true); setSaved("");
    try {
      const r = await fetch("/api/tnet/labor-entry/draft", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          employeeName: worker, recorderName: recorder, workOrderNo: orderNo,
          processCode: "", workDate: today(), hours, note: "",
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d?.message || `HTTP ${r.status}`);
      setSaved(`已保存草稿 ${String(d.id).slice(0, 8)}…（${hours} 小时 / ${worker}）`);
      setHours(""); setPreview(null);
      await loadDrafts();
    } catch (e) {
      setSaved(`保存失败：${String(e?.message || e)}`);
    } finally {
      setSaving(false);
    }
  };

  return <main className="led-page">
    <header className="led-header"><div><p>生产现场 / 劳动记录</p><h1>登记作业工时</h1><span>分别登记作业人员和代录人员，填写工时后保存为草稿。</span></div><a href="#production-journey">返回生产跟进</a></header>
    <div className="led-notice">本页只保存工时草稿（落 labor_entry_draft）：不生成报工记录、不计算工资、不写入 labor_entry 生产表；正式工时需确认真实报工单与员工后另行办理。</div>
    <section className="led-summary">
      <div><span>生产单</span><strong>{loading ? "…" : orderNo || "—"}</strong><small>{orderNo ? "现有待备产单" : "未取到待备产单"}</small></div>
      <div><span>作业 / 代录</span><strong>{loading ? "…" : `${worker || "—"} / ${recorder || "—"}`}</strong><small>名单取现有岗位记录 {peopleTotal || people.length} 人（已全量载入 {people.length} 人）</small></div>
      <div><span>已存草稿</span><strong>{loading ? "…" : `${draftTotal} 条`}</strong><small>labor_entry_draft</small></div>
    </section>
    <div className="led-layout"><section className="led-card"><h2>填写劳动记录</h2><p>选择作业与代录人员，并填写本次工时。</p>
      {(loading || error) && <p className="led-hint" role="status">{loading ? "正在读取人员与生产单…" : `读取失败：${error}`}</p>}
      <div className="led-fields">
        <label>作业人员<select value={worker} onChange={(event) => { setWorker(event.target.value); setPreview(null); setSaved(""); }}>{people.map((n) => <option key={n} value={n}>{n}</option>)}{!people.length && <option value="">（无人员数据）</option>}</select></label>
        <label>代录人员<select value={recorder} onChange={(event) => { setRecorder(event.target.value); setPreview(null); setSaved(""); }}>{people.map((n) => <option key={n} value={n}>{n}</option>)}{!people.length && <option value="">（无人员数据）</option>}</select></label>
        <label>本次工时 <span>（小时）</span><input type="number" min="0.01" max="24" step="0.01" inputMode="decimal" value={hours} onChange={(event) => { setHours(event.target.value); setPreview(null); setSaved(""); }} placeholder="输入本次工时" /></label>
      </div>
      <p className="led-hint">工时须大于 0 且不超过 24 小时，最多两位小数。业务日期取今天（{today()}）。</p>
      <button className="led-primary" type="button" disabled={!valid} onClick={() => setPreview({ worker, recorder, hours })}>预览劳动记录</button>
      <button className="led-primary" type="button" disabled={!valid || saving} onClick={submit} style={{ marginLeft: 8 }}>{saving ? "保存中…" : "保存为草稿"}</button>
      {saved && <p className="led-hint" role="status">{saved}</p>}
    </section>
      <section className="led-card led-preview" aria-live="polite"><div className="led-preview-head"><div><p className="led-kicker">生产单 {orderNo || "—"} / 待备产</p><h2>劳动记录预览</h2></div><span>草稿</span></div>
        {preview ? <><dl><div><dt>生产任务</dt><dd>{orderNo || "—"}</dd></div><div><dt>业务日期</dt><dd>{today()}</dd></div><div><dt>作业人员</dt><dd>{preview.worker}</dd></div><div><dt>代录人员</dt><dd>{preview.recorder}</dd></div><div><dt>本次工时</dt><dd>{preview.hours} 小时</dd></div></dl><div className="led-note"><strong>记录用于核对</strong><p>保存后只落草稿表，不生成报工记录，也不计算工资。</p></div></> : <div className="led-empty"><strong>填写后查看预览</strong><p>选择人员并输入工时，再点击“预览劳动记录”。</p></div>}
        <h3 style={{ marginTop: 12 }}>最近草稿（{draftTotal} 条）</h3>
        {drafts.length ? <ul>{drafts.slice(0, 6).map((d) => <li key={d.id}>{d.workDate} · {d.employeeName} · {d.workOrderNo} · {d.hours} 小时（{d.recorderName} 代录）</li>)}</ul> : <small>还没有草稿。</small>}
        <a href="#work-report-demo">查看报工填写 →</a><a className="led-secondary" href="#reporting">查看报工工作区 →</a><small>进入工作区后请重新选择生产单，页面不会自动带入。</small></section></div>
  </main>;
}
