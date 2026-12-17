// @ts-nocheck — 视觉稿原样移植（七十六节）：类型放宽，行为以视觉稿为准
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { buildChainNavigation } from './businessChainNavigation.js';
import './businessChainNavigation.css';

// 视觉交互稿：两组组件各自独立成卡，靠标题、外框、底色与节点形状区分，不靠说明文字教学。
// A 本域办理流程＝页级：只在本域页签（含域首页别名）上成立，高亮本页，点击只在本域页签内推进。
// B 业务链定位＝工作区级：链上每段标出所属工作区，高亮本页所在段，点击去该段的真实页面。
// 统一规则：高亮＝「我在这里」，一律不可点；可点的节点＝「去别处」。
// 专项办理页（域内旅程/任务页、独立办理页）没有页签序列，绝不把某个页签伪装成「本页办理」；
// 这类页面只给「进入本域流程」入口与业务链节点，不显示页级步骤条。
const clip = (text, max = 20) => {
  const first = (text || '').split(/[；。]/)[0].trim();
  return first.length > max ? `${first.slice(0, max)}…` : first;
};

function ChainTrack({ nodes, currentAnchor, flagText, isLink }) {
  const trackRef = useRef(null);
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    // 同一规则：任何视口都把轨道定位到高亮段，进入即见（按实际渲染位置居中）。
    const own = track.querySelector('.bcn-chain-node.is-current');
    if (!own) { track.scrollLeft = 0; return; }
    const ownRect = own.getBoundingClientRect();
    const trackRect = track.getBoundingClientRect();
    track.scrollLeft += ownRect.left - trackRect.left - (trackRect.width - ownRect.width) / 2;
  }, [nodes, currentAnchor]);
  return <div className="bcn-chain-track" ref={trackRef} role="list">
    {nodes.map((node, index) => {
      const current = node.pageId === currentAnchor;
      const Tag = current ? 'span' : 'a';
      return <React.Fragment key={`${node.pageId}-${index}`}>
        <Tag
          className={`bcn-chain-node ${current ? 'is-current' : ''} ${node.relation === '前序' ? 'is-before' : ''} ${node.scope === '跨工作区' ? 'is-external' : ''} ${index === nodes.length - 1 ? 'is-last' : ''}`}
          {...(current ? {} : { href: node.href })}
          data-page-id={node.pageId}
          data-href={node.href}
          title={current
            ? `${node.domainShort} · ${node.title} · ${isLink ? '本域衔接段' : '本页所在段'}\n高亮＝当前位置，不需跳转`
            : `${node.domainShort} · ${node.title}\n${node.scope} · 去 ${node.href}`}
          role="listitem">
          <span className="bcn-chain-top">
            <span className="bcn-chain-domain">{node.domainShort}</span>
            <span className="bcn-chain-index">{node.position}</span>
            {current && <span className={`bcn-chain-flag ${isLink ? 'is-link' : ''}`}>{flagText}</span>}
          </span>
          <span className="bcn-chain-title">{node.title}</span>
        </Tag>
      </React.Fragment>;
    })}
  </div>;
}

export function BusinessChainNavigation({ route, parentRoute }) {
  // 页面自身已有「返回我的工作」时，卡内不再重复提供；没有时由卡补入口。
  const [pageOwnsBack,setPageOwnsBack]=useState(true);
  useEffect(()=>{
    // 页面可能懒加载后才有内容：首次扫描 + 稍后再扫一次，以最后一次为准。
    const scan=()=>{
      const controls=[...document.querySelectorAll('main a, main button')];
      setPageOwnsBack(controls.some(node=>/^返回我的工作\s*→?$/.test((node.textContent||'').trim())));
    };
    scan();
    const later=setTimeout(scan,420);
    return ()=>clearTimeout(later);
  },[route,parentRoute]);
  const nav = useMemo(() => buildChainNavigation(route, parentRoute), [route, parentRoute]);
  const [trackView, setTrackView] = useState('chain');
  const stepsRef = useRef(null);
  const isTab = nav.pageKind === 'tab';
  const standalone = nav.pageKind === 'standalone';
  // 本页所在链就是全局主干时，两个视图会是同一条链：只保留一个视角，不摆两个相同入口。
  const singleView = nav.locator.chain.id === 'main';

  // 换页回到「本页所在链」视角，避免上一页选的全局主干悄悄带过来。
  useEffect(() => { setTrackView('chain'); }, [route, parentRoute]);

  // 同一规则：任何视口都把步骤轨道定位到本页，进入即见「自己这一步」。
  useEffect(() => {
    const track = stepsRef.current;
    if (!track) return;
    const own = track.querySelector('.bcn-step.is-own');
    if (!own) { track.scrollLeft = 0; return; }
    const ownRect = own.getBoundingClientRect();
    const trackRect = track.getBoundingClientRect();
    track.scrollLeft += ownRect.left - trackRect.left - (trackRect.width - ownRect.width) / 2;
  }, [route, parentRoute]);

  const { locator, triplet, steps, currentIndex } = nav;
  const current = steps[currentIndex] || null;
  const prev = currentIndex > 0 ? steps[currentIndex - 1] : null;
  const next = currentIndex >= 0 && currentIndex < steps.length - 1 ? steps[currentIndex + 1] : null;
  const shownNodes = trackView === 'trunk' ? locator.trunk.nodes : locator.nodes;
  // 本页所在链视图：只有页签页才高亮本页段；专项办理页不占段位，不高亮、不假装。
  // 全局主干视图：本页段在骨干上高亮本页段，否则高亮最近衔接段并标「衔接段」。
  const shownAnchor = trackView === 'trunk' ? locator.trunk.anchor : (isTab ? locator.anchor : null);
  // 专项办理页即使借主干定位，也只能标「衔接段」，不能把域默认段说成本页段。
  const isLinkAnchor = trackView === 'trunk' && (!isTab || !locator.trunk.inTrunk);
  const flagText = trackView === 'chain' ? '本段' : (isLinkAnchor ? '衔接段' : '本段');
  const positionText = trackView === 'trunk'
    ? (!isTab
        ? `左侧「${standalone ? '我的工作' : nav.domain.name}」域 · 衔接第 ${locator.trunk.position} 段`
        : locator.trunk.inTrunk
          ? `左侧「${nav.domain.name}」域 · 主干第 ${locator.trunk.position} 段`
          : `左侧「${nav.domain.name}」域 · 横向衔接主干 · 最近第 ${locator.trunk.position} 段`)
    : (isTab
        ? `左侧「${nav.domain.name}」域 · 本页所在段 · 业务链第 ${locator.position} 段`
        : `左侧「${standalone ? '我的工作' : nav.domain.name}」域`);
  // 上下游随视角一起切换：全局主干视图读主干的上下游，本页所在链视图读该链的上下游。
  const anchorAt = shownNodes.findIndex(node => node.pageId === shownAnchor);
  const anchorTitle = anchorAt >= 0 ? shownNodes[anchorAt].title : locator.chain.name;
  const upTitle = anchorAt > 0 ? shownNodes[anchorAt - 1].title : '本链起点';
  const downTitle = anchorAt >= 0 && anchorAt < shownNodes.length - 1 ? shownNodes[anchorAt + 1].title : '本链终点';
  const footText = trackView === 'trunk' && isLinkAnchor
    ? `最近衔接段 ${anchorTitle} ｜ 上游 ${upTitle} ｜ 下游 ${downTitle}`
    : trackView === 'chain' && !isTab
      ? `可点上方节点进入对应工作区段`
      : `${trackView === 'trunk' ? '本域主干段' : '本页所在段'} ${anchorTitle} ｜ 上游 ${upTitle} ｜ 下游 ${downTitle}`;

  const locatorSub = !isTab
    ? '主干段＝工作区段 · 点击去对应工作区段'
    : (singleView || trackView === 'trunk' ? '主干段＝跨工作区主干 · 点击去对应工作区' : '主干段＝工作区段 · 点击去该段页面');

  const tripletItems = [
    { key: 'trigger', tag: '事件', label: '触发事件', value: triplet.trigger, href: prev?.href || null, navText: prev ? '← 上一步' : '本域起点' },
    { key: 'action', tag: '业务', label: '业务办理', value: triplet.action, href: null, navText: '本步办理' },
    { key: 'outcome', tag: '结果', label: '达成结果', value: triplet.outcome, href: next?.href || null, navText: next ? '下一步 →' : '本链末' }
  ];

  const mergedMain = isTab && nav.stepsMatchChain;
  const chainOwnAt = locator.nodes.findIndex(node => node.pageId === locator.anchor);
  const segmentText = chainOwnAt >= 0 ? `第 ${chainOwnAt + 1} 段 · ${locator.nodes[chainOwnAt].title}` : '';

  const prevNextButtons = <>
    {prev ? <a className="bcn-nav-btn" href={prev.href} title={`上一步：${prev.title}`}>← 上一步</a> : <span className="bcn-nav-btn is-disabled">← 上一步</span>}
    {next ? <a className="bcn-nav-btn is-primary" href={next.href} title={`下一步：${next.title}`}>下一步 →</a> : <span className="bcn-nav-btn is-disabled">下一步 →</span>}
  </>;

  const tripletBlock = <div className="bcn-triplet" role="group" aria-label="事件到业务三段式">
    {tripletItems.map(item => {
      const Tag = item.href ? 'a' : 'span';
      return <Tag className={`bcn-triplet-card is-${item.key} ${item.key === 'action' ? 'is-static' : ''} ${!item.href && item.key !== 'action' ? 'is-end' : ''}`}
        key={item.key} {...(item.href ? { href: item.href } : {})}
        title={`${item.value.title}\n${item.value.detail}\n${item.value.boundary || ''}`}>
        <span className="bcn-triplet-tag">{item.tag}</span>
        <span className="bcn-triplet-label">{item.label}</span>
        <strong>{clip(item.value.title.replace(/^(前序|上游|下一环节|交出) · /, ''), 16)}</strong>
        <span className="bcn-triplet-detail">{clip(item.value.detail, 26)}</span>
        <span className="bcn-triplet-action">{item.navText}</span>
      </Tag>;
    })}
  </div>;

  const viewSwitch = !singleView && <div className="bcn-view-switch" role="tablist" aria-label="链路视图">
    <button type="button" role="tab" aria-selected={trackView === 'trunk'} className={trackView === 'trunk' ? 'is-active' : ''} onClick={() => setTrackView('trunk')}>全局主干</button>
    <button type="button" role="tab" aria-selected={trackView === 'chain'} className={trackView === 'chain' ? 'is-active' : ''} onClick={() => setTrackView('chain')}>{locator.chain.name}</button>
  </div>;

  const trackBlock = <ChainTrack nodes={shownNodes} currentAnchor={shownAnchor} flagText={flagText} isLink={isLinkAnchor} />;

  return <div className="bcn-groups" data-chain-segment={segmentText || undefined}>
    {isTab && mergedMain ? <section className="bcn-locator-card bcn-main-card is-merged" aria-label="主链路 · 业务链定位与段位">
      <div className="bcn-locator-bar">
        <div className="bcn-locator-heading">
          <span className="bcn-main-badge">主链路</span>
          <span className="bcn-group-tag is-plain">业务链定位</span>
          <span className="bcn-chain-name">{locator.chain.name}</span>
          <span className="bcn-locator-sub">{locatorSub}</span>
        </div>
        {viewSwitch}
        <span className="bcn-locator-position">{positionText}</span>
      </div>
      {trackBlock}
      <div className="bcn-flow-detail">
        <div className="bcn-current">
          <span className="bcn-current-tag">当前办理</span>
          <strong>{current?.title || nav.domain.name}</strong>
          <span className="bcn-current-detail">{current?.detail || ''}</span>
          <span className="bcn-current-boundary">{current?.boundary || ''}</span>
          <div className="bcn-flow-actions">{prevNextButtons}</div>
        </div>
        {tripletBlock}
      </div>
      <div className="bcn-locator-foot">{footText}</div>
    </section> : isTab ? <section className="bcn-flow bcn" aria-label="本域办理流程 · 页级步骤">
      <div className="bcn-flow-row">
        <div className="bcn-flow-label">
          <span className="bcn-group-tag">本域办理流程</span>
          <strong title={nav.domain.name}>{nav.domain.name}</strong>
          <span className="bcn-flow-meta">{nav.sourceLabel} · 第 {currentIndex + 1} / {steps.length} 步</span>
          <div className="bcn-flow-actions">
            {prevNextButtons}
          </div>
        </div>
        <div className="bcn-steps" ref={stepsRef} role="list" aria-label={`${nav.sourceLabel} 办理步骤`}>
          {steps.map((step, index) => {
            const Tag = step.isOwn ? 'span' : 'a';
            return <Tag key={`${step.route}-${index}`} {...(step.isOwn ? {} : { href: step.href })} data-route={step.route} data-href={step.href}
              className={`bcn-step ${step.isOwn ? 'is-own' : ''} ${step.state === '前序环节' ? 'is-before' : ''} ${step.state === '后续待办' ? 'is-after' : ''}`}
              role="listitem" title={step.isOwn ? `${step.title} · 本页办理，不需跳转\n${step.detail}\n${step.boundary || ''}` : `${step.title}\n${step.detail}\n${step.boundary || ''}`}>
              <span className="bcn-step-top">
                <span className="bcn-step-index">{step.position}</span>
                <span className={`bcn-step-state ${step.isOwn ? 'is-own' : ''}`}>{step.state}</span>
              </span>
              <strong className="bcn-step-title">{step.title}</strong>
              <span className="bcn-step-detail">{clip(step.detail)}</span>
              {index < steps.length - 1 && <span className="bcn-step-arrow" aria-hidden="true">→</span>}
            </Tag>;
          })}
        </div>
      </div>

      <div className="bcn-flow-detail">
        <div className="bcn-current">
          <span className="bcn-current-tag">当前办理</span>
          <strong>{current?.title || nav.domain.name}</strong>
          <span className="bcn-current-detail">{current?.detail || ''}</span>
          <span className="bcn-current-boundary">{current?.boundary || ''}</span>
        </div>
        {tripletBlock}
      </div>
    </section> : route==='workbench' ? null : <section className="bcn-special-card" aria-label="专项办理页定位">
      <span className="bcn-group-tag is-plain">专项办理页</span>
      <div className="bcn-special-body">
        <strong>{standalone ? '独立办理事项' : nav.domain.name}</strong>
        <span>本页按专项事项办理，不占用本域页签顺序；下方业务链节点可直接进入对应工作区段。</span>
      </div>
      {standalone
        ? (!pageOwnsBack&&<a className="bcn-nav-btn is-primary" href={nav.entryHref} title="返回我的工作">返回我的工作 →</a>)
        : <a className="bcn-nav-btn is-primary" href={nav.entryHref} title={`进入${nav.domain.name}办理流程`}>{`进入${nav.domain.name}办理流程 →`}</a>}
    </section>}

    {!(isTab && mergedMain) && <section className="bcn-locator-card" aria-label="主链路 · 业务链定位与工作区段">
      <div className="bcn-locator-bar">
        <div className="bcn-locator-heading">
          <span className="bcn-main-badge">主链路</span>
          <span className="bcn-group-tag is-plain">业务链定位</span>
          {singleView && <span className="bcn-chain-name">{locator.chain.name}</span>}
          <span className="bcn-locator-sub">{locatorSub}</span>
        </div>
        {viewSwitch}
        <span className="bcn-locator-position">{positionText}</span>
      </div>
      {trackBlock}
      <div className="bcn-locator-foot">{footText}</div>
    </section>}
  </div>;
}

export default BusinessChainNavigation;
