import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * D.page.aluminiumExchange —— 废铝换棒 页面
 *
 * 分层说明（单文件内实现）：
 *  - repo:  通过类型化 HTTP 客户端访问真实后端 API（不 mock）
 *  - service: 业务规则（重量换算、校验、幂等键生成）
 *  - handler: 入参校验 + 编排 + 错误码
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface AluminiumExchangeItem {
  /** 废铝品类 */
  scrapType: string;
  /** 废铝重量（kg） */
  scrapWeightKg: number;
  /** 折算系数（废铝 -> 铝棒） */
  exchangeRate: number;
}

export interface AluminiumExchangeRequest {
  /** 客户编号 */
  customerId: string;
  /** 幂等键 */
  idempotencyKey: string;
  /** 明细 */
  items: AluminiumExchangeItem[];
}

export interface AluminiumExchangeResult {
  /** 单据号 */
  orderNo: string;
  /** 换得铝棒重量（kg） */
  rodWeightKg: number;
  /** 状态 */
  status: 'CREATED' | 'DUPLICATED';
}

export type AluminiumExchangeErrorCode =
  | 'INVALID_CUSTOMER'
  | 'INVALID_ITEMS'
  | 'INVALID_WEIGHT'
  | 'INVALID_RATE'
  | 'MISSING_IDEMPOTENCY_KEY'
  | 'NETWORK_ERROR';

export class AluminiumExchangeError extends Error {
  public readonly code: AluminiumExchangeErrorCode;

  constructor(code: AluminiumExchangeErrorCode, message: string) {
    super(message);
    this.name = 'AluminiumExchangeError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// repo: 类型化 HTTP 客户端（接真 API）
// ---------------------------------------------------------------------------

export interface HttpClient {
  post<TReq, TRes>(path: string, body: TReq): Promise<TRes>;
}

const API_PATH = '/api/tnet/page/aluminiumExchange';

export interface AluminiumExchangeRepo {
  submit(req: AluminiumExchangeRequest): Promise<AluminiumExchangeResult>;
}

export function createAluminiumExchangeRepo(http: HttpClient): AluminiumExchangeRepo {
  return {
    async submit(req: AluminiumExchangeRequest): Promise<AluminiumExchangeResult> {
      try {
        return await http.post<AluminiumExchangeRequest, AluminiumExchangeResult>(API_PATH, req);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        throw new AluminiumExchangeError('NETWORK_ERROR', `提交失败: ${msg}`);
      }
    },
  };
}

// ---------------------------------------------------------------------------
// service: 业务规则
// ---------------------------------------------------------------------------

export function computeRodWeight(items: AluminiumExchangeItem[]): number {
  const total = items.reduce((sum, it) => sum + it.scrapWeightKg * it.exchangeRate, 0);
  // 保留两位小数
  return Math.round(total * 100) / 100;
}

export function createIdempotencyKey(seed: string): string {
  // 简单稳定哈希，保证同一表单重复提交得到同一幂等键
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return `alx-${Math.abs(hash).toString(36)}`;
}

// ---------------------------------------------------------------------------
// handler: 入参校验 + 编排
// ---------------------------------------------------------------------------

export function validateRequest(req: AluminiumExchangeRequest): void {
  if (!req.customerId || req.customerId.trim().length === 0) {
    throw new AluminiumExchangeError('INVALID_CUSTOMER', '客户编号不能为空');
  }
  if (!req.idempotencyKey || req.idempotencyKey.trim().length === 0) {
    throw new AluminiumExchangeError('MISSING_IDEMPOTENCY_KEY', '幂等键不能为空');
  }
  if (!Array.isArray(req.items) || req.items.length === 0) {
    throw new AluminiumExchangeError('INVALID_ITEMS', '至少需要一条废铝明细');
  }
  for (const it of req.items) {
    if (!Number.isFinite(it.scrapWeightKg) || it.scrapWeightKg <= 0) {
      throw new AluminiumExchangeError('INVALID_WEIGHT', `废铝重量非法: ${String(it.scrapWeightKg)}`);
    }
    if (!Number.isFinite(it.exchangeRate) || it.exchangeRate <= 0) {
      throw new AluminiumExchangeError('INVALID_RATE', `折算系数非法: ${String(it.exchangeRate)}`);
    }
  }
}

export interface AluminiumExchangeHandler {
  handle(req: AluminiumExchangeRequest): Promise<AluminiumExchangeResult>;
}

export function createAluminiumExchangeHandler(repo: AluminiumExchangeRepo): AluminiumExchangeHandler {
  return {
    async handle(req: AluminiumExchangeRequest): Promise<AluminiumExchangeResult> {
      validateRequest(req);
      return repo.submit(req);
    },
  };
}

// ---------------------------------------------------------------------------
// UI 组件
// ---------------------------------------------------------------------------

export interface AluminiumExchangePageProps {
  http: HttpClient;
}

interface FormRow {
  scrapType: string;
  scrapWeightKg: string;
  exchangeRate: string;
}

const DEFAULT_ROWS: FormRow[] = [
  { scrapType: '铝屑', scrapWeightKg: '', exchangeRate: '0.85' },
];

export function AluminiumExchangePage(props: AluminiumExchangePageProps): React.ReactElement {
  const { http } = props;
  const handler = useMemo(() => createAluminiumExchangeHandler(createAluminiumExchangeRepo(http)), [http]);

  const [customerId, setCustomerId] = useState<string>('');
  const [rows, setRows] = useState<FormRow[]>(DEFAULT_ROWS);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [result, setResult] = useState<AluminiumExchangeResult | null>(null);

  const parsedItems = useMemo<AluminiumExchangeItem[]>(() => {
    return rows.map((r) => ({
      scrapType: r.scrapType,
      scrapWeightKg: Number(r.scrapWeightKg),
      exchangeRate: Number(r.exchangeRate),
    }));
  }, [rows]);

  const previewRodWeight = useMemo<number>(() => {
    const valid = parsedItems.every(
      (it) => Number.isFinite(it.scrapWeightKg) && it.scrapWeightKg > 0 && Number.isFinite(it.exchangeRate) && it.exchangeRate > 0,
    );
    return valid ? computeRodWeight(parsedItems) : 0;
  }, [parsedItems]);

  const updateRow = useCallback((index: number, patch: Partial<FormRow>) => {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  }, []);

  const addRow = useCallback(() => {
    setRows((prev) => [...prev, { scrapType: '', scrapWeightKg: '', exchangeRate: '0.85' }]);
  }, []);

  const removeRow = useCallback((index: number) => {
    setRows((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)));
  }, []);

  const onSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setError('');
      setResult(null);
      setSubmitting(true);
      try {
        const idempotencyKey = createIdempotencyKey(
          JSON.stringify({ customerId, items: parsedItems }),
        );
        const res = await handler.handle({
          customerId,
          idempotencyKey,
          items: parsedItems,
        });
        setResult(res);
      } catch (err) {
        if (err instanceof AluminiumExchangeError) {
          setError(`[${err.code}] ${err.message}`);
        } else {
          setError(err instanceof Error ? err.message : String(err));
        }
      } finally {
        setSubmitting(false);
      }
    },
    [customerId, parsedItems, handler],
  );

  useEffect(() => {
    // 页面挂载探活标记，便于自动化探活脚本识别
    document.title = '废铝换棒 - TNET';
  }, []);

  return (
    <div className="aluminium-exchange-page" data-testid="aluminium-exchange-page">

      <ProtoPage
        eyebrow="SUB-07 / 废铝换棒"
        title="废铝换棒"
        hint={
          <>
            换棒是<strong>换</strong>不是卖：用我们的废料换人家的铝棒。<strong>记成采购，成本虚高；记成销售，收入虚增。</strong>
            投出多少废铝、换回多少棒、差多少——这个差是这笔交易的价格，不是损耗。
          </>
        }
        tabs={[
          { label: '废铝换棒（本步骤）', path: '/page/aluminium-exchange', current: true },
          { label: '铝锭价格', path: '/finance/aluminium-price' },
          { label: '期货交易台账', path: '/page/futures-book' },
          { label: '铝材价格风险', path: '/page/exposure-review' },
        ]}
        steps={[
          { title: '委外派发', owner: '计划' },
          { title: '在外加工', owner: '供应商' },
          { title: '分次回收', owner: '收货岗' },
          { title: '差异核对', owner: '委外岗', state: 'current' },
          { title: '结算加工费', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '明细行', value: `${rows.length} 行` },
              { label: '预计换得铝棒', value: `${previewRodWeight} kg`, tone: 'blue' },
              {
                label: '提交结果',
                value: result ? result.status : '未提交',
                tone: result ? 'green' : 'plain',
              },
            ]}
          />
        }
      >
        <ProtoSection
          title="换棒单"
          bleed={false}
          meta="废铝 → 铝棒"
          lead="折算系数决定换多少棒，它是这笔交易的价格。逐炉核原投入是为了防「一料两领」：同一炉料委外发一次、厂内又领一次。"
        >
      <form onSubmit={onSubmit} className="exchange-form">
        <div className="field">
          <label htmlFor="customerId">客户编号</label>
          <input
            id="customerId"
            data-testid="customer-id"
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            placeholder="请输入客户编号"
          />
        </div>

        <table className="items-table">
          <thead>
            <tr>
              <th>废铝品类</th>
              <th>重量(kg)</th>
              <th>折算系数</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={index}>
                <td>
                  <input
                    data-testid={`scrap-type-${index}`}
                    value={row.scrapType}
                    onChange={(e) => updateRow(index, { scrapType: e.target.value })}
                  />
                </td>
                <td>
                  <input
                    data-testid={`scrap-weight-${index}`}
                    value={row.scrapWeightKg}
                    onChange={(e) => updateRow(index, { scrapWeightKg: e.target.value })}
                  />
                </td>
                <td>
                  <input
                    data-testid={`exchange-rate-${index}`}
                    value={row.exchangeRate}
                    onChange={(e) => updateRow(index, { exchangeRate: e.target.value })}
                  />
                </td>
                <td>
                  <button type="button" onClick={() => removeRow(index)} disabled={rows.length <= 1}>
                    删除
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="actions">
          <button type="button" onClick={addRow}>
            新增明细
          </button>
          <button type="submit" data-testid="submit" disabled={submitting}>
            {submitting ? '提交中…' : '提交换棒'}
          </button>
        </div>

        <div className="preview" data-testid="preview">
          预计换得铝棒：{previewRodWeight} kg
        </div>

        {error ? (
          <div className="error" data-testid="error">
            {error}
          </div>
        ) : null}

        {result ? (
          <div className="notice" data-testid="result">
            <span>
              单据号：{result.orderNo}，铝棒重量：{result.rodWeightKg} kg，状态：{statusLabel(result.status)}
            </span>
          </div>
        ) : null}
      </form>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="3 条">
          <p>
            <strong>换棒既不是采购也不是销售。</strong> 记采购会让成本虚高（凭空多了买棒的钱），记销售会让收入虚增（废料根本不是卖出去的）。它是独立的一笔转换。
          </p>
          <p>
            <strong>差额是价格，不是损耗。</strong> 投出 10 吨废铝换回 6 吨棒，差的 4 吨不是「损耗 40%」，而是这笔交易谈定的折算关系。当成损耗核算就永远对不上。
          </p>
          <p>
            <strong>逐炉核原投入。</strong> 同一炉料如果委外发一次、厂内又领一次，就是重复领料。责任料与加工料必须分开记。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default AluminiumExchangePage;
