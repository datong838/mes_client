import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

export interface PrintFallbackRecord {
  id: string;
  reportDate: string;
  line: string;
  productName: string;
  plannedQty: number;
  actualQty: number;
  status: 'draft' | 'submitted' | 'confirmed';
  fallbackReason: string;
  updatedAt: string;
}

export interface PrintFallbackApi {
  list(params: { reportDate: string }): Promise<PrintFallbackRecord[]>;
  submit(payload: { reportDate: string; line: string; productName: string; plannedQty: number; actualQty: number; fallbackReason: string }): Promise<PrintFallbackRecord>;
}

export type PrintFallbackErrorCode =
  | 'INVALID_REPORT_DATE'
  | 'INVALID_LINE'
  | 'INVALID_PRODUCT_NAME'
  | 'INVALID_QTY'
  | 'INVALID_REASON'
  | 'DUPLICATE_SUBMIT'
  | 'API_ERROR';

export class PrintFallbackError extends Error {
  readonly code: PrintFallbackErrorCode;
  constructor(code: PrintFallbackErrorCode, message: string) {
    super(message);
    this.name = 'PrintFallbackError';
    this.code = code;
  }
}

export interface PrintFallbackFormInput {
  reportDate: string;
  line: string;
  productName: string;
  plannedQty: string;
  actualQty: string;
  fallbackReason: string;
}

export interface ValidatedPrintFallbackInput {
  reportDate: string;
  line: string;
  productName: string;
  plannedQty: number;
  actualQty: number;
  fallbackReason: string;
}

const REPORT_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateFormInput(input: PrintFallbackFormInput): ValidatedPrintFallbackInput {
  const reportDate = input.reportDate.trim();
  if (!REPORT_DATE_RE.test(reportDate)) {
    throw new PrintFallbackError('INVALID_REPORT_DATE', '生产日期格式必须为 YYYY-MM-DD');
  }
  const line = input.line.trim();
  if (line.length === 0) {
    throw new PrintFallbackError('INVALID_LINE', '产线不能为空');
  }
  const productName = input.productName.trim();
  if (productName.length === 0) {
    throw new PrintFallbackError('INVALID_PRODUCT_NAME', '产品名称不能为空');
  }
  const plannedQty = Number(input.plannedQty);
  const actualQty = Number(input.actualQty);
  if (!Number.isFinite(plannedQty) || !Number.isFinite(actualQty) || plannedQty < 0 || actualQty < 0) {
    throw new PrintFallbackError('INVALID_QTY', '计划数量与实际数量必须为非负数字');
  }
  const fallbackReason = input.fallbackReason.trim();
  if (fallbackReason.length === 0) {
    throw new PrintFallbackError('INVALID_REASON', '补打原因不能为空');
  }
  return { reportDate, line, productName, plannedQty, actualQty, fallbackReason };
}

export function buildSubmitKey(input: ValidatedPrintFallbackInput): string {
  return [input.reportDate, input.line, input.productName, input.plannedQty, input.actualQty, input.fallbackReason].join('|');
}

export interface PrintFallbackService {
  load(reportDate: string): Promise<PrintFallbackRecord[]>;
  submit(input: PrintFallbackFormInput): Promise<PrintFallbackRecord>;
}

export function createPrintFallbackService(api: PrintFallbackApi): PrintFallbackService {
  const submittedKeys = new Set<string>();
  return {
    async load(reportDate: string): Promise<PrintFallbackRecord[]> {
      const normalized = reportDate.trim();
      if (!REPORT_DATE_RE.test(normalized)) {
        throw new PrintFallbackError('INVALID_REPORT_DATE', '生产日期格式必须为 YYYY-MM-DD');
      }
      try {
        return await api.list({ reportDate: normalized });
      } catch (err) {
        throw new PrintFallbackError('API_ERROR', err instanceof Error ? err.message : '加载生产日报失败');
      }
    },
    async submit(input: PrintFallbackFormInput): Promise<PrintFallbackRecord> {
      const validated = validateFormInput(input);
      const key = buildSubmitKey(validated);
      if (submittedKeys.has(key)) {
        throw new PrintFallbackError('DUPLICATE_SUBMIT', '该补打记录已提交，请勿重复提交');
      }
      submittedKeys.add(key);
      try {
        return await api.submit(validated);
      } catch (err) {
        submittedKeys.delete(key);
        throw new PrintFallbackError('API_ERROR', err instanceof Error ? err.message : '提交补打记录失败');
      }
    },
  };
}

export interface PrintFallbackPageProps {
  api: PrintFallbackApi;
  initialReportDate?: string;
}

const EMPTY_FORM: PrintFallbackFormInput = {
  reportDate: '',
  line: '',
  productName: '',
  plannedQty: '',
  actualQty: '',
  fallbackReason: '',
};

export function PrintFallbackPage(props: PrintFallbackPageProps): React.ReactElement {
  const { api, initialReportDate } = props;
  const service = useMemo(() => createPrintFallbackService(api), [api]);
  const [reportDate, setReportDate] = useState<string>(initialReportDate ?? '');
  const [records, setRecords] = useState<PrintFallbackRecord[]>([]);
  const [form, setForm] = useState<PrintFallbackFormInput>({ ...EMPTY_FORM, reportDate: initialReportDate ?? '' });
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [notice, setNotice] = useState<string>('');

  const reload = useCallback(async (date: string): Promise<void> => {
    if (date.trim().length === 0) {
      return;
    }
    setLoading(true);
    setError('');
    try {
      const list = await service.load(date);
      setRecords(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [service]);

  useEffect(() => {
    void reload(reportDate);
  }, [reload, reportDate]);

  const onFieldChange = useCallback((field: keyof PrintFallbackFormInput, value: string): void => {
    setForm((prev) => ({ ...prev, [field]: value }));
  }, []);

  const onSubmit = useCallback(async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setError('');
    setNotice('');
    try {
      const created = await service.submit(form);
      setNotice(`补打记录已提交：${created.id}`);
      setForm({ ...EMPTY_FORM, reportDate: form.reportDate });
      await reload(form.reportDate);
    } catch (err) {
      if (err instanceof PrintFallbackError) {
        setError(`[${err.code}] ${err.message}`);
      } else {
        setError(err instanceof Error ? err.message : '提交失败');
      }
    }
  }, [form, reload, service]);

  return (
    <div className="page-print-fallback" data-testid="page-print-fallback">
      <header className="page-print-fallback__header">
        <h1>生产日报 · 补打</h1>
        <div className="page-print-fallback__filter">
          <label htmlFor="pf-report-date">生产日期</label>
          <input
            id="pf-report-date"
            data-testid="pf-report-date"
            value={reportDate}
            placeholder="YYYY-MM-DD"
            onChange={(e) => setReportDate(e.target.value)}
          />
          <button type="button" data-testid="pf-reload" onClick={() => void reload(reportDate)}>
            刷新
          </button>
        </div>
      </header>

      {error.length > 0 ? (
        <div className="page-print-fallback__error" role="alert" data-testid="pf-error">
          {error}
        </div>
      ) : null}
      {notice.length > 0 ? (
        <div className="page-print-fallback__notice" data-testid="pf-notice">
          {notice}
        </div>
      ) : null}

      <section className="page-print-fallback__list">
        <h2>补打记录</h2>
        {loading ? <p data-testid="pf-loading">加载中…</p> : null}
        {!loading && records.length === 0 ? <p data-testid="pf-empty">暂无补打记录</p> : null}
        {records.length > 0 ? (
          <table data-testid="pf-table">
            <thead>
              <tr>
                <th>生产日期</th>
                <th>产线</th>
                <th>产品</th>
                <th>计划</th>
                <th>实际</th>
                <th>状态</th>
                <th>补打原因</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id} data-testid={`pf-row-${r.id}`}>
                  <td>{r.reportDate}</td>
                  <td>{r.line}</td>
                  <td>{r.productName}</td>
                  <td>{r.plannedQty}</td>
                  <td>{r.actualQty}</td>
                  <td>{statusLabel(r.status)}</td>
                  <td>{r.fallbackReason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </section>

      <section className="page-print-fallback__form">
        <h2>新增补打</h2>
        <form onSubmit={(e) => void onSubmit(e)} data-testid="pf-form">
          <label htmlFor="pf-line">产线</label>
          <input id="pf-line" data-testid="pf-line" value={form.line} onChange={(e) => onFieldChange('line', e.target.value)} />
          <label htmlFor="pf-product">产品名称</label>
          <input id="pf-product" data-testid="pf-product" value={form.productName} onChange={(e) => onFieldChange('productName', e.target.value)} />
          <label htmlFor="pf-planned">计划数量</label>
          <input id="pf-planned" data-testid="pf-planned" value={form.plannedQty} onChange={(e) => onFieldChange('plannedQty', e.target.value)} />
          <label htmlFor="pf-actual">实际数量</label>
          <input id="pf-actual" data-testid="pf-actual" value={form.actualQty} onChange={(e) => onFieldChange('actualQty', e.target.value)} />
          <label htmlFor="pf-reason">补打原因</label>
          <input id="pf-reason" data-testid="pf-reason" value={form.fallbackReason} onChange={(e) => onFieldChange('fallbackReason', e.target.value)} />
          <button type="submit" data-testid="pf-submit">提交</button>
        </form>
      </section>
    </div>
  );
}

export default PrintFallbackPage;
