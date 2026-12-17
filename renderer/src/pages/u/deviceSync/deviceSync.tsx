import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * U.page.deviceSync (模块 TNET, 域 page)
 * 同步队列与回执页面。
 *
 * 分层：
 *  - handler: 入参校验 + 编排（validateXxx / submitSync / loadQueue）
 *  - service: 业务规则（状态机、幂等键生成、回执合并）
 *  - repo: 数据访问（通过类型化 HTTP 客户端接真 API）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type SyncTaskStatus = 'pending' | 'syncing' | 'success' | 'failed';

export interface SyncTask {
  id: string;
  deviceId: string;
  deviceName: string;
  payload: string;
  status: SyncTaskStatus;
  attempts: number;
  updatedAt: string;
  receipt?: SyncReceipt;
}

export interface SyncReceipt {
  taskId: string;
  code: number;
  message: string;
  receivedAt: string;
}

export interface SyncQueueResponse {
  tasks: SyncTask[];
  receipts: SyncReceipt[];
}

export interface SubmitSyncInput {
  deviceId: string;
  deviceName: string;
  payload: string;
  idempotencyKey: string;
}

export interface SubmitSyncResult {
  task: SyncTask;
  duplicated: boolean;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现）。 */
export interface HttpClient {
  get<T>(url: string): Promise<T>;
  post<T>(url: string, body: unknown): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const SyncErrorCode = {
  INVALID_DEVICE_ID: 'E_INVALID_DEVICE_ID',
  INVALID_DEVICE_NAME: 'E_INVALID_DEVICE_NAME',
  INVALID_PAYLOAD: 'E_INVALID_PAYLOAD',
  INVALID_IDEMPOTENCY_KEY: 'E_INVALID_IDEMPOTENCY_KEY',
  NETWORK: 'E_NETWORK',
  BAD_RESPONSE: 'E_BAD_RESPONSE',
} as const;

export type SyncErrorCodeValue = (typeof SyncErrorCode)[keyof typeof SyncErrorCode];

export class SyncError extends Error {
  public readonly code: SyncErrorCodeValue;

  constructor(code: SyncErrorCodeValue, message: string) {
    super(message);
    this.name = 'SyncError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// handler: 入参校验
// ---------------------------------------------------------------------------

const DEVICE_ID_RE = /^[A-Za-z0-9_-]{3,64}$/;
const IDEMPOTENCY_KEY_RE = /^[A-Za-z0-9:_-]{8,128}$/;

export function validateSubmitSyncInput(input: SubmitSyncInput): void {
  if (typeof input.deviceId !== 'string' || !DEVICE_ID_RE.test(input.deviceId)) {
    throw new SyncError(
      SyncErrorCode.INVALID_DEVICE_ID,
      'deviceId 必须为 3-64 位字母、数字、下划线或短横线',
    );
  }
  if (
    typeof input.deviceName !== 'string' ||
    input.deviceName.trim().length === 0 ||
    input.deviceName.length > 128
  ) {
    throw new SyncError(
      SyncErrorCode.INVALID_DEVICE_NAME,
      'deviceName 不能为空且长度不超过 128',
    );
  }
  if (typeof input.payload !== 'string' || input.payload.trim().length === 0) {
    throw new SyncError(SyncErrorCode.INVALID_PAYLOAD, 'payload 不能为空');
  }
  if (
    typeof input.idempotencyKey !== 'string' ||
    !IDEMPOTENCY_KEY_RE.test(input.idempotencyKey)
  ) {
    throw new SyncError(
      SyncErrorCode.INVALID_IDEMPOTENCY_KEY,
      'idempotencyKey 必须为 8-128 位字母、数字、冒号、下划线或短横线',
    );
  }
}

// ---------------------------------------------------------------------------
// service: 业务规则
// ---------------------------------------------------------------------------

export function buildIdempotencyKey(deviceId: string, payload: string): string {
  // 简单稳定哈希（FNV-1a 32bit），保证同一设备同一载荷重复提交得到同一幂等键。
  let hash = 0x811c9dc5;
  const source = `${deviceId}::${payload}`;
  for (let i = 0; i < source.length; i += 1) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `sync:${deviceId}:${hash.toString(16).padStart(8, '0')}`;
}

export function mergeReceipts(tasks: SyncTask[], receipts: SyncReceipt[]): SyncTask[] {
  const byTaskId = new Map<string, SyncReceipt>();
  for (const receipt of receipts) {
    byTaskId.set(receipt.taskId, receipt);
  }
  return tasks.map((task) => {
    const receipt = byTaskId.get(task.id);
    if (!receipt) {
      return task;
    }
    return {
      ...task,
      status: receipt.code === 0 ? 'success' : 'failed',
      receipt,
    };
  });
}

export function summarize(tasks: SyncTask[]): Record<SyncTaskStatus, number> {
  const result: Record<SyncTaskStatus, number> = {
    pending: 0,
    syncing: 0,
    success: 0,
    failed: 0,
  };
  for (const task of tasks) {
    result[task.status] += 1;
  }
  return result;
}

// ---------------------------------------------------------------------------
// repo: 数据访问（真 API）
// ---------------------------------------------------------------------------

export const SYNC_QUEUE_ENDPOINT = '/api/tnet/device-sync/queue';
export const SYNC_SUBMIT_ENDPOINT = '/api/tnet/device-sync/submit';

export interface SyncRepo {
  fetchQueue(): Promise<SyncQueueResponse>;
  submit(input: SubmitSyncInput): Promise<SubmitSyncResult>;
}

export function createSyncRepo(http: HttpClient): SyncRepo {
  return {
    async fetchQueue(): Promise<SyncQueueResponse> {
      try {
        const data = await http.get<SyncQueueResponse>(SYNC_QUEUE_ENDPOINT);
        if (!data || !Array.isArray(data.tasks) || !Array.isArray(data.receipts)) {
          throw new SyncError(SyncErrorCode.BAD_RESPONSE, '同步队列响应格式非法');
        }
        return data;
      } catch (err) {
        if (err instanceof SyncError) {
          throw err;
        }
        throw new SyncError(SyncErrorCode.NETWORK, '拉取同步队列失败');
      }
    },
    async submit(input: SubmitSyncInput): Promise<SubmitSyncResult> {
      try {
        const data = await http.post<SubmitSyncResult>(SYNC_SUBMIT_ENDPOINT, input);
        if (!data || !data.task || typeof data.task.id !== 'string') {
          throw new SyncError(SyncErrorCode.BAD_RESPONSE, '提交同步响应格式非法');
        }
        return data;
      } catch (err) {
        if (err instanceof SyncError) {
          throw err;
        }
        throw new SyncError(SyncErrorCode.NETWORK, '提交同步任务失败');
      }
    },
  };
}

// ---------------------------------------------------------------------------
// handler: 编排
// ---------------------------------------------------------------------------

export async function loadQueue(repo: SyncRepo): Promise<SyncTask[]> {
  const data = await repo.fetchQueue();
  return mergeReceipts(data.tasks, data.receipts);
}

export async function submitSync(
  repo: SyncRepo,
  input: SubmitSyncInput,
): Promise<SubmitSyncResult> {
  validateSubmitSyncInput(input);
  return repo.submit(input);
}

// ---------------------------------------------------------------------------
// React 页面
// ---------------------------------------------------------------------------

export interface DeviceSyncPageProps {
  http: HttpClient;
}

const STATUS_LABEL: Record<SyncTaskStatus, string> = {
  pending: '待同步',
  syncing: '同步中',
  success: '成功',
  failed: '失败',
};

export function DeviceSyncPage({ http }: DeviceSyncPageProps): JSX.Element {
  const repo = useMemo(() => createSyncRepo(http), [http]);
  const [tasks, setTasks] = useState<SyncTask[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [deviceId, setDeviceId] = useState<string>('dev-001');
  const [deviceName, setDeviceName] = useState<string>('网关设备 001');
  const [payload, setPayload] = useState<string>('{"online":true}');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const refresh = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const next = await loadQueue(repo);
      setTasks(next);
    } catch (err) {
      setError(err instanceof SyncError ? `${err.code}: ${err.message}` : '未知错误');
    } finally {
      setLoading(false);
    }
  }, [repo]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      setSubmitting(true);
      setError('');
      try {
        const idempotencyKey = buildIdempotencyKey(deviceId, payload);
        await submitSync(repo, { deviceId, deviceName, payload, idempotencyKey });
        await refresh();
      } catch (err) {
        setError(err instanceof SyncError ? `${err.code}: ${err.message}` : '未知错误');
      } finally {
        setSubmitting(false);
      }
    },
    [repo, deviceId, deviceName, payload, refresh],
  );

  const stats = useMemo(() => summarize(tasks), [tasks]);

  return (
    <div className="device-sync-page" data-testid="device-sync-page">

      <ProtoPage
        eyebrow="SYS-11 / 设备同步队列"
        title="设备同步队列与回执"
        hint={
          <>
            车间终端离线时把数据排进队列，联网后按序上报，服务端回执确认。<strong>失败要重试、回执要留痕</strong>——
            没有回执的「已同步」等于没同步。
          </>
        }
        tabs={[
          { label: '设备同步队列（本步骤）', path: '/page/device-sync', current: true },
          { label: '本班工序卡', path: '/page/shop-floor' },
          { label: '现场观察事项', path: '/page/shop-observation' },
          { label: '操作日志', path: '/page/operation-log' },
        ]}
        steps={[
          { title: '终端采集', owner: '操作工', state: 'current' },
          { title: '入队待同步', owner: '终端' },
          { title: '上报服务端', owner: '系统' },
          { title: '回执确认', owner: '系统' },
          { title: '失败重试', owner: '运维' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '待同步', value: `${stats.pending}`, tone: 'amber' },
              { label: '同步中', value: `${stats.syncing}`, tone: 'blue' },
              { label: '成功', value: `${stats.success}`, tone: 'green' },
              { label: '失败', value: `${stats.failed}`, tone: 'amber' },
            ]}
          />
        }
      >
        <div className="toolbar">
          <button type="button" onClick={() => void refresh()} disabled={loading}>
            {loading ? '刷新中…' : '刷新队列'}
          </button>
        </div>

      {error ? (
        <div className="notice" role="alert" data-testid="device-sync-error">
          <span>{error}</span>
        </div>
      ) : null}

        <ProtoSection title="提交同步任务" bleed={false} meta="设备 / 载荷">
      <form className="device-sync-page__form" onSubmit={(e) => void onSubmit(e)}>
        <label>
          设备 ID
          <input
            value={deviceId}
            onChange={(e) => setDeviceId(e.target.value)}
            data-testid="device-id-input"
          />
        </label>
        <label>
          设备名称
          <input
            value={deviceName}
            onChange={(e) => setDeviceName(e.target.value)}
            data-testid="device-name-input"
          />
        </label>
        <label>
          同步载荷
          <textarea
            value={payload}
            onChange={(e) => setPayload(e.target.value)}
            data-testid="payload-input"
          />
        </label>
        <button type="submit" disabled={submitting} data-testid="submit-sync">
          {submitting ? '提交中…' : '提交同步'}
        </button>
      </form>
        </ProtoSection>

        <ProtoSection
          title="同步队列"
          meta={`${tasks.length} 条任务`}
          lead="「尝试次数」大于 1 说明重试过。回执为空的任务是「发出去了但没确认」——这种最危险，容易被当成已同步。"
        >
          <div className="table-scroll">
      <table className="device-sync-page__table" data-testid="device-sync-table">
        <thead>
          <tr>
            <th>任务 ID</th>
            <th>设备</th>
            <th>状态</th>
            <th>尝试次数</th>
            <th>回执</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>
          {tasks.length === 0 ? (
            <tr>
              <td colSpan={6}>暂无同步任务</td>
            </tr>
          ) : (
            tasks.map((task) => (
              <tr key={task.id} data-testid={`task-row-${task.id}`}>
                <td>{task.id}</td>
                <td>{task.deviceName}</td>
                <td data-status={task.status}>{STATUS_LABEL[task.status]}</td>
                <td>{task.attempts}</td>
                <td>{task.receipt ? `${task.receipt.code} ${task.receipt.message}` : '-'}</td>
                <td>{task.updatedAt}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
          </div>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>没有回执不算同步成功。</strong> 请求发出只是「送出去了」，服务端回执才是「收到了」。中断在中间的情况，两边状态会不一致。
          </p>
          <p>
            <strong>重试要有上限。</strong> 一直失败的条目要报警而不是无限重试。无限重试会把一条错数据反复写进服务端，比失败更麻烦。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default DeviceSyncPage;
