// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10（Q68 · p028）：这页原来是两张编造的免检单 ——
// MJ-2026-018 / 批次 SH-2026-018 / 包装膜 A / 100 卷 + MJ-2026-016 / 华源材料 / 6063 铝棒 / 500 千克，
// 还写死「质量负责人陈工」。
// 实测真况：免检依据六张表 quality_exemption_basis_revision / _member / _control / _use /
// _use_reversal / _resolution 全部 0 行；老库也没有免检台账（mj 开头那几张 mjsyjl 6,805 是模具使用记录、
// mjOtherWlxhs 5,261 是模具其他物料消耗、mjqcxx 是模具器材信息且 empty=true），
// 所以一张免检单都没有，本页不摆任何免检单号、批次号与供应商。
// 质量侧真数（page/quality-reality-summary）：inspection 1 行探针、inspection_result 0 行；
// 检验实际落在报工完工明细的 qaState 上（307,199 行：0→277,620 / 1→3,509 / 2→26,070）。
import React, {useEffect, useState} from 'react';
import './qualityExemption.css';

type Exempt = {basisRevisions: number; basisMembers: number; basisControls: number; basisUses: number; basisResolutions: number};
type Summary = {inspections: number; inspectionResults: number; finishDetails: number; exemptions: Exempt};

const fmtN = (v: number) => Number(v || 0).toLocaleString('zh-CN');

export default function QualityExemption() {
  const [real, setReal] = useState<Summary | null>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/quality-reality-summary', {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => { if (alive) setReal(d.summary || null); })
      .catch((e) => { if (alive) { setErr(String(e.message || e)); setReal(null); } });
    return () => { alive = false; };
  }, []);

  const ex = real?.exemptions;
  const hasExemption = !!ex && (ex.basisRevisions + ex.basisMembers + ex.basisControls + ex.basisUses + ex.basisResolutions) > 0;

  return <main className="qed-page">
    <header className="qed-header"><div><p>质量工作 / 免检范围</p><h1>查看免检范围</h1><span>按免检单核对物料、批次、数量和有效期，并核对适用性。</span></div><a href="#quality-journey">返回质量跟进</a></header>

    <div className="qed-notice">{err
      ? `质量口径读取失败（${err}），本页不摆任何免检单。`
      : `现有数据口径：免检依据版本 ${real ? fmtN(ex!.basisRevisions) : '…'} 条、适用成员 ${real ? fmtN(ex!.basisMembers) : '…'} 条、控制 ${real ? fmtN(ex!.basisControls) : '…'} 条、使用记录 ${real ? fmtN(ex!.basisUses) : '…'} 条、处置 ${real ? fmtN(ex!.basisResolutions) : '…'} 条 —— 一张免检单都没有。免检与放行分别核对，免检不代表物料可用或已放行。`}</div>

    <div className="qed-layout">
      <section className="qed-card">
        <h2>选择免检单</h2>
        <p>分别查看适用范围和不适用提示。</p>
        <div className="qed-options" aria-label="免检单列表">
          {!hasExemption && <p role="status" style={{margin: 0, color: '#687a91', lineHeight: 1.7}}>
            没有可选的免检单：免检依据六张表全是 无记录，现有也没有免检台账。要开出免检单，先要有
            「免检依据版本 + 适用成员（物料/供应商/批次）+ 有效期控制 + 使用记录」这四样东西。
          </p>}
        </div>
        <div className="qed-reminder"><strong>免检与放行分别核对</strong><p>实际使用前仍需查看质量状态和适用条件。</p></div>
      </section>

      <section className="qed-card qed-detail" aria-live="polite">
        <div className="qed-detail-head"><div><p className="qed-kicker">免检范围 / 待质量岗位核对</p><h2>{hasExemption ? '按免检单核对' : '没有免检范围可查'}</h2></div><span>无记录</span></div>
        <dl className="qed-facts">
          <div><dt>免检单号</dt><dd>无（库里没有免检依据）</dd></div>
          <div><dt>供应商</dt><dd>无（没有适用成员记录）</dd></div>
          <div><dt>适用物料</dt><dd>无</dd></div>
          <div><dt>适用批次</dt><dd>无</dd></div>
          <div><dt>适用数量</dt><dd>无</dd></div>
          <div><dt>有效期</dt><dd>无</dd></div>
        </dl>
        <div className="qed-description"><strong>范围说明</strong><p>
          免检范围是按「免检依据版本 → 适用成员（供应商 / 物料 / 批次）→ 数量与有效期」三层绑定的；
          这三层在 quality_exemption_basis_* 里一行都没有，所以无法核出任何一张免检单的适用范围。
        </p></div>
        <div className="qed-warning"><strong>不适用提示</strong><p>
          在没有免检依据时，任何批次都不能被推定免检：既不按「以前免检过」延续，也不按「供应商是老供应商」推断。
          同时要分清两件事 —— 免检不等于物料可用，质量检验本身也不在本页：现有系统把检验记在报工完工明细的 qaState 上
          （{real ? fmtN(real.finishDetails) : '…'} 行，qaState 原值 0/1/2），独立检验单 inspection_result 是
          {real ? fmtN(real.inspectionResults) : '…'} 行。
        </p></div>
        <a className="qed-link" href="#quality-scope">查看免检与件质量工作区 →</a>
        <small className="qed-hint">进入工作区后请重新选择资料，页面不会自动带入。</small>
      </section>
    </div>
  </main>;
}
