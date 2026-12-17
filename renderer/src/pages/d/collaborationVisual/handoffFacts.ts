// handoffFacts.ts —— 跨岗协同五条交接的真单底（2026-12-11 Q73）
//
// 原来 5 条交接写死在 CollaborationWorkspace.tsx：生产单 SC-2026-101 / 客户需求 XQ-2026-028 /
// 收货批次 SH-2026-036 / 报价单 BJ-2026-052 / 销售订单 XS-2026-018（共 20 吨、已发 12 吨），
// TaskSearch 还按这 5 个假单号配了假交期。
// 真库没有交接事项表（0 行），所以这里按五类业务场景各取最近一张真单：
//   生产单 production_order 39,035（全 draft）、规格 product_spec 10,473、
//   收货单 goods_receipt 4,610、报价单 customer_quote 0、未交订单 orderSecondDelivery 5,369。
// 状态只写单据字段原值，不编「处理中／待核对」这类进度。
import { useEffect, useState } from 'react';

export interface HandoffDoc {
  id: string;
  title: string;
  from: string;
  to: string;
  category: string;
  document: string;
  content: string;
  next: string;
  href: string;
  action: string;
  due: string;
}

export interface HandoffFacts {
  loading: boolean;
  error: string;
  summary: Record<string, number>;
  production: any;
  spec: any;
  receipt: any;
  order: any;
}

const EMPTY: HandoffFacts = {
  loading: true, error: '', summary: {}, production: null, spec: null, receipt: null, order: null,
};

const fmtN = (v: unknown): string => {
  const x = Number(v);
  return Number.isFinite(x) ? x.toLocaleString('zh-CN', { maximumFractionDigits: 3 }) : '—';
};

/** 交期分档：只按真实 due_at 与当前时间算，未登记就写未登记。 */
export function dueBucket(iso: string): string {
  if (!iso) return '未登记交期';
  const d = new Date(iso);
  if (Number.isNaN(+d)) return '未登记交期';
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const t = d.getTime();
  if (t < startOfToday) return '已逾期';
  if (t < startOfToday + 86400000) return '今日到期';
  if (t < startOfToday + 3 * 86400000) return '3 天内';
  if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()) return '本月内';
  return '本月之后';
}

export function buildHandoffs(f: HandoffFacts): HandoffDoc[] {
  const p = f.production;
  const s = f.spec;
  const r = f.receipt;
  const o = f.order;
  return [
    {
      id: 'CO-101', title: '核对生产单的现场开工条件', from: '生产计划', to: '现场班组长',
      category: '待核对',
      document: p ? `生产单 ${p.orderNo}` : '生产单无记录（production_order 0 张）',
      content: p
        ? `该单在库里是「${p.status}」状态、计划 ${fmtN(p.plannedQty)}、产品 ${p.itemName}（${p.itemCode}）；现场开工条件要按实际设备、人员与物料核对，本页不预填「已具备」。`
        : '库里没有生产单可核对。',
      next: '核对现场条件后，在生产工作区继续办理。', href: '#production', action: '查看生产任务',
      due: p ? dueBucket(p.dueAt) : '未登记交期',
    },
    {
      id: 'CO-102', title: '确认产品规格与工艺资料', from: '客户需求', to: '工程技术',
      category: '待核对',
      document: s ? `产品规格 ${s.code}` : '产品规格无记录（product_spec 0 条）',
      content: s
        ? `规格 ${s.code} · ${s.itemName}（${s.itemCode}），状态「${s.status}」；工艺资料与适用性须工程岗按实际版本核对。`
        : '库里没有产品规格可核对。',
      next: '查看规格资料，确认后交计划岗使用。', href: '#product-specification', action: '查看产品规格',
      due: '未登记交期',
    },
    {
      id: 'CO-103', title: '查看来料检验结果', from: '仓储收货', to: '质量检验',
      category: '待核对',
      document: r ? `收货单 ${r.receiptNo}` : '收货单无记录（goods_receipt 0 张）',
      content: r
        ? `收货单 ${r.receiptNo}：收货日期 ${r.receivedAt}、单据状态「${r.status}」、${fmtN(r.lines)} 行明细；来料检验记录仍 0 条，质量岗目前没有检验结果可看。`
        : '库里没有收货单可核对。',
      next: '在质量工作区查看检验记录及后续处理。', href: '#quality-journey', action: '查看来料质量跟进',
      due: '未登记交期',
    },
    {
      id: 'CO-104', title: '核对客户报价', from: '销售需求', to: '报价负责人',
      category: '待核对',
      document: '无报价单（customer_quote 0 张）',
      content: '客户报价单现有数据为 0 张：价格表不是客户报价，不能替代；本项没有可核对的报价内容。',
      next: '由销售建立报价单后再核对产品、数量与价格。', href: '#quotation', action: '进入报价工作区',
      due: '未登记交期',
    },
    {
      id: 'CO-105', title: '安排订单下一批发货', from: '销售跟单', to: '仓储发货',
      category: '待核对',
      document: o ? `销售订单 ${o.orderNo}` : '销售订单无记录（未交订单 0 单）',
      content: o
        ? `${o.customerName || '客户未标'}：首批已发 ${fmtN(o.firstDeliveredQty)}、未交 ${fmtN(o.pendingQty)}（按订单明细合计口径）；分批数量与改期须按实际发货单核对。`
        : '没有未交订单可安排发货。',
      next: '核对未交数量、交期及由谁确认改期。', href: '#order-journey', action: '查看下一批交付',
      due: '未登记交期',
    },
  ];
}

export function useHandoffFacts(): HandoffFacts {
  const [f, setF] = useState<HandoffFacts>(EMPTY);
  useEffect(() => {
    let alive = true;
    Promise.all([
      fetch('/api/tnet/page/collaboration-handoff-reality', { headers: { Accept: 'application/json' } })
        .then((x) => (x.ok ? x.json() : Promise.reject(new Error('HTTP ' + x.status)))),
      fetch('/api/tnet/page/orderSecondDelivery/list?pageSize=1', { headers: { Accept: 'application/json' } })
        .then((x) => (x.ok ? x.json() : { rows: [] })).catch(() => ({ rows: [] })),
    ])
      .then(([d, o]: any[]) => {
        if (!alive) return;
        setF({
          loading: false, error: '',
          summary: d?.summary ?? {},
          production: d?.production ?? null,
          spec: d?.spec ?? null,
          receipt: d?.receipt ?? null,
          order: (o?.rows && o.rows[0]) || null,
        });
      })
      .catch((e: any) => { if (alive) setF({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return f;
}
