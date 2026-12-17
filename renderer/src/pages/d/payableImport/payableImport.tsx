import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * D.page.payableImport — 导入应付款明细页面
 *
 * 分层说明（单文件内实现）：
 * - handler: 入参校验 + 编排（validateImportRequest / submitImport）
 * - service: 业务规则（解析行、去重、汇总）
 * - repo: 数据访问（通过类型化 HTTP 客户端调用真实 API，不 mock）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface PayableImportRow {
  /** 供应商编码 */
  supplierCode: string;
  /** 供应商名称 */
  supplierName: string;
  /** 单据号 */
  billNo: string;
  /** 应付款金额（元） */
  amount: number;
  /** 币种 */
  currency: string;
  /** 到期日 YYYY-MM-DD */
  dueDate: string;
}

export interface PayableImportRequest {
  /** 导入批次号（幂等键） */
  batchNo: string;
  /** 明细行 */
  rows: PayableImportRow[];
}

export interface PayableImportResult {
  batchNo: string;
  accepted: number;
  duplicated: number;
  totalAmount: number;
}

export type ErrorCode =
  | 'E_EMPTY_BATCH'
  | 'E_EMPTY_ROWS'
  | 'E_INVALID_ROW'
  | 'E_DUPLICATE_BILL'
  | 'E_NETWORK'
  /** 后端未提供导入写入接口（只读页面），不假装导入成功 */
  | 'SOURCE_MISSING'
  | 'E_SERVER';

export interface ImportError {
  code: ErrorCode;
  message: string;
  rowIndex?: number;
}

export type ImportOutcome =
  | { ok: true; result: PayableImportResult }
  | { ok: false; error: ImportError };

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现） */
export interface HttpClient {
  post<TReq, TRes>(path: string, body: TReq): Promise<TRes>;
}

// ---------------------------------------------------------------------------
// handler: 入参校验
// ---------------------------------------------------------------------------

const BATCH_NO_RE = /^[A-Za-z0-9_-]{4,64}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const CURRENCY_RE = /^[A-Z]{3}$/;

export function validateImportRequest(req: PayableImportRequest): ImportError | null {
  if (!req || typeof req.batchNo !== 'string' || !BATCH_NO_RE.test(req.batchNo)) {
    return { code: 'E_EMPTY_BATCH', message: '批次号非法：需 4-64 位字母/数字/下划线/中划线' };
  }
  if (!Array.isArray(req.rows) || req.rows.length === 0) {
    return { code: 'E_EMPTY_ROWS', message: '导入明细为空' };
  }
  for (let i = 0; i < req.rows.length; i += 1) {
    const row = req.rows[i];
    if (
      !row ||
      typeof row.supplierCode !== 'string' ||
      row.supplierCode.trim() === '' ||
      typeof row.supplierName !== 'string' ||
      row.supplierName.trim() === '' ||
      typeof row.billNo !== 'string' ||
      row.billNo.trim() === '' ||
      typeof row.amount !== 'number' ||
      !Number.isFinite(row.amount) ||
      row.amount <= 0 ||
      typeof row.currency !== 'string' ||
      !CURRENCY_RE.test(row.currency) ||
      typeof row.dueDate !== 'string' ||
      !DATE_RE.test(row.dueDate)
    ) {
      return { code: 'E_INVALID_ROW', message: `第 ${i + 1} 行明细非法`, rowIndex: i };
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// service: 业务规则
// ---------------------------------------------------------------------------

export interface PreparedImport {
  request: PayableImportRequest;
  duplicated: number;
  totalAmount: number;
}

/** 按单据号去重（保留首次出现），并汇总金额 */
export function prepareImport(req: PayableImportRequest): PreparedImport {
  const seen = new Set<string>();
  const rows: PayableImportRow[] = [];
  let duplicated = 0;
  let totalAmount = 0;
  for (const row of req.rows) {
    const key = row.billNo.trim();
    if (seen.has(key)) {
      duplicated += 1;
      continue;
    }
    seen.add(key);
    rows.push({ ...row, billNo: key });
    totalAmount += row.amount;
  }
  return {
    request: { batchNo: req.batchNo, rows },
    duplicated,
    totalAmount: Math.round(totalAmount * 100) / 100,
  };
}

// ---------------------------------------------------------------------------
// repo: 数据访问（真实 API）
// ---------------------------------------------------------------------------

export const PAYABLE_IMPORT_ENDPOINT = '/api/tnet/payable/import';

/**
 * 2026-12-04 实测：`POST /api/tnet/payable/import` 返回
 * `405 METHOD_NOT_ALLOWED — page:GET payable/import expects GET`，
 * 契约只注册了查询（route-aliases），没有导入写入接口。
 * 表单保留但不可提交，页内写明来源缺失；后端补接口后改 true 即恢复。
 */
export const PAYABLE_WRITE_AVAILABLE = false;
export const PAYABLE_WRITE_UNAVAILABLE =
  '后端当前只提供应付款查询接口，未提供导入写入接口（来源缺失）——导入表单暂不可提交。';

export async function postPayableImport(
  client: HttpClient,
  req: PayableImportRequest,
): Promise<PayableImportResult> {
  return client.post<PayableImportRequest, PayableImportResult>(PAYABLE_IMPORT_ENDPOINT, req);
}

// ---------------------------------------------------------------------------
// handler: 编排
// ---------------------------------------------------------------------------

export async function submitImport(
  client: HttpClient,
  req: PayableImportRequest,
): Promise<ImportOutcome> {
  const invalid = validateImportRequest(req);
  if (invalid) {
    return { ok: false, error: invalid };
  }
  const prepared = prepareImport(req);
  if (prepared.request.rows.length === 0) {
    return { ok: false, error: { code: 'E_DUPLICATE_BILL', message: '全部明细均为重复单据号' } };
  }
  try {
    const result = await postPayableImport(client, prepared.request);
    return {
      ok: true,
      result: {
        batchNo: result.batchNo || prepared.request.batchNo,
        accepted: typeof result.accepted === 'number' ? result.accepted : prepared.request.rows.length,
        duplicated: (typeof result.duplicated === 'number' ? result.duplicated : 0) + prepared.duplicated,
        totalAmount:
          typeof result.totalAmount === 'number' ? result.totalAmount : prepared.totalAmount,
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: { code: 'E_NETWORK', message: `导入失败：${message}` } };
  }
}

// ---------------------------------------------------------------------------
// 解析：CSV 文本 -> 明细行（界面粘贴导入）
// ---------------------------------------------------------------------------

export function parseCsv(text: string): PayableImportRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l !== '');
  const rows: PayableImportRow[] = [];
  for (const line of lines) {
    const cells = line.split(',').map((c) => c.trim());
    if (cells.length < 6) {
      continue;
    }
    const [supplierCode, supplierName, billNo, amountRaw, currency, dueDate] = cells;
    rows.push({
      supplierCode,
      supplierName,
      billNo,
      amount: Number(amountRaw),
      currency,
      dueDate,
    });
  }
  return rows;
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface PayableImportPageProps {
  client: HttpClient;
}

export function PayableImportPage({ client }: PayableImportPageProps): React.ReactElement {
  const [batchNo, setBatchNo] = useState<string>(() => `B${Date.now()}`);
  const [csvText, setCsvText] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [outcome, setOutcome] = useState<ImportOutcome | null>(null);

  const rows = useMemo(() => parseCsv(csvText), [csvText]);

  const onBatchNoChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setBatchNo(e.target.value);
  }, []);

  const onCsvChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setCsvText(e.target.value);
  }, []);

  const onSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (submitting) {
        return;
      }
      if (!PAYABLE_WRITE_AVAILABLE) {
        setOutcome({ ok: false, error: { code: 'SOURCE_MISSING', message: PAYABLE_WRITE_UNAVAILABLE } });
        return;
      }
      setSubmitting(true);
      const res = await submitImport(client, { batchNo, rows });
      setOutcome(res);
      setSubmitting(false);
    },
    [batchNo, client, rows, submitting],
  );

  useEffect(() => {
    // 页面挂载探活标记，供自动化探活脚本识别
    if (typeof document !== 'undefined') {
      document.body.setAttribute('data-page', 'd.payableImport');
    }
  }, []);

  return (
    <div className="page-payable-import" data-testid="page-payable-import">

      <ProtoPage
        eyebrow="FIN-06 / 导入应付款明细"
        title="导入应付款明细"
        hint={
          <>
            粘贴 CSV 导入应付款：<strong>供应商编码,供应商名称,单据号,金额,币种,到期日</strong>。
            导入只登记「欠了谁、欠多少、什么时候到期」，付款与核销不在这页——那是两件事。
          </>
        }
        tabs={[
          { label: '应付款导入（本步骤）', path: '/page/payable-import', current: true },
          { label: '采购到货差异', path: '/page/purchase-arrival-difference-workspace' },
          { label: '发票与结算单核对', path: '/page/invoice-match' },
          { label: '客户期初余额', path: '/page/opening-balance' },
        ]}
        steps={[
          { title: '采购到货', owner: '收货岗' },
          { title: '发票核对', owner: '财务' },
          { title: '应付款登记', owner: '财务', state: 'current' },
          { title: '付款', owner: '出纳' },
          { title: '核销', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '解析行数', value: `${rows.length} 行`, tone: 'blue' },
              { label: '批次号', value: batchNo || '未填' },
              {
                label: '导入结果',
                value: outcome === null ? '未导入' : outcome.ok ? '成功' : '失败',
                tone: outcome === null ? 'plain' : outcome.ok ? 'green' : 'amber',
              },
            ]}
          />
        }
      >
        <ProtoSection title="导入应付款" bleed={false} meta="CSV 粘贴">
      {!PAYABLE_WRITE_AVAILABLE && (
        <p className="source-missing-note" data-testid="payable-write-unavailable">
          {PAYABLE_WRITE_UNAVAILABLE}
        </p>
      )}
      <form onSubmit={onSubmit} className="import-form">
        <label className="field">
          <span>批次号</span>
          <input
            type="text"
            name="batchNo"
            value={batchNo}
            onChange={onBatchNoChange}
            data-testid="input-batch-no"
          />
        </label>
        <label className="field">
          <span>明细数据</span>
          <textarea
            name="csvText"
            value={csvText}
            onChange={onCsvChange}
            rows={10}
            data-testid="input-csv"
          />
        </label>
        <div className="summary" data-testid="summary">
          解析行数：{rows.length}
        </div>
        <button
          type="submit"
          disabled={!PAYABLE_WRITE_AVAILABLE || submitting}
          data-testid="btn-submit"
          title={PAYABLE_WRITE_AVAILABLE ? undefined : PAYABLE_WRITE_UNAVAILABLE}
        >
          {submitting ? '导入中…' : `导入${PAYABLE_WRITE_AVAILABLE ? '' : '（后端未提供接口）'}`}
        </button>
      </form>
        </ProtoSection>
      {outcome && outcome.ok && (
        <ProtoSection title="导入成功" meta={outcome.result.batchNo} bleed={false}>
          <div data-testid="result-ok">
            <ul>
              <li>批次号：{outcome.result.batchNo}</li>
              <li>接收行数：{outcome.result.accepted}</li>
              <li>重复行数：{outcome.result.duplicated}</li>
              <li>合计金额：{outcome.result.totalAmount}</li>
            </ul>
          </div>
        </ProtoSection>
      )}
      {outcome && !outcome.ok && (
        <ProtoSection title="导入失败" meta={outcome.error.code} bleed={false}>
          <div data-testid="result-error">
            <p>
              [{outcome.error.code}] {outcome.error.message}
            </p>
          </div>
        </ProtoSection>
      )}

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>重复行会被识别，不会重复记账。</strong> 同一单据号重复导入会记成「重复行数」，不会把应付款翻倍——这靠单据号唯一，所以单据号不能凑数。
          </p>
          <p>
            <strong>导入只是登记，不是付款。</strong> 登记之后还有付款与核销两步。把「导入成功」当成「钱付了」是这类页最常见的误读。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default PayableImportPage;
