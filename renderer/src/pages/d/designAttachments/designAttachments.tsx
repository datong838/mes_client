import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/**
 * D.page.designAttachments (module TNET, domain page)
 *
 * 附件与上传 页面。
 *
 * 数据访问通过上游 T-D2-api-client 提供的类型化 HTTP 客户端接真 API，
 * 不在此文件内 mock 任何数据。
 */

/* ------------------------------------------------------------------ */
/* 类型化 HTTP 客户端（来自 T-D2-api-client 的约定）                     */
/* ------------------------------------------------------------------ */

export interface ApiErrorShape {
  code: string;
  message: string;
  status?: number;
}

export class ApiError extends Error {
  public readonly code: string;
  public readonly status: number;

  constructor(shape: ApiErrorShape) {
    super(shape.message);
    this.name = 'ApiError';
    this.code = shape.code;
    this.status = shape.status ?? 0;
  }
}

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | boolean | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
  delete<T>(path: string, query?: Record<string, string | number | boolean | undefined>): Promise<T>;
}

/* ------------------------------------------------------------------ */
/* 领域模型                                                             */
/* ------------------------------------------------------------------ */

export interface DesignAttachment {
  id: string;
  designId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedBy: string;
  uploadedAt: string;
  url: string;
}

export interface AttachmentListResult {
  items: DesignAttachment[];
  total: number;
}

export interface UploadAttachmentInput {
  designId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  contentBase64: string;
  /** 幂等键：同一 designId + 文件内容重复提交时服务端返回同一附件 */
  idempotencyKey: string;
}

/* ------------------------------------------------------------------ */
/* 输入校验 + 错误码                                                     */
/* ------------------------------------------------------------------ */

export type ValidationCode =
  | 'ERR_DESIGN_ID_REQUIRED'
  | 'ERR_FILE_NAME_REQUIRED'
  | 'ERR_FILE_NAME_TOO_LONG'
  | 'ERR_MIME_TYPE_REQUIRED'
  | 'ERR_SIZE_INVALID'
  | 'ERR_SIZE_TOO_LARGE'
  | 'ERR_CONTENT_REQUIRED'
  | 'ERR_IDEMPOTENCY_KEY_REQUIRED';

export interface ValidationIssue {
  code: ValidationCode;
  message: string;
  field: keyof UploadAttachmentInput;
}

export const MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024; // 20MB
const MAX_FILE_NAME_LENGTH = 255;

export function validateUploadInput(
  input: Partial<UploadAttachmentInput>,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!input.designId || input.designId.trim().length === 0) {
    issues.push({
      code: 'ERR_DESIGN_ID_REQUIRED',
      message: 'designId 不能为空',
      field: 'designId',
    });
  }

  const fileName = input.fileName?.trim() ?? '';
  if (fileName.length === 0) {
    issues.push({
      code: 'ERR_FILE_NAME_REQUIRED',
      message: '文件名不能为空',
      field: 'fileName',
    });
  } else if (fileName.length > MAX_FILE_NAME_LENGTH) {
    issues.push({
      code: 'ERR_FILE_NAME_TOO_LONG',
      message: `文件名长度不能超过 ${MAX_FILE_NAME_LENGTH}`,
      field: 'fileName',
    });
  }

  if (!input.mimeType || input.mimeType.trim().length === 0) {
    issues.push({
      code: 'ERR_MIME_TYPE_REQUIRED',
      message: 'mimeType 不能为空',
      field: 'mimeType',
    });
  }

  const size = input.sizeBytes;
  if (typeof size !== 'number' || !Number.isFinite(size) || size <= 0) {
    issues.push({
      code: 'ERR_SIZE_INVALID',
      message: '文件大小必须为正数',
      field: 'sizeBytes',
    });
  } else if (size > MAX_ATTACHMENT_BYTES) {
    issues.push({
      code: 'ERR_SIZE_TOO_LARGE',
      message: `文件大小不能超过 ${MAX_ATTACHMENT_BYTES} 字节`,
      field: 'sizeBytes',
    });
  }

  if (!input.contentBase64 || input.contentBase64.length === 0) {
    issues.push({
      code: 'ERR_CONTENT_REQUIRED',
      message: '文件内容不能为空',
      field: 'contentBase64',
    });
  }

  if (!input.idempotencyKey || input.idempotencyKey.trim().length === 0) {
    issues.push({
      code: 'ERR_IDEMPOTENCY_KEY_REQUIRED',
      message: '幂等键不能为空',
      field: 'idempotencyKey',
    });
  }

  return issues;
}

/* ------------------------------------------------------------------ */
/* Service 层：业务编排                                                  */
/* ------------------------------------------------------------------ */

export interface DesignAttachmentsService {
  list(designId: string): Promise<AttachmentListResult>;
  upload(input: UploadAttachmentInput): Promise<DesignAttachment>;
  remove(designId: string, attachmentId: string): Promise<void>;
}

export function createDesignAttachmentsService(http: HttpClient): DesignAttachmentsService {
  return {
    async list(designId: string): Promise<AttachmentListResult> {
      if (!designId || designId.trim().length === 0) {
        throw new ApiError({
          code: 'ERR_DESIGN_ID_REQUIRED',
          message: 'designId 不能为空',
        });
      }
      return http.get<AttachmentListResult>('/tnet/page/design-attachments', {
        designId,
      });
    },

    async upload(input: UploadAttachmentInput): Promise<DesignAttachment> {
      const issues = validateUploadInput(input);
      if (issues.length > 0) {
        const first = issues[0];
        throw new ApiError({ code: first.code, message: first.message });
      }
      return http.post<DesignAttachment>('/tnet/page/design-attachments', {
        designId: input.designId,
        fileName: input.fileName.trim(),
        mimeType: input.mimeType.trim(),
        sizeBytes: input.sizeBytes,
        contentBase64: input.contentBase64,
        idempotencyKey: input.idempotencyKey,
      });
    },

    async remove(designId: string, attachmentId: string): Promise<void> {
      if (!designId || designId.trim().length === 0) {
        throw new ApiError({
          code: 'ERR_DESIGN_ID_REQUIRED',
          message: 'designId 不能为空',
        });
      }
      if (!attachmentId || attachmentId.trim().length === 0) {
        throw new ApiError({
          code: 'ERR_ATTACHMENT_ID_REQUIRED',
          message: 'attachmentId 不能为空',
        });
      }
      await http.delete<{ ok: boolean }>('/tnet/page/design-attachments', {
        designId,
        attachmentId,
      });
    },
  };
}

/* ------------------------------------------------------------------ */
/* 工具函数                                                             */
/* ------------------------------------------------------------------ */

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '-';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function buildIdempotencyKey(designId: string, fileName: string, sizeBytes: number): string {
  return `${designId}::${fileName}::${sizeBytes}`;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('读取文件失败'));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('读取文件失败'));
        return;
      }
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.readAsDataURL(file);
  });
}

/* ------------------------------------------------------------------ */
/* 页面组件                                                             */
/* ------------------------------------------------------------------ */

export interface DesignAttachmentsPageProps {
  http: HttpClient;
  designId: string;
}

type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready'; items: DesignAttachment[]; total: number }
  | { kind: 'error'; code: string; message: string };

export function DesignAttachmentsPage(props: DesignAttachmentsPageProps): JSX.Element {
  const { http, designId } = props;
  const service = useMemo(() => createDesignAttachmentsService(http), [http]);

  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [uploading, setUploading] = useState<boolean>(false);
  const [notice, setNotice] = useState<string>('');
  const [errorText, setErrorText] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const reload = useCallback(async (): Promise<void> => {
    setState({ kind: 'loading' });
    try {
      const result = await service.list(designId);
      setState({ kind: 'ready', items: result.items, total: result.total });
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : null;
      setState({
        kind: 'error',
        code: apiErr?.code ?? 'ERR_UNKNOWN',
        message: apiErr?.message ?? (err instanceof Error ? err.message : '加载失败'),
      });
    }
  }, [service, designId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleUpload = useCallback(
    async (file: File): Promise<void> => {
      setErrorText('');
      setNotice('');
      setUploading(true);
      try {
        const contentBase64 = await readFileAsBase64(file);
        const input: UploadAttachmentInput = {
          designId,
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          contentBase64,
          idempotencyKey: buildIdempotencyKey(designId, file.name, file.size),
        };
        const issues = validateUploadInput(input);
        if (issues.length > 0) {
          setErrorText(`${issues[0].code}: ${issues[0].message}`);
          return;
        }
        const created = await service.upload(input);
        setNotice(`已上传：${created.fileName}`);
        await reload();
      } catch (err) {
        const apiErr = err instanceof ApiError ? err : null;
        setErrorText(
          apiErr ? `${apiErr.code}: ${apiErr.message}` : err instanceof Error ? err.message : '上传失败',
        );
      } finally {
        setUploading(false);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    },
    [service, designId, reload],
  );

  const handleRemove = useCallback(
    async (attachmentId: string): Promise<void> => {
      setErrorText('');
      setNotice('');
      try {
        await service.remove(designId, attachmentId);
        setNotice('已删除附件');
        await reload();
      } catch (err) {
        const apiErr = err instanceof ApiError ? err : null;
        setErrorText(
          apiErr ? `${apiErr.code}: ${apiErr.message}` : err instanceof Error ? err.message : '删除失败',
        );
      }
    },
    [service, designId, reload],
  );

  const onFileChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>): void => {
      const file = event.target.files && event.target.files[0];
      if (file) {
        void handleUpload(file);
      }
    },
    [handleUpload],
  );

  return (
    <section className="tnet-page tnet-design-attachments" data-testid="design-attachments-page">
      <header className="tnet-page__header">
        <h1>附件与上传</h1>
        <p className="tnet-page__subtitle">设计编号：{designId}</p>
      </header>

      <div className="tnet-page__toolbar">
        <input
          ref={fileInputRef}
          type="file"
          data-testid="attachment-file-input"
          disabled={uploading}
          onChange={onFileChange}
        />
        <button type="button" data-testid="attachment-refresh" onClick={() => void reload()}>
          刷新
        </button>
        {uploading ? <span data-testid="attachment-uploading">上传中…</span> : null}
      </div>

      {notice ? (
        <div className="tnet-page__notice" data-testid="attachment-notice" role="status">
          {notice}
        </div>
      ) : null}

      {errorText ? (
        <div className="tnet-page__error" data-testid="attachment-error" role="alert">
          {errorText}
        </div>
      ) : null}

      {state.kind === 'loading' ? (
        <div data-testid="attachment-loading">加载中…</div>
      ) : null}

      {state.kind === 'error' ? (
        <div data-testid="attachment-load-error" role="alert">
          {state.code}: {state.message}
        </div>
      ) : null}

      {state.kind === 'ready' ? (
        <table className="tnet-table" data-testid="attachment-table">
          <thead>
            <tr>
              <th>文件名</th>
              <th>类型</th>
              <th>大小</th>
              <th>上传人</th>
              <th>上传时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {state.items.length === 0 ? (
              <tr>
                <td colSpan={6} data-testid="attachment-empty">
                  暂无附件
                </td>
              </tr>
            ) : (
              state.items.map((item) => (
                <tr key={item.id} data-testid={`attachment-row-${item.id}`}>
                  <td>
                    <a href={item.url} target="_blank" rel="noreferrer">
                      {item.fileName}
                    </a>
                  </td>
                  <td>{item.mimeType}</td>
                  <td>{formatBytes(item.sizeBytes)}</td>
                  <td>{item.uploadedBy}</td>
                  <td>{item.uploadedAt}</td>
                  <td>
                    <button
                      type="button"
                      data-testid={`attachment-remove-${item.id}`}
                      onClick={() => void handleRemove(item.id)}
                    >
                      删除
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      ) : null}
    </section>
  );
}

export default DesignAttachmentsPage;
