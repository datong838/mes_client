// @ts-nocheck — 视觉稿移植（八十九节）
import React, {useState} from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;
const MagnifyingGlass=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/></svg>;;
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './inspectionIndicator.css';

// 质检指示图：检验员对着图纸与指示判断外观/尺寸是否合格。
// 这一条真正的业务点不是"能看图"，而是**图必须与检验依据同版**：
// 图纸改版了、检验依据还引用旧版，检验员按新图判、按旧标准记，出了争议两边都没错——
// 所以这里把「依据锁定的版本」和「图纸最新版本」并排摆出来，不同版就显式拦一道。
const SHEETS = [
  {
    id: 'S1', label: '断面尺寸', rev: 'REV4', revDate: '2026-06-20', from: 'drawing-spec-demo · DWG-A01',
    note: '关键尺寸：壁厚 1.8±0.15、总宽 60±0.2、槽口 14.5±0.1',
  },
  {
    id: 'S2', label: '表面缺陷', rev: 'REV4', revDate: '2026-06-20', from: 'drawing-spec-demo · DWG-A01-S',
    note: '允许轻微划伤 ≤ 20mm 且每米不超过 2 处；色差按封样比对',
  },
  {
    id: 'S3', label: '包装与标识', rev: 'REV5', revDate: '2026-11-01', from: 'drawing-spec-demo · DWG-A01-P',
    note: '标签须含批号、定尺、色质；打托 60 支/托，隔纸每 10 支一层',
  },
];

const BASIS = {standard: 'QS-2026-014', stdVer: 'V3', basisRev: 'REV4', stdFrom: '2026-07-01'};
const CURRENT_REV = 'REV5';

export default function InspectionIndicator() {
  const [active, setActive] = useState('S1');
  const [zoom, setZoom] = useState(false);
  const [followBasis, setFollowBasis] = useWorkspaceState('ii.follow.v1', true);

  const sheet = SHEETS.find(s => s.id === active) || SHEETS[0];
  const mismatch = followBasis && sheet.rev !== BASIS.basisRev;

  return <section className="ii" aria-label="质检指示图">
    <header className="ii-head">
      <div>
        <h2>质检指示图</h2>
        <p>判外观、量尺寸都要对着图看。<b>图必须与检验依据同版</b>：依据锁 REV4，图纸已经到 {CURRENT_REV}——按新图判、按旧标准记，出了争议两边都没错，所以这里先摆出来。</p>
      </div>
      <label className="ii-switch">
        <input type="checkbox" checked={followBasis} onChange={e => setFollowBasis(e.target.checked)} />
        只看与依据同版（{BASIS.basisRev}）
      </label>
    </header>

    <div className="ii-grid">
      <div className="ii-stage">
        <div className="ii-tabs" role="group" aria-label="指示图切换">
          {SHEETS.map(s => <button key={s.id} type="button" className="ii-tab" aria-pressed={active === s.id} onClick={() => setActive(s.id)}>
            {s.label}<span>{s.rev}</span>
          </button>)}
        </div>

        <figure className={`ii-canvas${zoom ? ' is-zoom' : ''}`}>
          <svg viewBox="0 0 320 150" role="img" aria-label={`${sheet.label} 指示图 ${sheet.rev}`}>
            <defs>
              <pattern id="ii-hatch" width="6" height="6" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
                <line x1="0" y1="0" x2="0" y2="6" stroke="#c9d8f5" strokeWidth="1" />
              </pattern>
            </defs>
            {/* 型材断面示意：外框 + 中腔 + 槽口 */}
            <rect x="70" y="30" width="180" height="90" fill="url(#ii-hatch)" stroke="#27489c" strokeWidth="1.6" />
            <rect x="88" y="48" width="60" height="54" fill="#fff" stroke="#7a8aa3" strokeWidth="1.2" />
            <rect x="158" y="48" width="74" height="24" fill="#fff" stroke="#7a8aa3" strokeWidth="1.2" />
            <rect x="158" y="78" width="74" height="24" fill="#fff" stroke="#7a8aa3" strokeWidth="1.2" />
            <path d="M250 62 h20 v26 h-20" fill="#fff" stroke="#7a8aa3" strokeWidth="1.2" />
            {/* 尺寸线 */}
            <line x1="70" y1="18" x2="250" y2="18" stroke="#a74c3d" strokeWidth="1" />
            <line x1="70" y1="14" x2="70" y2="22" stroke="#a74c3d" strokeWidth="1" />
            <line x1="250" y1="14" x2="250" y2="22" stroke="#a74c3d" strokeWidth="1" />
            <text x="152" y="13" textAnchor="middle" fontSize="9" fill="#a74c3d">60 ±0.2</text>
            <line x1="36" y1="30" x2="36" y2="120" stroke="#a74c3d" strokeWidth="1" />
            <line x1="32" y1="30" x2="40" y2="30" stroke="#a74c3d" strokeWidth="1" />
            <line x1="32" y1="120" x2="40" y2="120" stroke="#a74c3d" strokeWidth="1" />
            <text x="30" y="78" textAnchor="end" fontSize="9" fill="#a74c3d">壁厚 1.8</text>
            <text x="112" y="78" textAnchor="middle" fontSize="8" fill="#7a8aa3">中腔</text>
            <text x="195" y="63" textAnchor="middle" fontSize="8" fill="#7a8aa3">槽口 14.5</text>
            <text x="278" y="78" textAnchor="middle" fontSize="8" fill="#7a8aa3" transform="rotate(90 278 78)">封边</text>
            {/* 视角标记 */}
            <circle cx="262" cy="34" r="9" fill="#fff" stroke="#7a8aa3" />
            <text x="262" y="37" textAnchor="middle" fontSize="8" fill="#7a8aa3">A</text>
          </svg>
          <figcaption>
            <span>{sheet.label} · {sheet.rev}（{sheet.revDate}）</span>
            <button type="button" className="ii-zoom" onClick={() => setZoom(!zoom)} aria-pressed={zoom}>
              <MagnifyingGlass size={13} />{zoom ? '还原' : '放大'}
            </button>
          </figcaption>
        </figure>
        <p className="ii-note">{sheet.note}<br /><span>来源：{sheet.from} · 只读，检验页不能改图</span></p>
      </div>

      <aside className="ii-side">
        <dl className="ii-facts">
          <div><dt>产品 / 工序</dt><dd>铝型材 A-01 · 挤压后检验</dd></div>
          <div><dt>检验依据</dt><dd>{BASIS.standard} {BASIS.stdVer}（{BASIS.stdFrom} 起）</dd></div>
          <div><dt>依据引用图纸</dt><dd>{BASIS.basisRev}</dd></div>
          <div><dt>图纸当前版本</dt><dd>{CURRENT_REV}（2026-11-01）</dd></div>
          <div><dt>本张图版本</dt><dd>{sheet.rev}</dd></div>
        </dl>

        {mismatch
          ? <p className="ii-warn"><Warning size={14} /><span>本张图是 {sheet.rev}，依据锁定 {BASIS.basisRev}，<b>不同版</b>：按这张图判会与依据不一致。请让质量岗先确认是否升版依据，或勾上「只看与依据同版」。</span></p>
          : <p className="ii-ok">本张图与检验依据同版（{sheet.rev}），可作为本次判定依据。</p>}

        <div className="ii-block">
          <p className="ii-block-head"><strong>版本变化说明</strong><small>REV4 → REV5</small></p>
          <p className="ii-formula">REV5 只改包装与标识（标签字段增加"色质"、打托改 60 支/托），<b>未改断面尺寸与表面判定</b>。所以断面与表面两张图仍是 REV4，可以直接按依据判；包装项要等依据升版后才能按新图判。</p>
        </div>

        <div className="ii-block">
          <p className="ii-block-head"><strong>这页不能干什么</strong><small>只读</small></p>
          <ul className="ii-list">
            <li><strong>不改图</strong><span>图纸版本在工程图纸页维护，检验页只读。</span></li>
            <li><strong>不代判定</strong><span>看图不产生检验结论，结论由测量与判定写。</span></li>
            <li><strong>不跨版引用</strong><span>不同版只能提示并挂起，不自动等同。</span></li>
          </ul>
        </div>
      </aside>
    </div>
  </section>;
}
