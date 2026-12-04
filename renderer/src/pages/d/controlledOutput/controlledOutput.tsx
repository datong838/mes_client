import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * D.page.controlledOutput — 报表模板与受控输出 页面
 * 模块: TNET / 域: page
 *
 * 依赖约定:
 *  - T-D2-api-client: 类型化 HTTP 客户端接真 API (通过注入的 apiClient 使用)
 *  - T-D1-shell: desktop shell (main/preload) 提供 window 环境
 *  - T-F1-workbench-home: workbench-home 框架入口
 *
 * 本文件同时承载 handler(校验+编排) / service(业务) / repo(数据访问) 三层，
 * 但每层职责清晰分离，并定义明确错误码。
 */

/* ------------------------------------------------------------------ */
/* 类型定义                                                            */
/* ------------------------------------------------------------------ */

export interface ReportTemplate {
  id: string;
  name: string;
  /** 模板版本号 */
  version: string;
  /** 输出格式 */
  format: 'pdf' | 'xlsx' | 'csv';
  /** 是否受控（受控输出需审批） */
  controlled: boolean;
  updatedAt: string;
}

export interface ControlledOutputRecord {
  id: string;
  templateId: string;
  templateName: string;
  format: 'pdf' | 'xlsx' | 'csv';
  status: 'pending' | 'approved' | 'rejected' | 'generated';
  requestedBy: string;
  requestedAt: string;
  /** 幂等键 */
  idempotencyKey: string;
}

export interface CreateOutputRequest {
  templateId: string;
  format: 'pdf' | 'xlsx' | 'csv';
  requestedBy: string;
  idempotencyKey: string;
}

/** 类型化 HTTP 客户端接口（由 T-D2-api-client 提供实现） */
export interface ApiClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

/* ------------------------------------------------------------------ */
/* 错误码                                                              */
/* ------------------------------------------------------------------ */

export const ErrorCode = {
  INVALID_TEMPLATE_ID: 'E_INVALID_TEMPLATE_ID',
  INVALID_FORMAT: 'E_INVALID_FORMAT',
  INVALID_REQUESTED_BY: 'E_INVALID_REQUESTED_BY',
  INVALID_IDEMPOTENCY_KEY: 'E_INVALID_IDEMPOTENCY_KEY',
  TEMPLATE_NOT_FOUND: 'E_TEMPLATE_NOT_FOUND',
  DUPLICATE_REQUEST: 'E_DUPLICATE_REQUEST',
  UPSTREAM_FAILURE: 'E_UPSTREAM_FAILURE',
} as const;

export type ErrorCodeValue = (typeof ErrorCode)[keyof typeof ErrorCode];

export class ControlledOutputError extends Error {
  public readonly code: ErrorCodeValue;
  constructor(code: ErrorCodeValue, message: string) {
    super(message);
    this.name = 'ControlledOutputError';
    this.code = code;
  }
}

/* ------------------------------------------------------------------ */
/* 输入校验 (handler 层)                                               */
/* ------------------------------------------------------------------ */

const VALID_FORMATS: ReadonlyArray<CreateOutputRequest['format']> = ['pdf', 'xlsx', 'csv'];

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

export function validateCreateRequest(input: unknown): CreateOutputRequest {
  if (typeof input !== 'object' || input === null) {
    throw new ControlledOutputError(ErrorCode.INVALID_TEMPLATE_ID, '请求体必须为对象');
  }
  const raw = input as Record<string, unknown>;

  if (!isNonEmptyString(raw.templateId)) {
    throw new ControlledOutputError(ErrorCode.INVALID_TEMPLATE_ID, 'templateId 不能为空');
  }
  if (!isNonEmptyString(raw.format) || !VALID_FORMATS.includes(raw.format as CreateOutputRequest['format'])) {
    throw new ControlledOutputError(ErrorCode.INVALID_FORMAT, 'format 必须为 pdf/xlsx/csv');
  }
  if (!isNonEmptyString(raw.requestedBy)) {
    throw new ControlledOutputError(ErrorCode.INVALID_REQUESTED_BY, 'requestedBy 不能为空');
  }
  if (!isNonEmptyString(raw.idempotencyKey)) {
    throw new ControlledOutputError(ErrorCode.INVALID_IDEMPOTENCY_KEY, 'idempotencyKey 不能为空');
  }

  return {
    templateId: raw.templateId.trim(),
    format: raw.format as CreateOutputRequest['format'],
    requestedBy: raw.requestedBy.trim(),
    idempotencyKey: raw.idempotencyKey.trim(),
  };
}

/* ------------------------------------------------------------------ */
/* repo 层 (数据访问)                                                  */
/* ------------------------------------------------------------------ */

export interface ControlledOutputRepo {
  listTemplates(): Promise<ReportTemplate[]>;
  listOutputs(): Promise<ControlledOutputRecord[]>;
  createOutput(req: CreateOutputRequest): Promise<ControlledOutputRecord>;
}

export function createControlledOutputRepo(api: ApiClient): ControlledOutputRepo {
  return {
    async listTemplates(): Promise<ReportTemplate[]> {
      try {
        const res = await api.get<{ items: ReportTemplate[] }>('/api/tnet/report-templates');
        return Array.isArray(res.items) ? res.items : [];
      } catch (err) {
        throw new ControlledOutputError(
          ErrorCode.UPSTREAM_FAILURE,
          `加载报表模板失败: ${(err as Error).message}`,
        );
      }
    },
    async listOutputs(): Promise<ControlledOutputRecord[]> {
      try {
        const res = await api.get<{ items: ControlledOutputRecord[] }>('/api/tnet/controlled-outputs');
        return Array.isArray(res.items) ? res.items : [];
      } catch (err) {
        throw new ControlledOutputError(
          ErrorCode.UPSTREAM_FAILURE,
          `加载受控输出失败: ${(err as Error).message}`,
        );
      }
    },
    async createOutput(req: CreateOutputRequest): Promise<ControlledOutputRecord> {
      try {
        return await api.post<ControlledOutputRecord>('/api/tnet/controlled-outputs', req);
      } catch (err) {
        const e = err as { status?: number; message?: string };
        if (e.status === 409) {
          throw new ControlledOutputError(ErrorCode.DUPLICATE_REQUEST, '重复提交（幂等键已存在）');
        }
        throw new ControlledOutputError(
          ErrorCode.UPSTREAM_FAILURE,
          `创建受控输出失败: ${e.message ?? 'unknown'}`,
        );
      }
    },
  };
}

/* ------------------------------------------------------------------ */
/* service 层 (业务)                                                   */
/* ------------------------------------------------------------------ */

export interface ControlledOutputService {
  loadDashboard(): Promise<{ templates: ReportTemplate[]; outputs: ControlledOutputRecord[] }>;
  submitOutput(input: unknown): Promise<ControlledOutputRecord>;
}

export function createControlledOutputService(repo: ControlledOutputRepo): ControlledOutputService {
  return {
    async loadDashboard() {
      const [templates, outputs] = await Promise.all([repo.listTemplates(), repo.listOutputs()]);
      return { templates, outputs };
    },
    async submitOutput(input: unknown) {
      const req = validateCreateRequest(input);
      const templates = await repo.listTemplates();
      const tpl = templates.find((t) => t.id === req.templateId);
      if (!tpl) {
        throw new ControlledOutputError(ErrorCode.TEMPLATE_NOT_FOUND, `模板不存在: ${req.templateId}`);
      }
      if (tpl.format !== req.format) {
        throw new ControlledOutputError(
          ErrorCode.INVALID_FORMAT,
          `模板 ${tpl.id} 仅支持格式 ${tpl.format}`,
        );
      }
      return repo.createOutput(req);
    },
  };
}

/* ------------------------------------------------------------------ */
/* React 页面组件                                                      */
/* ------------------------------------------------------------------ */

export interface ControlledOutputPageProps {
  /** 由 T-D2-api-client 注入的类型化 HTTP 客户端 */
  apiClient: ApiClient;
  /** 当前操作人 */
  currentUser: string;
}

export function ControlledOutputPage(props: ControlledOutputPageProps): JSX.Element {
  const { apiClient, currentUser } = props;
  const service = useMemo(
    () => createControlledOutputService(createControlledOutputRepo(apiClient)),
    [apiClient],
  );

  const [templates, setTemplates] = useState<ReportTemplate[]>([]);
  const [outputs, setOutputs] = useState<ControlledOutputRecord[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [notice, setNotice] = useState<string>('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await service.loadDashboard();
      setTemplates(data.templates);
      setOutputs(data.outputs);
      if (data.templates.length > 0) {
        setSelectedTemplateId((prev) => (prev ? prev : data.templates[0].id));
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [service]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const selectedTemplate = useMemo(
    () => templates.find((t) => t.id === selectedTemplateId),
    [templates, selectedTemplateId],
  );

  const handleSubmit = useCallback(async () => {
    if (!selectedTemplate) {
      setError('请先选择报表模板');
      return;
    }
    setLoading(true);
    setError('');
    setNotice('');
    try {
      const record = await service.submitOutput({
        templateId: selectedTemplate.id,
        format: selectedTemplate.format,
        requestedBy: currentUser,
        idempotencyKey: `${selectedTemplate.id}:${selectedTemplate.format}:${currentUser}:${Date.now()}`,
      });
      setNotice(`已提交受控输出请求: ${record.id}`);
      await refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [selectedTemplate, currentUser, service, refresh]);

  return (
    <div className="page-controlled-output" data-testid="page-controlled-output">
      <header className="page-header">
        <h1>报表模板与受控输出</h1>
        <button type="button" onClick={() => void refresh()} disabled={loading}>
          刷新
        </button>
      </header>

      {error ? (
        <div className="page-error" role="alert" data-testid="page-error">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="page-notice" data-testid="page-notice">
          {notice}
        </div>
      ) : null}

      <section className="template-section">
        <h2>报表模板</h2>
        {templates.length === 0 ? (
          <p data-testid="template-empty">暂无模板</p>
        ) : (
          <ul className="template-list">
            {templates.map((tpl) => (
              <li key={tpl.id} data-testid={`template-${tpl.id}`}>
                <label>
                  <input
                    type="radio"
                    name="template"
                    value={tpl.id}
                    checked={selectedTemplateId === tpl.id}
                    onChange={() => setSelectedTemplateId(tpl.id)}
                  />
                  {tpl.name} (v{tpl.version}, {tpl.format})
                  {tpl.controlled ? ' [受控]' : ''}
                </label>
              </li>
            ))}
          </ul>
        )}
        <button
          type="button"
          onClick={() => void handleSubmit()}
          disabled={loading || !selectedTemplate}
          data-testid="submit-output"
        >
          提交受控输出
        </button>
      </section>

      <section className="output-section">
        <h2>受控输出记录</h2>
        {outputs.length === 0 ? (
          <p data-testid="output-empty">暂无输出记录</p>
        ) : (
          <table className="output-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>模板</th>
                <th>格式</th>
                <th>状态</th>
                <th>申请人</th>
                <th>申请时间</th>
              </tr>
            </thead>
            <tbody>
              {outputs.map((o) => (
                <tr key={o.id} data-testid={`output-${o.id}`}>
                  <td>{o.id}</td>
                  <td>{o.templateName}</td>
                  <td>{o.format}</td>
                  <td>{statusLabel(o.status)}</td>
                  <td>{o.requestedBy}</td>
                  <td>{o.requestedAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

export default ControlledOutputPage;
