// 全站总览 · 业务链路地图（React 页，路由 /overview）
// 由独立大图 docs/产品可视化/新MES全站业务链路地图.html 迁移进代码区：
//   · 站点/线路数据 → ./siteMapData.ts（工作区办理要点直接读 workspaceFlowData.domainPaths）
//   · SVG 构建 → ./siteMapRender.ts
//   · 本文件负责：外壳（工具条/线路 chips/搜索/缩放）、地图交互（拖拽/缩放/小地图/聚焦）、
//     右侧优势列与小地图、站点详情抽屉。
// 嵌在应用壳里时复用应用自己的左侧导航与顶栏，不再重复渲染大图左侧竖栏。
import React from 'react';
import {
  NODES, LINES, ATTACH, LINE_BY_ID, NODE_BY_ID, lineOrder, CHIP_NAME, CB,
  type MapNode,
} from './siteMapData.js';
import { buildWorld } from './siteMapRender.js';
import './siteMap.css';

interface Ctrl {
  fitAll: () => void;
  fitBox: (x1: number, y1: number, x2: number, y2: number, pad?: number, maxK?: number) => void;
  zoomAt: (factor: number, cx: number, cy: number) => void;
  focusLine: (id: string) => void;
  clearFocus: () => void;
  openNode: (id: string, fly: boolean) => void;
  closeDrawer: () => void;
  measure: () => void;
  apply: () => void;
}

const ADVANTAGES: Array<{ t: string; d: string }> = [
  { t: '按一件事组织，不按菜单开窗口', d: '全站 46 个一级入口；打开先看「我的工作」与下一手。' },
  { t: '同一份事实，只记一遍', d: '一张订单从接单到回款一条线看全，跨岗不重复录。' },
  { t: '每一步都有下一步，交接有据', d: '谁接、接什么、什么条件下能接写进系统，回执带编号。' },
  { t: '状态会变，事实不改', d: '状态与事实分开、四类时间分列；跨班补录也追得回原件。' },
  { t: '账在系统里就是平的', d: '三张账共用「期初＋收入−发出＝结存」，不平当场标红。' },
  { t: '登记结束 ≠ 释放资源', d: '现场四步一条骨架；四项占用逐项核清才算完。' },
  { t: 'AI 只提示，人拍板', d: '只做解释、起草、找差异；可用量、放行、工资、资金不由 AI 定。' },
  { t: '五条底线不开放配置', d: '组织隔离、幂等防重、数量单位守恒、账期冻结、事实追溯。' },
];

export function SiteMapPage(): React.ReactElement {
  const pageRef = React.useRef<HTMLDivElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const svgRef = React.useRef<SVGSVGElement>(null);
  const worldRef = React.useRef<SVGGElement>(null);
  const miniSvgRef = React.useRef<SVGSVGElement>(null);
  const rightColRef = React.useRef<HTMLDivElement>(null);
  const tooltipRef = React.useRef<HTMLDivElement>(null);
  const zoomReadoutRef = React.useRef<HTMLSpanElement>(null);

  const ctrlRef = React.useRef<Ctrl | null>(null);
  const viewRef = React.useRef({ k: 1, tx: 0, ty: 0 });
  const sizeRef = React.useRef({ vw: 1, vh: 1 });
  const miniRectRef = React.useRef<SVGRectElement | null>(null);
  const userMovedRef = React.useRef(false);
  const advCollapsedRef = React.useRef(true);
  const focusIdRef = React.useRef<string | null>(null);
  const dragRef = React.useRef<{ sx: number; sy: number; tx: number; ty: number; moved: boolean } | null>(null);
  const suppressClickRef = React.useRef(false);

  const [advCollapsed, setAdvCollapsed] = React.useState(true);
  const [activeLine, setActiveLine] = React.useState<string | null>(null);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [tip, setTip] = React.useState<{ id: string; x: number; y: number } | null>(null);
  const [query, setQuery] = React.useState('');
  const [suggestOpen, setSuggestOpen] = React.useState(false);
  // 首次进入引导条：本机第一次打开总览时显示一次，看过即记标记（与登录页 enter() 的落点判断共用）。
  const [onboard, setOnboard] = React.useState(false);
  React.useEffect(() => {
    try {
      if (!window.localStorage.getItem('mes-overview-visited-v1')) {
        setOnboard(true);
        window.localStorage.setItem('mes-overview-visited-v1', new Date().toISOString());
      }
    } catch { /* 无 localStorage 时不显示引导，不影响看图 */ }
  }, []);

  /* ============ 地图构建与交互（命令式 SVG 部分，只跑一次） ============ */
  React.useEffect(() => {
    const world = worldRef.current;
    const svg = svgRef.current;
    const miniSvg = miniSvgRef.current;
    const stage = stageRef.current;
    if (!world || !svg || !miniSvg || !stage) return;

    world.innerHTML = '';
    miniSvg.innerHTML = '';
    const built = buildWorld(world, miniSvg);
    miniRectRef.current = built.miniRect;

    const ac = new AbortController();
    const view = viewRef.current;

    const measure = () => {
      sizeRef.current = { vw: stage.clientWidth, vh: stage.clientHeight };
    };
    const panelReserve = () => {
      if (advCollapsedRef.current) return 0;
      const col = rightColRef.current;
      const w = col ? col.offsetWidth : 0;
      return w ? w + 24 : 0;
    };
    const apply = () => {
      world.setAttribute('transform', `translate(${view.tx.toFixed(2)} ${view.ty.toFixed(2)}) scale(${view.k.toFixed(4)})`);
      if (zoomReadoutRef.current) zoomReadoutRef.current.textContent = Math.round(view.k * 100) + '%';
      const rect = miniRectRef.current;
      if (rect) {
        const { vw, vh } = sizeRef.current;
        rect.setAttribute('x', String(-view.tx / view.k));
        rect.setAttribute('y', String(-view.ty / view.k));
        rect.setAttribute('width', String(vw / view.k));
        rect.setAttribute('height', String(vh / view.k));
      }
    };
    const fitAll = () => {
      measure();
      userMovedRef.current = false;
      const pad = 6;
      const { vw, vh } = sizeRef.current;
      const aw = Math.max(160, vw - panelReserve());
      const cw = CB.x2 - CB.x1, ch = CB.y2 - CB.y1;
      const k = Math.min((aw - pad * 2) / cw, (vh - pad * 2) / ch);
      view.k = k;
      view.tx = (aw - cw * k) / 2 - CB.x1 * k;
      view.ty = (vh - ch * k) / 2 - CB.y1 * k;
      apply();
    };
    const fitBox = (x1: number, y1: number, x2: number, y2: number, pad = 70, maxK = 1.25) => {
      measure();
      userMovedRef.current = true;
      const { vw, vh } = sizeRef.current;
      const aw = Math.max(160, vw - panelReserve());
      const bw = Math.max(120, x2 - x1), bh = Math.max(120, y2 - y1);
      const k = Math.min((aw - 80) / (bw + pad * 2), (vh - 60) / (bh + pad * 2), maxK);
      view.k = Math.max(0.26, k);
      view.tx = aw / 2 - ((x1 + x2) / 2) * view.k;
      view.ty = vh / 2 - ((y1 + y2) / 2) * view.k;
      apply();
    };
    const zoomAt = (factor: number, cx: number, cy: number) => {
      userMovedRef.current = true;
      const nk = Math.min(3.2, Math.max(0.26, view.k * factor));
      const f = nk / view.k;
      view.tx = cx - (cx - view.tx) * f;
      view.ty = cy - (cy - view.ty) * f;
      view.k = nk;
      apply();
    };

    const closeDrawer = () => {
      setSelectedId(null);
      setTip(null);
    };
    const openNode = (id: string, fly: boolean) => {
      const nd = NODE_BY_ID[id];
      if (!nd) return;
      setSelectedId(id);
      if (fly) {
        measure();
        const targetK = Math.max(view.k, 0.95);
        view.k = targetK;
        userMovedRef.current = true;
        const { vw, vh } = sizeRef.current;
        const cx = Math.max(120, (vw - 352 - panelReserve()) / 2);
        view.tx = cx - nd.x * view.k;
        view.ty = vh / 2 - nd.y * view.k;
        apply();
      }
    };
    const clearFocus = () => {
      focusIdRef.current = null;
      setActiveLine(null);
      world.classList.remove('focus');
      world.querySelectorAll('.line-group.on,.line-badge.on,.line-note.on,.station.on').forEach(e => e.classList.remove('on'));
    };
    const focusLine = (id: string) => {
      focusIdRef.current = id;
      setActiveLine(id);
      closeDrawer();
      world.classList.add('focus');
      world.querySelectorAll('.line-group,.line-badge,.line-note').forEach(e => {
        e.classList.toggle('on', (e as HTMLElement).dataset.line === id);
      });
      world.querySelectorAll('.station').forEach(e => {
        e.classList.toggle('on', (e as HTMLElement).dataset.line === id);
      });
      let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9;
      LINES.filter(l => l.id === id).forEach(l => {
        (l.waypoints || []).forEach(([px, py]: number[]) => {
          x1 = Math.min(x1, px); x2 = Math.max(x2, px); y1 = Math.min(y1, py); y2 = Math.max(y2, py);
        });
      });
      fitBox(x1, y1, x2, y2, 90, 1.02);
    };

    ctrlRef.current = { fitAll, fitBox, zoomAt, focusLine, clearFocus, openNode, closeDrawer, measure, apply };

    /* 拖拽平移 */
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      dragRef.current = { sx: e.clientX, sy: e.clientY, tx: view.tx, ty: view.ty, moved: false };
      svg.setPointerCapture(e.pointerId);
      svg.classList.add('dragging');
    };
    const onMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (Math.abs(dx) + Math.abs(dy) > 4) { drag.moved = true; userMovedRef.current = true; }
      view.tx = drag.tx + dx; view.ty = drag.ty + dy;
      apply();
    };
    const onUp = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const moved = drag.moved;
      dragRef.current = null;
      svg.classList.remove('dragging');
      if (!moved && (e.target === svg || (e.target as Element).id === 'bg')) closeDrawer();
      suppressClickRef.current = moved;
      window.setTimeout(() => { suppressClickRef.current = false; }, 30);
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = svg.getBoundingClientRect();
      const factor = Math.exp(-e.deltaY * 0.0016);
      zoomAt(factor, e.clientX - rect.left, e.clientY - rect.top);
    };
    svg.addEventListener('pointerdown', onDown, { signal: ac.signal });
    svg.addEventListener('pointermove', onMove, { signal: ac.signal });
    svg.addEventListener('pointerup', onUp, { signal: ac.signal });
    svg.addEventListener('pointercancel', onUp, { signal: ac.signal });
    svg.addEventListener('wheel', onWheel, { passive: false, signal: ac.signal });

    /* 站点 hover / 点击 */
    NODES.forEach(nd => {
      const g = world.querySelector(`.station[data-id="${nd.id}"]`);
      if (!g) return;
      g.addEventListener('pointerenter', (e: Event) => {
        const pe = e as PointerEvent;
        setTip({ id: nd.id, x: pe.clientX + 14, y: pe.clientY + 14 });
      }, { signal: ac.signal });
      g.addEventListener('pointermove', (e: Event) => {
        if (dragRef.current) { setTip(null); return; }
        const pe = e as PointerEvent;
        const tipEl = tooltipRef.current;
        const tw = tipEl ? tipEl.offsetWidth : 240;
        const th = tipEl ? tipEl.offsetHeight : 50;
        const pad = 14;
        let x = pe.clientX + pad, y = pe.clientY + pad;
        if (x + tw > window.innerWidth - 8) x = pe.clientX - tw - pad;
        if (y + th > window.innerHeight - 8) y = pe.clientY - th - pad;
        setTip(prev => (prev && prev.id === nd.id && prev.x === x && prev.y === y ? prev : { id: nd.id, x, y }));
      }, { signal: ac.signal });
      g.addEventListener('pointerleave', () => setTip(null), { signal: ac.signal });
      g.addEventListener('click', (e: Event) => {
        e.stopPropagation();
        if (suppressClickRef.current) return;
        setTip(null);
        openNode(nd.id, false);
      }, { signal: ac.signal });
    });

    /* 键盘：Esc 关闭抽屉与搜索建议 */
    window.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Escape') { closeDrawer(); setSuggestOpen(false); }
    }, { signal: ac.signal });
    /* 点空白处收起搜索建议 */
    document.addEventListener('pointerdown', (e: Event) => {
      const target = e.target as Element | null;
      if (!target || !target.closest || !target.closest('.smap-search')) setSuggestOpen(false);
    }, { signal: ac.signal });

    /* 小地图拖动定位 */
    const minimap = pageRef.current?.querySelector('#minimap') as HTMLElement | null;
    if (minimap) {
      minimap.addEventListener('pointerdown', (e: Event) => {
        e.stopPropagation();
        const r = minimap.getBoundingClientRect();
        const move = (ev: PointerEvent) => {
          const px = Math.min(1, Math.max(0, (ev.clientX - r.left - 5) / (r.width - 10)));
          const py = Math.min(1, Math.max(0, (ev.clientY - r.top - 5) / (r.height - 10)));
          const wx = px * 2680, wy = py * 1586;
          userMovedRef.current = true;
          view.tx = sizeRef.current.vw / 2 - wx * view.k;
          view.ty = sizeRef.current.vh / 2 - wy * view.k;
          apply();
        };
        move(e as PointerEvent);
        const up = () => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        ac.signal.addEventListener('abort', up);
      }, { signal: ac.signal });
    }

    /* 尺寸变化：没动过视图就重新全图适配，动过就只重算变换 */
    const ro = new ResizeObserver(() => {
      if (userMovedRef.current) { measure(); apply(); } else { fitAll(); }
    });
    ro.observe(stage);

    fitAll();

    return () => {
      ac.abort();
      ro.disconnect();
      world.innerHTML = '';
      miniSvg.innerHTML = '';
      miniRectRef.current = null;
      ctrlRef.current = null;
    };
  }, []);

  /* 选中态与 SVG 站点同步 */
  React.useEffect(() => {
    const world = worldRef.current;
    if (!world) return;
    world.querySelectorAll('.station.selected').forEach(e => e.classList.remove('selected'));
    if (selectedId) {
      const g = world.querySelector(`.station[data-id="${selectedId}"]`);
      if (g) g.classList.add('selected');
    }
  }, [selectedId]);

  /* ============ 派生数据 ============ */
  const sel = selectedId ? NODE_BY_ID[selectedId] : null;
  let prev: MapNode | null = null;
  let next: MapNode | null = null;
  let selAttach: string[] = [];
  if (sel) {
    const same = NODES.filter(x => x.line === sel.line);
    const idx = same.findIndex(x => x.id === sel.id);
    prev = idx > 0 ? same[idx - 1] : null;
    next = idx >= 0 && idx < same.length - 1 ? same[idx + 1] : null;
    selAttach = ATTACH[sel.id] || [];
  }
  const q = query.trim().toLowerCase();
  const hits = q
    ? NODES.filter(nd => nd.title.toLowerCase().includes(q) || nd.route.toLowerCase().includes(q) || nd.line.toLowerCase() === q || LINE_BY_ID[nd.line].name.toLowerCase().includes(q)).slice(0, 10)
    : [];

  /* ============ UI 事件 ============ */
  const viewCenter = () => {
    const { vw, vh } = sizeRef.current;
    return { cx: vw / 2, cy: vh / 2 };
  };
  const zoomIn = () => { const { cx, cy } = viewCenter(); ctrlRef.current?.zoomAt(1.22, cx, cy); };
  const zoomOut = () => { const { cx, cy } = viewCenter(); ctrlRef.current?.zoomAt(1 / 1.22, cx, cy); };
  const showAll = () => { ctrlRef.current?.clearFocus(); ctrlRef.current?.closeDrawer(); ctrlRef.current?.fitAll(); };
  const pickLine = (id: string) => { ctrlRef.current?.focusLine(id); };
  const pickNode = (nd: MapNode) => {
    ctrlRef.current?.openNode(nd.id, true);
    setQuery(nd.title);
    setSuggestOpen(false);
  };
  const toggleAdv = (collapsed: boolean) => {
    setAdvCollapsed(collapsed);
    advCollapsedRef.current = collapsed;
    if (!focusIdRef.current) ctrlRef.current?.fitAll();
  };

  const tipNode = tip ? NODE_BY_ID[tip.id] : null;
  const tipLine = tipNode ? LINE_BY_ID[tipNode.line] : null;

  return (
    <div className={`sitemap-page${advCollapsed ? ' adv-collapsed' : ''}`} ref={pageRef}>
      <div className="sitemap-toolbar">
        <div className="sitemap-bar">
          <div className="sitemap-head">
            <h1>新 MES 全站业务链路图</h1>
            <span className="sitemap-sub">全站总览 · {NODES.length} 页 · {lineOrder.length} 条线 · 主干 订单兑现｜分支 / 回路｜支撑带 · 粒度：页面</span>
          </div>
          <div className="sitemap-tools">
            <div className="smap-search search">
              <span className="ico">⌕</span>
              <input
                id="siteMapSearch"
                type="text"
                placeholder="搜索页面 / 路由…"
                autoComplete="off"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setSuggestOpen(Boolean(e.target.value.trim())); }}
                onFocus={() => { if (query.trim()) setSuggestOpen(true); }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (hits[0]) pickNode(hits[0]);
                  }
                }}
              />
              {suggestOpen && q ? (
                <div className="smap-suggest on">
                  {hits.length ? hits.map(nd => {
                    const ln = LINE_BY_ID[nd.line];
                    return (
                      <div key={nd.id} className="s-item" onMouseDown={(e) => { e.preventDefault(); pickNode(nd); }}>
                        <span className="dot-mini" style={{ background: ln.color }} />
                        <span>{nd.title}</span>
                        <small>{nd.line} · /page/{nd.route}</small>
                      </div>
                    );
                  }) : <div className="s-empty">没有匹配的页面</div>}
                </div>
              ) : null}
            </div>
            <button type="button" className="smap-btn icon" onClick={zoomOut} title="缩小">－</button>
            <span className="zoom-readout" ref={zoomReadoutRef}>100%</span>
            <button type="button" className="smap-btn icon" onClick={zoomIn} title="放大">＋</button>
            <button type="button" className="smap-btn" onClick={showAll} title="显示全图">全图</button>
            <a className="smap-cta" href="#/workbench" title="返回我的工作（岗位待办）">进入我的工作 →</a>
          </div>
        </div>
        {onboard ? (
          <div className="sm-onboard" role="status">
            <b>首次引导</b>
            <span>这张图是全站 {NODES.length} 个页面、{lineOrder.length} 条业务链路的总览：滚轮缩放看全貌，点站点看「办理要点 / 页面路由」，右上「产品优势」可展开看 8 条优势；点抽屉里的「打开此页面」即可进入任一业务页。</span>
            <a href="#/workbench" onClick={() => setOnboard(false)}>进入我的工作 →</a>
            <button type="button" onClick={() => setOnboard(false)}>收起引导</button>
          </div>
        ) : null}
      </div>

      <div className="sitemap-body">
        <aside className="sm-rail" aria-label="线路导航">
          <div className="sm-chips">
            <button type="button" className={`sm-chip all${activeLine === null ? ' on' : ''}`} onClick={showAll}>
              <span className="sw" /><span>全部线路</span><span className="cnt">{NODES.length} 页</span>
            </button>
            {lineOrder.map(id => {
              const ln = LINE_BY_ID[id];
              const count = NODES.filter(x => x.line === id).length;
              return (
                <button
                  key={id}
                  type="button"
                  className={`sm-chip${activeLine === id ? ' on' : ''}`}
                  title={`${id} ${ln.name} · ${count} 个页面站点`}
                  onClick={() => pickLine(id)}
                >
                  <span className="sw" style={{ background: ln.color }} />
                  <span>{id} {CHIP_NAME[id]}</span>
                  <span className="cnt">{count}</span>
                </button>
              );
            })}
          </div>
          <div className="sm-rail-foot">粗线 = 主干<br />细线 = 支线<br />虚线 = 分支/回路/支撑</div>
        </aside>

      <div className="sitemap-stage" ref={stageRef}>
        <svg id="map" ref={svgRef} xmlns="http://www.w3.org/2000/svg">
          <g id="world" ref={worldRef} />
        </svg>

        <div className="hintbar">
          <span className="pill">滚轮缩放 · 拖动平移 · 点击站点查看页面</span>
          <span className="pill">粗线 = 主干　细线 = 支线　虚线 = 条件分支/回路与支撑</span>
        </div>

        <button type="button" id="advTab" title="展开产品优势" onClick={() => toggleAdv(false)}>产品优势 ◂</button>
        <div id="rightcol" ref={rightColRef}>
          <aside id="advantages" aria-label="产品优势">
            <div className="adv-head">
              <div>
                <h2>产品优势</h2>
              </div>
              <button type="button" className="adv-toggle" onClick={() => toggleAdv(true)} title="收起优势列">收起 ▸</button>
            </div>
            <ol className="adv-list">
              {ADVANTAGES.map((it, i) => (
                <li key={it.t}><span className="adv-no">{i + 1}</span><div className="adv-txt"><div className="adv-t">{it.t}</div><div className="adv-d">{it.d}</div></div></li>
              ))}
            </ol>
            <div className="adv-foot"><b>四档递进</b>：看得见 → 算得准 → 传得顺 → 想得清</div>
          </aside>
          <div id="minimap" title="点击小地图快速定位">
            <svg ref={miniSvgRef} viewBox="0 0 2680 1586" preserveAspectRatio="none" />
          </div>
        </div>

        {tipNode && tipLine && tip ? (
          <div id="tooltip" ref={tooltipRef} className="on" style={{ left: tip.x, top: tip.y }}>
            <div className="tt-title"><span className="dot-mini" style={{ background: tipLine.color }} />{tipNode.title}</div>
            <div className="tt-sub">{tipNode.line} {tipLine.name} · /page/{tipNode.route}</div>
          </div>
        ) : null}

        <aside id="drawer" className={selectedId ? 'open' : ''} aria-hidden={selectedId ? undefined : true}>
          <div className="dr-head">
            <span>页面站点</span>
            <button type="button" className="dr-close" onClick={() => ctrlRef.current?.closeDrawer()} title="关闭">✕</button>
          </div>
          <div className="dr-body">
            {sel ? (
              <>
                <span className="dr-linechip"><span className="sw" style={{ background: LINE_BY_ID[sel.line].color }} />{sel.line} {LINE_BY_ID[sel.line].name}</span>
                {selAttach.map(a => {
                  const al = LINE_BY_ID[a];
                  return (
                    <span key={a} className="dr-linechip"><span className="sw" style={{ background: al.color }} />换乘 {a} {al.name}</span>
                  );
                })}
                <h2 className="dr-title">{sel.title}</h2>
                <div className="dr-ws">{sel.ws}</div>
                <div className="dr-section" style={{ borderTop: 'none', marginTop: 2, paddingTop: 0 }}>
                  <div className="dr-label">办理要点</div>
                  <div className="dr-hint">{sel.hint}</div>
                </div>
                <div className="dr-section">
                  <div className="dr-label">页面路由</div>
                  <div className="dr-route">/#/page/{sel.route}</div>
                  <a className="dr-open" href={`#/page/${sel.route}`} onClick={() => ctrlRef.current?.closeDrawer()}>打开此页面 →</a>
                </div>
                <div className="dr-section">
                  <div className="dr-label">同线相邻站点</div>
                  <div className="dr-nav">
                    <button type="button" disabled={!prev} title={prev ? prev.title : ''} onClick={() => { if (prev) ctrlRef.current?.openNode(prev.id, true); }}>← {prev ? prev.title : '起点'}</button>
                    <button type="button" disabled={!next} title={next ? next.title : ''} onClick={() => { if (next) ctrlRef.current?.openNode(next.id, true); }}>{next ? next.title : '终点'} →</button>
                  </div>
                </div>
                <div className="dr-legend-note">主干线（M1）是订单兑现主路径；主干上的虚线是条件分支与回路（质量返工另经放行、退回分支、期间结账有限重开），实线支线是各工作区配套协同链路，虚线细线为全程支撑带。站点“工作区”按原工作区页签标注；辅助/共用站有单独标签。</div>
              </>
            ) : null}
          </div>
        </aside>
      </div>
      </div>
    </div>
  );
}

export default SiteMapPage;
