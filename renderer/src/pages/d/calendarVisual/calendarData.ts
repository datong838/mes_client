// @ts-nocheck — 视觉稿移植（九十四节）
//
// 2026-12-11 Q82：原来这里用正弦伪随机函数生成 30 天权重，再按三个写死的月合计量摊开负荷，
// 单号按日公式拼出、客户写死两个厂名、材质与色质都是常量数组 —— 整页不是真数。
// 真库能按日聚合：订单看 sales_order.due_on（2026-11 到期 308 单）、产出看
// production_report.business_date + production_report_line_data.weight_kg（2026-11 共 2,058.7 吨）、
// 材质看 production_order.due_at + product_spec_revision.alloy_grade（只有 planned_weight_kg 有值的工单）。
// 真库没有日产能标准（capacity_revision / resource_calendar_* / shift_calendar 全 0），因此不判定超产能。
//
// 三个日历仍是同一份真数的三种投影，不各存一份。

export const MONTH = '2026-11';

export const AXES = {
  order: {
    key: 'order', route: 'order-calendar', title: '订单日历', eyebrow: 'SL-01 · 交期与排产',
    sub: '接单先看哪天已排满：格子是当日到期订单张数。只读视图，改交期走变更草稿、排产走排程台。',
    unit: '到期',
  },
  output: {
    key: 'output', route: 'production-calendar', title: '生产产量日历', eyebrow: 'PR-03 · 产量与达成',
    sub: '按日看各线实际产量：格子是当日报工完工吨位，来自 production_report 与报工行重量，不在这里改数。',
    unit: '完工',
  },
  material: {
    key: 'material', route: 'material-calendar', title: '材质与色质日历', eyebrow: 'PL-05 · 材质 / 色质',
    sub: '按材质、按表面色质看当日排产吨位：真库只有部分工单有计划重量与材质牌号，色质字段全空。',
    unit: '排产',
  },
};

const EMPTY_CELLS = () => Array.from({ length: 30 }, (_, i) => ({ d: i + 1, load: 0, switches: 0, items: [] }));

export async function fetchCalendar(axis, month = MONTH) {
  const res = await fetch(`/api/tnet/page/calendar-reality?axis=${encodeURIComponent(axis)}&month=${encodeURIComponent(month)}`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const d = await res.json();
  return { ...d, cells: Array.isArray(d?.cells) && d.cells.length === 30 ? d.cells : EMPTY_CELLS() };
}

export const EMPTY_CALENDAR = {
  axis: 'order', month: MONTH, unit: '', cap: null, capKnown: false,
  cells: EMPTY_CELLS(), summary: { total: 0, itemCount: 0, peak: 0 }, note: '',
};
