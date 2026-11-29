import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface BomRevisionLine {
  lineId: string;
  partNo: string;
  partName: string;
  spec: string;
  quantity: number;
  unit: string;
}

export interface BomRevision {
  revisionId: string;
  revisionCode: string;
  productCode: string;
  productName: string;
  status: 'DRAFT' | 'RELEASED' | 'OBSOLETE';
  effectiveDate: string;
  lines: BomRevisionLine[];
}

export interface EngineeringChangePreviewApi {
  getBomRevision(revisionId: string): Promise<BomRevision>;
}

export interface EngineeringChangePreviewProps {
  api: EngineeringChangePreviewApi;
  baseRevisionId: string;
  targetRevisionId: string;
}

export type DiffKind = 'ADDED' | 'REMOVED' | 'MODIFIED' | 'UNCHANGED';

export interface LineDiff {
  partNo: string;
  partName: string;
  kind: DiffKind;
  baseQuantity: number | null;
  targetQuantity: number | null;
  baseSpec: string | null;
  targetSpec: string | null;
}

export type PreviewState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; code: string; message: string }
  | { status: 'ready'; base: BomRevision; target: BomRevision; diffs: LineDiff[] };

export class EngineeringChangePreviewError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'EngineeringChangePreviewError';
    this.code = code;
  }
}

export function validateRevisionId(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new EngineeringChangePreviewError('E_INVALID_ARGUMENT', `${field} 必须为非空字符串`);
  }
  return value.trim();
}

export function computeLineDiffs(base: BomRevision, target: BomRevision): LineDiff[] {
  const baseMap = new Map<string, BomRevisionLine>();
  for (const line of base.lines) {
    baseMap.set(line.partNo, line);
  }
  const targetMap = new Map<string, BomRevisionLine>();
  for (const line of target.lines) {
    targetMap.set(line.partNo, line);
  }

  const partNos = new Set<string>([...baseMap.keys(), ...targetMap.keys()]);
  const diffs: LineDiff[] = [];
  for (const partNo of partNos) {
    const b = baseMap.get(partNo);
    const t = targetMap.get(partNo);
    if (b && !t) {
      diffs.push({
        partNo,
        partName: b.partName,
        kind: 'REMOVED',
        baseQuantity: b.quantity,
        targetQuantity: null,
        baseSpec: b.spec,
        targetSpec: null,
      });
    } else if (!b && t) {
      diffs.push({
        partNo,
        partName: t.partName,
        kind: 'ADDED',
        baseQuantity: null,
        targetQuantity: t.quantity,
        baseSpec: null,
        targetSpec: t.spec,
      });
    } else if (b && t) {
      const changed = b.quantity !== t.quantity || b.spec !== t.spec;
      diffs.push({
        partNo,
        partName: t.partName,
        kind: changed ? 'MODIFIED' : 'UNCHANGED',
        baseQuantity: b.quantity,
        targetQuantity: t.quantity,
        baseSpec: b.spec,
        targetSpec: t.spec,
      });
    }
  }
  diffs.sort((a, b) => a.partNo.localeCompare(b.partNo));
  return diffs;
}

export async function loadPreview(
  api: EngineeringChangePreviewApi,
  baseRevisionId: string,
  targetRevisionId: string,
): Promise<{ base: BomRevision; target: BomRevision; diffs: LineDiff[] }> {
  const baseId = validateRevisionId(baseRevisionId, 'baseRevisionId');
  const targetId = validateRevisionId(targetRevisionId, 'targetRevisionId');
  if (baseId === targetId) {
    throw new EngineeringChangePreviewError('E_SAME_REVISION', '基准版本与目标版本不能相同');
  }
  const [base, target] = await Promise.all([
    api.getBomRevision(baseId),
    api.getBomRevision(targetId),
  ]);
  if (!base || !target) {
    throw new EngineeringChangePreviewError('E_NOT_FOUND', '未找到对应的 BOM 版本');
  }
  return { base, target, diffs: computeLineDiffs(base, target) };
}

const KIND_LABEL: Record<DiffKind, string> = {
  ADDED: '新增',
  REMOVED: '删除',
  MODIFIED: '变更',
  UNCHANGED: '未变',
};

const KIND_COLOR: Record<DiffKind, string> = {
  ADDED: '#1a7f37',
  REMOVED: '#cf222e',
  MODIFIED: '#9a6700',
  UNCHANGED: '#57606a',
};

export function EngineeringChangePreview(props: EngineeringChangePreviewProps): React.ReactElement {
  const { api, baseRevisionId, targetRevisionId } = props;
  const [state, setState] = useState<PreviewState>({ status: 'idle' });

  const run = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const result = await loadPreview(api, baseRevisionId, targetRevisionId);
      setState({ status: 'ready', ...result });
    } catch (err) {
      if (err instanceof EngineeringChangePreviewError) {
        setState({ status: 'error', code: err.code, message: err.message });
      } else {
        const message = err instanceof Error ? err.message : String(err);
        setState({ status: 'error', code: 'E_UNKNOWN', message });
      }
    }
  }, [api, baseRevisionId, targetRevisionId]);

  useEffect(() => {
    void run();
  }, [run]);

  const summary = useMemo(() => {
    if (state.status !== 'ready') {
      return { added: 0, removed: 0, modified: 0, unchanged: 0 };
    }
    const acc = { added: 0, removed: 0, modified: 0, unchanged: 0 };
    for (const d of state.diffs) {
      if (d.kind === 'ADDED') acc.added += 1;
      else if (d.kind === 'REMOVED') acc.removed += 1;
      else if (d.kind === 'MODIFIED') acc.modified += 1;
      else acc.unchanged += 1;
    }
    return acc;
  }, [state]);

  return (
    <div className="engineering-change-preview" data-testid="engineering-change-preview">
      <header className="ecp-header">
        <h1>工程规格变更对照</h1>
        <div className="ecp-revisions">
          <span data-testid="ecp-base-revision">基准版本：{baseRevisionId}</span>
          <span data-testid="ecp-target-revision">目标版本：{targetRevisionId}</span>
        </div>
      </header>

      {state.status === 'loading' && (
        <div className="ecp-loading" data-testid="ecp-loading">
          加载中…
        </div>
      )}

      {state.status === 'error' && (
        <div className="ecp-error" data-testid="ecp-error" role="alert">
          <strong>{state.code}</strong> {state.message}
          <button type="button" onClick={() => void run()}>
            重试
          </button>
        </div>
      )}

      {state.status === 'ready' && (
        <section className="ecp-body">
          <div className="ecp-summary" data-testid="ecp-summary">
            <span>新增 {summary.added}</span>
            <span>删除 {summary.removed}</span>
            <span>变更 {summary.modified}</span>
            <span>未变 {summary.unchanged}</span>
          </div>
          <table className="ecp-table" data-testid="ecp-table">
            <thead>
              <tr>
                <th>物料号</th>
                <th>名称</th>
                <th>类型</th>
                <th>基准数量</th>
                <th>目标数量</th>
                <th>基准规格</th>
                <th>目标规格</th>
              </tr>
            </thead>
            <tbody>
              {state.diffs.map((d) => (
                <tr key={d.partNo} data-testid={`ecp-row-${d.partNo}`} data-kind={d.kind}>
                  <td>{d.partNo}</td>
                  <td>{d.partName}</td>
                  <td style={{ color: KIND_COLOR[d.kind] }}>{KIND_LABEL[d.kind]}</td>
                  <td>{d.baseQuantity === null ? '-' : d.baseQuantity}</td>
                  <td>{d.targetQuantity === null ? '-' : d.targetQuantity}</td>
                  <td>{d.baseSpec === null ? '-' : d.baseSpec}</td>
                  <td>{d.targetSpec === null ? '-' : d.targetSpec}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}

export default EngineeringChangePreview;
