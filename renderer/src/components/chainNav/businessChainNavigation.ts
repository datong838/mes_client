// @ts-nocheck — 视觉稿原样移植（七十六节）：类型放宽，行为以视觉稿为准
// 业务链路导航装配：所有文案只取自本原型现行的一级导航说明、域内页签说明、
// 交接词与项目已登记的业务链路定义；这里只做顺序与位置派生，不生成业务结论。
import { chainLocator } from './businessChainMap.js';
import { navigation, domainPaths } from './workspaceFlowData.js';
import { workspaceDutyBriefs } from './workspaceDutyBriefs.js';
import { LEDGER_SEGMENTS, ledgerIndexOf, ledgerTripletFor } from './ledgerChainData.js';

/**
 * 职责说明里可能混入接口编码（如 `mold.accept`、`demand.importPreview 等`）。
 * 这类串对业务人员无意义，且会暴露内部实现——渲染前统一剔除，只留业务描述段。
 * 剔除后若为空，由调用方回退到 brief.boundary / 链条描述。
 */
function cleanDutyDetail(raw?: string): string {
  if (!raw) return '';
  const isCode = (x: string): boolean => {
    const t = x.trim().replace(/等$/, '').trim();
    if (!t || /[\u4e00-\u9fa5]/.test(t)) return false;
    return /[a-zA-Z]\.[a-zA-Z]/.test(t);
  };
  return raw.split(/[；;]/).map((x) => x.trim())
    .filter((x) => x && !isCode(x)).join('；').trim();
}
import { aliasTabFor, pageIdFor } from './workspacePageMap.js';

const domainOf = id => navigation.find(item => item.id === id) || navigation[0];
const firstSentence = text => (text || '').split(/[；。]/)[0].trim();
const lastSentence = text => {
  const parts = (text || '').split(/[；。]/).map(part => part.trim()).filter(Boolean);
  return parts.length > 1 ? parts.slice(1).join('；') : '';
};

export function buildChainNavigation(route, parentRoute) {
  const rawDomainId = parentRoute || route;
  // 独立办理页没有一级域：统一归到「我的工作」，与左侧菜单、面包屑的归属一致，
  // 不让一个不存在的域 id 渗进链路定位与节点归属判断。
  const domainId = navigation.some(item => item.id === rawDomainId) ? rawDomainId : 'workbench';
  const domain = domainOf(domainId);
  const locator = chainLocator(domainId, route);
  const pathDef = domainPaths[domainId];
  const fromTabs = !!pathDef && pathDef.steps.length >= 2;

  const aliasTab = aliasTabFor(domainId, route);
  const tabSteps = fromTabs
    ? pathDef.steps.map((step, index) => ({
        position: index + 1,
        route: step.route,
        pageId: pageIdFor(domainId, step.route),
        // 域首页是某个页签的别名：高亮落在现行页签上，但链接留在当前页，不把用户带去另一个 hash。
        href: aliasTab === step.route ? `#${route}` : `#${step.route}`,
        title: step.title,
        detail: step.hint || domain.description,
        boundary: lastSentence(step.hint || '') || step.hint || '',
        handoff: step.handoff || '',
        layer: pathDef.label
      }))
    : null;
  const chainSteps = locator.nodes.map((node, index) => {
        // 每个链节点用该工作区自己已登记的页面结构/准确动作/交接边界，避免整条链重复同一句说明。
        const brief = workspaceDutyBriefs[node.pageId] || {};
        return {
          position: index + 1,
          pageId: node.pageId,
          route: node.href.slice(1),
          href: node.href,
          title: brief.name || node.title,
          detail: cleanDutyDetail(brief.detail) || brief.boundary || locator.chain.desc,
          boundary: brief.boundary || node.handoff,
          handoff: node.handoff,
          layer: brief.role || locator.chain.name
        };
      });
  // 本域页签与业务链工作区段是同一组页面（如销售、模具、仓储、人事）：
  // 两套 6 节点会重复且页签顺序/标题与业务链不一致，统一收敛为一条主链路（业务链顺序与名称），
  // 不再并列渲染 A/B 两张卡；上一步/下一步、三段式沿用同一条链，不再出现「同名不同义」。
  let stepsMatchChain = !!tabSteps
    && tabSteps.length === chainSteps.length
    && tabSteps.length > 0
    && tabSteps.every(step => step.pageId && new Set(tabSteps.map(s => s.pageId)).size === tabSteps.length)
    && tabSteps.every(step => chainSteps.some(node => node.pageId === step.pageId));
  let steps = stepsMatchChain ? chainSteps : (tabSteps || chainSteps);

  // 2026-12-20 用户复审：同一工作区段有两页（库存作业主节点 / 现场领料与材料出库），
  // 账表页不能借库存作业节点的前后步。六本账表合并为一页后，主链三段式与本页入口/去向
  // 统一改读「库存账表链」；顶部工作区段节点仍按原锚显示，不动 ChainNavigationPanel 样式。
  const ledgerIdx = ledgerIndexOf(route);
  if (ledgerIdx >= 0) {
    steps = LEDGER_SEGMENTS.map((seg, index) => ({
      position: index + 1,
      route: seg.path,
      href: `#${seg.path}`,
      pageId: seg.path,
      title: seg.label,
      detail: seg.note,
      boundary: seg.note,
      handoff: index < LEDGER_SEGMENTS.length - 1 ? `进入${LEDGER_SEGMENTS[index + 1].label}` : '本链末',
      layer: '库存账表链'
    }));
    stepsMatchChain = true;
  }

  // 三类页面共用一条规则：只有本域页签（含域首页别名）才渲染页级流程；
  // 域内专项页与独立办理页没有页签序列，绝不把某个页签伪装成「本页办理」。
  const tabExactIndex = tabSteps ? tabSteps.findIndex(step => step.route === route || (aliasTab && step.route === aliasTab)) : -1;
  const pageKind = tabExactIndex >= 0 ? 'tab' : (fromTabs ? 'domain-special' : 'standalone');
  const exactIndex = steps.findIndex(step => step.route === route || (aliasTab && step.route === aliasTab));
  const entryHref = pageKind === 'domain-special'
    ? (locator.nodes.find(node => node.pageId === locator.anchor)?.href || `#${domainId}`)
    : '#workbench';
  const anchorNode = locator.nodes.find(node => node.pageId === locator.anchor);
  const anchorRoute = anchorNode?.href.slice(1) || '';
  // 多个工作区可能落在同一个一级域，按工作区编号优先定位，避免落到同域的前序节点。
  const anchorStep = steps.findIndex(step => step.pageId === locator.anchor
    || (!step.pageId && step.route === anchorRoute));
  const chainIndex = Math.max(0, locator.nodes.indexOf(anchorNode));
  // 本页是否挂到了链上某段（anchorKind==='page' 为页面级登记；'domain' 只是域默认段，不算）。
  // 2026-12-20：已登记锚的挂段散页（domain-special）与域页签页同属该段，统一给「当前步」；
  // 散页必须在本域页签序列里真的找到对应步（anchorStep>=0）才给，不拿别段顶数；
  // 未登记散页与独立办理页（standalone）仍无当前步，不制造假高亮。
  const anchoredOnPage = locator.anchorKind === 'page';
  const anchoredSpecial = pageKind === 'domain-special' && anchoredOnPage && anchorStep >= 0;
  const hasCurrentStep = pageKind === 'tab' || anchoredSpecial;
  const currentIndex = ledgerIdx >= 0 ? ledgerIdx
    : !hasCurrentStep ? -1
      : stepsMatchChain ? (anchorStep >= 0 ? anchorStep : Math.min(chainIndex, steps.length - 1))
        : exactIndex >= 0 ? exactIndex
          : anchorStep >= 0 ? anchorStep
            : Math.min(chainIndex, steps.length - 1);
  const current = currentIndex >= 0 ? steps[currentIndex] : null;
  const before = currentIndex > 0 ? steps[currentIndex - 1] : null;
  const after = currentIndex >= 0 && currentIndex < steps.length - 1 ? steps[currentIndex + 1] : null;

  const stepsWithState = steps.map((step, index) => ({
    ...step,
    isOwn: index === currentIndex,
    // 只描述位置，不宣称已完成：本页流程位次由 index 推出，与排程发布回执等真实单据状态无关，
    // 写成「前序已办」会在没有回执的派工页冒用完成状态（见客户复审第 4 条）。
    state: currentIndex < 0 ? '本域流程' : index < currentIndex ? '前序环节' : index === currentIndex ? '本页办理' : '后续待办'
  }));

  // 事件 → 业务 → 结果三段式只属于 A 本域办理流程：前序 / 本步 / 后续都取自本域步骤，
  // 不引用跨域链路定位的节点或交接词，避免 A 的互动把用户带到 B 的跨工作区节点上。
  const trigger = {
    title: before ? `前序 · ${before.title}` : `${domain.name} · 起点`,
    detail: before ? firstSentence(before.detail) : firstSentence(domain.description),
    boundary: before ? (before.boundary || firstSentence(before.detail)) : firstSentence(domain.description)
  };
  const action = {
    title: current ? current.title : `${domain.name} · 当前办理`,
    detail: current ? firstSentence(current.detail) : firstSentence(domain.description),
    boundary: current ? (current.boundary || current.detail) : firstSentence(domain.description)
  };
  const outcome = {
    title: after ? `下一环节 · ${after.title}` : `${pathDef?.label || locator.chain.name} · 链末`,
    detail: after ? firstSentence(after.detail) : firstSentence(domain.description),
    boundary: after ? (after.boundary || firstSentence(after.detail)) : firstSentence(domain.description)
  };

  return {
    route,
    domain,
    locator,
    pageKind,
    entryHref,
    exactIndex,
    fromTabs,
    stepsMatchChain,
    sourceLabel: ledgerIdx >= 0 ? '库存账表链' : (fromTabs ? pathDef.label : locator.chain.name),
    steps: stepsWithState,
    currentIndex,
    currentLabel: hasCurrentStep ? current?.title || domain.name : '专项办理页',
    ownCount: current ? 1 : 0,
    // Panel 用这两项把「本页所在段」写成账表链口径，同时保留顶部工作区段节点不改。
    ledger: ledgerIdx >= 0
      ? { index: ledgerIdx, total: LEDGER_SEGMENTS.length, label: steps[ledgerIdx]?.title || '' }
      : null,
    triplet: ledgerIdx >= 0 ? ledgerTripletFor(ledgerIdx) : { trigger, action, outcome },
    notes: ledgerIdx >= 0 ? [
      { label: '入口', text: ledgerIdx > 0 ? `左侧「物料与仓储」域或上一段「${steps[ledgerIdx - 1].title}」` : '左侧「物料与仓储」域（库存作业页 ④ 库存账）' },
      { label: '完成后', text: after ? `进入「${after.title}」` : '可回到「材料入库台账」' }
    ] : [
      { label: '分支与阻断', text: current?.boundary || firstSentence(domain.description) },
      { label: '下一责任', text: after ? `${after.title} · ${after.handoff || firstSentence(after.detail)}` : locator.next ? `${locator.next.title} · ${locator.next.handoff}` : locator.chain.desc }
    ]
  };
}
