import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.equipmentFaultJourney
 * 设备故障旅程页面：展示单台设备从「故障上报 -> 派工 -> 维修 -> 验收」的完整旅程时间线，
 * 并支持在旅程节点上提交「记录调试」与「接受派工」两类动作（接真 API，不 mock）。
 */

export type FaultJourneyStage =
  | 'reported'
  | 'dispatched'
  | 'accepted'
  | 'repairing'
  | 'commissioned'
  | 'closed';

export interface FaultJourneyNode {
  id: string;
  stage: FaultJourneyStage;
  title: string;
  operator: string;
  occurredAt: string;
  remark?: string;
}

export interface EquipmentFaultJourney {
  equipmentId: string;
  equipmentName: string;
  faultCode: string;
  status: FaultJourneyStage;
  nodes: FaultJourneyNode[];
}

export interface RecordCommissioningPayload {
  equipmentId: string;
  faultCode: string;
  commissioningResult: 'pass' | 'fail';
  remark?: string;
}

export interface AcceptAssignmentPayload {
  equipmentId: string;
  assignmentId: string;
  acceptedBy: string;
}

export interface ApiResult<T> {
  code: number;
  message: string;
  data: T;
}

export interface HttpClient {
  get<T>(url: string, params?: Record<string, string | number>): Promise<ApiResult<T>>;
  post<T>(url: string, body: unknown): Promise<ApiResult<T>>;
}

export const API_PATHS = {
  journey: '/api/tnet/equipment/fault-journey',
  recordCommissioning: '/api/equipment/recordCommissioning',
  acceptAssignment: '/api/maintenance/acceptAssignment',
} as const;

export const STAGE_LABELS: Record<FaultJourneyStage, string> = {
  reported: '故障上报',
  dispatched: '已派工',
  accepted: '已接单',
  repairing: '维修中',
  commissioned: '已调试',
  closed: '已关闭',
};

export const STAGE_ORDER: FaultJourneyStage[] = [
  'reported',
  'dispatched',
  'accepted',
  'repairing',
  'commissioned',
  'closed',
];

export class ValidationError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ValidationError';
    this.code = code;
  }
}

export function validateEquipmentId(equipmentId: string): string {
  const trimmed = (equipmentId ?? '').trim();
  if (!trimmed) {
    throw new ValidationError('E_PARAM_EQUIPMENT_ID_REQUIRED', '设备编号不能为空');
  }
  if (!/^[A-Za-z0-9_-]{2,64}$/.test(trimmed)) {
    throw new ValidationError('E_PARAM_EQUIPMENT_ID_INVALID', '设备编号格式非法');
  }
  return trimmed;
}

export function validateRecordCommissioning(payload: RecordCommissioningPayload): RecordCommissioningPayload {
  const equipmentId = validateEquipmentId(payload.equipmentId);
  const faultCode = (payload.faultCode ?? '').trim();
  if (!faultCode) {
    throw new ValidationError('E_PARAM_FAULT_CODE_REQUIRED', '故障编码不能为空');
  }
  if (payload.commissioningResult !== 'pass' && payload.commissioningResult !== 'fail') {
    throw new ValidationError('E_PARAM_COMMISSIONING_RESULT_INVALID', '调试结果必须为 pass 或 fail');
  }
  return {
    equipmentId,
    faultCode,
    commissioningResult: payload.commissioningResult,
    remark: payload.remark?.trim() || undefined,
  };
}

export function validateAcceptAssignment(payload: AcceptAssignmentPayload): AcceptAssignmentPayload {
  const equipmentId = validateEquipmentId(payload.equipmentId);
  const assignmentId = (payload.assignmentId ?? '').trim();
  if (!assignmentId) {
    throw new ValidationError('E_PARAM_ASSIGNMENT_ID_REQUIRED', '派工单号不能为空');
  }
  const acceptedBy = (payload.acceptedBy ?? '').trim();
  if (!acceptedBy) {
    throw new ValidationError('E_PARAM_ACCEPTED_BY_REQUIRED', '接单人不能为空');
  }
  return { equipmentId, assignmentId, acceptedBy };
}

/** 幂等键：同一设备 + 同一动作 + 同一业务主键只提交一次 */
export function buildIdempotencyKey(action: string, equipmentId: string, bizKey: string): string {
  return `${action}:${equipmentId}:${bizKey}`;
}

export interface JourneyService {
  loadJourney(equipmentId: string): Promise<EquipmentFaultJourney>;
  recordCommissioning(payload: RecordCommissioningPayload): Promise<{ nodeId: string }>;
  acceptAssignment(payload: AcceptAssignmentPayload): Promise<{ nodeId: string }>;
}

export function createJourneyService(http: HttpClient): JourneyService {
  return {
    async loadJourney(equipmentId: string): Promise<EquipmentFaultJourney> {
      const id = validateEquipmentId(equipmentId);
      const res = await http.get<EquipmentFaultJourney>(API_PATHS.journey, { equipmentId: id });
      if (res.code !== 0) {
        throw new ValidationError(`E_API_${res.code}`, res.message || '加载故障旅程失败');
      }
      if (!res.data || !Array.isArray(res.data.nodes)) {
        throw new ValidationError('E_API_EMPTY', '故障旅程数据为空');
      }
      return res.data;
    },
    async recordCommissioning(payload: RecordCommissioningPayload): Promise<{ nodeId: string }> {
      const valid = validateRecordCommissioning(payload);
      const res = await http.post<{ nodeId: string }>(API_PATHS.recordCommissioning, valid);
      if (res.code !== 0) {
        throw new ValidationError(`E_API_${res.code}`, res.message || '记录调试失败');
      }
      return res.data;
    },
    async acceptAssignment(payload: AcceptAssignmentPayload): Promise<{ nodeId: string }> {
      const valid = validateAcceptAssignment(payload);
      const res = await http.post<{ nodeId: string }>(API_PATHS.acceptAssignment, valid);
      if (res.code !== 0) {
        throw new ValidationError(`E_API_${res.code}`, res.message || '接受派工失败');
      }
      return res.data;
    },
  };
}

/** 幂等提交器：相同 key 的重复提交直接复用首次 Promise，避免重复落库 */
export function createIdempotentSubmitter() {
  // 记录的是「已发起/已完成」的 Promise，成功后保留结果——
  // 只删失败项。这样串行重复点击（间隔数秒）也会复用首次结果，而不是再落一次库。
  const cache = new Map<string, Promise<unknown>>();
  return function submit<T>(key: string, fn: () => Promise<T>): Promise<T> {
    const existing = cache.get(key);
    if (existing) {
      return existing as Promise<T>;
    }
    // (async () => fn()) 让 fn 同步抛错也变成 reject，从而走下面的清理分支。
    const p = (async () => fn())().catch((err) => {
      cache.delete(key);
      throw err;
    });
    cache.set(key, p);
    return p;
  };
}

export interface EquipmentFaultJourneyPageProps {
  http: HttpClient;
  equipmentId: string;
  acceptedBy?: string;
}

export function EquipmentFaultJourneyPage(props: EquipmentFaultJourneyPageProps): JSX.Element {
  const { http, equipmentId, acceptedBy = 'current-user' } = props;
  const service = useMemo(() => createJourneyService(http), [http]);
  const submit = useMemo(() => createIdempotentSubmitter(), []);

  const [journey, setJourney] = useState<EquipmentFaultJourney | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [notice, setNotice] = useState<string>('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await service.loadJourney(equipmentId);
      setJourney(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [service, equipmentId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const onRecordCommissioning = useCallback(
    async (result: 'pass' | 'fail') => {
      if (!journey) return;
      setError('');
      setNotice('');
      try {
        const key = buildIdempotencyKey('recordCommissioning', journey.equipmentId, journey.faultCode);
        await submit(key, () =>
          service.recordCommissioning({
            equipmentId: journey.equipmentId,
            faultCode: journey.faultCode,
            commissioningResult: result,
          }),
        );
        setNotice('调试记录已提交');
        await reload();
      } catch (e) {
        setError(e instanceof Error ? e.message : '提交失败');
      }
    },
    [journey, service, submit, reload],
  );

  const onAcceptAssignment = useCallback(
    async (assignmentId: string) => {
      if (!journey) return;
      setError('');
      setNotice('');
      try {
        const key = buildIdempotencyKey('acceptAssignment', journey.equipmentId, assignmentId);
        await submit(key, () =>
          service.acceptAssignment({
            equipmentId: journey.equipmentId,
            assignmentId,
            acceptedBy,
          }),
        );
        setNotice('派工已接受');
        await reload();
      } catch (e) {
        setError(e instanceof Error ? e.message : '提交失败');
      }
    },
    [journey, service, submit, reload, acceptedBy],
  );

  const currentIndex = journey ? STAGE_ORDER.indexOf(journey.status) : -1;

  return (
    <div className="equipment-fault-journey" data-testid="equipment-fault-journey">
      <header className="equipment-fault-journey__header">
        <h1>设备故障旅程</h1>
        {journey && (
          <div className="equipment-fault-journey__meta">
            <span data-testid="equipment-name">{journey.equipmentName}</span>
            <span data-testid="equipment-id">{journey.equipmentId}</span>
            <span data-testid="fault-code">{journey.faultCode}</span>
            <span data-testid="current-stage">{STAGE_LABELS[journey.status]}</span>
          </div>
        )}
      </header>

      {loading && <div data-testid="loading">加载中…</div>}
      {error && (
        <div className="equipment-fault-journey__error" role="alert" data-testid="error">
          {error}
        </div>
      )}
      {notice && (
        <div className="equipment-fault-journey__notice" data-testid="notice">
          {notice}
        </div>
      )}

      <ol className="equipment-fault-journey__steps" data-testid="stage-steps">
        {STAGE_ORDER.map((stage, idx) => (
          <li
            key={stage}
            data-testid={`stage-${stage}`}
            className={idx <= currentIndex ? 'is-done' : 'is-pending'}
          >
            {STAGE_LABELS[stage]}
          </li>
        ))}
      </ol>

      {journey && (
        <section className="equipment-fault-journey__timeline" data-testid="timeline">
          <h2>旅程时间线</h2>
          <ul>
            {journey.nodes.map((node) => (
              <li key={node.id} data-testid={`node-${node.id}`}>
                <strong>{node.title}</strong>
                <span>{STAGE_LABELS[node.stage]}</span>
                <span>{node.operator}</span>
                <time>{node.occurredAt}</time>
                {node.remark ? <p>{node.remark}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      )}

      {journey && (
        <section className="equipment-fault-journey__actions">
          <button type="button" data-testid="btn-commission-pass" onClick={() => void onRecordCommissioning('pass')}>
            记录调试通过
          </button>
          <button type="button" data-testid="btn-commission-fail" onClick={() => void onRecordCommissioning('fail')}>
            记录调试不通过
          </button>
          <button
            type="button"
            data-testid="btn-accept-assignment"
            onClick={() => void onAcceptAssignment(journey.faultCode)}
          >
            接受派工
          </button>
        </section>
      )}
    </div>
  );
}

export default EquipmentFaultJourneyPage;
