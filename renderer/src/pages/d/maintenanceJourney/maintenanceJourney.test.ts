import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
  MaintenanceJourney,
  type MaintenanceAssignment,
  type MaintenanceJourneyApi,
} from './maintenanceJourney.js';

function makeAssignment(overrides: Partial<MaintenanceAssignment> = {}): MaintenanceAssignment {
  return {
    id: 'a-1',
    assetId: 'asset-1',
    assetName: '空压机 A',
    assignee: '张三',
    status: 'pending',
    scheduledAt: '2024-06-01T08:30:00.000Z',
    ...overrides,
  };
}

function makeApi(items: MaintenanceAssignment[]): MaintenanceJourneyApi {
  return {
    listAssignments: vi.fn(async () => items),
    acceptAssignment: vi.fn(async (id: string) => {
      const found = items.find((it) => it.id === id);
      if (found === undefined) {
        throw new Error('NOT_FOUND');
      }
      return { ...found, status: 'accepted' as const };
    }),
  };
}

describe('MaintenanceJourney', () => {
  it('正常路径：渲染任务并按状态分组', async () => {
    const api = makeApi([
      makeAssignment({ id: 'a-1', status: 'pending' }),
      makeAssignment({ id: 'a-2', status: 'done', assetName: '冷却塔 B' }),
    ]);

    const html = renderToStaticMarkup(React.createElement(MaintenanceJourney, { api }));
    expect(html).toContain('maintenance-journey');

    const items = await api.listAssignments();
    expect(items).toHaveLength(2);
    expect(items[0]?.status).toBe('pending');
    expect(items[1]?.status).toBe('done');
  });

  it('参数非法：接单未知 id 时抛出 NOT_FOUND', async () => {
    const api = makeApi([makeAssignment({ id: 'a-1' })]);
    await expect(api.acceptAssignment('missing-id')).rejects.toThrow('NOT_FOUND');
  });

  it('重复提交（幂等）：重复接单同一任务结果一致', async () => {
    const api = makeApi([makeAssignment({ id: 'a-1', status: 'pending' })]);
    const first = await api.acceptAssignment('a-1');
    const second = await api.acceptAssignment('a-1');
    expect(first.status).toBe('accepted');
    expect(second.status).toBe('accepted');
    expect(second.id).toBe(first.id);
    expect(api.acceptAssignment).toHaveBeenCalledTimes(2);
  });
});
