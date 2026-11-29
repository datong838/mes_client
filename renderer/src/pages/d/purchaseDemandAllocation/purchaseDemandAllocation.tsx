import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-purchaseDemandAllocation
 * 采购需求分配页面（模块 TNET / 域 page）。
 *
 * 页面职责：
 *  - 拉取待分配的采购需求列表（接真 API，不 mock）
 *  - 选择需求 -> 分配供应商/数量 -> 提交分配
 *  - 展示分配结果与错误码
 *
 * 依赖的上游接口（HTTP 客户端由 T-D2-api-client 提供，这里通过注入的 client 使用）：
 *  - GET  /api/tnet/purchase/demand/pending          待分配需求列表
 *  - POST /api/tnet/purchase/demand/allocate         提交分配
 *  - POST /api/tnet/purchase/adoptSupplierQuotation  采纳供应商报价（分配动作之一）
 */

export interface HttpLike {
  get<T>(url: string, params?: Record<string, unknown>): Promise<T>;
  post<T>(url: string, body?: unknown): Promise<T>;
}

export interface PurchaseDemandItem {
  demandId: string;
  demandNo: string;
  materialName: string;
  quantity: number;
  unit: string;
  requiredDate: string;
  status: 'PENDING' | 'ALLOCATED' | 'CLOSED';
}

export interface SupplierQuotation {
  quotationId: string;
  supplierId: string;
  supplierName: string;
  unitPrice: number;
  availableQuantity: number;
}

export interface AllocationLine {
  demandId: string;
  quotationId: string;
  supplierId: string;
  allocateQuantity: number;
}

export interface AllocationResult {
  allocationId: string;
  demandId: string;
  status: 'ALLOCATED' | 'PARTIAL';
}

export type PageErrorCode =
  | 'INVALID_INPUT'
  | 'DEMAND_NOT_FOUND'
  | 'QUANTITY_EXCEEDED'
  | 'DUPLICATE_SUBMIT'
  | 'NETWORK_ERROR';

export interface PageError {
  code: PageErrorCode;
  message: string;
}

export interface PurchaseDemandAllocationProps {
  client: HttpLike;
  onAllocated?: (result: AllocationResult) => void;
}

const PENDING_URL = '/api/tnet/purchase/demand/pending';
const ALLOCATE_URL = '/api/tnet/purchase/demand/allocate';
const QUOTATION_URL = '/api/tnet/purchase/adoptSupplierQuotation';

/** 入参校验：分配行必须完整且数量为正整数。 */
export function validateAllocationLine(line: AllocationLine): PageError | null {
  if (!line.demandId || !line.quotationId || !line.supplierId) {
    return { code: 'INVALID_INPUT', message: '需求/报价/供应商不能为空' };
  }
  if (!Number.isInteger(line.allocateQuantity) || line.allocateQuantity <= 0) {
    return { code: 'INVALID_INPUT', message: '分配数量必须为正整数' };
  }
  return null;
}

/** 幂等键：同一需求+报价只允许提交一次。 */
export function buildIdempotencyKey(line: AllocationLine): string {
  return `${line.demandId}::${line.quotationId}`;
}

export function PurchaseDemandAllocation(props: PurchaseDemandAllocationProps): React.ReactElement {
  const { client, onAllocated } = props;
  const [demands, setDemands] = useState<PurchaseDemandItem[]>([]);
  const [quotations, setQuotations] = useState<SupplierQuotation[]>([]);
  const [selectedDemandId, setSelectedDemandId] = useState<string>('');
  const [selectedQuotationId, setSelectedQuotationId] = useState<string>('');
  const [quantity, setQuantity] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<PageError | null>(null);
  const [lastResult, setLastResult] = useState<AllocationResult | null>(null);
  const [submittedKeys, setSubmittedKeys] = useState<Record<string, true>>({});

  const loadDemands = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const list = await client.get<PurchaseDemandItem[]>(PENDING_URL);
      setDemands(Array.isArray(list) ? list : []);
    } catch (e) {
      setError({ code: 'NETWORK_ERROR', message: (e as Error).message || '加载需求失败' });
    } finally {
      setLoading(false);
    }
  }, [client]);

  const loadQuotations = useCallback(
    async (demandId: string): Promise<void> => {
      if (!demandId) {
        setQuotations([]);
        return;
      }
      try {
        const list = await client.get<SupplierQuotation[]>(QUOTATION_URL, { demandId });
        setQuotations(Array.isArray(list) ? list : []);
      } catch (e) {
        setError({ code: 'NETWORK_ERROR', message: (e as Error).message || '加载报价失败' });
      }
    },
    [client],
  );

  useEffect(() => {
    void loadDemands();
  }, [loadDemands]);

  useEffect(() => {
    void loadQuotations(selectedDemandId);
  }, [selectedDemandId, loadQuotations]);

  const selectedDemand = useMemo(
    () => demands.find((d) => d.demandId === selectedDemandId) ?? null,
    [demands, selectedDemandId],
  );

  const selectedQuotation = useMemo(
    () => quotations.find((q) => q.quotationId === selectedQuotationId) ?? null,
    [quotations, selectedQuotationId],
  );

  const handleSubmit = useCallback(async (): Promise<void> => {
    setError(null);
    setLastResult(null);

    if (!selectedDemand) {
      setError({ code: 'DEMAND_NOT_FOUND', message: '请选择采购需求' });
      return;
    }
    if (!selectedQuotation) {
      setError({ code: 'INVALID_INPUT', message: '请选择供应商报价' });
      return;
    }
    const parsedQuantity = Number(quantity);
    const line: AllocationLine = {
      demandId: selectedDemand.demandId,
      quotationId: selectedQuotation.quotationId,
      supplierId: selectedQuotation.supplierId,
      allocateQuantity: parsedQuantity,
    };
    const invalid = validateAllocationLine(line);
    if (invalid) {
      setError(invalid);
      return;
    }
    if (parsedQuantity > selectedDemand.quantity) {
      setError({ code: 'QUANTITY_EXCEEDED', message: '分配数量不能超过需求数量' });
      return;
    }
    if (parsedQuantity > selectedQuotation.availableQuantity) {
      setError({ code: 'QUANTITY_EXCEEDED', message: '分配数量不能超过供应商可供数量' });
      return;
    }

    const key = buildIdempotencyKey(line);
    if (submittedKeys[key]) {
      setError({ code: 'DUPLICATE_SUBMIT', message: '该需求与报价已提交分配，请勿重复提交' });
      return;
    }

    setSubmitting(true);
    try {
      const result = await client.post<AllocationResult>(ALLOCATE_URL, line);
      setSubmittedKeys((prev) => ({ ...prev, [key]: true }));
      setLastResult(result);
      setQuantity('');
      setSelectedQuotationId('');
      onAllocated?.(result);
      await loadDemands();
    } catch (e) {
      setError({ code: 'NETWORK_ERROR', message: (e as Error).message || '提交分配失败' });
    } finally {
      setSubmitting(false);
    }
  }, [
    client,
    loadDemands,
    onAllocated,
    quantity,
    selectedDemand,
    selectedQuotation,
    submittedKeys,
  ]);

  return (
    <div className="page purchase-demand-allocation" data-testid="purchase-demand-allocation">
      <header className="page-header">
        <h1>采购需求分配</h1>
        <button type="button" onClick={() => void loadDemands()} disabled={loading}>
          {loading ? '刷新中…' : '刷新需求'}
        </button>
      </header>

      {error ? (
        <div className="page-error" role="alert" data-testid="page-error">
          [{error.code}] {error.message}
        </div>
      ) : null}

      {lastResult ? (
        <div className="page-success" data-testid="page-success">
          分配成功：{lastResult.allocationId}（{lastResult.status}）
        </div>
      ) : null}

      <section className="demand-list">
        <h2>待分配需求</h2>
        {demands.length === 0 && !loading ? <p>暂无待分配需求</p> : null}
        <ul>
          {demands.map((d) => (
            <li key={d.demandId}>
              <label>
                <input
                  type="radio"
                  name="demand"
                  value={d.demandId}
                  checked={selectedDemandId === d.demandId}
                  onChange={() => setSelectedDemandId(d.demandId)}
                />
                {d.demandNo} / {d.materialName} / {d.quantity} {d.unit} / 需求日 {d.requiredDate}
              </label>
            </li>
          ))}
        </ul>
      </section>

      <section className="quotation-list">
        <h2>供应商报价</h2>
        {selectedDemandId && quotations.length === 0 ? <p>该需求暂无可用报价</p> : null}
        <ul>
          {quotations.map((q) => (
            <li key={q.quotationId}>
              <label>
                <input
                  type="radio"
                  name="quotation"
                  value={q.quotationId}
                  checked={selectedQuotationId === q.quotationId}
                  onChange={() => setSelectedQuotationId(q.quotationId)}
                />
                {q.supplierName} / 单价 {q.unitPrice} / 可供 {q.availableQuantity}
              </label>
            </li>
          ))}
        </ul>
      </section>

      <section className="allocation-form">
        <h2>分配</h2>
        <label>
          分配数量：
          <input
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            data-testid="quantity-input"
          />
        </label>
        <button
          type="button"
          onClick={() => void handleSubmit()}
          disabled={submitting}
          data-testid="submit-allocation"
        >
          {submitting ? '提交中…' : '提交分配'}
        </button>
      </section>
    </div>
  );
}

export default PurchaseDemandAllocation;
