import { describe, expect, it, vi } from 'vitest';
import {
  isValidYearMonth,
  validateDraftRow,
  type AuthTenant,
  type PartitionPolicyApi,
  type SetPlanInput,
  type TablePolicyRow,
  type TenantRef,
  type ValidationResult,
} from './partitionPolicyConfig.js';

const TENANT_A = 'tenant-xude-lvzhipin';
const TENANT_B = 'tenant-other';

const tenants: TenantRef[] = [
  { tenantId: TENANT_A, tenantName: '旭德铝制品', shardId: 'shard-01', dbName: 'db_a' },
  { tenantId: TENANT_B, tenantName: '另一租户', shardId: 'shard-02', dbName: 'db_b' },
];

function makeRows(tenantId: string): TablePolicyRow[] {
  return [
    { tenantId, tableName: 't_order', keyColumns: ['tenant_id', 'order_id'], mode: 'NONE', effectiveFrom: null, status: 'ACTIVE' },
    { tenantId, tableName: 't_invoice', keyColumns: ['tenant_id', 'invoice_id'], mode: 'NONE', effectiveFrom: null, status: 'ACTIVE' },
    { tenantId, tableName: 't_ledger', keyColumns: ['tenant_id', 'ledger_id'], mode: 'NONE', effectiveFrom: null, status: 'ACTIVE' },
    { tenantId, tableName: 't_small', keyColumns: ['tenant_id', 'id'], mode: 'NONE', effectiveFrom: null, status: 'ACTIVE' },
  ];
}

/** 内存版真 API 桩：模拟服务端按 tenant_id 隔离 */
function createApi(): PartitionPolicyApi & { store: Map<string, TablePolicyRow[]>; calls: SetPlanInput[] } {
  const store = new Map<string, TablePolicyRow[]>();
  store.set(TENANT_A, makeRows(TENANT_A));
  store.set(TENANT_B, makeRows(TENANT_B));
  const calls: SetPlanInput[] = [];

  return {
    store,
    calls,
    async listTenants() {
      return tenants;
    },
    async list(tenantId: string) {
      return (store.get(tenantId) ?? []).map((r) => ({ ...r }));
    },
    async setPlan(input: SetPlanInput) {
      calls.push(input);
      const rows = store.get(input.tenantId);
      if (!rows) throw new Error('tenant not found');
      const row = rows.find((r) => r.tableName === input.tableName);
      if (!row) throw new Error('table not found');
      row.mode = input.mode;
      row.effectiveFrom = input.effectiveFrom;
      row.status = 'DRAFT';
      return { ...row };
    },
    async validate(tenantId: string): Promise<ValidationResult> {
      const rows = store.get(tenantId) ?? [];
      const issues = rows
        .filter((r) => r.mode !== 'NONE' && (r.effectiveFrom === null || !isValidYearMonth(r.effectiveFrom)))
        .map((r) => ({ code: 'P01', tableName: r.tableName, message: '生效年月非法' }));
      return { passed: issues.length === 0, issues };
    },
    async activate(tenantId: string): Promise<ValidationResult> {
      const result = await this.validate(tenantId);
      if (result.passed) {
        for (const r of store.get(tenantId) ?? []) r.status = 'ACTIVE';
      }
      return result;
    },
  };
}

const authTenant: AuthTenant = { tenantId: TENANT_A, shardId: 'shard-01' };

describe('partitionPolicyConfig 校验工具', () => {
  it('正常路径：合法年月与 NONE 行通过校验', () => {
    expect(isValidYearMonth('2028-01')).toBe(true);
    expect(validateDraftRow({ tenantId: TENANT_A, tableName: 't_order', keyColumns: ['tenant_id'], mode: 'MONTH', effectiveFrom: '2028-01', status: 'DRAFT' })).toBeNull();
    expect(validateDraftRow({ tenantId: TENANT_A, tableName: 't_small', keyColumns: ['tenant_id'], mode: 'NONE', effectiveFrom: null, status: 'ACTIVE' })).toBeNull();
  });

  it('参数非法：非法年月与 NONE 带年月被拒绝', () => {
    expect(isValidYearMonth('2028-13')).toBe(false);
    expect(isValidYearMonth('2028-1')).toBe(false);
    expect(validateDraftRow({ tenantId: TENANT_A, tableName: 't_order', keyColumns: ['tenant_id'], mode: 'MONTH', effectiveFrom: '2028-13', status: 'DRAFT' })).not.toBeNull();
    expect(validateDraftRow({ tenantId: TENANT_A, tableName: 't_order', keyColumns: ['tenant_id'], mode: 'NONE', effectiveFrom: '2028-01', status: 'DRAFT' })).not.toBeNull();
  });

  it('重复提交（幂等）：同表重复 setPlan 结果一致', async () => {
    const api = createApi();
    const input: SetPlanInput = { tenantId: TENANT_A, tableName: 't_order', mode: 'MONTH', effectiveFrom: '2028-01' };
    const first = await api.setPlan(input);
    const second = await api.setPlan(input);
    expect(first.mode).toBe('MONTH');
    expect(second.mode).toBe('MONTH');
    expect(second.effectiveFrom).toBe('2028-01');
    expect(api.calls.length).toBe(2);
  });
});

describe('partitionPolicyConfig 租户隔离与发布', () => {
  it('正常路径：旭德铝制品仅 3 张大表设 2028-01 起 MONTH，其余 NONE', async () => {
    const api = createApi();
    for (const tableName of ['t_order', 't_invoice', 't_ledger']) {
      await api.setPlan({ tenantId: TENANT_A, tableName, mode: 'MONTH', effectiveFrom: '2028-01' });
    }
    const rows = await api.list(TENANT_A);
    const monthRows = rows.filter((r) => r.mode === 'MONTH');
    expect(monthRows.map((r) => r.tableName).sort()).toEqual(['t_invoice', 't_ledger', 't_order']);
    expect(rows.find((r) => r.tableName === 't_small')?.mode).toBe('NONE');
    const result = await api.activate(TENANT_A);
    expect(result.passed).toBe(true);
  });

  it('参数非法：未知租户 setPlan 抛错', async () => {
    const api = createApi();
    await expect(api.setPlan({ tenantId: 'nope', tableName: 't_order', mode: 'YEAR', effectiveFrom: '2028-01' })).rejects.toThrow();
  });

  it('重复提交（幂等）：发布两次结果一致', async () => {
    const api = createApi();
    await api.setPlan({ tenantId: TENANT_A, tableName: 't_order', mode: 'YEAR', effectiveFrom: '2028-01' });
    const r1 = await api.activate(TENANT_A);
    const r2 = await api.activate(TENANT_A);
    expect(r1.passed).toBe(true);
    expect(r2.passed).toBe(true);
  });

  it('租户隔离：切到另一租户独立配置互不影响', async () => {
    const api = createApi();
    await api.setPlan({ tenantId: TENANT_A, tableName: 't_order', mode: 'MONTH', effectiveFrom: '2028-01' });
    await api.setPlan({ tenantId: TENANT_B, tableName: 't_order', mode: 'YEAR', effectiveFrom: '2029-06' });
    const a = (await api.list(TENANT_A)).find((r) => r.tableName === 't_order');
    const b = (await api.list(TENANT_B)).find((r) => r.tableName === 't_order');
    expect(a?.mode).toBe('MONTH');
    expect(a?.effectiveFrom).toBe('2028-01');
    expect(b?.mode).toBe('YEAR');
    expect(b?.effectiveFrom).toBe('2029-06');
  });

  it('发布前校验未通过不可发布', async () => {
    const api = createApi();
    // 直接篡改 store 制造非法状态
    const rows = api.store.get(TENANT_A)!;
    rows[0].mode = 'MONTH';
    rows[0].effectiveFrom = null;
    const result = await api.activate(TENANT_A);
    expect(result.passed).toBe(false);
    expect(result.issues[0]?.code).toBe('P01');
  });
});

// 保证 vi 被使用（避免未使用导入告警）
void vi;
