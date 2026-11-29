import { describe, expect, it, vi } from 'vitest';
import {
  HandoffDraftService,
  HandoffValidationError,
  buildIdempotencyKey,
  validateHandoffDraftInput,
  type HandoffApiClient,
  type HandoffDraftPayload,
  type HandoffDraftResult,
  type HandoffTask,
} from './mobileTaskHandoffDraft.js';

function createMockClient(overrides?: Partial<HandoffApiClient>): HandoffApiClient {
  const tasks: HandoffTask[] = [
    {
      id: 'TASK-001',
      title: '来料待核 A',
      sourceStation: 'ST-A',
      targetStation: 'ST-B',
      status: 'pending',
      priority: 'high',
      createdAt: '2024-01-01T00:00:00.000Z',
    },
  ];
  return {
    listPendingTasks: vi.fn(async () => tasks),
    submitHandoffDraft: vi.fn(async (payload: HandoffDraftPayload): Promise<HandoffDraftResult> => ({
      draftId: `DRAFT-${payload.taskId}`,
      taskId: payload.taskId,
      accepted: true,
      createdAt: '2024-01-01T00:00:00.000Z',
    })),
    ...overrides,
  };
}

describe('validateHandoffDraftInput', () => {
  it('accepts valid input', () => {
    expect(
      validateHandoffDraftInput({ taskId: 'TASK-001', targetStation: 'ST-B', note: 'ok' }),
    ).toBeNull();
  });

  it('rejects invalid task id', () => {
    const err = validateHandoffDraftInput({ taskId: '!', targetStation: 'ST-B', note: '' });
    expect(err?.code).toBe('INVALID_TASK_ID');
  });

  it('rejects invalid target station', () => {
    const err = validateHandoffDraftInput({ taskId: 'TASK-001', targetStation: '?', note: '' });
    expect(err?.code).toBe('INVALID_TARGET_STATION');
  });

  it('rejects overlong note', () => {
    const err = validateHandoffDraftInput({
      taskId: 'TASK-001',
      targetStation: 'ST-B',
      note: 'x'.repeat(201),
    });
    expect(err?.code).toBe('INVALID_NOTE');
  });
});

describe('HandoffDraftService', () => {
  it('lists pending tasks via client', async () => {
    const client = createMockClient();
    const service = new HandoffDraftService({ client });
    const tasks = await service.listPendingTasks();
    expect(tasks).toHaveLength(1);
    expect(client.listPendingTasks).toHaveBeenCalledTimes(1);
  });

  it('submits a valid draft and passes idempotency key', async () => {
    const client = createMockClient();
    const service = new HandoffDraftService({ client });
    const result = await service.submitDraft({
      taskId: 'TASK-001',
      targetStation: 'ST-B',
      note: '接力',
    });
    expect(result.accepted).toBe(true);
    expect(result.draftId).toBe('DRAFT-TASK-001');
    expect(client.submitHandoffDraft).toHaveBeenCalledWith({
      taskId: 'TASK-001',
      targetStation: 'ST-B',
      note: '接力',
      idempotencyKey: buildIdempotencyKey('TASK-001', 'ST-B'),
    });
  });

  it('throws validation error on invalid input without calling client', async () => {
    const client = createMockClient();
    const service = new HandoffDraftService({ client });
    await expect(
      service.submitDraft({ taskId: '', targetStation: 'ST-B', note: '' }),
    ).rejects.toBeInstanceOf(HandoffValidationError);
    expect(client.submitHandoffDraft).not.toHaveBeenCalled();
  });

  it('rejects duplicate submission with DUPLICATE_SUBMIT', async () => {
    const client = createMockClient();
    const service = new HandoffDraftService({ client });
    await service.submitDraft({ taskId: 'TASK-001', targetStation: 'ST-B', note: '' });
    await expect(
      service.submitDraft({ taskId: 'TASK-001', targetStation: 'ST-B', note: '' }),
    ).rejects.toMatchObject({ code: 'DUPLICATE_SUBMIT' });
    expect(client.submitHandoffDraft).toHaveBeenCalledTimes(1);
  });
});
