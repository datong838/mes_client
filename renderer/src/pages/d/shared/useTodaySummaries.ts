// useTodaySummaries.ts —— Q45 三页共用的三个域汇总 hook（2026-12-10）
//
// 一卡三页：模具生命周期 / 报表与输出 / 售后与退回。
// 每个 hook 各读一个只读汇总端点，数字全从服务端来，不写死。
import { useEffect, useState } from 'react';

const n = (v: unknown): number => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
export const fmtNum = (v: number): string => Number(v || 0).toLocaleString('zh-CN');

function useSummary<T>(url: string, map: (x: any) => T, empty: T) {
  const [s, setS] = useState<T & { loading: boolean; error: string }>({ ...empty, loading: true, error: '' });
  useEffect(() => {
    let alive = true;
    fetch(url, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => { if (alive) setS({ ...map(d?.summary ?? {}), loading: false, error: '' }); })
      .catch((e: any) => { if (alive) setS({ ...empty, loading: false, error: String(e?.message || e) } as any); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);
  return s as T & { loading: boolean; error: string };
}

// ── 模具生命周期 ─────────────────────────────────────────────
export interface ToolingLifecycleSummary {
  molds: number; acceptances: number; custodyControls: number;
  legacyUsage: number; legacyMoldInfo: number;
}
const TL_EMPTY: ToolingLifecycleSummary = { molds: 0, acceptances: 0, custodyControls: 0, legacyUsage: 0, legacyMoldInfo: 0 };
export function useToolingLifecycleSummary() {
  return useSummary<ToolingLifecycleSummary>('/api/tnet/page/tooling-lifecycle-summary', (x) => ({
    molds: n(x.molds), acceptances: n(x.acceptances), custodyControls: n(x.custodyControls),
    legacyUsage: n(x.legacyUsage), legacyMoldInfo: n(x.legacyMoldInfo),
  }), TL_EMPTY);
}
export function describeToolingLifecycle(s: ToolingLifecycleSummary): string {
  return `现有数据：模具 ${fmtNum(s.molds)} 副（现有数据模具信息 ${fmtNum(s.legacyMoldInfo)} 条、使用记录 ${fmtNum(s.legacyUsage)} 条）；`
    + `而模具验收 ${fmtNum(s.acceptances)} 条、保管控制 ${fmtNum(s.custodyControls)} 条 —— 模具在册，验收与领用保管没有记录。`;
}

// ── 报表与输出 ───────────────────────────────────────────────
export interface ReportingSummary {
  definitions: number; datasets: number; snapshots: number;
  controlStates: number; executions: number; payrollStatements: number;
}
const RP_EMPTY: ReportingSummary = { definitions: 0, datasets: 0, snapshots: 0, controlStates: 0, executions: 0, payrollStatements: 0 };
export function useReportingSummary() {
  return useSummary<ReportingSummary>('/api/tnet/page/reporting-summary', (x) => ({
    definitions: n(x.definitions), datasets: n(x.datasets), snapshots: n(x.snapshots),
    controlStates: n(x.controlStates), executions: n(x.executions), payrollStatements: n(x.payrollStatements),
  }), RP_EMPTY);
}
export function describeReporting(s: ReportingSummary): string {
  const total = s.definitions + s.datasets + s.snapshots + s.controlStates + s.executions + s.payrollStatements;
  return `现有数据：报表定义 ${fmtNum(s.definitions)} 个、数据集版本 ${fmtNum(s.datasets)} 个、`
    + `数据快照 ${fmtNum(s.snapshots)} 份、控制状态 ${fmtNum(s.controlStates)} 条、执行绑定 ${fmtNum(s.executions)} 条、`
    + `工资单 ${fmtNum(s.payrollStatements)} 份 —— 合计 ${fmtNum(total)} 条报表记录。`;
}

// ── 售后与退回 ───────────────────────────────────────────────
export interface CustomerServiceSummary {
  returnAuthorizations: number; returnAuthorizationLines: number; returnDispositions: number;
  salesOrders: number; legacyReturnProbe: number; legacyReturnLineProbe: number;
}
const CS_EMPTY: CustomerServiceSummary = {
  returnAuthorizations: 0, returnAuthorizationLines: 0, returnDispositions: 0,
  salesOrders: 0, legacyReturnProbe: 0, legacyReturnLineProbe: 0,
};
export function useCustomerServiceSummary() {
  return useSummary<CustomerServiceSummary>('/api/tnet/page/customer-service-summary', (x) => ({
    returnAuthorizations: n(x.returnAuthorizations),
    returnAuthorizationLines: n(x.returnAuthorizationLines),
    returnDispositions: n(x.returnDispositions), salesOrders: n(x.salesOrders),
    legacyReturnProbe: n(x.legacyReturnProbe), legacyReturnLineProbe: n(x.legacyReturnLineProbe),
  }), CS_EMPTY);
}
export function describeCustomerService(s: CustomerServiceSummary): string {
  const total = s.returnAuthorizations + s.returnAuthorizationLines + s.returnDispositions;
  return `现有数据：退回授权 ${fmtNum(s.returnAuthorizations)} 张、授权明细 ${fmtNum(s.returnAuthorizationLines)} 行、`
    + `退回处置 ${fmtNum(s.returnDispositions)} 条 —— 合计 ${fmtNum(total)} 条售后记录；`
    + `现有退货记录只有 ${fmtNum(s.legacyReturnProbe)}/${fmtNum(s.legacyReturnLineProbe)} 行探针（未迁移）；`
    + `可售后订单 ${fmtNum(s.salesOrders)} 张。`;
}

// ── 收货 ─────────────────────────────────────────────────────
export interface ReceivingSummary { receipts: number; receiptLines: number; lots: number; purchaseOrders: number }
const RC_EMPTY: ReceivingSummary = { receipts: 0, receiptLines: 0, lots: 0, purchaseOrders: 0 };
export function useReceivingSummary() {
  return useSummary<ReceivingSummary>('/api/tnet/page/receiving-summary', (x) => ({
    receipts: n(x.receipts), receiptLines: n(x.receiptLines),
    lots: n(x.lots), purchaseOrders: n(x.purchaseOrders),
  }), RC_EMPTY);
}
export function describeReceiving(s: ReceivingSummary): string {
  return `现有数据：收货单 ${fmtNum(s.receipts)} 张、明细 ${fmtNum(s.receiptLines)} 行、到货批次 ${fmtNum(s.lots)} 个、`
    + `采购订单 ${fmtNum(s.purchaseOrders)} 张（收货与采购都是真实数据）。`;
}

// ── 库存 ─────────────────────────────────────────────────────
export interface InventorySummary {
  balances: number; dimensionBalances: number; lots: number;
  legacyOutboundOrders: number; legacyOutboundLines: number;
}
const IV_EMPTY: InventorySummary = { balances: 0, dimensionBalances: 0, lots: 0, legacyOutboundOrders: 0, legacyOutboundLines: 0 };
export function useInventorySummary() {
  return useSummary<InventorySummary>('/api/tnet/page/inventory-summary', (x) => ({
    balances: n(x.balances), dimensionBalances: n(x.dimensionBalances), lots: n(x.lots),
    legacyOutboundOrders: n(x.legacyOutboundOrders), legacyOutboundLines: n(x.legacyOutboundLines),
  }), IV_EMPTY);
}
export function describeInventory(s: InventorySummary): string {
  return `现有数据：库存余额 ${fmtNum(s.balances)} 行（LEGACY 占位）、维度余额 ${fmtNum(s.dimensionBalances)} 行；`
    + `库存实物是真的：材料批次 ${fmtNum(s.lots)} 个、现有材料出库单 ${fmtNum(s.legacyOutboundOrders)} 张`
    + `（明细 ${fmtNum(s.legacyOutboundLines)} 行）—— 实物在、库存账未建。`;
}

// ── 工资与提成 ───────────────────────────────────────────────
export interface PayrollSummary {
  runs: number; lines: number; adjustments: number; statements: number;
  employees: number; laborDays: number;
}
const PR_EMPTY: PayrollSummary = { runs: 0, lines: 0, adjustments: 0, statements: 0, employees: 0, laborDays: 0 };
export function usePayrollSummary() {
  return useSummary<PayrollSummary>('/api/tnet/page/payroll-summary', (x) => ({
    runs: n(x.runs), lines: n(x.lines), adjustments: n(x.adjustments),
    statements: n(x.statements), employees: n(x.employees), laborDays: n(x.laborDays),
  }), PR_EMPTY);
}
export function describePayroll(s: PayrollSummary): string {
  return `现有数据：工资批次 ${fmtNum(s.runs)} 个（LEGACY 占位）、工资行 ${fmtNum(s.lines)} 行、`
    + `调整 ${fmtNum(s.adjustments)} 条、工资单 ${fmtNum(s.statements)} 份；`
    + `而在册员工 ${fmtNum(s.employees)} 人、日工时 ${fmtNum(s.laborDays)} 行 —— 工时海量，工资没算过。`;
}

// ── 现场观察（复用质量域端点）─────────────────────────────────
export interface ObservationSummary { observations: number; characteristics: number; inspections: number; nonconformances: number }
const OB_EMPTY: ObservationSummary = { observations: 0, characteristics: 0, inspections: 0, nonconformances: 0 };
export function useObservationSummary() {
  return useSummary<ObservationSummary>('/api/tnet/page/quality-case-summary', (x) => ({
    observations: n(x.observations), characteristics: n(x.characteristics),
    inspections: n(x.inspections), nonconformances: n(x.nonconformances),
  }), OB_EMPTY);
}
export function describeObservation(s: ObservationSummary): string {
  return `现有数据：质量观察 ${fmtNum(s.observations)} 条、质量特性 ${fmtNum(s.characteristics)} 条、`
    + `检验单 ${fmtNum(s.inspections)} 张、不合格 ${fmtNum(s.nonconformances)} 条 —— 现场观察没有记录。`;
}

// ── 人员（复用账号权限端点）───────────────────────────────────
export interface PeopleSummary { accounts: number; activeAccounts: number; employees: number; roleBindings: number }
const PE_EMPTY: PeopleSummary = { accounts: 0, activeAccounts: 0, employees: 0, roleBindings: 0 };
export function usePeopleSummary() {
  return useSummary<PeopleSummary>('/api/tnet/page/account-access-summary', (x) => ({
    accounts: n(x.accounts), activeAccounts: n(x.activeAccounts),
    employees: n(x.employees), roleBindings: n(x.roleBindings),
  }), PE_EMPTY);
}
export function describePeople(s: PeopleSummary): string {
  return `现有数据：在册员工 ${fmtNum(s.employees)} 人、登录账号 ${fmtNum(s.accounts)} 个（正常 ${fmtNum(s.activeAccounts)}）、`
    + `角色绑定 ${fmtNum(s.roleBindings)} 条。`;
}

// ── 价格风险（复用价格主数据端点）──────────────────────────────
export interface PriceMasterSummary { productPrice: number; approvedPrice: number; salePrice: number }
const PM_EMPTY: PriceMasterSummary = { productPrice: 0, approvedPrice: 0, salePrice: 0 };
export function usePriceMasterSummary() {
  return useSummary<PriceMasterSummary>('/api/tnet/page/price-master-summary', (x) => ({
    productPrice: n(x.productPrice), approvedPrice: n(x.approvedPrice), salePrice: n(x.salePrice),
  }), PM_EMPTY);
}
export function describePriceMaster(s: PriceMasterSummary): string {
  return `现有数据价格主数据：产品价 ${fmtNum(s.productPrice)} 条、审核通过价 ${fmtNum(s.approvedPrice)} 条、销售价 ${fmtNum(s.salePrice)} 条。`;
}

// ── 工程变更 / 规格与路线（订单家族与工程旅程页共用）───────────────
export interface EngineeringChangeSummary {
  changePlans: number; changeTargets: number; specs: number; routeRevisions: number; routeSteps: number;
}
const EC_EMPTY: EngineeringChangeSummary = {changePlans: 0, changeTargets: 0, specs: 0, routeRevisions: 0, routeSteps: 0};
export function useEngineeringChangeSummary() {
  return useSummary<EngineeringChangeSummary>('/api/tnet/page/engineering-change-summary', (x) => ({
    changePlans: n(x.changePlans), changeTargets: n(x.changeTargets), specs: n(x.specs),
    routeRevisions: n(x.routeRevisions), routeSteps: n(x.routeSteps),
  }), EC_EMPTY);
}
export function describeEngineeringChange(s: EngineeringChangeSummary): string {
  return `现有数据：产品规格 ${fmtNum(s.specs)} 行、工艺路线版本 ${fmtNum(s.routeRevisions)} 个、工序 ${fmtNum(s.routeSteps)} 条；`
    + `工程变更计划 ${fmtNum(s.changePlans)} 条（一次变更都没发起过）。`;
}
