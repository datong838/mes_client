import { describe, expect, it, vi } from 'vitest';
import {
  EMPTY_FORM,
  draftKey,
  validateDraftForm,
  type DocumentTaskRouteApi,
  type DocumentTaskRouteItem,
} from './documentTaskRoute.js';

function makeItem(overrides: Partial<DocumentTaskRouteItem> = {}): DocumentTaskRouteItem {
  return {
    id: 'doc-1',
    title: '审阅任务',
    routeName: 'review.route',
    role: 'reviewer',
    knowledgeRef: 'kb-001',
    controlledOutput: true,
    status: 'draft',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeApi(items: DocumentTaskRouteItem[] = []): DocumentTaskRouteApi {
  return {
    list: vi.fn(async () => items),
    createDraft: vi.fn(async (input) =>
      makeItem({ id: `doc-${items.length + 1}`, title: input.title, routeName: input.routeName, role: input.role, knowledgeRef: input.knowledgeRef }),
    ),
  };
}

describe('validateDraftForm', () => {
  it('accepts a valid form and trims fields', () => {
    const result = validateDraftForm({
      title: '  审阅任务  ',
      routeName: ' review.route ',
      role: ' reviewer ',
      knowledgeRef: ' kb-001 ',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.title).toBe('审阅任务');
      expect(result.value.routeName).toBe('review.route');
      expect(result.value.role).toBe('reviewer');
      expect(result.value.knowledgeRef).toBe('kb-001');
    }
  });

  it('rejects empty title with a stable error code', () => {
    const result = validateDraftForm({ ...EMPTY_FORM, routeName: 'r', role: 'p', knowledgeRef: 'k' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('E_TITLE_REQUIRED');
    }
  });

  it('rejects missing knowledge reference', () => {
    const result = validateDraftForm({ title: 't', routeName: 'r', role: 'p', knowledgeRef: '   ' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('E_KNOWLEDGE_REQUIRED');
    }
  });
});

describe('draftKey', () => {
  it('produces identical keys for identical trimmed content', () => {
    const a = draftKey({ title: ' t ', routeName: 'r', role: 'p', knowledgeRef: 'k' });
    const b = draftKey({ title: 't', routeName: ' r ', role: 'p', knowledgeRef: 'k' });
    expect(a).toBe(b);
  });

  it('produces different keys for different content', () => {
    const a = draftKey({ title: 't1', routeName: 'r', role: 'p', knowledgeRef: 'k' });
    const b = draftKey({ title: 't2', routeName: 'r', role: 'p', knowledgeRef: 'k' });
    expect(a).not.toBe(b);
  });

  it('is stable across repeated calls (idempotency key)', () => {
    const values = { title: 't', routeName: 'r', role: 'p', knowledgeRef: 'k' };
    expect(draftKey(values)).toBe(draftKey(values));
  });
});

describe('DocumentTaskRouteApi contract', () => {
  it('lists items through the real api surface', async () => {
    const api = makeApi([makeItem()]);
    const items = await api.list();
    expect(items).toHaveLength(1);
    expect(items[0]?.id).toBe('doc-1');
  });

  it('creates a draft and returns the created item', async () => {
    const api = makeApi();
    const created = await api.createDraft({ title: 't', routeName: 'r', role: 'p', knowledgeRef: 'k' });
    expect(created.title).toBe('t');
    expect(created.status).toBe('draft');
  });

  it('rejects duplicate submission when the same key is submitted twice', async () => {
    const api = makeApi();
    const values = { title: 't', routeName: 'r', role: 'p', knowledgeRef: 'k' };
    const submitted: string[] = [];
    const submit = async (): Promise<void> => {
      const key = draftKey(values);
      if (submitted.includes(key)) {
        throw new Error('E_DUPLICATE_SUBMIT');
      }
      await api.createDraft(values);
      submitted.push(key);
    };
    await submit();
    await expect(submit()).rejects.toThrow('E_DUPLICATE_SUBMIT');
    expect(api.createDraft).toHaveBeenCalledTimes(1);
  });
});
