import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * T-D-laborEntry: 登记作业工时 页面
 * 模块 TNET / 域 page / API D.page.laborEntry
 *
 * 依赖约定：
 *  - T-D2-api-client: 类型化 HTTP 客户端接真 API（通过注入的 apiClient 使用，不 mock）
 *  - T-D1-shell: main.ts / preload.ts 提供 window.mesApi 桥
 *  - T-F1-workbench-home: 工作台首页入口
 */

export interface LaborEntryRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  workOrderNo: string;
  processCode: string;
  workDate: string;
  hours: number;
  remark: string;
  createdAt: string;
}

export interface LaborEntryInput {
  employeeId: string;
  workOrderNo: string;
  processCode: string;
  workDate: string;
  hours: number;
  remark: string;
}

export interface ApiResult<T> {
  code: number;
  message: string;
  data: T;
}

export interface TypedHttpClient {
  get<T>(path: string, query?: Record<string, string | number>): Promise<ApiResult<T>>;
  post<T>(path: string, body: unknown): Promise<ApiResult<T>>;
}

export interface LaborEntryPageProps {
  apiClient: TypedHttpClient;
  /** 幂等键生成器，默认使用时间戳+随机串 */
  idempotencyKeyFactory?: () => string;
}

export const LABOR_ENTRY_API = {
  list: '/api/tnet/labor-entry/list',
  create: '/api/tnet/labor-entry/create',
} as const;

export type FieldErrors = Partial<Record<keyof LaborEntryInput, string>>;

export interface ValidationResult {
  ok: boolean;
  errors: FieldErrors;
}

const EMPLOYEE_ID_RE = /^[A-Za-z0-9_-]{2,32}$/;
const WORK_ORDER_RE = /^[A-Za-z0-9_-]{2,40}$/;
const PROCESS_RE = /^[A-Za-z0-9_-]{1,32}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateLaborEntryInput(input: Partial<LaborEntryInput>): ValidationResult {
  const errors: FieldErrors = {};

  const employeeId = (input.employeeId ?? '').trim();
  if (!employeeId) {
    errors.employeeId = '员工编号不能为空';
  } else if (!EMPLOYEE_ID_RE.test(employeeId)) {
    errors.employeeId = '员工编号格式非法（2-32 位字母数字下划线中划线）';
  }

  const workOrderNo = (input.workOrderNo ?? '').trim();
  if (!workOrderNo) {
    errors.workOrderNo = '工单号不能为空';
  } else if (!WORK_ORDER_RE.test(workOrderNo)) {
    errors.workOrderNo = '工单号格式非法（2-40 位字母数字下划线中划线）';
  }

  const processCode = (input.processCode ?? '').trim();
  if (!processCode) {
    errors.processCode = '工序编码不能为空';
  } else if (!PROCESS_RE.test(processCode)) {
    errors.processCode = '工序编码格式非法（1-32 位字母数字下划线中划线）';
  }

  const workDate = (input.workDate ?? '').trim();
  if (!workDate) {
    errors.workDate = '作业日期不能为空';
  } else if (!DATE_RE.test(workDate) || Number.isNaN(Date.parse(workDate))) {
    errors.workDate = '作业日期格式非法（YYYY-MM-DD）';
  }

  const hours = input.hours;
  if (hours === undefined || hours === null || Number.isNaN(hours)) {
    errors.hours = '工时不能为空';
  } else if (typeof hours !== 'number' || !Number.isFinite(hours)) {
    errors.hours = '工时必须为数字';
  } else if (hours <= 0) {
    errors.hours = '工时必须大于 0';
  } else if (hours > 24) {
    errors.hours = '单条工时不能超过 24 小时';
  } else if (Math.round(hours * 100) !== hours * 100) {
    errors.hours = '工时最多保留两位小数';
  }

  const remark = (input.remark ?? '').trim();
  if (remark.length > 200) {
    errors.remark = '备注不能超过 200 字';
  }

  return { ok: Object.keys(errors).length === 0, errors };
}

export function normalizeLaborEntryInput(input: LaborEntryInput): LaborEntryInput {
  return {
    employeeId: input.employeeId.trim(),
    workOrderNo: input.workOrderNo.trim(),
    processCode: input.processCode.trim(),
    workDate: input.workDate.trim(),
    hours: Math.round(input.hours * 100) / 100,
    remark: input.remark.trim(),
  };
}

/**
 * 2026-12-05：真实接口 `labor-entry/list` 返回**扁平** `{items,total,page,pageSize,note}`，
 * 而页面要求 `{code:0,message,data}` 信封 → `res.code !== 0` 恒成立，整页永远显示
 * 「加载工时记录失败」。这里兼容两种形状：有 items 就用 items，有 data 就用 data。
 */
export function normalizeListResponse(raw: unknown): LaborEntryRecord[] {
  const o = (raw ?? {}) as Record<string, unknown>;
  const arr = Array.isArray(o.items) ? o.items : Array.isArray(o.data) ? o.data : [];
  return (arr as Record<string, unknown>[]).map((r, i) => ({
    id: String(r.id ?? `row-${i}`),
    employeeId: String(r.employeeId ?? ''),
    employeeName: typeof r.employeeName === 'string' ? r.employeeName : '',
    workOrderNo: String(r.workOrderNo ?? ''),
    processCode: String(r.processCode ?? ''),
    workDate: String(r.workDate ?? ''),
    hours: typeof r.hours === 'number' && Number.isFinite(r.hours) ? r.hours : 0,
    remark: typeof r.remark === 'string' ? r.remark : '',
    createdAt: String(r.createdAt ?? ''),
  })) as LaborEntryRecord[];
}

const defaultIdempotencyKeyFactory = (): string =>
  `labor-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const emptyForm: LaborEntryInput = {
  employeeId: '',
  workOrderNo: '',
  processCode: '',
  workDate: new Date().toISOString().slice(0, 10),
  hours: 0,
  remark: '',
};

export const LaborEntryPage: React.FC<LaborEntryPageProps> = ({
  apiClient,
  idempotencyKeyFactory = defaultIdempotencyKeyFactory,
}) => {
  const [form, setForm] = useState<LaborEntryInput>(emptyForm);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [records, setRecords] = useState<LaborEntryRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [banner, setBanner] = useState<string>('');
  const [errorBanner, setErrorBanner] = useState<string>('');

  const loadRecords = useCallback(async (): Promise<void> => {
    setLoading(true);
    setErrorBanner('');
    try {
      const res = await apiClient.get<unknown>(LABOR_ENTRY_API.list, { page: 1, pageSize: 50 });
      const list = normalizeListResponse(res);
      const code = (res as { code?: number }).code;
      if (typeof code === 'number' && code !== 0) {
        setErrorBanner((res as { message?: string }).message || '加载工时记录失败');
        return;
      }
      setRecords(list);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : '加载工时记录异常');
    } finally {
      setLoading(false);
    }
  }, [apiClient]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const onChange = useCallback(<K extends keyof LaborEntryInput>(key: K, value: LaborEntryInput[K]): void => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }, []);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      if (submitting) {
        return;
      }
      setBanner('');
      setErrorBanner('');

      const validation = validateLaborEntryInput(form);
      if (!validation.ok) {
        setErrors(validation.errors);
        setErrorBanner('表单校验未通过，请检查输入');
        return;
      }

      const payload = normalizeLaborEntryInput(form);
      setSubmitting(true);
      try {
        const res = await apiClient.post<LaborEntryRecord>(LABOR_ENTRY_API.create, {
          ...payload,
          idempotencyKey: idempotencyKeyFactory(),
        });
        if (res.code !== 0) {
          setErrorBanner(res.message || '登记工时失败');
          return;
        }
        setBanner(`登记成功：${res.data.employeeName} / ${res.data.workOrderNo} / ${res.data.hours}h`);
        setForm((prev) => ({ ...prev, hours: 0, remark: '' }));
        await loadRecords();
      } catch (err) {
        setErrorBanner(err instanceof Error ? err.message : '登记工时异常');
      } finally {
        setSubmitting(false);
      }
    },
    [apiClient, form, idempotencyKeyFactory, loadRecords, submitting],
  );

  const totalHours = useMemo(
    () => records.reduce((sum, item) => sum + (Number.isFinite(item.hours) ? item.hours : 0), 0),
    [records],
  );

  return (
    <div className="labor-entry-page" data-testid="labor-entry-page">
      <ProtoPage
        eyebrow="HR-05 / 登记作业工时"
        title="登记作业工时"
        hint={
          <>
            工时按<strong>人 × 工单 × 工序 × 日期</strong>记一条，同键重复提交会合并而不是新增。
            老库 <code>produceWorkers</code> 的工号（<code>workerCode</code>）459,860 行<strong>全有</strong>，
            姓名按工号 join <code>pubygxx</code> 取；日期 <strong>457,230 / 459,860</strong> 有值，
            缺的 2,630 行是当时没填开工时间，显示「—」而不是猜一个日期。
          </>
        }
        tabs={[
          { label: '工时登记（本步骤）', path: '/hr/labor-entry', current: true },
          { label: '人员任务路线', path: '/hr/people-task-route' },
          { label: '报工', path: '/production/report' },
          { label: '员工资质', path: '/page/employee-qualification' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '最近登记', value: `${records.length} 条` },
              { label: '本页合计', value: `${totalHours.toFixed(2)} 小时`, tone: 'amber' },
              { label: '本页缺员工号', value: `${records.filter((r) => !r.employeeId).length} 条` },
            ]}
          />
        }
      >
      <ProtoSection
        title="登记与最近记录"
        meta={`合计 ${totalHours.toFixed(2)} 小时`}
        lead="工时是工资与成本分摊的依据，一天内同人同工序超 24 小时会被拒；备注写清做什么，别写「生产」这种等于没写的话。"
      >

      {banner ? (
        <div className="labor-entry-banner labor-entry-banner--success" role="status" data-testid="labor-entry-success">
          {banner}
        </div>
      ) : null}
      {errorBanner ? (
        <div className="labor-entry-banner labor-entry-banner--error" role="alert" data-testid="labor-entry-error">
          {errorBanner}
        </div>
      ) : null}

      <form className="labor-entry-form" onSubmit={(e) => void onSubmit(e)} noValidate>
        <div className="labor-entry-field">
          <label htmlFor="employeeId">员工编号</label>
          <input
            id="employeeId"
            name="employeeId"
            value={form.employeeId}
            onChange={(e) => onChange('employeeId', e.target.value)}
            placeholder="如 E1001"
            aria-invalid={errors.employeeId ? 'true' : 'false'}
          />
          {errors.employeeId ? <span className="labor-entry-field-error">{errors.employeeId}</span> : null}
        </div>

        <div className="labor-entry-field">
          <label htmlFor="workOrderNo">工单号</label>
          <input
            id="workOrderNo"
            name="workOrderNo"
            value={form.workOrderNo}
            onChange={(e) => onChange('workOrderNo', e.target.value)}
            placeholder="如 WO-20240101-001"
            aria-invalid={errors.workOrderNo ? 'true' : 'false'}
          />
          {errors.workOrderNo ? <span className="labor-entry-field-error">{errors.workOrderNo}</span> : null}
        </div>

        <div className="labor-entry-field">
          <label htmlFor="processCode">工序编码</label>
          <input
            id="processCode"
            name="processCode"
            value={form.processCode}
            onChange={(e) => onChange('processCode', e.target.value)}
            placeholder="如 OP10"
            aria-invalid={errors.processCode ? 'true' : 'false'}
          />
          {errors.processCode ? <span className="labor-entry-field-error">{errors.processCode}</span> : null}
        </div>

        <div className="labor-entry-field">
          <label htmlFor="workDate">作业日期</label>
          <input
            id="workDate"
            name="workDate"
            type="date"
            value={form.workDate}
            onChange={(e) => onChange('workDate', e.target.value)}
            aria-invalid={errors.workDate ? 'true' : 'false'}
          />
          {errors.workDate ? <span className="labor-entry-field-error">{errors.workDate}</span> : null}
        </div>

        <div className="labor-entry-field">
          <label htmlFor="hours">工时（小时）</label>
          <input
            id="hours"
            name="hours"
            type="number"
            step="0.01"
            min="0"
            max="24"
            value={Number.isFinite(form.hours) ? String(form.hours) : ''}
            onChange={(e) => onChange('hours', e.target.value === '' ? 0 : Number(e.target.value))}
            aria-invalid={errors.hours ? 'true' : 'false'}
          />
          {errors.hours ? <span className="labor-entry-field-error">{errors.hours}</span> : null}
        </div>

        <div className="labor-entry-field labor-entry-field--wide">
          <label htmlFor="remark">备注</label>
          <textarea
            id="remark"
            name="remark"
            value={form.remark}
            onChange={(e) => onChange('remark', e.target.value)}
            rows={2}
            aria-invalid={errors.remark ? 'true' : 'false'}
          />
          {errors.remark ? <span className="labor-entry-field-error">{errors.remark}</span> : null}
        </div>

        <div className="labor-entry-actions">
          <button type="submit" disabled={submitting} data-testid="labor-entry-submit">
            {submitting ? '提交中…' : '登记工时'}
          </button>
          <button type="button" onClick={() => void loadRecords()} disabled={loading} data-testid="labor-entry-refresh">
            {loading ? '刷新中…' : '刷新列表'}
          </button>
        </div>
      </form>

      <section className="labor-entry-list">
        <h2>最近登记</h2>
        {records.length === 0 ? (
          <p className="labor-entry-empty" data-testid="labor-entry-empty">
            暂无工时记录
          </p>
        ) : (
          <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>员工</th>
                <th>工单号</th>
                <th>工序</th>
                <th>日期</th>
                <th>工时</th>
                <th>备注（老表无）</th>
              </tr>
            </thead>
            <tbody>
              {records.map((record) => (
                <tr key={record.id} data-testid={`labor-entry-row-${record.id}`}>
                  <td>{record.employeeName || record.employeeId || '来源缺失'}</td>
                  <td>{record.workOrderNo}</td>
                  <td>{record.processCode}</td>
                  <td>{record.workDate || '来源缺失'}</td>
                  <td>{record.hours.toFixed(2)}</td>
                  <td>{record.remark || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}
      </section>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
};

export default LaborEntryPage;
