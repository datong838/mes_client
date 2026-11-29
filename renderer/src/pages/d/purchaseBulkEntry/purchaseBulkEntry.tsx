import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.purchaseBulkEntry
 * 采购明细批量录入页面。
 *
 * 分层说明（单文件内实现）：
 *  - handler: 入参校验 + 编排（validateLine / submitBulk）
 *  - service: 业务规则（行合并、幂等键生成、汇总计算）
 *  - repo:    数据访问（通过类型化 HTTP 客户端调用真 API，不 mock）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface PurchaseLineInput {
  /** 物料编码 */
  materialCode: string;
  /** 物料名称 */
  materialName: string;
  /** 数量（> 0） */
  quantity: number;
  /** 单价（>= 0） */
  unitPrice: number;
  /** 单位 */
  unit: string;
  /** 供应商编码（可选） */
  supplierCode?: string;
}

export interface PurchaseLine extends PurchaseLineInput {
  /** 行号，从 1 开始 */
  lineNo: number;
  /** 行金额 = quantity * unitPrice */
  amount: number;
}

export interface BulkEntryRequest {
  /** 幂等键，重复提交同一键不会重复创建 */
  idempotencyKey: string;
  /** 采购单标题 */
  title: string;
  /** 明细行 */
  lines: PurchaseLineInput[];
}

export interface BulkEntryResult {
  purchaseOrderId: string;
  lineCount: number;
  totalAmount: number;
  /** 是否命中幂等（true 表示重复提交，返回已存在单据） */
  idempotentReplay: boolean;
}

export type ErrorCode =
  | 'E_TITLE_REQUIRED'
  | 'E_NO_LINES'
  | 'E_MATERIAL_REQUIRED'
  | 'E_QUANTITY_INVALID'
  | 'E_UNIT_PRICE_INVALID'
  | 'E_UNIT_REQUIRED'
  | 'E_DUPLICATE_MATERIAL'
  | 'E_IDEMPOTENCY_KEY_REQUIRED'
  | 'E_NETWORK';

export class BulkEntryError extends Error {
  public readonly code: ErrorCode;
  public readonly lineNo?: number;

  constructor(code: ErrorCode, message: string, lineNo?: number) {
    super(message);
    this.name = 'BulkEntryError';
    this.code = code;
    if (lineNo !== undefined) {
      this.lineNo = lineNo;
    }
  }
}

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（真 API，不 mock）
// ---------------------------------------------------------------------------

export interface HttpClient {
  post<TReq, TRes>(path: string, body: TReq): Promise<TRes>;
}

/** 默认客户端：走 renderer 注入的全局 fetch（Electron preload 已暴露 fetch 代理）。 */
export const defaultHttpClient: HttpClient = {
  async post<TReq, TRes>(path: string, body: TReq): Promise<TRes> {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      throw new BulkEntryError('E_NETWORK', `HTTP ${res.status} ${res.statusText}`);
    }
    return (await res.json()) as TRes;
  },
};

// ---------------------------------------------------------------------------
// service: 业务规则
// ---------------------------------------------------------------------------

export function computeAmount(quantity: number, unitPrice: number): number {
  // 保留两位小数，避免浮点误差
  return Math.round(quantity * unitPrice * 100) / 100;
}

export function toPurchaseLines(inputs: PurchaseLineInput[]): PurchaseLine[] {
  return inputs.map((input, idx) => ({
    ...input,
    lineNo: idx + 1,
    amount: computeAmount(input.quantity, input.unitPrice),
  }));
}

export function computeTotalAmount(lines: PurchaseLine[]): number {
  const sum = lines.reduce((acc, line) => acc + line.amount, 0);
  return Math.round(sum * 100) / 100;
}

/** 生成幂等键：同一份草稿内容 + 时间窗口内保持稳定。 */
export function buildIdempotencyKey(title: string, lines: PurchaseLineInput[]): string {
  const payload = JSON.stringify({
    title: title.trim(),
    lines: lines.map((l) => [
      l.materialCode.trim(),
      l.quantity,
      l.unitPrice,
      l.unit.trim(),
      (l.supplierCode ?? '').trim(),
    ]),
  });
  // 简单稳定哈希（FNV-1a 32bit），足够做幂等键
  let hash = 0x811c9dc5;
  for (let i = 0; i < payload.length; i += 1) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `pbe-${hash.toString(16).padStart(8, '0')}`;
}

// ---------------------------------------------------------------------------
// handler: 入参校验 + 编排
// ---------------------------------------------------------------------------

export function validateLine(line: PurchaseLineInput, lineNo: number): void {
  if (!line.materialCode || line.materialCode.trim() === '') {
    throw new BulkEntryError('E_MATERIAL_REQUIRED', `第 ${lineNo} 行物料编码必填`, lineNo);
  }
  if (!Number.isFinite(line.quantity) || line.quantity <= 0) {
    throw new BulkEntryError('E_QUANTITY_INVALID', `第 ${lineNo} 行数量必须大于 0`, lineNo);
  }
  if (!Number.isFinite(line.unitPrice) || line.unitPrice < 0) {
    throw new BulkEntryError('E_UNIT_PRICE_INVALID', `第 ${lineNo} 行单价不能为负`, lineNo);
  }
  if (!line.unit || line.unit.trim() === '') {
    throw new BulkEntryError('E_UNIT_REQUIRED', `第 ${lineNo} 行单位必填`, lineNo);
  }
}

export function validateRequest(req: BulkEntryRequest): void {
  if (!req.idempotencyKey || req.idempotencyKey.trim() === '') {
    throw new BulkEntryError('E_IDEMPOTENCY_KEY_REQUIRED', '幂等键必填');
  }
  if (!req.title || req.title.trim() === '') {
    throw new BulkEntryError('E_TITLE_REQUIRED', '采购单标题必填');
  }
  if (!Array.isArray(req.lines) || req.lines.length === 0) {
    throw new BulkEntryError('E_NO_LINES', '至少需要一条采购明细');
  }
  const seen = new Set<string>();
  req.lines.forEach((line, idx) => {
    validateLine(line, idx + 1);
    const key = line.materialCode.trim().toUpperCase();
    if (seen.has(key)) {
      throw new BulkEntryError('E_DUPLICATE_MATERIAL', `第 ${idx + 1} 行物料编码重复: ${line.materialCode}`, idx + 1);
    }
    seen.add(key);
  });
}

/** 提交批量采购明细到真 API。 */
export async function submitBulkEntry(
  client: HttpClient,
  req: BulkEntryRequest,
): Promise<BulkEntryResult> {
  validateRequest(req);
  const lines = toPurchaseLines(req.lines);
  const totalAmount = computeTotalAmount(lines);
  const res = await client.post<BulkEntryRequest, BulkEntryResult>(
    '/api/purchase/bulkEntry',
    req,
  );
  return {
    purchaseOrderId: res.purchaseOrderId,
    lineCount: res.lineCount,
    totalAmount: res.totalAmount ?? totalAmount,
    idempotentReplay: res.idempotentReplay === true,
  };
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface PurchaseBulkEntryPageProps {
  /** 注入的 HTTP 客户端，默认使用全局 fetch */
  client?: HttpClient;
}

const emptyLine = (): PurchaseLineInput => ({
  materialCode: '',
  materialName: '',
  quantity: 1,
  unitPrice: 0,
  unit: 'PCS',
  supplierCode: '',
});

export const PurchaseBulkEntryPage: React.FC<PurchaseBulkEntryPageProps> = ({ client }) => {
  const http = client ?? defaultHttpClient;
  const [title, setTitle] = useState('');
  const [lines, setLines] = useState<PurchaseLineInput[]>([emptyLine()]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BulkEntryResult | null>(null);

  const previewLines = useMemo(() => toPurchaseLines(lines), [lines]);
  const totalAmount = useMemo(() => computeTotalAmount(previewLines), [previewLines]);

  const updateLine = useCallback((idx: number, patch: Partial<PurchaseLineInput>) => {
    setLines((prev) => prev.map((line, i) => (i === idx ? { ...line, ...patch } : line)));
  }, []);

  const addLine = useCallback(() => {
    setLines((prev) => [...prev, emptyLine()]);
  }, []);

  const removeLine = useCallback((idx: number) => {
    setLines((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== idx)));
  }, []);

  const onSubmit = useCallback(async () => {
    setError(null);
    setResult(null);
    setSubmitting(true);
    try {
      const idempotencyKey = buildIdempotencyKey(title, lines);
      const res = await submitBulkEntry(http, { idempotencyKey, title, lines });
      setResult(res);
    } catch (e) {
      if (e instanceof BulkEntryError) {
        setError(`[${e.code}] ${e.message}`);
      } else if (e instanceof Error) {
        setError(e.message);
      } else {
        setError('未知错误');
      }
    } finally {
      setSubmitting(false);
    }
  }, [http, title, lines]);

  useEffect(() => {
    // 页面挂载探活：确保渲染层可访问
    if (typeof document !== 'undefined') {
      document.title = '采购明细批量录入';
    }
  }, []);

  return (
    <div className="purchase-bulk-entry" data-testid="purchase-bulk-entry-page">
      <h1>采购明细批量录入</h1>

      <div className="pbe-field">
        <label htmlFor="pbe-title">采购单标题</label>
        <input
          id="pbe-title"
          data-testid="pbe-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="请输入采购单标题"
        />
      </div>

      <table className="pbe-table">
        <thead>
          <tr>
            <th>行号</th>
            <th>物料编码</th>
            <th>物料名称</th>
            <th>数量</th>
            <th>单价</th>
            <th>单位</th>
            <th>供应商</th>
            <th>金额</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {previewLines.map((line, idx) => (
            <tr key={idx} data-testid={`pbe-row-${idx}`}>
              <td>{line.lineNo}</td>
              <td>
                <input
                  data-testid={`pbe-material-${idx}`}
                  value={line.materialCode}
                  onChange={(e) => updateLine(idx, { materialCode: e.target.value })}
                />
              </td>
              <td>
                <input
                  data-testid={`pbe-name-${idx}`}
                  value={line.materialName}
                  onChange={(e) => updateLine(idx, { materialName: e.target.value })}
                />
              </td>
              <td>
                <input
                  data-testid={`pbe-qty-${idx}`}
                  type="number"
                  min={0}
                  value={line.quantity}
                  onChange={(e) => updateLine(idx, { quantity: Number(e.target.value) })}
                />
              </td>
              <td>
                <input
                  data-testid={`pbe-price-${idx}`}
                  type="number"
                  min={0}
                  value={line.unitPrice}
                  onChange={(e) => updateLine(idx, { unitPrice: Number(e.target.value) })}
                />
              </td>
              <td>
                <input
                  data-testid={`pbe-unit-${idx}`}
                  value={line.unit}
                  onChange={(e) => updateLine(idx, { unit: e.target.value })}
                />
              </td>
              <td>
                <input
                  data-testid={`pbe-supplier-${idx}`}
                  value={line.supplierCode ?? ''}
                  onChange={(e) => updateLine(idx, { supplierCode: e.target.value })}
                />
              </td>
              <td data-testid={`pbe-amount-${idx}`}>{line.amount.toFixed(2)}</td>
              <td>
                <button type="button" data-testid={`pbe-remove-${idx}`} onClick={() => removeLine(idx)}>
                  删除
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="pbe-actions">
        <button type="button" data-testid="pbe-add-line" onClick={addLine}>
          新增明细
        </button>
        <button type="button" data-testid="pbe-submit" disabled={submitting} onClick={onSubmit}>
          {submitting ? '提交中…' : '提交'}
        </button>
        <span data-testid="pbe-total">合计：{totalAmount.toFixed(2)}</span>
      </div>

      {error ? (
        <div className="pbe-error" data-testid="pbe-error" role="alert">
          {error}
        </div>
      ) : null}

      {result ? (
        <div className="pbe-result" data-testid="pbe-result">
          采购单号：{result.purchaseOrderId}，行数：{result.lineCount}，合计：{result.totalAmount.toFixed(2)}
          {result.idempotentReplay ? '（重复提交，已返回原单据）' : ''}
        </div>
      ) : null}
    </div>
  );
};

export default PurchaseBulkEntryPage;
