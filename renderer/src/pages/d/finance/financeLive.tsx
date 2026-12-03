/**
 * 财务域真数据页面（Live）
 *
 * 与库存域同因：页面按视觉原型的假设写，字段/信封与服务端不一致。
 * 这里按服务端真实返回出列，不猜测、不补造。
 */
import React from 'react';
import { LiveList } from '../../../components/LiveList.js';

const num = (v: unknown, digits = 2): string => {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString('zh-CN', { maximumFractionDigits: digits });
};

const dash = (v: unknown): string => (v === null || v === undefined || v === '' ? '—' : String(v));

/* ------------------------------------------------------------------ */
/* 1. 客户信用：额度、账期、审核状态                                      */
/* ------------------------------------------------------------------ */
interface CreditRow {
  id: string;
  customerCode: string;
  customerName: string;
  creditLimit: number;
  adjustedLimit: number | null;
  effectiveLimit: number;
  category: string;
  paymentTerm: string;
  reviewStatus: string;
}

const REVIEW_LABEL: Record<string, { text: string; tone: string }> = {
  not_reviewed: { text: '未审核', tone: '' },
  approved: { text: '已批准', tone: 'success' },
  rejected: { text: '已驳回', tone: 'danger' },
};

export const CustomerCreditLivePage: React.FC = () => (
  <LiveList<CreditRow>
    title="客户信用"
    subtitle="客户信用额度与账期；生效额度 = 原额度 + 调整额（服务端已算好，页面不重复计算）。"
    path="/api/tnet/customer-credit"
    listKey="items"
    columns={[
      { key: 'code', title: '客户编码', render: (r) => r.customerCode },
      { key: 'name', title: '客户名称', render: (r) => dash(r.customerName) },
      { key: 'limit', title: '原始额度', align: 'right', render: (r) => num(r.creditLimit, 2) },
      { key: 'adj', title: '调整额', align: 'right', render: (r) => (r.adjustedLimit === null ? '—' : num(r.adjustedLimit, 2)) },
      { key: 'eff', title: '生效额度', align: 'right', render: (r) => num(r.effectiveLimit, 2) },
      { key: 'term', title: '账期', render: (r) => `原始码 ${dash(r.paymentTerm)}` },
      {
        key: 'status',
        title: '审核状态',
        render: (r) => {
          const s = REVIEW_LABEL[r.reviewStatus];
          return s ? <span className={s.tone ? `badge ${s.tone}` : 'badge'}>{s.text}</span> : <span className="badge">{dash(r.reviewStatus)}</span>;
        },
      },
    ]}
    note="额度为老系统信用档案原值；账期按原始码值展示（老库无账期天数换算表）。"
  />
);

/* ------------------------------------------------------------------ */
/* 2. 工资偏差：按期间汇总的应付/实付/扣款                                 */
/* ------------------------------------------------------------------ */
interface PayrollRow {
  period: string;
  runId: string;
  employeeCount: number;
  totalGross: number;
  totalNet: number;
  deductionTotal: number;
  avgNet: number;
}

export const PayrollVarianceLivePage: React.FC = () => (
  <LiveList<PayrollRow>
    title="工资偏差"
    subtitle="按工资期间汇总：应发、实发、扣款合计与人均实发。"
    path="/api/tnet/payroll/variance"
    listKey="items"
    columns={[
      { key: 'period', title: '工资期间', render: (r) => r.period },
      { key: 'run', title: '工资单批次', render: (r) => dash(r.runId) },
      { key: 'emp', title: '人数', align: 'right', render: (r) => r.employeeCount },
      { key: 'gross', title: '应发合计', align: 'right', render: (r) => num(r.totalGross, 2) },
      { key: 'ded', title: '扣款合计', align: 'right', render: (r) => num(r.deductionTotal, 2) },
      { key: 'net', title: '实发合计', align: 'right', render: (r) => num(r.totalNet, 2) },
      { key: 'avg', title: '人均实发', align: 'right', render: (r) => num(r.avgNet, 2) },
    ]}
    note="口径：老库 worker 时薪与考勤无台账，无法做逐人偏差比对；此页只做工资单内部一致性汇总（应发 − 扣款 = 实发）。"
  />
);

/* ------------------------------------------------------------------ */
/* 3. 结算来源：结算单 ← 发货单 的追溯                                     */
/* ------------------------------------------------------------------ */
interface SettlementRow {
  id: string;
  settlementNo: string;
  shipmentNo: string;
  quantity: number;
  amount: number;
}

export const SettlementSourceLivePage: React.FC = () => (
  <LiveList<SettlementRow>
    title="结算来源"
    subtitle="结算单与其来源发货单的对应关系（数量、金额）。"
    path="/api/tnet/page/settlement-source"
    listKey="items"
    columns={[
      { key: 'settle', title: '结算单号', render: (r) => r.settlementNo },
      { key: 'ship', title: '发货单号', render: (r) => dash(r.shipmentNo) },
      { key: 'qty', title: '数量', align: 'right', render: (r) => num(r.quantity, 2) },
      { key: 'amount', title: '金额', align: 'right', render: (r) => num(r.amount, 2) },
    ]}
    note="来源关系来自销售结算明细；老库结算单量远小于发货单量，未结算的发货单不在本表。"
  />
);
