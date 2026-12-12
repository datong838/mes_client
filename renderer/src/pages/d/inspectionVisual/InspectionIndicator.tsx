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
  {id: 'S1', label: '断面尺寸', rev: '', revDate: '', from: '', note: ''},
  {id: 'S2', label: '表面缺陷', rev: '', revDate: '', from: '', note: ''},
  {id: 'S3', label: '包装与标识', rev: '', revDate: '', from: '', note: ''},
];

// 2026-12-11 Q77：原来这里是编造的检验依据（编造的检验标准号 / V3 / REV4 / 生效日）。
// 真库 quality_criterion_resolution / quality_criterion_selection / quality_characteristic_revision 全 0 行，
// 没有可引用的标准版本 → 一律「未取得」，版本比对在依据未知时不做判定。
const BASIS = {standard: '未取得', stdVer: '—', basisRev: '未取得', stdFrom: ''};
// 2026-12-11 R2：document 2 行（1 行 LEGACY 占位 + 1 行 code=2023050001 且无修订）、
// document_revision 仅 1 行 LEGACY 占位 0 字节 —— 真库没有任何可引用的图纸原件与修订版本。
const CURRENT_REV = '';

export default function InspectionIndicator() {
  const [active, setActive] = useState('S1');
  const [zoom, setZoom] = useState(false);
  const [followBasis, setFollowBasis] = useWorkspaceState('ii.follow.v1', true);

  const sheet = SHEETS.find(s => s.id === active) || SHEETS[0];
  const mismatch = followBasis && BASIS.basisRev !== '未取得' && sheet.rev !== BASIS.basisRev;

  return <section className="ii" aria-label="质检指示图">
    <header className="ii-head">
      <div>
        <h2>质检指示图</h2>
        <p>判外观、量尺寸都要对着图看。<b>图必须与检验依据同版</b>：本页检验依据与图纸原件都未取得，先摆出三类指示项与「缺什么」，不做版本比对判定。</p>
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
            <text x="152" y="13" textAnchor="middle" fontSize="9" fill="#a74c3d">— —</text>
            <line x1="36" y1="30" x2="36" y2="120" stroke="#a74c3d" strokeWidth="1" />
            <line x1="32" y1="30" x2="40" y2="30" stroke="#a74c3d" strokeWidth="1" />
            <line x1="32" y1="120" x2="40" y2="120" stroke="#a74c3d" strokeWidth="1" />
            <text x="30" y="78" textAnchor="end" fontSize="9" fill="#a74c3d">壁厚 —</text>
            <text x="112" y="78" textAnchor="middle" fontSize="8" fill="#7a8aa3">中腔</text>
            <text x="195" y="63" textAnchor="middle" fontSize="8" fill="#7a8aa3">槽口 —</text>
            <text x="278" y="78" textAnchor="middle" fontSize="8" fill="#7a8aa3" transform="rotate(90 278 78)">封边</text>
            {/* 视角标记 */}
            <circle cx="262" cy="34" r="9" fill="#fff" stroke="#7a8aa3" />
            <text x="262" y="37" textAnchor="middle" fontSize="8" fill="#7a8aa3">A</text>
          </svg>
          <figcaption>
            <span>{sheet.rev ? `${sheet.label} · ${sheet.rev}（${sheet.revDate}）` : `${sheet.label} · 图纸未取得`}</span>
            <button type="button" className="ii-zoom" onClick={() => setZoom(!zoom)} aria-pressed={zoom}>
              <MagnifyingGlass size={13} />{zoom ? '还原' : '放大'}
            </button>
          </figcaption>
        </figure>
        <p className="ii-note">{sheet.note || '本项尚无可引用的图纸原件。'}<br /><span>{sheet.from ? `来源：${sheet.from} · 只读，检验页不能改图` : '来源：未取得 · 检验页只读，不能改图'}</span></p>
      </div>

      <aside className="ii-side">
        <dl className="ii-facts">
          <div><dt>产品 / 工序</dt><dd>未选择产品规格</dd></div>
          <div><dt>检验依据</dt><dd>{BASIS.standard}{BASIS.stdFrom?` ${BASIS.stdVer}（${BASIS.stdFrom} 起）`:'（标准与版本均未取得）'}</dd></div>
          <div><dt>依据引用图纸</dt><dd>{BASIS.basisRev}</dd></div>
          <div><dt>图纸当前版本</dt><dd>未取得</dd></div>
          <div><dt>本张图版本</dt><dd>{sheet.rev || '未取得'}</dd></div>
        </dl>

        {!sheet.rev || BASIS.basisRev === '未取得'
          ? <p className="ii-warn"><Warning size={14} /><span>图纸原件与检验依据都未取得，<b>无法判定同版</b>：先到工程图纸页确认原件，再按同版依据判。</span></p>
          : (mismatch
            ? <p className="ii-warn"><Warning size={14} /><span>本张图是 {sheet.rev}，依据锁定 {BASIS.basisRev}，<b>不同版</b>：按这张图判会与依据不一致。请让质量岗先确认是否升版依据，或勾上「只看与依据同版」。</span></p>
            : <p className="ii-ok">本张图与检验依据同版（{sheet.rev}），可作为本次判定依据。</p>)}

        <div className="ii-block">
          <p className="ii-block-head"><strong>版本变化说明</strong><small>暂无版本可比</small></p>
          <p className="ii-formula">真库只有 1 份图纸记录且<strong>没有修订版本</strong>（document_revision 仅 1 行占位、0 字节），无法比较前后版本。<b>不编版本号、不写变更说明</b>，等工程侧先发布图纸原件。</p>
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
