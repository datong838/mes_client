import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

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

/**
 * 2026-12-04 实测：原实现用 `GET /api/tnet/purchase/adoptSupplierQuotation?demandId=…`
 * 读「该需求的候选报价」，但该路径只注册了 **POST**（采纳动作，不是查询）——
 * 每次选需求都会 `405 METHOD_NOT_ALLOWED`，右侧报价永远加载失败。
 *
 * 后端确实没有「按需求查报价」的查询接口：
 *  - `GET procurement/quotes/{id}` 是**按报价单号**取，用 demandId 取会 404；
 *  - `GET supplier-comparison` 是**全库同物料多供应商比价**，不接受 demandId。
 * 所以这里如实降级：不再发错误请求，改成「来源缺失」说明 + 指向比价页。
 * 后端补「按需求查报价」后，把 QUOTES_SOURCE_AVAILABLE 改 true 并填回真实 URL。
 */
export const QUOTES_SOURCE_AVAILABLE = false;
export const QUOTES_SOURCE_MISSING_NOTE =
  '来源缺失：暂未提供「按需求查报价」的办理入口（采购单报价只能整库比价，不能按需求号取）。'
  + '请先到「同物料多供应商比价」看口径，再回来按可供量填分配数量。';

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
      const list = await client.get<PurchaseDemandItem[] | { items?: PurchaseDemandItem[] }>(PENDING_URL);
      // 2026-12-04：真实接口返回 `{ items, total }` 信封；原来只认裸数组，
      // Array.isArray 判否 → setDemands([])，接口 20 条需求页面恒显示「待分配需求 0 条」。
      setDemands(Array.isArray(list) ? list : (list?.items ?? []));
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
      if (!QUOTES_SOURCE_AVAILABLE) {
        // 不发注定 405 的请求：清空并让 UI 显示「来源缺失」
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
      <ProtoPage
        eyebrow="PUR-01 / 采购需求分配"
        title="采购需求分配"
        hint={
          <>
            把一条需求指派给一家供应商报价。分配之后这条需求就有出处了——「这一吨买给谁、按什么价」在这页定下来。
            选需求 → 选报价 → 填分配数量，三步缺一不可。
          </>
        }
        tabs={[
          { label: '采购需求分配（本步骤）', path: '/page/purchase-demand-allocation', current: true },
          { label: '采购价格调整', path: '/page/purchase-revision' },
          { label: '采购到货差异', path: '/page/purchase-arrival-difference-workspace' },
          { label: '应付款导入', path: '/page/payable-import' },
        ]}
        steps={[
          { title: '提需求', owner: '需求岗', state: 'current' },
          { title: '比价定标', owner: '采购' },
          { title: '签发下单', owner: '采购主管' },
          { title: '到货验收', owner: '收货岗' },
          { title: '结算付款', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '待分配需求', value: `${demands.length} 条` },
              { label: '候选报价', value: `${quotations.length} 家` },
              { label: '已分配', value: `${Object.keys(submittedKeys).length} 条`, tone: 'green' },
            ]}
          />
        }
      >
        <div className="toolbar">
          <button type="button" onClick={() => void loadDemands()} disabled={loading} data-testid="refresh-demands">
            {loading ? '刷新中…' : '刷新需求'}
          </button>
        </div>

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

        <ProtoSection
          title="待分配需求"
          meta={`${demands.length} 条`}
          lead="未分配的需求就是「谁都能领、谁也没准备」的料。每条都要落到一个供应商报价上。"
        >
          {demands.length === 0 && !loading ? <p>暂无待分配需求</p> : null}
          <ul className="demand-list">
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
                  {d.demandNo} / {d.materialName?.trim() || '物料名来源缺失'} / {d.quantity} {d.unit} / 需求日 {d.requiredDate}
                </label>
              </li>
            ))}
          </ul>
        </ProtoSection>

        <ProtoSection
          title="供应商报价"
          meta={`${quotations.length} 家`}
          lead="同一物料多家报价时，先对齐口径再看价格：同币种、同税基、同计价单位、同数量档，四个都不一样时，便宜的可能是规格不同。"
        >
          {!QUOTES_SOURCE_AVAILABLE && (
            <p className="source-missing-note" data-testid="quotes-source-missing">
              {QUOTES_SOURCE_MISSING_NOTE}{' '}
              <a href="#/purchase/supplier-comparison">去看同物料多供应商比价</a>
            </p>
          )}
          {QUOTES_SOURCE_AVAILABLE && selectedDemandId && quotations.length === 0 ? <p>该需求暂无可用报价</p> : null}
          <ul className="quotation-list">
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
        </ProtoSection>

        <ProtoSection title="分配" bleed={false} meta="必填">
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
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>每吨料都要有出处。</strong> 一笔采购可以补多个需求，但反过来一条需求必须落到具体供应商报价上。不分配，到货后就成了「谁都能领」的公共料，齐套永远差一口。
          </p>
          <p>
            <strong>可供量是承诺上限。</strong> 分配数量不能超供应商的可供量——超了那张报价就成了空头承诺，到货时还是短收。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default PurchaseDemandAllocation;
