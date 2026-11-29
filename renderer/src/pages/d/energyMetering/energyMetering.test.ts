import { describe, expect, it } from 'vitest';
import {
  EnergyMeteringError,
  EnergyMeteringErrorCode,
  createEnergyMeteringHandler,
  createEnergyMeteringRepo,
  createEnergyMeteringService,
  type EnergyMeter,
  type EnergyMeteringRepo,
  type HttpClient,
  type MeterReading,
  type UsageConfirmation,
} from './energyMetering.js';

interface FakeState {
  meters: EnergyMeter[];
  readings: MeterReading[];
  confirmations: UsageConfirmation[];
}

function createFakeRepo(): { repo: EnergyMeteringRepo; state: FakeState } {
  const state: FakeState = {
    meters: [
      {
        id: 'm-1',
        name: '一号电表',
        unit: 'kWh',
        lastReading: 100,
        lastReadingAt: '2024-01-31T00:00:00.000Z',
      },
      {
        id: 'm-2',
        name: '二号水表',
        unit: 'm3',
        lastReading: 50,
        lastReadingAt: '2024-01-31T00:00:00.000Z',
      },
    ],
    readings: [],
    confirmations: [],
  };

  const repo: EnergyMeteringRepo = {
    async listMeters() {
      return state.meters.map((m) => ({ ...m }));
    },
    async getMeter(meterId: string) {
      const found = state.meters.find((m) => m.id === meterId);
      return found ? { ...found } : null;
    },
    async saveReading(reading: MeterReading) {
      state.readings.push({ ...reading });
      const meter = state.meters.find((m) => m.id === reading.meterId);
      if (meter) {
        meter.lastReading = reading.reading;
        meter.lastReadingAt = reading.recordedAt;
      }
      return { ...reading };
    },
    async findConfirmation(meterId: string, period: string) {
      const found = state.confirmations.find(
        (c) => c.meterId === meterId && c.period === period,
      );
      return found ? { ...found } : null;
    },
    async saveConfirmation(confirmation: UsageConfirmation) {
      state.confirmations.push({ ...confirmation });
      return { ...confirmation };
    },
  };

  return { repo, state };
}

function createHandler() {
  const { repo, state } = createFakeRepo();
  const service = createEnergyMeteringService(repo);
  const handler = createEnergyMeteringHandler(service);
  return { handler, state };
}

describe('D.page.energyMetering handler', () => {
  it('正常路径：列出表计并确认用量', async () => {
    const { handler, state } = createHandler();

    const meters = await handler.listMeters();
    expect(meters).toHaveLength(2);
    expect(meters[0]?.id).toBe('m-1');

    const result = await handler.confirmUsage({
      meterId: 'm-1',
      period: '2024-02',
      currentReading: 130,
    });

    expect(result.idempotent).toBe(false);
    expect(result.confirmation.meterId).toBe('m-1');
    expect(result.confirmation.period).toBe('2024-02');
    expect(result.confirmation.previousReading).toBe(100);
    expect(result.confirmation.currentReading).toBe(130);
    expect(result.confirmation.usage).toBe(30);
    expect(state.readings).toHaveLength(1);
    expect(state.confirmations).toHaveLength(1);
  });

  it('参数非法：meterId/period/currentReading 校验失败返回 E_INVALID_INPUT', async () => {
    const { handler } = createHandler();

    await expect(
      handler.confirmUsage({ meterId: '', period: '2024-02', currentReading: 10 }),
    ).rejects.toMatchObject({ code: EnergyMeteringErrorCode.INVALID_INPUT });

    await expect(
      handler.confirmUsage({ meterId: 'm-1', period: '2024-13', currentReading: 10 }),
    ).rejects.toMatchObject({ code: EnergyMeteringErrorCode.INVALID_INPUT });

    await expect(
      handler.confirmUsage({ meterId: 'm-1', period: '2024-02', currentReading: -1 }),
    ).rejects.toMatchObject({ code: EnergyMeteringErrorCode.INVALID_INPUT });

    await expect(
      handler.confirmUsage({ meterId: 'm-1', period: '2024-02', currentReading: Number.NaN }),
    ).rejects.toBeInstanceOf(EnergyMeteringError);
  });

  it('重复提交：同一 meterId + period 幂等返回既有确认', async () => {
    const { handler, state } = createHandler();

    const first = await handler.confirmUsage({
      meterId: 'm-1',
      period: '2024-02',
      currentReading: 120,
    });
    expect(first.idempotent).toBe(false);

    const second = await handler.confirmUsage({
      meterId: 'm-1',
      period: '2024-02',
      currentReading: 999,
    });

    expect(second.idempotent).toBe(true);
    expect(second.confirmation.id).toBe(first.confirmation.id);
    expect(second.confirmation.currentReading).toBe(120);
    expect(state.confirmations).toHaveLength(1);
  });

  it('业务规则：读数小于上次读数返回 E_READING_NOT_MONOTONIC', async () => {
    const { handler } = createHandler();

    await expect(
      handler.confirmUsage({ meterId: 'm-1', period: '2024-02', currentReading: 90 }),
    ).rejects.toMatchObject({ code: EnergyMeteringErrorCode.READING_NOT_MONOTONIC });
  });

  it('业务规则：表计不存在返回 E_METER_NOT_FOUND', async () => {
    const { handler } = createHandler();

    await expect(
      handler.confirmUsage({ meterId: 'missing', period: '2024-02', currentReading: 10 }),
    ).rejects.toMatchObject({ code: EnergyMeteringErrorCode.METER_NOT_FOUND });
  });
});

describe('D.page.energyMetering repo (真 API 客户端契约)', () => {
  it('repo 通过类型化 HTTP 客户端访问真 API 路径', async () => {
    const calls: Array<{ method: string; path: string; body?: unknown }> = [];
    const http: HttpClient = {
      async get<T>(path: string): Promise<T> {
        calls.push({ method: 'GET', path });
        if (path === '/tnet/energy/meters') {
          return { items: [] } as unknown as T;
        }
        return { item: null } as unknown as T;
      },
      async post<T>(path: string, body: unknown): Promise<T> {
        calls.push({ method: 'POST', path, body });
        return { item: body } as unknown as T;
      },
    };

    const repo = createEnergyMeteringRepo(http);
    const meters = await repo.listMeters();
    expect(meters).toEqual([]);
    expect(calls[0]).toEqual({ method: 'GET', path: '/tnet/energy/meters' });

    const saved = await repo.saveReading({
      meterId: 'm-1',
      period: '2024-02',
      reading: 10,
      recordedAt: '2024-02-01T00:00:00.000Z',
    });
    expect(saved.meterId).toBe('m-1');
    expect(calls[1]?.method).toBe('POST');
    expect(calls[1]?.path).toBe('/tnet/energy/readings');
  });
});
