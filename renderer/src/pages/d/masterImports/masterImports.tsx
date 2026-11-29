import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface MasterImportRow {
  id: string;
  batchNo: string;
  masterType: string;
  source: string;
  rowCount: number;
  status: 'draft' | 'validating' | 'applied' | 'retired' | 'failed';
  updatedAt: string;
}

export interface MasterImportApi {
  list(): Promise<MasterImportRow[]>;
  createDraft(input: { masterType: string; source: string; rowCount: number }): Promise<MasterImportRow>;
  applyRetirement(input: { id: string; reason: string }): Promise<MasterImportRow>;
}

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready'; rows: MasterImportRow[] }
  | { kind: 'error'; code: string; message: string };

export interface MasterImportsPageProps {
  api: MasterImportApi;
}

const MASTER_TYPES = ['department', 'employee', 'supplier', 'material'] as const;

export function validateDraftInput(input: { masterType: string; source: string; rowCount: number }): string | null {
  if (!input.masterType || !(MASTER_TYPES as readonly string[]).includes(input.masterType)) {
    return 'E_INVALID_MASTER_TYPE';
  }
  if (!input.source || input.source.trim().length === 0) {
    return 'E_INVALID_SOURCE';
  }
  if (!Number.isInteger(input.rowCount) || input.rowCount <= 0) {
    return 'E_INVALID_ROW_COUNT';
  }
  return null;
}

export function validateRetirementInput(input: { id: string; reason: string }): string | null {
  if (!input.id || input.id.trim().length === 0) {
    return 'E_INVALID_ID';
  }
  if (!input.reason || input.reason.trim().length < 4) {
    return 'E_INVALID_REASON';
  }
  return null;
}

export function MasterImportsPage({ api }: MasterImportsPageProps): React.ReactElement {
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [masterType, setMasterType] = useState<string>(MASTER_TYPES[0]);
  const [source, setSource] = useState<string>('');
  const [rowCount, setRowCount] = useState<string>('1');
  const [reason, setReason] = useState<string>('');
  const [selectedId, setSelectedId] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState<boolean>(false);

  const reload = useCallback(async (): Promise<void> => {
    setState({ kind: 'loading' });
    try {
      const rows = await api.list();
      setState({ kind: 'ready', rows });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'unknown error';
      setState({ kind: 'error', code: 'E_LIST_FAILED', message });
    }
  }, [api]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const rows = state.kind === 'ready' ? state.rows : [];

  const summary = useMemo(() => {
    const total = rows.length;
    const applied = rows.filter((r) => r.status === 'applied').length;
    const retired = rows.filter((r) => r.status === 'retired').length;
    return { total, applied, retired };
  }, [rows]);

  const onCreateDraft = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      const parsedCount = Number.parseInt(rowCount, 10);
      const input = { masterType, source: source.trim(), rowCount: parsedCount };
      const invalid = validateDraftInput(input);
      if (invalid) {
        setFormError(invalid);
        return;
      }
      setFormError(null);
      setBusy(true);
      try {
        await api.createDraft(input);
        setSource('');
        setRowCount('1');
        await reload();
      } catch (err) {
        const message = err instanceof Error ? err.message : 'unknown error';
        setFormError(`E_CREATE_FAILED: ${message}`);
      } finally {
        setBusy(false);
      }
    },
    [api, masterType, source, rowCount, reload],
  );

  const onApplyRetirement = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      const input = { id: selectedId, reason: reason.trim() };
      const invalid = validateRetirementInput(input);
      if (invalid) {
        setFormError(invalid);
        return;
      }
      setFormError(null);
      setBusy(true);
      try {
        await api.applyRetirement(input);
        setReason('');
        setSelectedId('');
        await reload();
      } catch (err) {
        const message = err instanceof Error ? err.message : 'unknown error';
        setFormError(`E_RETIRE_FAILED: ${message}`);
      } finally {
        setBusy(false);
      }
    },
    [api, selectedId, reason, reload],
  );

  return (
    <section className="page-master-imports" data-testid="page-master-imports">
      <header className="page-master-imports__header">
        <h1>主资料变更与批次治理</h1>
        <p className="page-master-imports__summary" data-testid="summary">
          批次总数 {summary.total} / 已生效 {summary.applied} / 已退役 {summary.retired}
        </p>
      </header>

      <form className="page-master-imports__draft" onSubmit={onCreateDraft} data-testid="draft-form">
        <h2>新建导入批次草稿</h2>
        <label>
          主资料类型
          <select value={masterType} onChange={(e) => setMasterType(e.target.value)} data-testid="master-type">
            {MASTER_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label>
          数据来源
          <input value={source} onChange={(e) => setSource(e.target.value)} placeholder="如 ERP 导出" data-testid="source" />
        </label>
        <label>
          行数
          <input value={rowCount} onChange={(e) => setRowCount(e.target.value)} inputMode="numeric" data-testid="row-count" />
        </label>
        <button type="submit" disabled={busy} data-testid="create-draft">
          创建草稿
        </button>
      </form>

      <form className="page-master-imports__retire" onSubmit={onApplyRetirement} data-testid="retire-form">
        <h2>批次退役</h2>
        <label>
          目标批次
          <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)} data-testid="retire-target">
            <option value="">请选择批次</option>
            {rows.map((r) => (
              <option key={r.id} value={r.id}>
                {r.batchNo} ({r.status})
              </option>
            ))}
          </select>
        </label>
        <label>
          退役原因
          <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="至少 4 个字符" data-testid="retire-reason" />
        </label>
        <button type="submit" disabled={busy} data-testid="apply-retirement">
          提交退役
        </button>
      </form>

      {formError ? (
        <p className="page-master-imports__error" role="alert" data-testid="form-error">
          {formError}
        </p>
      ) : null}

      {state.kind === 'loading' ? <p data-testid="loading">加载中…</p> : null}
      {state.kind === 'error' ? (
        <p className="page-master-imports__error" role="alert" data-testid="load-error">
          {state.code}: {state.message}
        </p>
      ) : null}

      {state.kind === 'ready' ? (
        <table className="page-master-imports__table" data-testid="batch-table">
          <thead>
            <tr>
              <th>批次号</th>
              <th>主资料类型</th>
              <th>来源</th>
              <th>行数</th>
              <th>状态</th>
              <th>更新时间</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} data-testid="empty">
                  暂无批次
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id} data-testid={`row-${r.id}`}>
                  <td>{r.batchNo}</td>
                  <td>{r.masterType}</td>
                  <td>{r.source}</td>
                  <td>{r.rowCount}</td>
                  <td>{r.status}</td>
                  <td>{r.updatedAt}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      ) : null}
    </section>
  );
}

export default MasterImportsPage;
