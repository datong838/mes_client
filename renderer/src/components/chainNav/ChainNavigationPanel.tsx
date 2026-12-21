// @ts-nocheck — 视觉稿原样移植（七十六节）：类型放宽，行为以视觉稿为准
import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { buildChainNavigation } from './businessChainNavigation.js';
import { subscribeLedgerActive, getLedgerActive, getLedgerActiveServer } from './ledgerActiveStore.js';
import { subscribeCurrentObject, getCurrentObject, getCurrentObjectServer, paramForTarget, appendParam } from './currentObjectStore.js';
import { ledgerIndexOf, ledgerTripletFor, LEDGER_SEGMENTS } from './ledgerChainData.js';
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

// 主/子链路外框与下方内容卡片左右齐边（2026-12-18 用户复审）。
// 上下齐边 = 导航区两个框（主链路 / 子链路）与「可见内容卡片」顶到同一条左右竖线。
// 以报价页（#quotation）为样板：其内容根 padding=0，可见卡片与导航同线。
// 对齐做三件事（全部只作用于内容根 .router-shell > *）：
//   1) 解除 max-width 居中收窄，把宽度撑满到导航块宽度；
//   2) 按导航左边界对齐起点（覆盖窄屏 .app-content 的 12px padding）；
//   3) 把内容根左右 padding 归零——用户看到的是「可见卡片」的边缘（受 padding 影响），
//      不是透明容器根本身；全站 146 页容器自带 16/28/54/72px padding，会把卡片缩进一圈，
//      正是用户反复说的「不齐整」。归零后可见卡片与导航外框齐边，与报价页样板一致。
// 只读几何 + 只改内容根的宽度/边距/padding 样式；不改业务状态、不发请求、不碰节点宽度规则，
// 也不写导航块自身的 margin（避免与 useNodeStepperFrame 的框对齐互相打架）。
function useChainBlockFrame(route, parentRoute) {
  const navRef = useRef(null);
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    // 清掉历史版本把导航往内收的 margin，让导航恢复撑满。
    nav.style.marginLeft = '';
    nav.style.marginRight = '';
    // 记录所有被本 hook 改过宽/边距的元素，切页时统一恢复，避免残留。
    const touched = new Set();
    const clearInline = (el) => {
      el.style.maxWidth = ''; el.style.width = ''; el.style.boxSizing = '';
      el.style.marginLeft = ''; el.style.marginRight = '';
      el.style.paddingLeft = ''; el.style.paddingRight = '';
    };
    // 有实底/描边/阴影的是「可见卡片」：撑满后保留自身内边距；
    // 透明外层容器才归零左右 padding（它只是包裹层，padding 会把内部可见卡片缩进一圈）。
    const isPainted = (el) => {
      const cs = window.getComputedStyle(el);
      const bg = cs.backgroundColor;
      const hasBg = bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent';
      const hasBorder = parseFloat(cs.borderLeftWidth) > 0 || parseFloat(cs.borderRightWidth) > 0 || parseFloat(cs.borderTopWidth) > 0;
      const hasShadow = cs.boxShadow && cs.boxShadow !== 'none';
      const hasImage = cs.backgroundImage && cs.backgroundImage !== 'none';
      return hasBg || hasBorder || hasShadow || hasImage;
    };
    const align = () => {
      const shell = document.querySelector('.router-shell');
      if (!shell) return;
      const nr = nav.getBoundingClientRect();
      if (!nr.width) return;
      // 解除限宽/居中，显式把内容块宽度设为导航宽度并按左边界对齐起点。
      // 窄屏下 .app-content 有 12px 内边距、.router-shell 比导航窄，靠固定 width 撑开。
      const sr = shell.getBoundingClientRect();
      const offset = nr.left - sr.left;
      // 有的页（如跨岗协同 / 任务消息）把子链路面板与页面主体并列挂在 .router-shell 下，
      // 是多个一级子块；不能只看第一个子块——逐个一级内容块撑满对齐（跳过导航面板自身与脚本）。
      [...shell.children].forEach((el) => {
        if (el === nav || el.classList.contains('node-stepper') || el.classList.contains('bcn-groups')) return;
        if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE') return;
        const r = el.getBoundingClientRect();
        if (r.width < 40 || r.height < 8) return;
        const cs = window.getComputedStyle(el);
        if (cs.position === 'fixed' || cs.position === 'absolute') return;
        touched.add(el);
        el.style.boxSizing = 'border-box';
        el.style.maxWidth = 'none';
        el.style.width = `${nr.width}px`;
        el.style.marginLeft = `${offset}px`;
        el.style.marginRight = '0px';
        // 透明包裹层（整页容器）左右 padding 会把它内部可见卡片缩进一圈，归零让卡片顶到导航线；
        // 有实底的卡片保留自身 padding（外框已齐边，内边距是卡片自身排版）。
        if (!isPainted(el)) {
          el.style.paddingLeft = '0px';
          el.style.paddingRight = '0px';
        }
      });
      // demo 草稿页的内容根里还套一层 .proto-page（全局 max-width:1360 居中），
      // 它才是那些页的可见卡片容器；同样撑满到导航宽度、归零 margin/padding，与导航齐边。
      shell.querySelectorAll('.proto-page').forEach((pp) => {
        touched.add(pp);
        pp.style.boxSizing = 'border-box';
        pp.style.maxWidth = 'none';
        pp.style.width = '100%';
        pp.style.marginLeft = '0px';
        pp.style.marginRight = '0px';
        pp.style.paddingLeft = '0px';
        pp.style.paddingRight = '0px';
      });
    };
    align();
    const t1 = window.setTimeout(align, 80);
    const t2 = window.setTimeout(align, 450);
    window.addEventListener('resize', align);
    window.addEventListener('hashchange', align);
    // 只观察导航：align 只改内容根，不会反向改变导航宽度，避免 ResizeObserver 回环。
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(align) : null;
    if (ro) ro.observe(nav);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener('resize', align);
      window.removeEventListener('hashchange', align);
      if (ro) ro.disconnect();
      touched.forEach(clearInline);
      touched.clear();
    };
  }, [route, parentRoute]);
  return navRef;
}

function ChainTrack({ nodes, currentAnchor, flagText, isLink }) {
  const trackRef = useRef(null);
  // 2026-12-21：当前对象可带到别的节点（href 追加 query；下游页决定是否消费）
  const curObj = useSyncExternalStore(subscribeCurrentObject, getCurrentObject, getCurrentObjectServer);
  const withObj = (href) => {
    // 第十三轮：只对「能接住本对象」的目标页追加参数（targets 声明）；未声明 targets 时沿用旧口径（key 原样带）
    return appendParam(href, paramForTarget(href, curObj));
  };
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
          {...(current ? {} : { href: curObj ? withObj(node.href) : node.href })}
          data-page-id={node.pageId}
          data-href={node.href}
          title={current
            ? `${node.domainShort} · ${node.title} · ${isLink ? '本域衔接段' : '本页所在段'}\n高亮＝当前位置，不需跳转`
            : `${node.domainShort} · ${node.title}\n${node.scope} · 点击前往`}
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

export function BusinessChainNavigation({ route, parentRoute, mobileWork = false }) {
  const groupsFrameRef = useChainBlockFrame(route, parentRoute);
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
  // B104 X16：移动页型链区默认单行（所在域·当前段·▸ 展开全景），点开才渲染完整链卡。
  const [mobileChainOpen, setMobileChainOpen] = useState(false);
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

  // 账表页内 tab 切换只改内容、不改路由；主链三段式跟着当前分段走，
  // 否则用户点了「现场领料与材料出库」tab，主链还停在进入时的那本账表。
  // 2026-12-20 ④=本节点账表：库存作业页（nav.ledger 不存在）在 ④ 段选了某本账时同样跟随；
  // 限定本页锚为账表链所属段（WH-02）才生效，其它页不受影响。
  const ledgerActivePath = useSyncExternalStore(subscribeLedgerActive, getLedgerActive, getLedgerActiveServer);
  // 2026-12-21：当前对象（页面选中项）——别的节点 href 上可带过去（下游页自己决定是否消费）
  const currentObject = useSyncExternalStore(subscribeCurrentObject, getCurrentObject, getCurrentObjectServer);
  // 2026-12-21 第十八轮：上一步/下一步、三段式、页内步骤卡与链节点同一口径——当前对象可接住就带过去
  const withObj = (href) => (href && currentObject ? appendParam(href, paramForTarget(href, currentObject)) : href);
  const ledgerFollowFromNode = ledgerActivePath != null && !nav.ledger && nav.locator?.anchor === 'WH-02';
  const ledgerActiveIdx = (nav.ledger || ledgerFollowFromNode) && ledgerActivePath ? ledgerIndexOf(ledgerActivePath) : -1;
  const ledgerIdxNow = ledgerActiveIdx >= 0 ? ledgerActiveIdx : (nav.ledger?.index ?? -1);
  const currentIndex = ledgerActiveIdx >= 0 ? ledgerActiveIdx : nav.currentIndex;
  // 跟随账表时，steps 必须是账表链本身的 6 步：账表路由（nav.ledger）装配层已换成账表链；
  // 库存作业页 ④ 段跟随时 nav.steps 还是工作区段序列，这里同样换成账表链，否则索引错位。
  const ledgerFollowSteps = ledgerActiveIdx >= 0 && !nav.ledger
    ? LEDGER_SEGMENTS.map((seg, index) => ({
        position: index + 1,
        route: seg.path,
        href: `#${seg.path}`,
        pageId: seg.path,
        title: seg.label,
        detail: seg.note,
        boundary: seg.note,
        handoff: index < LEDGER_SEGMENTS.length - 1 ? `进入${LEDGER_SEGMENTS[index + 1].label}` : '本链末',
        layer: '库存账表链',
        isOwn: index === ledgerActiveIdx,
        state: index < ledgerActiveIdx ? '前序环节' : index === ledgerActiveIdx ? '本页办理' : '后续待办',
      }))
    : null;
  const steps = ledgerActiveIdx >= 0
    ? (ledgerFollowSteps ?? nav.steps.map((step, index) => ({
        ...step,
        isOwn: index === ledgerActiveIdx,
        state: index < ledgerActiveIdx ? '前序环节' : index === ledgerActiveIdx ? '本页办理' : '后续待办'
      })))
    : nav.steps;
  const triplet = ledgerActiveIdx >= 0 ? ledgerTripletFor(ledgerActiveIdx) : nav.triplet;
  const { locator } = nav;
  const current = steps[currentIndex] || null;
  const prev = currentIndex > 0 ? steps[currentIndex - 1] : null;
  const next = currentIndex >= 0 && currentIndex < steps.length - 1 ? steps[currentIndex + 1] : null;
  const shownNodes = trackView === 'trunk' ? locator.trunk.nodes : locator.nodes;
  // 本页所在链视图：页签页高亮本页段；专项办理页此前一律不高亮（不假装）。
  // 2026-12-20 R36 修正：专项页若已登记页面级锚（pageIdFor 命中，anchorKind=page），
  // 同样高亮真实所在段——用户要求"当前页一定要定位到主链某个节点，能看到前后关系"。
  // 未登记的散页仍不亮（域默认段没有页面级依据，保持不假装）。
  const anchorIsPage = locator.anchorKind === 'page';
  // 同段同卡（2026-12-20 用户复审「同一节点两页主链风格为什么不同」）：
  // 域页签页走合并主链卡；已登记页面级锚的挂段专项页同属该段，也走同一张合并卡
  // （当前办理 / 三段式 / 上一步下一步），不再另摆一张「专项办理页」卡。
  // 未登记锚（只是域默认段）与独立办理页维持原兜底，不把域默认段伪装成本页所在段。
  const mergedMain = (isTab && nav.stepsMatchChain)
    || (nav.pageKind === 'domain-special' && anchorIsPage && currentIndex >= 0);
  const shownAnchor = trackView === 'trunk' ? locator.trunk.anchor : (isTab || anchorIsPage ? locator.anchor : null);
  // 专项办理页即使借主干定位，也只能标「衔接段」，不能把域默认段说成本页段。
  const isLinkAnchor = trackView === 'trunk' && (!isTab || !locator.trunk.inTrunk);
  const flagText = trackView === 'chain' ? '本段' : (isLinkAnchor ? '衔接段' : '本段');
  // chain 视图下能亮锚的两种：页签页 + 已登记页面级锚的专项页（R36）。
  const chainAnchorVisible = isTab || anchorIsPage;
  const positionText = trackView === 'trunk'
    ? (!isTab
        ? `左侧「${standalone ? '我的工作' : nav.domain.name}」域 · 衔接第 ${locator.trunk.position} 段`
        : locator.trunk.inTrunk
          ? `左侧「${nav.domain.name}」域 · 主干第 ${locator.trunk.position} 段`
          : `左侧「${nav.domain.name}」域 · 横向衔接主干 · 最近第 ${locator.trunk.position} 段`)
    : (nav.ledger
      ? `左侧「${nav.domain.name}」域 · 库存账表第 ${ledgerIdxNow + 1}/${nav.ledger.total} 本 · 业务链第 ${locator.position} 段`
      : chainAnchorVisible
        ? `左侧「${nav.domain.name}」域 · 本页所在段 · 业务链第 ${locator.position} 段`
        : `左侧「${standalone ? '我的工作' : nav.domain.name}」域`);
  // 上下游随视角一起切换：全局主干视图读主干的上下游，本页所在链视图读该链的上下游。
  const anchorAt = shownNodes.findIndex(node => node.pageId === shownAnchor);
  const anchorTitle = anchorAt >= 0 ? shownNodes[anchorAt].title : locator.chain.name;
  const upTitle = anchorAt > 0 ? shownNodes[anchorAt - 1].title : '本链起点';
  const downTitle = anchorAt >= 0 && anchorAt < shownNodes.length - 1 ? shownNodes[anchorAt + 1].title : '本链终点';
  // chain 视图下能亮锚的两种：页签页 + 已登记页面级锚的专项页（R36）。
  // 账表页（G-WH-1 方向 A）：顶部工作区段节点照旧显示，但「入口/完成后」读账表链，
  // 回答用户复审「同一节点两页同款主链，到底从哪点进来、完成后去哪」。
  const footText = nav.ledger && trackView === 'chain'
    ? `本页所在段 ${anchorTitle}（库存账表第 ${ledgerIdxNow + 1}/${nav.ledger.total} 本：${steps[ledgerIdxNow]?.title || nav.ledger.label}）｜ 入口 ${ledgerIdxNow > 0 ? `上一段「${steps[ledgerIdxNow - 1].title}」或库存作业页 ④ 库存账` : '库存作业页 ④ 库存账'} ｜ 完成后 ${ledgerIdxNow < steps.length - 1 ? `「${steps[ledgerIdxNow + 1].title}」` : '回到「材料入库台账」'}`
    : trackView === 'trunk' && isLinkAnchor
      ? `最近衔接段 ${anchorTitle} ｜ 上游 ${upTitle} ｜ 下游 ${downTitle}`
      : trackView === 'chain' && !chainAnchorVisible
        ? `可点上方节点进入对应工作区段`
        : `${trackView === 'trunk' ? '本域主干段' : '本页所在段'} ${anchorTitle} ｜ 上游 ${upTitle} ｜ 下游 ${downTitle}`;

  const locatorSub = !(isTab || mergedMain)
    ? '主干段＝工作区段 · 点击去对应工作区段'
    : (singleView || trackView === 'trunk' ? '主干段＝跨工作区主干 · 点击去对应工作区' : '主干段＝工作区段 · 点击去该段页面');

  const tripletItems = [
    { key: 'trigger', tag: '事件', label: '触发事件', value: triplet.trigger, href: prev?.href ? withObj(prev.href) : null, navText: prev ? '← 上一步' : '本域起点' },
    { key: 'action', tag: '业务', label: '业务办理', value: triplet.action, href: null, navText: '本步办理' },
    { key: 'outcome', tag: '结果', label: '达成结果', value: triplet.outcome, href: next?.href ? withObj(next.href) : null, navText: next ? '下一步 →' : '本链末' }
  ];

  const chainOwnAt = locator.nodes.findIndex(node => node.pageId === locator.anchor);
  const segmentText = chainOwnAt >= 0 ? `第 ${chainOwnAt + 1} 段 · ${locator.nodes[chainOwnAt].title}` : '';

  const prevNextButtons = <>
    {prev ? <a className="bcn-nav-btn" href={withObj(prev.href)} title={`上一步：${prev.title}`}>← 上一步</a> : <span className="bcn-nav-btn is-disabled">← 上一步</span>}
    {next ? <a className="bcn-nav-btn is-primary" href={withObj(next.href)} title={`下一步：${next.title}`}>下一步 →</a> : <span className="bcn-nav-btn is-disabled">下一步 →</span>}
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

  // B104 X16：移动页单行当前段（默认收起；「展开全景」渲完整链卡）。
  if (mobileWork && !mobileChainOpen) {
    const mobileCurrent = current?.title || nav.domain.name;
    // 域名与当前段同名时只显一次（避免「物料与仓储 · 物料与仓储」重复）。
    const showDomain = mobileCurrent === nav.domain.name ? null : nav.domain.name;
    return <div className="bcn-groups bcn-mobile-collapsed" ref={groupsFrameRef} data-mobile-page="1" data-chain-segment={segmentText || undefined} data-testid="bcn-mobile-collapsed">
      <button type="button" className="bcn-mobile-line" onClick={() => setMobileChainOpen(true)} aria-expanded="false" title="展开完整业务链">
        {showDomain && <span className="bcn-mobile-domain">{showDomain}</span>}
        {showDomain && <span className="bcn-mobile-sep" aria-hidden="true">·</span>}
        <strong className="bcn-mobile-current">{mobileCurrent}</strong>
        <span className="bcn-mobile-expand" aria-hidden="true">▸ 展开全景</span>
      </button>
    </div>;
  }
  return <div className={"bcn-groups" + (mobileWork ? " bcn-mobile-expanded" : "")} ref={groupsFrameRef} data-mobile-page={mobileWork ? "1" : undefined} data-chain-segment={segmentText || undefined}>
    {mergedMain ? <section className="bcn-locator-card bcn-main-card is-merged" aria-label="主链路 · 业务链定位与段位">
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
          {current?.boundary && current.boundary !== current?.detail && (
            <span className="bcn-current-boundary">{current.boundary}</span>
          )}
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
            return <Tag key={`${step.route}-${index}`} {...(step.isOwn ? {} : { href: withObj(step.href) })} data-route={step.route} data-href={step.href}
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
          {current?.boundary && current.boundary !== current?.detail && (
            <span className="bcn-current-boundary">{current.boundary}</span>
          )}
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

    {!mergedMain && <section className="bcn-locator-card" aria-label="主链路 · 业务链定位与工作区段">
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
    {mobileWork && <button type="button" className="bcn-mobile-collapse" onClick={() => setMobileChainOpen(false)} aria-expanded="true">收起链路 ▾</button>}
  </div>;
}

export default BusinessChainNavigation;
