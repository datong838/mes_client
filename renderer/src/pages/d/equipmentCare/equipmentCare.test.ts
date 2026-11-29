import { describe, expect, it, vi } from 'vitest';
import {
  EquipmentCareError,
  EquipmentCareErrorCode,
  createEquipmentCareService,
  summarizeCommissioning,
  type EquipmentRecord,
  type HttpClient,
  type MaintenanceAssignment,
} from './equipmentCare.js';

function makeEquipment(overrides: Partial<EquipmentRecord> = {}): EquipmentRecord {
  return {
    id: 'eq-1',
    code: 'EQ-001',
    name: '数控机床',
    model: 'CNC-2000',
    location: 'A车间',
    commissioningStatus: 'commissioned',
    commissionedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeAssignment(overrides: Partial<MaintenanceAssignment> = {}): MaintenanceAssignment {
  return {
    id: 'as-1',
    equipmentId: 'eq-1',
    equipmentCode: 'EQ-001',
    planName: '季度保养',
    scheduledAt: '2024-02-01T00:00:00.000Z',
    status: 'assigned',
    assignee: '',
    ...overrides,
  };
}

function makeHttpClient(overrides: Partial<Record<keyof HttpClient, unknown>> = {}): HttpClient {
  return {
    get: vi.fn(async () => []),
    post: vi.fn(async () => ({})),
    ...overrides,
  } as unknown as HttpClient;
}

describe('equipmentCare service', () => {
  it('正常路径：加载快照并解析设备与维护任务', async () => {
    const http = makeHttpClient({
      get: vi.fn(async (path: string) => {
        if (path === '/api/equipment/records') {
          return [makeEquipment(), makeEquipment({ id: 'eq-2', commissioningStatus: 'pending' })];
        }
        if (path === '/api/maintenance/assignments') {
          return [makeAssignment()];
        }
        throw new Error(`unexpected path ${path}`);
      }),
    });
    const service = createEquipmentCareService(http);
    const snapshot = await service.loadSnapshot();
    expect(snapshot.equipment).toHaveLength(2);
    expect(snapshot.assignments).toHaveLength(1);
    expect(snapshot.equipment[0]?.code).toBe('EQ-001');
    expect(snapshot.assignments[0]?.status).toBe('assigned');
  });

  it('参数非法：接单时 assignmentId 为空抛出 INVALID_ASSIGNMENT_ID', async () => {
    const http = makeHttpClient();
    const service = createEquipmentCareService(http);
    await expect(service.acceptAssignment('   ', 'alice')).rejects.toMatchObject({
      code: EquipmentCareErrorCode.INVALID_ASSIGNMENT_ID,
    });
    await expect(service.acceptAssignment('as-1', '')).rejects.toMatchObject({
      code: EquipmentCareErrorCode.INVALID_ASSIGNEE,
    });
    expect(http.post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：重复接单返回已接单状态且不重复变更', async () => {
    const accepted = makeAssignment({ status: 'accepted', assignee: 'alice' });
    const post = vi.fn(async () => accepted);
    const http = makeHttpClient({ post } as unknown as Parameters<typeof makeHttpClient>[0]);
    const service = createEquipmentCareService(http);

    const first = await service.acceptAssignment('as-1', 'alice');
    const second = await service.acceptAssignment('as-1', 'alice');

    expect(first.status).toBe('accepted');
    expect(second.status).toBe('accepted');
    expect(second.assignee).toBe('alice');
    expect(post).toHaveBeenCalledTimes(2);
  });

  it('重复提交冲突：他人已接单抛出 DUPLICATE_ACCEPT', async () => {
    const http = makeHttpClient({
      post: vi.fn(async () => makeAssignment({ status: 'accepted', assignee: 'bob' } as unknown as Parameters<typeof makeAssignment>[0])),
    });
    const service = createEquipmentCareService(http);
    await expect(service.acceptAssignment('as-1', 'alice')).rejects.toBeInstanceOf(EquipmentCareError);
    await expect(service.acceptAssignment('as-1', 'alice')).rejects.toMatchObject({
      code: EquipmentCareErrorCode.DUPLICATE_ACCEPT,
    });
  });

  it('summarizeCommissioning 统计正确', () => {
    const summary = summarizeCommissioning([
      makeEquipment({ id: 'a', commissioningStatus: 'commissioned' }),
      makeEquipment({ id: 'b', commissioningStatus: 'pending' }),
      makeEquipment({ id: 'c', commissioningStatus: 'in_progress' }),
      makeEquipment({ id: 'd', commissioningStatus: 'failed' }),
    ]);
    expect(summary).toEqual({ total: 4, commissioned: 1, pending: 2 });
  });
});
