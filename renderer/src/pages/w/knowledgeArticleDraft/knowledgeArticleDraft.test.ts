import { describe, expect, it, vi } from 'vitest';
import {
  DRAFT_ENDPOINTS,
  createHttpKnowledgeArticleDraftApi,
  draftKey,
  validateDraftForm,
  type DraftFormValues,
  type KnowledgeArticleDraft,
} from './knowledgeArticleDraft.js';

const validForm: DraftFormValues = {
  title: '注塑机换模标准流程',
  summary: '换模步骤与安全要点',
  body: '第一步断电，第二步拆卸模具，第三步安装新模具并校验。',
  tags: '设备, 安全 ,标准作业',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const sampleDraft: KnowledgeArticleDraft = {
  id: 'd-1',
  title: validForm.title,
  summary: validForm.summary,
  body: validForm.body,
  tags: ['设备', '安全', '标准作业'],
  status: 'draft',
  updatedAt: '2024-01-01T00:00:00.000Z',
};

describe('validateDraftForm', () => {
  it('accepts a valid form and normalizes tags', () => {
    const result = validateDraftForm(validForm);
    expect(result.valid).toBe(true);
    expect(result.normalized?.tags).toBe('设备,安全,标准作业');
    expect(result.normalized?.title).toBe(validForm.title);
  });

  it('rejects invalid title', () => {
    const result = validateDraftForm({ ...validForm, title: 'x' });
    expect(result.valid).toBe(false);
    expect(result.code).toBe('INVALID_TITLE');
  });

  it('rejects too short body', () => {
    const result = validateDraftForm({ ...validForm, body: '短' });
    expect(result.valid).toBe(false);
    expect(result.code).toBe('INVALID_BODY');
  });
});

describe('draftKey', () => {
  it('produces stable key ignoring surrounding whitespace', () => {
    expect(draftKey({ ...validForm, title: '  A  ', body: ' B ' })).toBe('A::B');
  });

  it('differs for different content', () => {
    expect(draftKey(validForm)).not.toBe(draftKey({ ...validForm, body: 'other body text' }));
  });

  it('is deterministic across calls', () => {
    expect(draftKey(validForm)).toBe(draftKey(validForm));
  });
});

describe('createHttpKnowledgeArticleDraftApi', () => {
  it('lists drafts from real endpoint', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ data: [sampleDraft] }));
    const api = createHttpKnowledgeArticleDraftApi(fetchMock as unknown as typeof fetch);
    const res = await api.listDrafts();
    expect(res.ok).toBe(true);
    expect(res.data?.[0]?.id).toBe('d-1');
    expect(fetchMock).toHaveBeenCalledWith(DRAFT_ENDPOINTS.list, expect.any(Object));
  });

  it('creates a draft via POST and surfaces server error codes', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ data: sampleDraft }))
      .mockResolvedValueOnce(jsonResponse({ code: 'INVALID_TITLE', message: 'bad' }, 400));
    const api = createHttpKnowledgeArticleDraftApi(fetchMock as unknown as typeof fetch);

    const ok = await api.createDraft(validForm);
    expect(ok.ok).toBe(true);
    expect(ok.data?.title).toBe(validForm.title);

    const bad = await api.createDraft({ ...validForm, title: '' });
    expect(bad.ok).toBe(false);
    expect(bad.code).toBe('INVALID_TITLE');
  });

  it('reports duplicate submission as DUPLICATE_DRAFT from server', async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({ code: 'DUPLICATE_DRAFT', message: 'already exists' }, 409),
    );
    const api = createHttpKnowledgeArticleDraftApi(fetchMock as unknown as typeof fetch);
    const res = await api.createDraft(validForm);
    expect(res.ok).toBe(false);
    expect(res.code).toBe('DUPLICATE_DRAFT');
  });

  it('accepts a draft and handles network failure', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ data: { ...sampleDraft, status: 'accepted' } }))
      .mockRejectedValueOnce(new Error('boom'));
    const api = createHttpKnowledgeArticleDraftApi(fetchMock as unknown as typeof fetch);

    const ok = await api.acceptDraft('d-1');
    expect(ok.ok).toBe(true);
    expect(ok.data?.status).toBe('accepted');

    const fail = await api.acceptDraft('d-1');
    expect(fail.ok).toBe(false);
    expect(fail.code).toBe('NETWORK_ERROR');
  });
});
