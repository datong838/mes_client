// 全站业务链路地图 · SVG 构建（纯 DOM 构建，不依赖 React）
// 逐行对应独立大图中的 SVG 构建段：分区带 → 线路/箭头/徽章 → 站点 → 分支与回路注记。
// @ts-nocheck —— 照原型保留 SVG 属性拼装写法
import {
  NODES, LINES, ATTACH, LINE_BY_ID, EXTRA, NODE_TAGS, W_WORLD, H_WORLD,
} from './siteMapData.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

export function el(tag, attrs, parent) {
  const e = document.createElementNS(SVG_NS, tag);
  if (attrs) for (const k in attrs) { e.setAttribute(k, attrs[k]); }
  if (parent) parent.appendChild(e);
  return e;
}

export function roundedPath(pts, r) {
  if (!r || pts.length < 3) {
    return 'M ' + pts.map(p => p[0] + ' ' + p[1]).join(' L ');
  }
  let d = 'M ' + pts[0][0] + ' ' + pts[0][1];
  for (let i = 1; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i - 1], [x, y] = pts[i], [x2, y2] = pts[i + 1];
    const v1x = x1 - x, v1y = y1 - y, v2x = x2 - x, v2y = y2 - y;
    const l1 = Math.hypot(v1x, v1y), l2 = Math.hypot(v2x, v2y);
    const rr = Math.min(r, l1 / 2, l2 / 2);
    const p1x = x + v1x / l1 * rr, p1y = y + v1y / l1 * rr;
    const p2x = x + v2x / l2 * rr, p2y = y + v2y / l2 * rr;
    d += ` L ${p1x.toFixed(1)} ${p1y.toFixed(1)} Q ${x} ${y} ${p2x.toFixed(1)} ${p2y.toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last[0]} ${last[1]}`;
  return d;
}

function arrowPath(cx, cy, ang, L, W) {
  const pts = [[L / 2, 0], [-L / 2, W / 2], [-L / 2, -W / 2]];
  const c = Math.cos(ang), s = Math.sin(ang);
  return 'M ' + pts.map(p => (cx + p[0] * c - p[1] * s).toFixed(1) + ' ' + (cy + p[0] * s + p[1] * c).toFixed(1)).join(' L ') + ' Z';
}

/** 把整张链路图构建进给定 <g id="world">；返回小地图视口框元素。 */
export function buildWorld(world, miniSvg) {
  /* 背景格线 */
  const defs = el('defs', null, world);
  const pat = el('pattern', { id: 'gridpat', width: '60', height: '60', patternUnits: 'userSpaceOnUse' }, defs);
  el('path', { d: 'M 60 0 L 0 0 0 60', fill: 'none', stroke: '#27489c', 'stroke-opacity': '.075', 'stroke-width': '1' }, pat);
  const gBg = el('g', { id: 'bg' }, world);
  /* 分带背景（自上而下：执行与供给带 → 主干带 → 输入与编制带 → 底层支撑带） */
  [
    { x: 46, y: 40, w: 2588, h: 616, stroke: '#e8a367', lc: '#1d3f86', label: '执行与供给带 · 设备/物料采购/成本费用/余量现场', ly: 74 },
    { x: 46, y: 670, w: 2588, h: 216, stroke: '#7f9ede', lc: '#1d3f86', label: '主干带 · 订单兑现', ly: 704 },
    { x: 46, y: 910, w: 2588, h: 445, stroke: '#9b8ae0', lc: '#1d3f86', label: '输入与编制带 · 工程/质量/工装/人事', ly: 944 },
    { x: 46, y: 1371, w: 2588, h: 176, stroke: '#9aa8bd', lc: '#1d3f86', label: '底层支撑带 · 协同/受控配置/文件与经营', ly: 1401 },
  ].forEach(z => {
    el('rect', { x: z.x, y: z.y, width: z.w, height: z.h, rx: 26, fill: 'none', stroke: z.stroke, 'stroke-width': 1.6, 'stroke-dasharray': '2 8' }, gBg);
    el('text', { x: z.x + 26, y: z.ly, class: 'zone-label', fill: z.lc }, gBg).textContent = z.label;
  });
  /* 底层支撑带基座：底部一排细斜线，表达“托住全站”的支承感（纯线条，无底色） */
  for (let hx = 46; hx <= 2634; hx += 28) {
    el('line', { x1: hx, y1: 1552, x2: hx - 12, y2: 1568, stroke: '#9aa8bd', 'stroke-width': 1.5, opacity: '.55' }, gBg);
  }
  el('line', { x1: 46, y1: 1550, x2: 2634, y2: 1550, stroke: '#9aa8bd', 'stroke-width': 2, opacity: '.55' }, gBg);
  /* 淡网格覆盖在分带上但低于线路 */
  el('rect', { x: 0, y: 0, width: W_WORLD, height: H_WORLD, fill: 'url(#gridpat)', opacity: '.55' }, gBg);

  /* 线路绘制 */
  const gLines = el('g', { id: 'layers' }, world);
  const gArrows = el('g', { id: 'arrows' }, world);
  const gBadges = el('g', { id: 'badges' }, world);
  const gStations = el('g', { id: 'stations' }, world);

  LINES.forEach(ln => {
    const g = el('g', { class: 'line-group', 'data-line': ln.id }, gLines);
    ln.paths.forEach(pts => {
      const d = roundedPath(pts, ln.r);
      el('path', { d, class: 'line-casing', 'stroke-width': ln.casing }, g);
      const strokeAttrs = { d, class: 'line-stroke', 'stroke-width': ln.width, stroke: ln.color };
      if (ln.dashed) strokeAttrs['stroke-dasharray'] = '15 11';
      el('path', strokeAttrs, g);
    });
    /* 箭头 */
    const ag = el('g', { 'data-line': ln.id }, gArrows);
    const trunk = !!ln.trunk;
    const AL = trunk ? 34 : (ln.width >= 7 ? 20 : 15);
    const AW = trunk ? 28 : (ln.width >= 7 ? 17 : 13);
    const minSeg = trunk ? 80 : 90;
    for (let i = 0; i < ln.waypoints.length - 1; i++) {
      const [x1, y1] = ln.waypoints[i], [x2, y2] = ln.waypoints[i + 1];
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
      if (len < minSeg) continue;
      const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2, ang = Math.atan2(dy, dx);
      el('path', {
        d: arrowPath(cx, cy, ang, AL, AW),
        fill: ln.color, stroke: '#ffffff', 'stroke-width': trunk ? 3.5 : 2.5, 'stroke-linejoin': 'round',
      }, ag);
    }
    /* 线路徽章 */
    if (ln.badge) {
      const b = ln.badge;
      const textW = [...b.text].reduce((s, ch) => s + (/[\u4e00-\u9fa5]/.test(ch) ? 16 : 9.6), 0);
      const w = Math.ceil(textW + 22), h = 27;
      const bg = el('g', { class: 'line-badge', 'data-line': ln.id }, gBadges);
      el('rect', { x: b.x, y: b.y, width: w, height: h, rx: 13.5, fill: '#ffffff', stroke: ln.color, 'stroke-width': '2.2' }, bg);
      const tx = el('text', { x: b.x + 11, y: b.y + 19, fill: '#1d3f86', 'font-size': '15', 'font-weight': '700', 'letter-spacing': '0.4' }, bg);
      tx.textContent = b.text;
    }
  });

  /* 站点 */
  NODES.forEach(nd => {
    const color = LINE_BY_ID[nd.line].color;
    const isTrunk = nd.kind === 'trunk';
    const isSupport = nd.kind === 'support';
    const attached = ATTACH[nd.id] || [];
    const transfer = isTrunk && attached.length > 0;
    const r = isTrunk ? (transfer ? 15.5 : 11) : (isSupport ? 8 : 9);
    const g = el('g', { class: 'station ' + (isTrunk ? 'trunk ' : '') + nd.kind, 'data-id': nd.id, 'data-line': nd.line }, gStations);
    /* 标签尺寸与基线 */
    const fs = isTrunk ? 24 : (isSupport ? 19 : 20);
    const lh = fs * 1.04;
    const lines = nd.label;
    let baseY;
    if (nd.dir === 'above') {
      baseY = lines.length === 2 ? nd.y - 20 - lh : nd.y - 18;
    } else {
      baseY = nd.y + 30;
    }
    /* 主干标签白底衬板：竖向支线经过文字时在此断开，保证文字不被压住 */
    if (isTrunk) {
      const labelW = Math.max(...lines.map(s => [...s].reduce((w, ch) => w + (/[\u4e00-\u9fa5]/.test(ch) ? fs : fs * 0.62), 0)));
      const topY = nd.y + 12;
      const bottomY = baseY + (lines.length - 1) * lh + fs * 0.34;
      el('rect', { x: nd.x - labelW / 2 - 7, y: topY, width: labelW + 14, height: bottomY - topY, rx: 5, fill: '#ffffff' }, g);
    }
    /* 选中环 */
    el('circle', { class: 'sel-ring', cx: nd.x, cy: nd.y, r: r + 8 }, g);
    /* 光晕点击热区 */
    el('circle', { cx: nd.x, cy: nd.y, r: r + 8, fill: 'transparent' }, g);
    /* 圆点 */
    const dotAttrs = { class: 'dot', cx: nd.x, cy: nd.y, r, fill: '#ffffff', stroke: isTrunk ? '#27489c' : color, 'stroke-width': isTrunk ? 5 : (isSupport ? 3.6 : 4.2) };
    if (EXTRA[nd.route] && EXTRA[nd.route].aux) dotAttrs['stroke-dasharray'] = '3.5 3';
    el('circle', dotAttrs, g);
    if (transfer) {
      el('circle', { cx: nd.x, cy: nd.y, r: 5.6, fill: '#27489c' }, g);
    } else if (isTrunk) {
      el('circle', { cx: nd.x, cy: nd.y, r: 4.2, fill: '#27489c' }, g);
    } else {
      el('circle', { cx: nd.x, cy: nd.y, r: isSupport ? 3 : 3.8, fill: color }, g);
    }
    /* 站上标签（条件 / 辅助 / 共用） */
    const tag = NODE_TAGS[nd.id];
    if (tag) {
      const tw = [...tag].reduce((w, ch) => w + (/[\u4e00-\u9fa5]/.test(ch) ? 13 : 7.8), 0);
      const tw2 = Math.ceil(tw + 16), th2 = 22, ty2 = nd.y - 48;
      el('rect', { x: nd.x - tw2 / 2, y: ty2, width: tw2, height: th2, rx: 11, fill: '#ffffff', stroke: '#8fa9e2', 'stroke-width': '1.4' }, g);
      const tagTx = el('text', { x: nd.x, y: ty2 + 15.5, 'text-anchor': 'middle', 'font-size': '12.5', 'font-weight': '600', fill: '#1d3f86' }, g);
      tagTx.textContent = tag;
    }
    /* 标签 */
    const tx = el('text', {
      class: 'halo', x: nd.x, 'text-anchor': 'middle', 'font-size': fs,
      fill: isTrunk ? '#0b1a3a' : (isSupport ? '#14213d' : '#0b1a3a'),
    }, g);
    lines.forEach((line, i) => {
      const t = el('tspan', { x: nd.x, y: baseY + i * lh }, tx);
      t.textContent = line;
    });
  });

  /* 条件分支与回路注记 */
  const gNotes = el('g', { id: 'notes' }, world);
  const forkM4 = el('text', { x: 1605, y: 945, class: 'halo line-note', 'data-line': 'M4', 'text-anchor': 'middle', 'font-size': '13.5', 'font-weight': '700', fill: '#b91c1c' }, gNotes);
  forkM4.textContent = '返工 → 另经放行（可再发运）';
  const forkClose = el('text', { x: 2415, y: 707, class: 'halo line-note', 'data-line': 'M1', 'text-anchor': 'middle', 'font-size': '13.5', 'font-weight': '700', fill: '#1d3f86' }, gNotes);
  forkClose.textContent = '收口门 · 有限重开→再核对';
  /* 退回分支说明牌（自 运输、签收、退回与费用 分出） */
  const card = el('g', { class: 'fork-note line-note', 'data-line': 'M1' }, gNotes);
  el('rect', { x: 1672, y: 520, width: 322, height: 130, rx: 10, fill: '#ffffff', stroke: '#1d3f86', 'stroke-width': '1.6', 'stroke-dasharray': '6 5' }, card);
  const items = [
    ['退回分支（条件路径）', 14.5, '700', '#1d3f86'],
    ['① 退回许可（不等实际返仓）', 13.5, '500', '#0b1a3a'],
    ['② 实退 / 拒收（数量与质量两轴）', 13.5, '500', '#0b1a3a'],
    ['③ 处置：返工 / 受限使用 / 报废', 13.5, '500', '#0b1a3a'],
    ['④ 合同重开 · 贷项 · 税票作废 · 反核销', 13.5, '500', '#0b1a3a'],
  ];
  items.forEach((it, i) => {
    const t = el('text', { x: 1688, y: 543 + i * 22, 'font-size': it[1], 'font-weight': it[2], fill: it[3] }, card);
    t.textContent = it[0];
  });

  /* 小地图 */
  const gMiniLines = el('g', null, miniSvg);
  LINES.forEach(ln => {
    if (ln.spurs) return; // 小地图只画主环线
    ln.paths.forEach(pts => {
      el('path', { d: roundedPath(pts, ln.r), fill: 'none', stroke: ln.color, 'stroke-width': ln.trunk ? 16 : (ln.dashed ? 8 : 11), 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: ln.dashed ? '.72' : '1' }, gMiniLines);
    });
  });
  const miniRect = el('rect', { x: 0, y: 0, width: 400, height: 300, fill: 'rgba(39,72,156,.10)', stroke: '#27489c', 'stroke-width': 20, rx: 12 }, miniSvg);
  return { miniRect };
}
