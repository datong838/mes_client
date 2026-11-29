import { describe, expect, it } from 'vitest';
import {
  UiKitError,
  activateTab,
  createAiReview,
  createLocation,
  createPagination,
  createSteps,
  createTabs,
  distanceMeters,
  filterFindings,
  goToStep,
  paginate,
} from './index.js';

function expectCode(fn: () => unknown, code: string): void {
  try {
    fn();
  } catch (err) {
    expect(err).toBeInstanceOf(UiKitError);
    expect((err as UiKitError).code).toBe(code);
    return;
  }
  throw new Error(`期望抛出 ${code}，但未抛出`);
}

describe('pagination', () => {
  it('正常路径：计算页数/区间/按钮', () => {
    const view = createPagination({ page: 2, pageSize: 10, total: 35 });
    expect(view.pageCount).toBe(4);
    expect(view.offset).toBe(10);
    expect(view.rangeStart).toBe(11);
    expect(view.rangeEnd).toBe(20);
    expect(view.hasPrev).toBe(true);
    expect(view.hasNext).toBe(true);
    expect(view.pages).toEqual([1, 2, 3, 4]);
  });

  it('参数非法：pageSize 非正整数', () => {
    expectCode(() => createPagination({ pageSize: 0 }), 'E_INVALID_ARGUMENT');
    expectCode(() => createPagination({ total: -1 }), 'E_INVALID_ARGUMENT');
  });

  it('幂等：相同 patch 重复应用结果一致', () => {
    const base = createPagination({ page: 1, pageSize: 10, total: 35 });
    const once = paginate(base, { page: 3 });
    const twice = paginate(once, { page: 3 });
    expect(twice).toEqual(once);
    expect(once.page).toBe(3);
  });
});

describe('tabs', () => {
  it('正常路径：默认激活首个可用标签', () => {
    const view = createTabs([
      { id: 'a', label: 'A', disabled: true },
      { id: 'b', label: 'B', badge: 2 },
    ]);
    expect(view.activeId).toBe('b');
    expect(view.activeIndex).toBe(1);
    expect(view.active.badge).toBe(2);
  });

  it('参数非法：重复 id / 空数组', () => {
    expectCode(() => createTabs([]), 'E_INVALID_ARGUMENT');
    expectCode(
      () =>
        createTabs([
          { id: 'x', label: 'X' },
          { id: 'x', label: 'Y' },
        ]),
      'E_DUPLICATE_ID',
    );
  });

  it('幂等：重复激活同一标签返回同一视图', () => {
    const view = createTabs([
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' },
    ]);
    const again = activateTab(view, 'a');
    expect(again).toBe(view);
  });
});

describe('steps', () => {
  it('正常路径：状态与百分比', () => {
    const view = createSteps(
      [
        { id: 's1', title: '一' },
        { id: 's2', title: '二' },
        { id: 's3', title: '三' },
      ],
      1,
    );
    expect(view.steps.map((s) => s.status)).toEqual(['done', 'active', 'pending']);
    expect(view.percent).toBe(50);
    expect(view.isFirst).toBe(false);
    expect(view.isLast).toBe(false);
  });

  it('参数非法：current 越界', () => {
    expectCode(() => createSteps([{ id: 's1', title: '一' }], 1), 'E_OUT_OF_RANGE');
    expectCode(() => goToStep(createSteps([{ id: 's1', title: '一' }]), 5), 'E_OUT_OF_RANGE');
  });

  it('幂等：跳转到当前步骤返回同一视图', () => {
    const view = createSteps(
      [
        { id: 's1', title: '一' },
        { id: 's2', title: '二' },
      ],
      0,
    );
    expect(goToStep(view, 0)).toBe(view);
  });
});

describe('location', () => {
  it('正常路径：格式化与距离', () => {
    const view = createLocation({ point: { lat: 31.2304, lng: 121.4737 }, label: '上海' });
    expect(view.valid).toBe(true);
    expect(view.formatted).toBe('31.230400, 121.473700');
    const d = distanceMeters({ lat: 31.2304, lng: 121.4737 }, { lat: 31.2304, lng: 121.4737 });
    expect(d).toBe(0);
  });

  it('参数非法：经纬度越界', () => {
    expectCode(() => createLocation({ point: { lat: 91, lng: 0 } }), 'E_OUT_OF_RANGE');
    expectCode(() => createLocation({ point: { lat: 0, lng: 181 } }), 'E_OUT_OF_RANGE');
  });

  it('幂等：相同输入重复创建结果一致', () => {
    const input = { point: { lat: 1, lng: 2 }, accuracy: 5 } as const;
    expect(createLocation(input)).toEqual(createLocation(input));
  });
});

describe('ai review', () => {
  it('正常路径：统计与通过判定', () => {
    const view = createAiReview({
      reviewId: 'r1',
      findings: [
        { id: 'f1', severity: 'info', message: '提示' },
        { id: 'f2', severity: 'warning', message: '警告' },
      ],
    });
    expect(view.passed).toBe(true);
    expect(view.counts).toEqual({ info: 1, warning: 1, error: 0 });
    expect(filterFindings(view, 'warning')).toHaveLength(1);
  });

  it('参数非法：severity 非法 / 重复 id', () => {
    expectCode(
      () =>
        createAiReview({
          reviewId: 'r1',
          findings: [{ id: 'f1', severity: 'fatal' as never, message: 'x' }],
        }),
      'E_INVALID_ARGUMENT',
    );
    expectCode(
      () =>
        createAiReview({
          reviewId: 'r1',
          findings: [
            { id: 'f1', severity: 'info', message: 'a' },
            { id: 'f1', severity: 'error', message: 'b' },
          ],
        }),
      'E_DUPLICATE_ID',
    );
  });

  it('幂等：重复提交同一审阅结果一致', () => {
    const input = {
      reviewId: 'r1',
      findings: [{ id: 'f1', severity: 'error', message: '错误' }],
    } as const;
    const first = createAiReview(input);
    const second = createAiReview(input);
    expect(second).toEqual(first);
    expect(second.passed).toBe(false);
  });
});
