// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10（Q68 · p027）：这页原来是编造的报表输出台 ——
// 数据范围写死「一车间 / 二车间」＋ 生产单 SC-2026-026/027/031（60 支 / 40 支 / 50 支），
// 待办三条写死 LOT-2026-0718/0719/0702 与「报表编制 郑昊」，模板也是写死的「明细模板 / 汇总模板」。
// 实测真况：
//   report_definition_revision 0 / report_dataset_revision 0 / report_data_snapshot 0 /
//   report_control_state 0 / report_execution_binding 0 —— 一张受控报表定义、一条输出状态都没有；
//   真数据只有老库报工完工明细：produceFinishDetails 307,199 行，按日报号（sourceDjbh）归并成 1,462 张日报。
// 所以本页保留「选范围 → 选呈现方式 → 看预览」的结构，但数据源换成真实日报与真实明细行，
// 输出状态一律写「未生成」，不再编模板与待办。
import React, {useEffect, useMemo, useState} from 'react';
import {useWorkbenchFacts} from '../shared/useWorkbenchFacts';
import {useWorkspaceState, useWorkspaceNavigationState} from '../customerDemand/WorkspaceSession';
import '../documentJourneyVisual/documentSurface.css';
import './reportOutputReview.css';

type ReportHead = {reportNo: string; reportDate: string; lines: number; pcs: number; tons: number; failedLines: number; pendingLines: number};
type DetailRow = {lineCode: string; productCode: string; productName: string; pcs: number; kg: number; finishDate: string; qaState: string};

const fmtN = (v: number) => Number(v || 0).toLocaleString('zh-CN');
const fmt3 = (v: number) => Number(v || 0).toFixed(3);

export default function ReportOutputReview() {
  // P10/F33：业务数字一律现算（workbench-facts），取不到显示「—」，禁止写死快照。
  const wfFacts = useWorkbenchFacts();
  const F = (k: string): string => { const v = wfFacts.facts?.[k]; return typeof v === 'number' ? v.toLocaleString('zh-CN') : '—'; };
  const L = (k: string): string => { const lk = wfFacts.facts?.legacyKinds; const v = lk && typeof lk === 'object' ? lk[k] : undefined; return typeof v === 'number' ? v.toLocaleString('zh-CN') : '—'; };

  const [mode, setMode] = useWorkspaceState('report-output-template', '明细行');
  const [active, setActive] = useWorkspaceState('report-output-selected', '');
  const setNavigationState = useWorkspaceNavigationState();

  const [reports, setReports] = useState<ReportHead[] | null>(null);
  const [totalReports, setTotalReports] = useState<number | null>(null);
  const [defs, setDefs] = useState<{definitions: number; controlStates: number; executions: number} | null>(null);
  const [preview, setPreview] = useState<{reportNo: string; mode: string} | null>(null);
  const [detail, setDetail] = useState<DetailRow[] | null>(null);
  const [detailErr, setDetailErr] = useState('');
  const [listErr, setListErr] = useState('');

  // ① 真实日报列表（一张日报 = 一条记录）
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/outputHistory?groupBy=report&pageSize=12', {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => {
        if (!alive) return;
        setReports(Array.isArray(d.reports) ? d.reports : []);
        setTotalReports(Number(d.totalReports ?? 0));
      })
      .catch((e) => {
        if (!alive) return;
        setListErr(String(e.message || e));
        setReports([]);
      });
    return () => { alive = false; };
  }, []);

  // ② 报表域受控口径（全部 0）
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/reporting-summary', {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => { if (alive) setDefs(d.summary || null); })
      .catch(() => { if (alive) setDefs(null); });
    return () => { alive = false; };
  }, []);

  const row = useMemo(() => {
    if (!reports || reports.length === 0) return null;
    return reports.find((e) => e.reportNo === active) || reports[0];
  }, [reports, active]);

  // ③ 选中的日报变了：清掉旧预览，避免张冠李戴
  const pick = (no: string) => { setActive(no); setPreview(null); setDetail(null); setDetailErr(''); };

  const loadPreview = () => {
    if (!row) return;
    setDetail(null);
    setDetailErr('');
    setPreview({reportNo: row.reportNo, mode});
    fetch(`/api/tnet/page/outputHistory?reportNo=${encodeURIComponent(row.reportNo)}`, {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => setDetail(Array.isArray(d.rows) ? d.rows : []))
      .catch((e) => setDetailErr(String(e.message || e)));
  };

  const detailTotalPcs = (detail || []).reduce((s, x) => s + Number(x.pcs || 0), 0);
  const detailTotalKg = (detail || []).reduce((s, x) => s + Number(x.kg || 0), 0);

  return <main className="ror-page">
    <header className="ror-header"><div><p>文件与输出 / 报表预览</p><h1>查看报表数据与输出状态</h1><span>选一张真实日报，看它的报工明细行；受控报表与输出状态在本系统还没有承接表。</span></div><a href="#document-journey">返回文件知识跟进</a></header>

    <div className="ror-notice">现有数据口径：报表定义 {defs ? fmtN(defs.definitions) : '…'} 条、受控输出状态 {defs ? fmtN(defs.controlStates) : '…'} 条、执行绑定 {defs ? fmtN(defs.executions) : '…'} 条 —— 一张受控报表都没生成过，所以本页所有输出状态一律是「未生成」，不存在完成态。可以看的是现有报工完工明细：{totalReports === null ? '…' : fmtN(totalReports)} 张日报、307,199 条明细行。本页不生成、不下载、不打印任何文件。</div>

    <section className="ror-summary ror-summary-wide">
      <div><span>报表定义</span><strong>{defs ? fmtN(defs.definitions) : '…'} 条</strong><small>report_definition_revision 实测</small></div>
      <div><span>受控输出状态</span><strong>{defs ? fmtN(defs.controlStates) : '…'} 条</strong><small>report_control_state 实测</small></div>
      <div><span>现有数据日报</span><strong>{totalReports === null ? '…' : fmtN(totalReports)} 张</strong><small>按日报号归并报工明细</small></div>
      <div><span>报工明细</span><strong>{F('productionReports')} 行</strong><small>produceFinishDetails 实测</small></div>
    </section>

    <section className="ror-todo">
      <div className="ror-todo-head"><h2>可查看的日报（按完工日期倒序）</h2><span>{listErr ? '列表读取失败' : reports === null ? '读取中…' : `本页 ${reports.length} 张 / 共 ${fmtN(totalReports || 0)} 张`}</span></div>
      <div className="ror-todo-list">
        {listErr && <p className="ror-note" role="status">日报列表读取失败（{listErr}），本页不摆任何编造的日报号。</p>}
        {reports !== null && reports.length === 0 && !listErr && <p className="ror-note" role="status">没有日报：现有报工完工明细里没有带日报号的行。</p>}
        {(reports || []).map((entry) => <button type="button" key={entry.reportNo} aria-pressed={row?.reportNo === entry.reportNo} onClick={() => pick(entry.reportNo)}>
          <span className="ds-no">{entry.reportNo}</span>
          <span className="ds-name"><strong>{entry.reportDate || '日期未记录'} 生产日报</strong><small>明细 {fmtN(entry.lines)} 行 · 待检行 {fmtN(entry.pendingLines)} · qaState=2 行 {fmtN(entry.failedLines)}</small></span>
          <span className="ds-amount">{fmtN(entry.pcs)} 支<small>{fmt3(entry.tons)} 吨</small></span>
          <span className="ds-owner">报表编制岗</span>
          <span className="ds-state is-warn">未生成</span>
        </button>)}
      </div>
    </section>

    <div className="ror-layout">
      <section className="ror-card">
        <h2>选择预览内容</h2>
        <p>预览随所选日报切换；数据范围就是这一张日报，不按车间挑。</p>
        <div className="ror-fields">
          <p>数据范围：{row ? `日报 ${row.reportNo}（${row.reportDate || '日期未记录'}）· 明细 ${fmtN(row.lines)} 行` : '尚无日报可选'}</p>
          <label>呈现方式<select value={mode} onChange={(event) => { setMode(event.target.value); setPreview(null); }}>
            <option>明细行</option>
            <option>汇总</option>
          </select></label>
        </div>
        {row
          ? <button className="ror-primary" type="button" onClick={loadPreview}>查看对照预览</button>
          : <a href="#output-history-demo" onClick={() => setNavigationState('output-history-source', row)}>查看输出历史</a>}
        <div className="ror-note">
          <strong>输出尚未生成</strong>
          <p>库里没有报表定义（report_definition_revision 无记录），所以「明细行 / 汇总」只是本页对同一批真实数据的两种看法，不是受控模板，也不产生文件。</p>
        </div>
      </section>

      <section className="ror-card ror-preview" aria-live="polite">
        <div className="ror-preview-head"><div><p className="ror-kicker">生产日报 / 报工明细</p><h2>报表预览</h2></div><span>{preview ? '未生成' : '未选择'}</span></div>
        {preview
          ? (detailErr
            ? <div className="ror-empty"><strong>明细读取失败</strong><p>{detailErr}</p></div>
            : detail === null
              ? <div className="ror-empty"><strong>正在读取该张日报的明细…</strong><p>一次最多回 200 行，按完工日期倒序。</p></div>
              : <>
                <div className="ror-report">
                  <div className="ror-report-head"><strong>生产日报 · {preview.mode}</strong><small>日报 {preview.reportNo} · {row?.reportDate || '日期未记录'} · 本页 {detail.length} 行</small></div>
                  {preview.mode === '明细行'
                    ? <div className="ror-table-wrap"><table><thead><tr><th>产线</th><th>产品</th><th>支数</th><th>重量 kg</th><th>完工日</th><th>qaState 原值</th></tr></thead>
                      <tbody>{detail.length === 0
                        ? <tr><td colSpan={6}>该日报没有明细行</td></tr>
                        : detail.map((x, i) => <tr key={`${x.lineCode}-${x.productCode}-${i}`}>
                          <td data-label="产线">{x.lineCode || '未记录'}</td>
                          <td data-label="产品">{x.productName || '未记录'}{x.productCode ? `（${x.productCode}）` : ''}</td>
                          <td data-label="支数">{fmtN(x.pcs)}</td>
                          <td data-label="重量 kg">{fmtN(x.kg)}</td>
                          <td data-label="完工日">{x.finishDate || '未记录'}</td>
                          <td data-label="qaState 原值">{x.qaState === '' ? '空' : x.qaState}</td>
                        </tr>)}</tbody></table>
                      <p>本次范围：{detail.length} 行明细 · 支数合计 {fmtN(detailTotalPcs)} · 重量合计 {fmtN(detailTotalKg)} kg</p></div>
                    : <dl>
                      <div><dt>明细行</dt><dd>{fmtN(detail.length)} 行</dd></div>
                      <div><dt>支数合计</dt><dd>{fmtN(detailTotalPcs)} 支</dd></div>
                      <div><dt>重量合计</dt><dd>{fmtN(detailTotalKg)} kg</dd></div>
                      <div><dt>qaState=0 / 1 / 2</dt><dd>{fmtN(detail.filter((x) => x.qaState === '0').length)} / {fmtN(detail.filter((x) => x.qaState === '1').length)} / {fmtN(detail.filter((x) => x.qaState === '2').length)}</dd></div>
                    </dl>}
                </div>
                <p className="ror-hint">qaState 是原值：现有数据没有这个字段的字典，本页不翻译成「合格 / 不合格」，也不当作已检验。</p>
              </>)
          : <div className="ror-empty"><strong>选择后查看预览</strong><p>{row ? '选好呈现方式，点击“查看对照预览”。' : '本页没有可预览的日报。'}</p></div>}
        <a href="#controlled-output">查看报表与输出工作区 →</a>
        <small>进入工作区后请重新选择日报与呈现方式，页面不会自动带入。</small>
      </section>
    </div>

    <section className="ds-card ror-exceptions"><header className="ds-card-head"><div><h2>例外与结果</h2><p>以下情形各自独立判定，不能用前一步的结果替代。</p></div></header><ul className="ds-notices">
      <li className="ds-notice is-danger"><strong>预览 ≠ 输出</strong><p>本页只是把真实明细行摆出来看。库里没有报表定义与输出状态，点过预览也不会产生任何输出记录。</p></li>
      <li className="ds-notice is-warn"><strong>日报 ≠ 车间汇总</strong><p>现有报工明细只有产线编号，没有车间字段。本页按日报号归并，不按车间重新分组，避免把产线说成车间。</p></li>
      <li className="ds-notice is-info"><strong>qaState 原值不翻译</strong><p>这个字段只有 0 / 1 / 2 三个取值且没有字典，本页只给计数，不当成合格判定。</p><button className="ui-assist-hint" type="button" onClick={() => { window.dispatchEvent(new CustomEvent('mes-chat-open', {detail: {theme: 'clean-not-publish'}})); }}>？助手提示</button></li>
      <li className="ds-notice is-warn"><strong>呈现方式不是模板</strong><p>「明细行 / 汇总」是本页对同一批数据的两种看法；受控模板要等 report_definition_revision 有真实行。</p></li>
    </ul></section>
  </main>;
}
