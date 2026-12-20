import React from 'react';
import { stripDomainCode } from '../lib/businessTerms.js';

/**
 * ProtoPage / ProtoSection —— 视觉稿版式适配组件（2026-12-04）
 *
 * 背景：`styles/prototype.css` 与视觉稿 `交互原型/src/styles.css` 是逐字节相同的同一份文件，
 * 但此前页面自己搭 `<section><h2>` + 表格，靠 pages.css 兜底，结构上跟视觉稿不是一回事：
 * 没有「本域 5 步流程条」「步骤页签条」「卡片标题条 + 右侧下一步」，卡片层级也因 PageShell
 * 多包一层而失效。这个组件把那套版式抽出来，页面只需要给数据，不再各写一套骨架。
 *
 * 版式来源（视觉稿 pages/shipping 等页）：
 *   .workspace-sections  步骤页签条（本步骤页面 / 全局主导 / 本条业务链）
 *   .journey-strip       本域 5 步流程条（label + steps，含当前/已完成态）
 *   .page-heading        标题区：eyebrow（业务编号）+ h1 + 右侧说明
 *   .status-line         状态行（.dot / .dot.amber）
 *   .surface             卡片容器
 *   .section-heading     卡片标题条（左标题 + 右说明/动作）
 *   .table-scroll        卡片内全宽表格
 *   .notice              提示条
 *
 * 用法：
 *   <ProtoPage eyebrow="WH-04 / 发货台账" title="发货台账" hint="…"
 *              tabs={[{label:'本步骤页面',path:'/delivery/shipping',current:true}]}
 *              steps={[{title:'发货通知'},{title:'拣配',state:'current'},…]}>
 *     <ProtoSection title="发货单" meta="7,359 单"><table>…</table></ProtoSection>
 *   </ProtoPage>
 */

export type ProtoStepState = 'done' | 'current' | 'todo';

export interface ProtoStep {
  title: string;
  owner?: string;
  state?: ProtoStepState;
}

export interface ProtoTab {
  label: string;
  path: string;
  current?: boolean;
}

export interface ProtoPageProps {
  /** 业务编号 / 域，如 "WH-04 / 发货通知拣配与实际出库" */
  eyebrow?: string;
  title: string;
  /** 标题右侧一句话说明 */
  hint?: React.ReactNode;
  tabs?: ProtoTab[];
  /** 本域 5 步流程条；不给则不渲染 */
  steps?: ProtoStep[];
  /** 流程条左侧标签 */
  stepLabel?: { title: string; note?: string };
  /** 状态行（一般放 <ProtoStatus items={[…]} />） */
  status?: React.ReactNode;
  /** 提示条 */
  notice?: React.ReactNode;
  /**
   * 紧凑变体（2026-12-20 方案 §5B：整页紧凑化，对标排程页信息密度）。
   * 2026-12-20 用户拍板全局整改后：**默认开启**（全站 152 页共用 ProtoPage，
   * 松弛根因就是共享层固定高度，逐页 opt-in 会漏页）；个别确实要宽松的页传 dense={false}。
   * pages.css 里按 .proto-page.dense scoped 压低流程条/页头/区块标题/表格行/间距。
   */
  dense?: boolean;
  /**
   * 步骤条以「极小单行指示」呈现（2026-12-20）：各域"××链"步骤条只是指示当前位置，
   * 不该占 94px 整行卡片（顶部已有主链路框承载前后关系）。默认开启；
   * 需要完整步骤卡片的页传 stepsAsHint={false}。
   */
  stepsAsHint?: boolean;
  children: React.ReactNode;
}

export function ProtoPage(props: ProtoPageProps): React.ReactElement {
  const { eyebrow, title, hint, tabs, steps, stepLabel, status, notice, dense = true, stepsAsHint = true, children } = props;
  return (
    <div className={`proto-page${dense ? ' dense' : ''}`}>
      {tabs && tabs.length > 0 && (
        <nav className="workspace-sections" aria-label="步骤页面">
          {tabs.map((t) => (
            <a
              key={t.path}
              href={`#${t.path}`}
              aria-current={t.current ? 'page' : undefined}
            >
              {t.label}
            </a>
          ))}
        </nav>
      )}

      {steps && steps.length > 0 && (stepsAsHint ? (
        <nav className="journey-hint" aria-label={stepLabel?.title ?? '本条业务链'}>
          <strong>{stepLabel?.title ?? '本条业务链'}</strong>
          {steps.map((s, i) => (
            <React.Fragment key={`${i}-${s.title}`}>
              {i > 0 && <span className="journey-hint-sep" aria-hidden="true">›</span>}
              <span className={`journey-hint-step${s.state === 'current' ? ' is-current' : ''}${
                s.state === 'done' ? ' is-done' : ''
              }`}>
                {s.title}{s.state === 'current' ? '（本步）' : ''}
              </span>
            </React.Fragment>
          ))}
        </nav>
      ) : (
        <div className="journey-strip">
          <div className="journey-label">
            <strong>{stepLabel?.title ?? '本条业务链'}</strong>
            {stepLabel?.note && <small>{stepLabel.note}</small>}
          </div>
          <div className="journey-steps">
            {steps.map((s, i) => (
              <div
                key={`${i}-${s.title}`}
                className={`journey-step${s.state === 'current' ? ' current' : ''}${
                  s.state === 'done' ? ' finished' : ''
                }`}
              >
                <div className="step-top">
                  <span className="step-circle">{i + 1}</span>
                  <strong>{s.title}</strong>
                </div>
                {s.owner && <small>{s.owner}</small>}
              </div>
            ))}
          </div>
        </div>
      ))}

      <header className="page-heading">
        <div className="title-row">
          <div>
            {eyebrow && <small className="eyebrow">{stripDomainCode(eyebrow)}</small>}
            <h1>{title}</h1>
          </div>
          {hint && <p className="subtle proto-hint">{hint}</p>}
        </div>
      </header>

      {status}
      {notice}
      {children}
    </div>
  );
}

export interface ProtoStatusItem {
  label: string;
  value: React.ReactNode;
  /**
   * 圆点色（H05 2026-12-19 状态色收敛：全站禁绿，green 语义保留但渲染蓝点）：
   * plain = 跟随文字色（默认）；blue = --blue；green（历史调用）/blue = 蓝点 #27489c；amber = #f39a15。
   * 成功/完成/低风险语义靠 label/value 文字承载，不再靠绿色区分。
   */
  tone?: 'plain' | 'blue' | 'green' | 'amber';
}

/** 状态行：视觉稿 .status-line（7px 圆点 + 标签 + 数值，横排）；green 收敛为蓝点（H05 §2.1） */
export function ProtoStatus({ items }: { items: ProtoStatusItem[] }): React.ReactElement {
  return (
    <div className="status-line">
      {items.map((s) => {
        const dotTone = s.tone === 'green' ? 'blue' : s.tone;
        return (
          <span key={s.label}>
            <i className={dotTone && dotTone !== 'plain' ? `dot ${dotTone}` : 'dot'} />
            {s.label} {s.value}
          </span>
        );
      })}
    </div>
  );
}

export interface ProtoSectionProps {
  title: string;
  /** 标题条右侧：计数 / 说明 / 动作 */
  meta?: React.ReactNode;
  /** 标题条下方的说明段 */
  lead?: React.ReactNode;
  /** 右侧「下一步」窄栏（视觉稿 ship-review 的 aside） */
  aside?: React.ReactNode;
  /** 内容是否贴边（表格类默认贴边，文字类传 padded） */
  bleed?: boolean;
  /** 附加类名（如左列表/右明细分栏时给卡片打标记，不传则无影响） */
  className?: string;
  children: React.ReactNode;
}

/**
 * 卡片：.surface + .section-heading + 内容。
 * 表格类内容默认贴边（视觉稿表格就是撑满卡片），文字类用 bleed={false} 给 18px 内边距。
 */
export function ProtoSection(props: ProtoSectionProps): React.ReactElement {
  const { title, meta, lead, aside, bleed = true, className, children } = props;
  return (
    <section className={`surface proto-section${className ? ` ${className}` : ''}`} data-bleed={bleed ? 'true' : 'false'}>
      <div className="section-heading">
        <h2>{title}</h2>
        {meta && <span>{meta}</span>}
      </div>
      {lead && <p className="proto-lead">{lead}</p>}
      {aside ? (
        <div className="proto-split">
          <div className="proto-main">{children}</div>
          <aside className="proto-aside">{aside}</aside>
        </div>
      ) : (
        children
      )}
    </section>
  );
}

export default ProtoPage;
