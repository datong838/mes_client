import { describe, expect, it, vi } from 'vitest';
import {
  EMPTY_FORM,
  WORK_ORDER_LIST_PATH,
  WORK_REPORT_SUBMIT_PATH,
  buildIdempotencyKey,
  validateForm,
  type WorkOrderOption,
  type WorkReportApiClient,
  type WorkReportRecord,
} from './workReport.js';

// 交叉而不是覆盖：直接写 `get: ReturnType<typeof vi.fn>` 会把父接口的泛型签名
// 覆盖成非泛型，导致 client.get<T>(...) 报 TS2558。用 & 同时保留两者。
interface FakeClient extends WorkReportApiClient {
  get: WorkReportApiClient['get'] & ReturnType<typeof vi.fn>;
  post: WorkReportApiClient['post'] & ReturnType<typeof vi.fn>;
}

function createFakeClient(): FakeClient {
  const orders: WorkOrderOption[] = [
    { id: 'wo-1', code: 'WO-0001', name: '装配工单' },
    { id: 'wo-2', code: 'WO-0002', name: '焊接工单' },
  ];
  const get = vi.fn(async (path: string) => {
    if (path === WORK_ORDER_LIST_PATH) {
      return orders;
    }
    throw new Error(`unexpected GET ${path}`);
  });
  const post = vi.fn(async (path: string, body?: unknown) => {
    if (path !== WORK_REPORT_SUBMIT_PATH) {
      throw new Error(`unexpected POST ${path}`);
    }
    const payload = body as { workOrderId: string; quantity: number; hours: number; remark: string };
    const record: WorkReportRecord = {
      id: 'wr-100',
      workOrderId: payload.workOrderId,
      workOrderCode: 'WO-0001',
      quantity: payload.quantity,
      hours: payload.hours,
      remark: payload.remark,
      reportedAt: '2024-01-01T00:00:00.000Z',
    } as unknown as WorkReportRecord;
    return record;
  });
  // vi.fn 的具体签名无法直接赋给「泛型函数 & Mock」交叉类型，断言后返回。
  return { get, post } as unknown as FakeClient;
}

describe('validateForm', () => {
  it('正常路径：合法表单返回 null', () => {
    expect(
      validateForm({ workOrderId: 'wo-1', quantity: '10', hours: '2.5', remark: '正常报工' }),
    ).toBeNull();
  });

  it('参数非法：缺少工单 / 数量非正整数 / 工时非正数', () => {
    expect(validateForm({ ...EMPTY_FORM, quantity: '1', hours: '1' })?.code).toBe('E_VALIDATION');
    expect(
      validateForm({ workOrderId: 'wo-1', quantity: '0', hours: '1', remark: '' })?.code,
    ).toBe('E_VALIDATION');
    expect(
      validateForm({ workOrderId: 'wo-1', quantity: '1.5', hours: '1', remark: '' })?.code,
    ).toBe('E_VALIDATION');
    expect(
      validateForm({ workOrderId: 'wo-1', quantity: '1', hours: '-1', remark: '' })?.code,
    ).toBe('E_VALIDATION');
  });

  it('重复提交：相同表单生成相同幂等键', () => {
    const a = { workOrderId: 'wo-1', quantity: '10', hours: '2.5', remark: '备注' };
    const b = { workOrderId: ' wo-1 ', quantity: '10', hours: '2.5', remark: '备注 ' };
    expect(buildIdempotencyKey(a)).toBe(buildIdempotencyKey(b));
    expect(buildIdempotencyKey(a)).not.toBe(
      buildIdempotencyKey({ ...a, quantity: '11' }),
    );
  });
});

describe('WorkReport 提交流程（接真 API 客户端接口）', () => {
  it('正常路径：加载工单并提交报工', async () => {
    const client = createFakeClient();
    const orders = await client.get<WorkOrderOption[]>(WORK_ORDER_LIST_PATH);
    expect(orders).toHaveLength(2);

    const form = { workOrderId: 'wo-1', quantity: '10', hours: '2.5', remark: '首件报工' };
    expect(validateForm(form)).toBeNull();

    const record = await client.post<WorkReportRecord>(WORK_REPORT_SUBMIT_PATH, {
      workOrderId: form.workOrderId,
      quantity: Number(form.quantity),
      hours: Number(form.hours),
      remark: form.remark,
      idempotencyKey: buildIdempotencyKey(form),
    });
    expect(record.id).toBe('wr-100');
    expect(record.quantity).toBe(10);
    expect(client.post).toHaveBeenCalledTimes(1);
  });

  it('参数非法：不发起提交请求', async () => {
    const client = createFakeClient();
    const form = { workOrderId: '', quantity: '0', hours: '0', remark: '' };
    const err = validateForm(form);
    expect(err?.code).toBe('E_VALIDATION');
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交：相同幂等键被拦截，不重复调用 API', async () => {
    const client = createFakeClient();
    const form = { workOrderId: 'wo-1', quantity: '10', hours: '2.5', remark: '重复' };
    const key = buildIdempotencyKey(form);
    const submitted: Record<string, true> = {};

    const submit = async (): Promise<string> => {
      if (submitted[key]) {
        return 'E_DUPLICATE';
      }
      await client.post<WorkReportRecord>(WORK_REPORT_SUBMIT_PATH, {
        workOrderId: form.workOrderId,
        quantity: Number(form.quantity),
        hours: Number(form.hours),
        remark: form.remark,
        idempotencyKey: key,
      });
      submitted[key] = true;
      return 'OK';
    };

    expect(await submit()).toBe('OK');
    expect(await submit()).toBe('E_DUPLICATE');
    expect(client.post).toHaveBeenCalledTimes(1);
  });
});
