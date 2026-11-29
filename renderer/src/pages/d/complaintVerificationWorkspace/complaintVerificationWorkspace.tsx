import React, { useCallback, useEffect, useMemo, useState } from 'react';

export type ComplaintMeasureStatus = 'pending' | 'effective' | 'ineffective';

export interface ComplaintMeasure {
  id: string;
  complaintNo: string;
  customer: string;
  measure: string;
  owner: string;
  dueDate: string;
  status: ComplaintMeasureStatus;
  verificationNote: string;
  updatedAt: string;
}

export interface VerificationUpdate {
  id: string;
  status: ComplaintMeasureStatus;
  verificationNote: string;
}

export interface ApiResult<T> {
  ok: boolean;
  code: string;
  message: string;
  data: T;
}

export interface ComplaintVerificationApi {
  listMeasures(): Promise<ApiResult<ComplaintMeasure[]>>;
  verifyMeasure(update: VerificationUpdate): Promise<ApiResult<ComplaintMeasure>>;
}

export const ERROR_CODES = {
  INVALID_INPUT: 'E_INVALID_INPUT',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  NOT_FOUND: 'E_NOT_FOUND',
  NETWORK: 'E_NETWORK',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export interface ValidationIssue {
  field: string;
  message: string;
}

export interface ValidationResult {
  ok: boolean;
  code: ErrorCode | null;
  issues: ValidationIssue[];
}

const STATUS_VALUES: readonly ComplaintMeasureStatus[] = ['pending', 'effective', 'ineffective'];

const STATUS_LABELS: Record<ComplaintMeasureStatus, string> = {
  pending: '待核对',
  effective: '措施有效',
  ineffective: '措施无效',
};

export function validateVerificationUpdate(input: unknown): ValidationResult {
  const issues: ValidationIssue[] = [];
  if (typeof input !== 'object' || input === null) {
    return { ok: false, code: ERROR_CODES.INVALID_INPUT, issues: [{ field: 'body', message: '请求体必须是对象' }] };
  }
  const candidate = input as Record<string, unknown>;
  const id = candidate.id;
  if (typeof id !== 'string' || id.trim().length === 0) {
    issues.push({ field: 'id', message: '措施 ID 不能为空' });
  }
  const status = candidate.status;
  if (typeof status !== 'string' || !STATUS_VALUES.includes(status as ComplaintMeasureStatus)) {
    issues.push({ field: 'status', message: '核对状态非法' });
  }
  const note = candidate.verificationNote;
  if (typeof note !== 'string' || note.trim().length === 0) {
    issues.push({ field: 'verificationNote', message: '核对说明不能为空' });
  } else if (note.length > 500) {
    issues.push({ field: 'verificationNote', message: '核对说明不能超过 500 字' });
  }
  if (issues.length > 0) {
    return { ok: false, code: ERROR_CODES.INVALID_INPUT, issues };
  }
  return { ok: true, code: null, issues: [] };
}

export interface ComplaintVerificationWorkspaceProps {
  api: ComplaintVerificationApi;
}

export function ComplaintVerificationWorkspace(props: ComplaintVerificationWorkspaceProps): JSX.Element {
  const { api } = props;
  const [measures, setMeasures] = useState<ComplaintMeasure[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [status, setStatus] = useState<ComplaintMeasureStatus>('effective');
  const [note, setNote] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [message, setMessage] = useState<string | null>(null);
  const [submittedKeys, setSubmittedKeys] = useState<Record<string, true>>({});

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.listMeasures();
      if (!result.ok) {
        setError(`${result.code}: ${result.message}`);
        setMeasures([]);
      } else {
        setMeasures(result.data);
      }
    } catch (err) {
      setError(`${ERROR_CODES.NETWORK}: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const selected = useMemo<ComplaintMeasure | null>(
    () => measures.find((item) => item.id === selectedId) ?? null,
    [measures, selectedId],
  );

  const onSelect = useCallback((item: ComplaintMeasure): void => {
    setSelectedId(item.id);
    setStatus(item.status === 'pending' ? 'effective' : item.status);
    setNote(item.verificationNote);
    setMessage(null);
  }, []);

  const onSubmit = useCallback(async (): Promise<void> => {
    if (selected === null) {
      setMessage(`${ERROR_CODES.INVALID_INPUT}: 请先选择一条客诉措施`);
      return;
    }
    const payload: VerificationUpdate = { id: selected.id, status, verificationNote: note };
    const validation = validateVerificationUpdate(payload);
    if (!validation.ok) {
      setMessage(`${validation.code}: ${validation.issues.map((i) => i.message).join('；')}`);
      return;
    }
    const dedupeKey = `${payload.id}|${payload.status}|${payload.verificationNote}`;
    if (submittedKeys[dedupeKey] === true) {
      setMessage(`${ERROR_CODES.DUPLICATE_SUBMIT}: 相同核对结果已提交，请勿重复提交`);
      return;
    }
    setSubmitting(true);
    setMessage(null);
    try {
      const result = await api.verifyMeasure(payload);
      if (!result.ok) {
        setMessage(`${result.code}: ${result.message}`);
        return;
      }
      setSubmittedKeys((prev) => ({ ...prev, [dedupeKey]: true }));
      setMeasures((prev) => prev.map((item) => (item.id === result.data.id ? result.data : item)));
      setMessage('核对结果已保存');
    } catch (err) {
      setMessage(`${ERROR_CODES.NETWORK}: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setSubmitting(false);
    }
  }, [api, note, selected, status, submittedKeys]);

  return (
    <div className="complaint-verification-workspace" data-testid="complaint-verification-workspace">
      <header className="cvw-header">
        <h1>客诉措施效果核对</h1>
        <button type="button" onClick={() => void load()} disabled={loading}>
          刷新
        </button>
      </header>
      {error !== null ? (
        <div className="cvw-error" role="alert">
          {error}
        </div>
      ) : null}
      {loading ? <div className="cvw-loading">加载中…</div> : null}
      <div className="cvw-body">
        <table className="cvw-table">
          <thead>
            <tr>
              <th>客诉单号</th>
              <th>客户</th>
              <th>措施</th>
              <th>责任人</th>
              <th>截止日期</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            {measures.map((item) => (
              <tr
                key={item.id}
                className={item.id === selectedId ? 'cvw-row cvw-row-selected' : 'cvw-row'}
                onClick={() => onSelect(item)}
              >
                <td>{item.complaintNo}</td>
                <td>{item.customer}</td>
                <td>{item.measure}</td>
                <td>{item.owner}</td>
                <td>{item.dueDate}</td>
                <td>{STATUS_LABELS[item.status]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <section className="cvw-panel">
          <h2>核对结果</h2>
          {selected === null ? (
            <p className="cvw-hint">请选择左侧一条客诉措施进行核对。</p>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void onSubmit();
              }}
            >
              <div className="cvw-field">
                <label htmlFor="cvw-status">核对结论</label>
                <select
                  id="cvw-status"
                  value={status}
                  onChange={(event) => setStatus(event.target.value as ComplaintMeasureStatus)}
                >
                  <option value="effective">措施有效</option>
                  <option value="ineffective">措施无效</option>
                  <option value="pending">待核对</option>
                </select>
              </div>
              <div className="cvw-field">
                <label htmlFor="cvw-note">核对说明</label>
                <textarea
                  id="cvw-note"
                  value={note}
                  maxLength={500}
                  onChange={(event) => setNote(event.target.value)}
                />
              </div>
              <button type="submit" disabled={submitting}>
                {submitting ? '提交中…' : '提交核对'}
              </button>
            </form>
          )}
          {message !== null ? (
            <div className="cvw-message" role="status">
              {message}
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}

export default ComplaintVerificationWorkspace;
