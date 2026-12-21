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
    eyebrow="客户信用"
    title="客户信用"
    lead="生效额度 = 原额度 + 调整额（服务端算好）。额度是上限，不是欠款；超额度要审批，不是自动拒单。"
tabs={[
        { label: '客户信用', path: '/finance/customer-credit', current: true },
        { label: '银行账户', path: '/finance/bank-account' },
        { label: '工资偏差', path: '/finance/payroll-variance' },
        { label: '结算来源', path: '/finance/settlement-source' },
        { label: '发票匹配', path: '/finance/invoice-match' },
    ]}
    steps={[
          { title: '发货通知', owner: '销售' },
          { title: '装车出库', owner: '仓库' },
          { title: '运费交接', owner: '物流' },
          { title: '对账开票', owner: '财务' },
          { title: '收付款', owner: '财务', state: 'current' },
        ]}
    subtitle="客户信用额度与账期；生效额度 = 原额度 + 调整额（系统自动计算）。"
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
    note="额度为现有系统信用档案登记值；账期按原始值展示（现有数据没有账期天数换算表）。"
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
    eyebrow="工资偏差"
    title="工资偏差"
    lead="应发与实发的差就是扣款合计。差得多的先看考勤与计件，再看一次性扣款——顺序错了会白查半天。"
tabs={[
        { label: '客户信用', path: '/finance/customer-credit' },
        { label: '银行账户', path: '/finance/bank-account' },
        { label: '工资偏差', path: '/finance/payroll-variance', current: true },
        { label: '结算来源', path: '/finance/settlement-source' },
        { label: '发票匹配', path: '/finance/invoice-match' },
    ]}
    steps={[
          { title: '发货通知', owner: '销售' },
          { title: '装车出库', owner: '仓库' },
          { title: '运费交接', owner: '物流' },
          { title: '对账开票', owner: '财务' },
          { title: '收付款', owner: '财务', state: 'current' },
        ]}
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
    note="口径：现有数据 worker 时薪与考勤无台账，无法做逐人偏差比对；此页只做工资单内部一致性汇总（应发 − 扣款 = 实发）。"
    chainLinks={[
      { href: '#/page/payroll-calculation', label: '← 上一环节：工资来源草算与差异' },
      { href: '#/page/payroll-settlement', label: '下一环节：工资发布与清偿 →' },
    ]}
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
    eyebrow="结算来源"
    title="结算来源"
    lead="每笔结算都要指回来源发货单。来源断了对账就只能靠猜，猜错就是错账。"
tabs={[
        { label: '客户信用', path: '/finance/customer-credit' },
        { label: '银行账户', path: '/finance/bank-account' },
        { label: '工资偏差', path: '/finance/payroll-variance' },
        { label: '结算来源', path: '/finance/settlement-source', current: true },
        { label: '发票匹配', path: '/finance/invoice-match' },
    ]}
    steps={[
          { title: '发货通知', owner: '销售' },
          { title: '装车出库', owner: '仓库' },
          { title: '运费交接', owner: '物流' },
          { title: '对账开票', owner: '财务' },
          { title: '收付款', owner: '财务', state: 'current' },
        ]}
    subtitle="结算单与其来源发货单的对应关系（数量、金额）。"
    path="/api/tnet/page/settlement-source"
    listKey="items"
    columns={[
      { key: 'settle', title: '结算单号', render: (r) => r.settlementNo },
      { key: 'ship', title: '发货单号', render: (r) => dash(r.shipmentNo) },
      { key: 'qty', title: '数量', align: 'right', render: (r) => num(r.quantity, 2) },
      { key: 'amount', title: '金额', align: 'right', render: (r) => num(r.amount, 2) },
    ]}
    note="来源关系来自销售结算明细；现有结算单量远小于发货单量，未结算的发货单不在本表。"
  />
);
