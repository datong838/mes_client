// @ts-nocheck — 视觉稿移植（九十四节）
// 订单 / 产量 / 材质 / 色质四个日历：同一份排程数据的四个投影。
// 读取族统一 planning.calendar.read(axis=...)，不建四张表（526 §4.10/4.22/4.23/4.24、决策 A）。

const MATS = ['6063', '6061', '6005'];
const COLORS = ['银白', '砂白', '香槟', '古铜', '深灰'];
const CUSTOMERS = ['华辰建材', '金鹏门窗', '明远幕墙', '恒达铝业'];

const seed = (n) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };

// 三个日历的月合计不是随便生成的：到期 = 未交订单（≈18 吨）、完工 = 报工产出（39.5 吨）、
// 排产 = 本期投入（46.2 吨）。这三个数分别来自订单页、流转平衡表、消耗页，
// 日历只做"按日摊开"，不能自己造一个 900 吨的月份——那是另一家厂的数。
const TARGET = {order: 18.2, output: 39.5, material: 46.2};

export const AXES = {
  order: {
    key: 'order', route: 'order-calendar', title: '订单日历', eyebrow: 'SL-01 · 交期与排产',
    sub: '接单先看哪天已排满：格子是当日到期订单与已排吨位，超日产能标红。只读视图，改交期走变更草稿、排产走排程台。',
    unit: '到期', cap: 0.7, capUnit: '吨',
    label: d => `${d} 日到期`,
    tone: 'load',
  },
  output: {
    key: 'output', route: 'production-calendar', title: '生产产量日历', eyebrow: 'PR-03 · 产量与达成',
    sub: '按日看各线实际产量与达成率：格子是当日完工吨位，点开看班组与达成。数据来自报工，不在这里改数。',
    unit: '完工', cap: 1.6, capUnit: '吨',
    label: d => `${d} 日完工`,
    tone: 'load',
  },
  material: {
    key: 'material', route: 'material-calendar', title: '材质与色质日历', eyebrow: 'PL-05 · 材质 / 色质',
    sub: '按材质、按表面色质看占用与切换次数：换材质要换棒清洗、换色要洗槽，切换越少成本越低。同页可切材质/色质两个维度。',
    unit: '排产', cap: 1.9, capUnit: '吨',
    label: d => `${d} 日排产`,
    tone: 'switch',
  },
};

// 生成一个月（2026-11，30 天）的格子：负荷、切换次数、当日明细
export function monthOf(axisKey, subAxis) {
  const days = 30;
  const out = [];
  const weights = [];
  for (let d = 1; d <= days; d += 1) {
    const r = seed(d * (axisKey === 'order' ? 3 : axisKey === 'output' ? 7 : 11) + (subAxis === 'color' ? 19 : 0));
    weights.push(0.45 + r * 0.75);
  }
  const wSum = weights.reduce((a, b) => a + b, 0);
  const target = TARGET[axisKey] || 40;
  for (let d = 1; d <= days; d += 1) {
    const r = seed(d * (axisKey === 'order' ? 3 : axisKey === 'output' ? 7 : 11) + (subAxis === 'color' ? 19 : 0));
    const load = Math.round((target * weights[d - 1] / wSum) * 10) / 10;
    const switches = axisKey === 'material' ? Math.max(0, Math.round(r * 4 - 0.6)) : 0;
    const items = [];
    const n = 1 + Math.round(r * 2);
    for (let i = 0; i < n; i += 1) {
      const rr = seed(d * 31 + i * 7);
      const qty = Math.round((load / n) * (0.8 + rr * 0.4) * 10) / 10;
      items.push({
        no: axisKey === 'order' ? `XS-2026-${String(40 + ((d + i) % 30)).padStart(3, '0')}` : `MO-2026-${String(40 + ((d + i) % 30)).padStart(3, '0')}`,
        customer: CUSTOMERS[(d + i) % CUSTOMERS.length],
        mat: MATS[(d + i) % MATS.length],
        color: COLORS[(d + i) % COLORS.length],
        qty,
        state: axisKey === 'output' ? (rr > 0.75 ? '已完工' : '在制') : (rr > 0.8 ? '逾期风险' : '已排产'),
      });
    }
    out.push({d, load, switches, items});
  }
  const sum = out.reduce((a, c) => a + c.load, 0);
  const residual = Math.round((target - sum) * 10) / 10;
  if (residual) {
    const last = out[out.length - 1];
    last.load = Math.round((last.load + residual) * 10) / 10;
  }
  return out;
}

export const MAT_LIST = MATS;
export const COLOR_LIST = COLORS;
