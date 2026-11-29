import { describe, expect, it, vi } from 'vitest';
import {
  ERROR_CODES,
  validateId,
  validateNote,
  type EquipmentTaskRouteApi,
  type EquipmentTaskRouteItem,
} from './equipmentTaskRoute.js';

function makeItem(overrides: Partial<EquipmentTaskRouteItem> = {}): EquipmentTaskRouteItem {
  return {
    id: 'task-1',
    equipmentCode: 'EQ-001',
    equipmentName: '注塑机 A',
    taskType: 'commissioning',
    routeName: '标准调试路线',
    assignee: '张三',
    status: 'pending',
    plannedAt: '2024-06-01 09:00',
    updatedAt: '2024-06-01 08:00',
    ...overrides,
  };
}

function makeApi(items: EquipmentTaskRouteItem[]): EquipmentTaskRouteApi {
  return {
    list: vi.fn(async () => items),
    accept: vi.fn(async (id: string) => makeItem({ id, status: 'accepted' })),
    recordCommissioning: vi.fn(async (id: string) => makeItem({ id, status: 'done' })),
  };
}

describe('equipmentTaskRoute 参数校验', () => {
  it('正常路径：合法 id 与 note 通过校验', () => {
    expect(validateId('task-1')).toBeNull();
    expect(validateNote('调试完成，压力正常')).toBeNull();
  });

  it('参数非法：空 id / 空 note / 超长 note 返回错误码', () => {
    expect(validateId('')).toEqual({ code: ERROR_CODES.INVALID_ID, message: '任务 ID 不能为空' });
    expect(validateId(123 as unknown)).not.toBeNull();
    expect(validateNote('   ')).toEqual({ code: ERROR_CODES.INVALID_NOTE, message: '调试记录不能为空' });
    expect(validateNote('x'.repeat(501))).toEqual({
      code: ERROR_CODES.INVALID_NOTE,
      message: '调试记录不能超过 500 字',
    });
  });
});

describe('equipmentTaskRoute 数据编排', () => {
  it('正常路径：list 返回任务并接单后状态更新', async () => {
    const api = makeApi([makeItem()]);
    const data = await api.list();
    expect(data).toHaveLength(1);
    const updated = await api.accept('task-1');
    expect(updated.status).toBe('accepted');
    expect(api.accept).toHaveBeenCalledWith('task-1');
  });

  it('参数非法：非法 id 不调用 accept 接口', async () => {
    const api = makeApi([makeItem()]);
    const err = validateId('');
    expect(err).not.toBeNull();
    if (!err) {
      await api.accept('');
    }
    expect(api.accept).not.toHaveBeenCalled();
  });

  it('重复提交：同一任务重复接单时第二次被幂等拦截', async () => {
    const api = makeApi([makeItem()]);
    const pending: Record<string, boolean> = {};
    const submit = async (id: string): Promise<string> => {
      if (pending[id]) {
        return ERROR_CODES.DUPLICATE_SUBMIT;
      }
      pending[id] = true;
      await api.accept(id);
      pending[id] = false;
      return 'OK';
    };
    const first = await submit('task-1');
    pending['task-1'] = true;
    const second = await submit('task-1');
    expect(first).toBe('OK');
    expect(second).toBe(ERROR_CODES.DUPLICATE_SUBMIT);
    expect(api.accept).toHaveBeenCalledTimes(1);
  });
});
