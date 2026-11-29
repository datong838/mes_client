import { describe, expect, it } from 'vitest';
import {
  validateTab,
  workbenchReducer,
  type WorkbenchFrameState,
  type WorkbenchTab,
} from './WorkbenchFrame.js';

const tabA: WorkbenchTab = { id: 'a', title: 'Task A', view: 'task-a' };
const tabB: WorkbenchTab = { id: 'b', title: 'Task B', view: 'task-b' };

function emptyState(): WorkbenchFrameState {
  return { tabs: [], activeTabId: null };
}

describe('workbenchReducer', () => {
  it('opens a tab and activates it (normal path)', () => {
    const next = workbenchReducer(emptyState(), { type: 'open', tab: tabA });
    expect(next.tabs).toHaveLength(1);
    expect(next.activeTabId).toBe('a');
  });

  it('rejects invalid tab input via validateTab', () => {
    expect(validateTab({ id: '', title: 'x', view: 'v' })).toContain('TAB_INVALID_ID');
    expect(validateTab({ id: 'x', title: '', view: 'v' })).toContain('TAB_INVALID_TITLE');
    expect(validateTab({ id: 'x', title: 't', view: '' })).toContain('TAB_INVALID_VIEW');
    expect(validateTab(tabA)).toBeNull();
  });

  it('is idempotent when opening the same tab twice', () => {
    const once = workbenchReducer(emptyState(), { type: 'open', tab: tabA });
    const twice = workbenchReducer(once, { type: 'open', tab: tabA });
    expect(twice.tabs).toHaveLength(1);
    expect(twice).toBe(once);
  });

  it('closes active tab and falls back to neighbor', () => {
    let state = workbenchReducer(emptyState(), { type: 'open', tab: tabA });
    state = workbenchReducer(state, { type: 'open', tab: tabB });
    expect(state.activeTabId).toBe('b');
    const closed = workbenchReducer(state, { type: 'close', tabId: 'b' });
    expect(closed.tabs.map((t) => t.id)).toEqual(['a']);
    expect(closed.activeTabId).toBe('a');
  });

  it('does not close non-closable tab', () => {
    const pinned: WorkbenchTab = { ...tabA, closable: false };
    const state = workbenchReducer(emptyState(), { type: 'open', tab: pinned });
    const after = workbenchReducer(state, { type: 'close', tabId: 'a' });
    expect(after).toBe(state);
  });
});
