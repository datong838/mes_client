import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * 作业令汇总（按老库报工明细聚合）
 *
 * 数据口径（2026-12-03 对齐真服务，之前这页读的是服务端不存在的字段）：
 *   服务端 GET /api/tnet/page/workOrderSummary 由 legacy.full.produceFinishDetails
 *   按 sourceDjbh（作业令）分组，只给三样可证的数：
 *     workOrderNo 作业令号 / outputKg 完工产量(kg) / recordCount 报工行数
 *   2026-12 起服务端扩展为 15 个字段（产品编码/名称、数量、工序、部门、质量等），
 *   2026-12-13 前端补回对应列；计划起止与状态仍无来源，页面仍不显示这两列。
 */

export interface WorkOrderSummaryRow {
  id: string;
  workOrderNo: string;
  outputKg: number;
  recordCount: number;
  /** 以下字段服务端 2026-12 已返回，前端此前未用（2026-12-13 补齐列）。 */
  quantity?: number | string;
  processCount?: number;
  processNames?: string;
  processMissing?: number;
  deptName?: string;
  productCode?: string;
  productName?: string;
  qaLabel?: string;
}

export interface WorkOrderSummaryQuery {
  keyword?: string;
  page: number;
  pageSize: number;
}

export interface WorkOrderSummaryPage {
  items: WorkOrderSummaryRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface HttpClientLike {
  get<T>(url: string, params?: Record<string, unknown>): Promise<T>;
}

export const WORK_ORDER_SUMMARY_API = '/api/tnet/page/workOrderSummary';

export interface ValidationResult {
  ok: boolean;
  errors: string[];
  value?: WorkOrderSummaryQuery;
}

export function validateQuery(input: Partial<WorkOrderSummaryQuery>): ValidationResult {
  const errors: string[] = [];
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? 20;
  const keyword = (input.keyword ?? '').trim();

  if (!Number.isInteger(page) || page < 1) {
    errors.push('E_INVALID_PAGE: page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    errors.push('E_INVALID_PAGE_SIZE: pageSize 必须为 1..200 的整数');
  }
  if (keyword.length > 64) {
    errors.push('E_INVALID_KEYWORD: 关键字长度不得超过 64');
  }
  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, errors: [], value: { keyword, page, pageSize } };
}

export interface WorkOrderSummaryProps {
  client: HttpClientLike;
}

type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; data: WorkOrderSummaryPage };

export function WorkOrderSummaryPage(props: WorkOrderSummaryProps): JSX.Element {
  const { client } = props;
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const validated = validateQuery({ keyword, page, pageSize });
    if (!validated.ok || !validated.value) {
      setFormError(validated.errors.join('; '));
      return;
    }
    setFormError(null);
    setState({ kind: 'loading' });
    try {
      const data = await client.get<WorkOrderSummaryPage>(WORK_ORDER_SUMMARY_API, {
        keyword: validated.value.keyword,
        page: validated.value.page,
        pageSize: validated.value.pageSize,
      });
      setState({ kind: 'ready', data });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'E_LOAD_FAILED: 作业令汇总加载失败';
      setState({ kind: 'error', message });
    }
  }, [client, keyword, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const rows = state.kind === 'ready' ? state.data.items ?? [] : [];
  const total = state.kind === 'ready' ? state.data.total ?? 0 : 0;
  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  return (
    <div data-testid="page-work-order-summary">
      <ProtoPage
        eyebrow="PROD-06 / 作业令完工产量汇总"
        title="作业令汇总"
        hint={
          <>
            按报工明细聚合的作业令完工产量。产量从报工来，不从计划来——
            没报工就是没产出，计划里写的量不算数。
          </>
        }
        tabs={[
          { label: '作业令汇总（本步骤）', path: '/page/work-order-summary', current: true },
          { label: '生产日报记录', path: '/production/output-history' },
          { label: '生产产出汇总', path: '/production/output-summary' },
          { label: '班组产出与工时', path: '/more/shift-task-progress' },
        ]}
        stepLabel={{ title: '生产链', note: '排程 → 开工 → 报工 → 汇总 → 交付' }}
        steps={[
          { title: '排程开工', owner: '计划 / 车间', state: 'done' },
          { title: '现场报工', owner: '操作工', state: 'done' },
          { title: '按令汇总', owner: '车间 / 财务', state: 'current' },
          { title: '产能分析', owner: '计划' },
          { title: '成本归集', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '作业令', value: `${total} 条` },
              {
                label: '本页完工产量',
                value: `${rows
                  .reduce((s, r) => s + Number(r.outputKg ?? 0), 0)
                  .toLocaleString('zh-CN', { maximumFractionDigits: 0 })} kg`,
                tone: 'green',
              },
            ]}
          />
        }
      >
      <ProtoSection
        title="作业令完工明细"
        meta={`共 ${total} 条`}
        lead="完工产量（kg）与报工条数按作业令聚合。这里的产量是报工登记的实际发生量，不是计划量——两者不同口径，不能互相替代。"
      >
      <div className="toolbar">
        <label htmlFor="wos-kw">作业令号</label>
        <input
          id="wos-kw"
          type="text"
          value={keyword}
          maxLength={64}
          placeholder="输入作业令号，如 2026071018"
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
        />
        <button type="button" onClick={() => void load()}>
          查询
        </button>
      </div>

      {formError ? (
        <div className="notice" role="alert">
          <span>{formError}</span>
        </div>
      ) : null}

      {state.kind === 'loading' ? <div className="loading">加载中…</div> : null}
      {state.kind === 'error' ? (
        <div className="notice" role="alert">
          <span>{state.message}</span>
        </div>
      ) : null}

      <div className="table-scroll">
      <table className="summary-table">
        <thead>
          <tr>
            <th>作业令号</th>
            <th>产品编码</th>
            <th>产品名称</th>
            <th className="number">数量</th>
            <th className="number">完工产量(kg)</th>
            <th className="number">报工条数</th>
            <th className="number">工序数</th>
            <th>工序</th>
            <th>部门</th>
            <th>质量</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && state.kind === 'ready' ? (
            <tr>
              <td colSpan={10} className="empty">
                暂无数据
              </td>
            </tr>
          ) : null}
          {rows.map((row) => (
            <tr key={row.id || row.workOrderNo} data-testid={`row-${row.workOrderNo}`}>
              <td>{row.workOrderNo}</td>
              <td>{row.productCode || '—'}</td>
              <td>{row.productName || '—'}</td>
              <td className="number">{Number(row.quantity ?? 0).toLocaleString('zh-CN')}</td>
              <td className="number">
                {Number(row.outputKg ?? 0).toLocaleString('zh-CN', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </td>
              <td className="number">{row.recordCount ?? 0}</td>
              <td className="number">{row.processCount ?? 0}</td>
              <td>{row.processNames || '—'}</td>
              <td>{row.deptName || '—'}</td>
              <td>{row.qaLabel || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>

      <footer className="pager">
        <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          下一页
        </button>
      </footer>
      </ProtoSection>

      <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
        <p>
          <strong>产量从报工来。</strong> 完工产量是报工登记的实际发生量，不是计划量。计划 100 万支、报工 60 万支，这页就只认 60 万——差的那 40 万要去余量页看。
        </p>
        <p>
          <strong>kg 与支是不同口径。</strong> 完工产量按 kg 记，计划量常按支算。两者不能直接比或算完成率，要换算也先确认换算系数从哪来。
        </p>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default WorkOrderSummaryPage;
