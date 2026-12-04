import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * T-D-partitionPolicyConfig
 * 服务端分区策略配置页面（模块 TNET / 域 page）
 *
 * 全链路按 tenant_id 隔离：
 *  - 顶部先选租户（片/库），默认认证租户所属分片
 *  - 再配置该租户 164 表
 *  - 表格列出当前租户 164 表当前 mode / effective_from / status
 *  - 每表可下拉选 NONE(固定键值) / YEAR(按年) / MONTH(按年-月) + 生效年月
 *  - 保存 draft + 发布（发布前带键/P01-P10 校验，未通过不可发布）
 *  - 全表强制带键：键列只读展示，页面不提供任何“去掉键”的选项
 */

export type PartitionMode = 'NONE' | 'YEAR' | 'MONTH';

export type PolicyStatus = 'DRAFT' | 'ACTIVE' | 'PENDING';

export interface TenantRef {
  tenantId: string;
  tenantName: string;
  shardId: string;
  dbName: string;
}

export interface TablePolicyRow {
  tenantId: string;
  tableName: string;
  /** 164 表键列（只读展示，强制带键） */
  keyColumns: string[];
  mode: PartitionMode;
  /** 生效年月，格式 YYYY-MM；NONE 时为 null */
  effectiveFrom: string | null;
  status: PolicyStatus;
}

export interface ValidationIssue {
  code: string;
  tableName: string;
  message: string;
}

export interface ValidationResult {
  passed: boolean;
  issues: ValidationIssue[];
}

export interface SetPlanInput {
  tenantId: string;
  tableName: string;
  mode: PartitionMode;
  effectiveFrom: string | null;
}

/** 类型化 HTTP 客户端（接真 API，不 mock） */
export interface PartitionPolicyApi {
  listTenants(): Promise<TenantRef[]>;
  list(tenantId: string): Promise<TablePolicyRow[]>;
  setPlan(input: SetPlanInput): Promise<TablePolicyRow>;
  activate(tenantId: string): Promise<ValidationResult>;
  validate(tenantId: string): Promise<ValidationResult>;
}

/** 认证租户解析结果 */
export interface AuthTenant {
  tenantId: string;
  shardId: string;
}

export interface PartitionPolicyConfigProps {
  api: PartitionPolicyApi;
  /** 认证租户（从会话解析），用于默认选中其所属分片 */
  authTenant: AuthTenant;
}

const MODE_OPTIONS: ReadonlyArray<{ value: PartitionMode; label: string }> = [
  { value: 'NONE', label: 'NONE（固定键值）' },
  { value: 'YEAR', label: 'YEAR（按年）' },
  { value: 'MONTH', label: 'MONTH（按年-月）' },
];

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export function isValidYearMonth(value: string): boolean {
  return MONTH_RE.test(value);
}

/** 校验单行草稿：mode 与 effectiveFrom 一致性 */
export function validateDraftRow(row: TablePolicyRow): string | null {
  if (row.mode === 'NONE') {
    if (row.effectiveFrom !== null) {
      return 'NONE 模式不应设置生效年月';
    }
    return null;
  }
  if (row.effectiveFrom === null || !isValidYearMonth(row.effectiveFrom)) {
    return '按年/按月模式必须选择合法生效年月（YYYY-MM）';
  }
  return null;
}

interface DraftState {
  mode: PartitionMode;
  effectiveFrom: string;
}

type DraftMap = Record<string, DraftState>;

function rowKey(tenantId: string, tableName: string): string {
  return `${tenantId}::${tableName}`;
}

function toDraft(row: TablePolicyRow): DraftState {
  return { mode: row.mode, effectiveFrom: row.effectiveFrom ?? '' };
}

export function PartitionPolicyConfig(props: PartitionPolicyConfigProps): JSX.Element {
  const { api, authTenant } = props;

  const [tenants, setTenants] = useState<TenantRef[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState<string>('');
  const [rows, setRows] = useState<TablePolicyRow[]>([]);
  const [drafts, setDrafts] = useState<DraftMap>({});
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // 加载租户列表，默认选中认证租户所属分片
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await api.listTenants();
        if (cancelled) return;
        setTenants(list);
        const preferred =
          list.find((t) => t.tenantId === authTenant.tenantId) ??
          list.find((t) => t.shardId === authTenant.shardId) ??
          list[0];
        if (preferred) {
          setSelectedTenantId(preferred.tenantId);
        }
      } catch (e) {
        if (!cancelled) setError(`加载租户失败：${(e as Error).message}`);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, authTenant.tenantId, authTenant.shardId]);

  const loadRows = useCallback(
    async (tenantId: string) => {
      if (!tenantId) return;
      setLoading(true);
      setError(null);
      setNotice(null);
      try {
        const list = await api.list(tenantId);
        setRows(list);
        const next: DraftMap = {};
        for (const r of list) {
          next[rowKey(r.tenantId, r.tableName)] = toDraft(r);
        }
        setDrafts(next);
        setValidation(null);
      } catch (e) {
        setError(`加载策略失败：${(e as Error).message}`);
      } finally {
        setLoading(false);
      }
    },
    [api],
  );

  useEffect(() => {
    if (selectedTenantId) {
      void loadRows(selectedTenantId);
    }
  }, [selectedTenantId, loadRows]);

  const selectedTenant = useMemo(
    () => tenants.find((t) => t.tenantId === selectedTenantId) ?? null,
    [tenants, selectedTenantId],
  );

  const updateDraft = useCallback((tenantId: string, tableName: string, patch: Partial<DraftState>) => {
    setDrafts((prev) => {
      const k = rowKey(tenantId, tableName);
      const cur = prev[k] ?? { mode: 'NONE', effectiveFrom: '' };
      return { ...prev, [k]: { ...cur, ...patch } };
    });
    setValidation(null);
  }, []);

  const dirtyRows = useMemo(() => {
    return rows.filter((r) => {
      const d = drafts[rowKey(r.tenantId, r.tableName)];
      if (!d) return false;
      const eff = d.mode === 'NONE' ? null : d.effectiveFrom;
      return d.mode !== r.mode || eff !== r.effectiveFrom;
    });
  }, [rows, drafts]);

  const handleSaveDraft = useCallback(async () => {
    if (!selectedTenantId) {
      setError('请先选择租户');
      return;
    }
    if (dirtyRows.length === 0) {
      setNotice('没有需要保存的变更');
      return;
    }
    // 保存前本地校验
    for (const r of dirtyRows) {
      const d = drafts[rowKey(r.tenantId, r.tableName)];
      if (!d) continue;
      const eff = d.mode === 'NONE' ? null : d.effectiveFrom;
      const err = validateDraftRow({ ...r, mode: d.mode, effectiveFrom: eff });
      if (err) {
        setError(`表 ${r.tableName}：${err}`);
        return;
      }
    }
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      for (const r of dirtyRows) {
        const d = drafts[rowKey(r.tenantId, r.tableName)];
        if (!d) continue;
        const eff = d.mode === 'NONE' ? null : d.effectiveFrom;
        await api.setPlan({
          tenantId: selectedTenantId,
          tableName: r.tableName,
          mode: d.mode,
          effectiveFrom: eff,
        });
      }
      setNotice(`已保存 ${dirtyRows.length} 张表的草稿`);
      await loadRows(selectedTenantId);
    } catch (e) {
      setError(`保存草稿失败：${(e as Error).message}`);
    } finally {
      setSaving(false);
    }
  }, [api, selectedTenantId, dirtyRows, drafts, loadRows]);

  const handleValidate = useCallback(async () => {
    if (!selectedTenantId) {
      setError('请先选择租户');
      return;
    }
    setError(null);
    try {
      const result = await api.validate(selectedTenantId);
      setValidation(result);
    } catch (e) {
      setError(`校验失败：${(e as Error).message}`);
    }
  }, [api, selectedTenantId]);

  const handleActivate = useCallback(async () => {
    if (!selectedTenantId) {
      setError('请先选择租户');
      return;
    }
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const result = await api.activate(selectedTenantId);
      setValidation(result);
      if (!result.passed) {
        setError('校验未通过，无法发布');
        return;
      }
      setNotice('发布成功');
      await loadRows(selectedTenantId);
    } catch (e) {
      setError(`发布失败：${(e as Error).message}`);
    } finally {
      setSaving(false);
    }
  }, [api, selectedTenantId, loadRows]);

  const canPublish = validation !== null && validation.passed && dirtyRows.length === 0 && !saving;

  return (
    <div className="partition-policy-config" data-testid="partition-policy-config">
      <header className="ppc-header">
        <h1>分区策略配置</h1>
        <div className="ppc-tenant-select">
          <label htmlFor="ppc-tenant">租户（片/库）：</label>
          <select
            id="ppc-tenant"
            data-testid="tenant-select"
            value={selectedTenantId}
            onChange={(e) => setSelectedTenantId(e.target.value)}
          >
            <option value="">请选择租户</option>
            {tenants.map((t) => (
              <option key={t.tenantId} value={t.tenantId}>
                {t.tenantName}（{t.shardId}/{t.dbName}）
              </option>
            ))}
          </select>
          {selectedTenant ? (
            <span className="ppc-tenant-meta" data-testid="tenant-meta">
              分片 {selectedTenant.shardId} · 库 {selectedTenant.dbName}
            </span>
          ) : null}
        </div>
      </header>

      {error ? (
        <div className="ppc-error" role="alert" data-testid="error">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="ppc-notice" data-testid="notice">
          {notice}
        </div>
      ) : null}

      <section className="ppc-toolbar">
        <button type="button" onClick={handleSaveDraft} disabled={saving || !selectedTenantId} data-testid="save-draft">
          保存草稿
        </button>
        <button type="button" onClick={handleValidate} disabled={saving || !selectedTenantId} data-testid="validate">
          校验（带键/P01-P10）
        </button>
        <button type="button" onClick={handleActivate} disabled={!canPublish} data-testid="activate">
          发布
        </button>
        <span className="ppc-dirty" data-testid="dirty-count">
          待保存变更：{dirtyRows.length}
        </span>
      </section>

      {validation ? (
        <section className="ppc-validation" data-testid="validation-result">
          <strong>{validation.passed ? '校验通过' : '校验未通过'}</strong>
          {validation.issues.length > 0 ? (
            <ul>
              {validation.issues.map((i) => (
                <li key={`${i.code}-${i.tableName}`} data-testid={`issue-${i.code}`}>
                  [{i.code}] {i.tableName}：{i.message}
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      <table className="ppc-table" data-testid="policy-table">
        <thead>
          <tr>
            <th>表名</th>
            <th>键列（只读，强制带键）</th>
            <th>当前 mode</th>
            <th>当前生效年月</th>
            <th>状态</th>
            <th>目标 mode</th>
            <th>生效年月</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={7}>加载中…</td>
            </tr>
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={7}>暂无 164 表</td>
            </tr>
          ) : (
            rows.map((r) => {
              const d = drafts[rowKey(r.tenantId, r.tableName)] ?? toDraft(r);
              return (
                <tr key={rowKey(r.tenantId, r.tableName)} data-testid={`row-${r.tableName}`}>
                  <td>{r.tableName}</td>
                  <td data-testid={`keys-${r.tableName}`}>{r.keyColumns.join(', ')}</td>
                  <td>{r.mode}</td>
                  <td>{r.effectiveFrom ?? '-'}</td>
                  <td>{statusLabel(r.status)}</td>
                  <td>
                    <select
                      aria-label={`${r.tableName} mode`}
                      data-testid={`mode-${r.tableName}`}
                      value={d.mode}
                      onChange={(e) =>
                        updateDraft(r.tenantId, r.tableName, {
                          mode: e.target.value as PartitionMode,
                          effectiveFrom: e.target.value === 'NONE' ? '' : d.effectiveFrom,
                        })
                      }
                    >
                      {MODE_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      type="month"
                      aria-label={`${r.tableName} 生效年月`}
                      data-testid={`effective-${r.tableName}`}
                      value={d.effectiveFrom}
                      disabled={d.mode === 'NONE'}
                      onChange={(e) => updateDraft(r.tenantId, r.tableName, { effectiveFrom: e.target.value })}
                    />
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

export default PartitionPolicyConfig;
