import { describe, expect, it } from 'vitest';

import {
  RecoveryFreezeError,
  RecoveryFreezeErrorCode,
  attachDocumentSeeder,
  createInMemoryRecoveryFreezeRepo,
  createRecoveryFreezeModule,
  type DocumentRef,
  type OriginalEvidence,
  type RecoveryFreezeModule,
} from './index.js';

function makeModule(now = 1000): RecoveryFreezeModule {
  const repo = createInMemoryRecoveryFreezeRepo();
  const docs = new Map<string, DocumentRef>();
  attachDocumentSeeder(repo, (doc) => {
    docs.set(doc.documentId, doc);
  });
  // Patch getDocument to read from the seeded map.
  const originalGet = repo.getDocument.bind(repo);
  repo.getDocument = (id: string) => docs.get(id) ?? originalGet(id);
  return createRecoveryFreezeModule({ repo, now: () => now });
}

function seed(
  mod: RecoveryFreezeModule,
  documentId: string,
  workspaceId: string,
  checksum: string,
): { doc: DocumentRef; ev: OriginalEvidence } {
  const doc: DocumentRef = { documentId, workspaceId, version: 1 };
  const ev: OriginalEvidence = {
    evidenceId: `ev-${documentId}`,
    documentId,
    checksum,
    capturedAt: 500,
    source: 'prototype/src/shared',
  };
  mod.registerDocument(doc, ev);
  return { doc, ev };
}

const baseRequest = {
  workspaceId: 'ws-1',
  tenantId: 'tenant-1',
  roles: ['recovery-operator', 'auditor'],
  documents: [
    {
      documentId: 'doc-1',
      evidenceId: 'ev-doc-1',
      expectedChecksum: 'sha256:abc',
    },
  ],
};

describe('T-F7-recovery-freeze', () => {
  it('freezes workspace + documents and returns original evidence (happy path)', () => {
    const mod = makeModule();
    seed(mod, 'doc-1', 'ws-1', 'sha256:abc');

    const result = mod.handler.handle(baseRequest);

    expect(result.workspace.workspaceId).toBe('ws-1');
    expect(result.workspace.state).toBe('frozen');
    expect(result.workspace.roles).toEqual(['recovery-operator', 'auditor']);
    expect(result.documents).toHaveLength(1);
    expect(result.documents[0]?.documentId).toBe('doc-1');
    expect(result.documents[0]?.evidenceId).toBe('ev-doc-1');
    expect(result.evidence).toHaveLength(1);
    expect(result.evidence[0]?.checksum).toBe('sha256:abc');

    const fetched = mod.handler.get('ws-1');
    expect(fetched.workspace.state).toBe('frozen');
    expect(fetched.documents).toHaveLength(1);
  });

  it('rejects invalid input with E_INVALID_INPUT', () => {
    const mod = makeModule();

    expect(() =>
      mod.handler.handle({
        workspaceId: '',
        tenantId: 'tenant-1',
        roles: ['r'],
        documents: [],
      }),
    ).toThrowError(RecoveryFreezeError);

    try {
      mod.handler.handle({
        workspaceId: 'ws-1',
        tenantId: 'tenant-1',
        roles: [],
        documents: [],
      });
      throw new Error('expected throw');
    } catch (err) {
      expect(err).toBeInstanceOf(RecoveryFreezeError);
      expect((err as RecoveryFreezeError).code).toBe(
        RecoveryFreezeErrorCode.INVALID_INPUT,
      );
    }

    expect(() => mod.handler.get('')).toThrowError(RecoveryFreezeError);
  });

  it('is idempotent on repeated submission with same evidence', () => {
    const mod = makeModule();
    seed(mod, 'doc-1', 'ws-1', 'sha256:abc');

    const first = mod.handler.handle(baseRequest);
    const second = mod.handler.handle(baseRequest);

    expect(second.documents).toHaveLength(1);
    expect(second.documents[0]?.frozenAt).toBe(first.documents[0]?.frozenAt);
    expect(second.workspace.state).toBe('frozen');
  });

  it('rejects checksum mismatch and missing evidence', () => {
    const mod = makeModule();
    seed(mod, 'doc-1', 'ws-1', 'sha256:abc');

    try {
      mod.handler.handle({
        ...baseRequest,
        documents: [
          {
            documentId: 'doc-1',
            evidenceId: 'ev-doc-1',
            expectedChecksum: 'sha256:WRONG',
          },
        ],
      });
      throw new Error('expected throw');
    } catch (err) {
      expect(err).toBeInstanceOf(RecoveryFreezeError);
      expect((err as RecoveryFreezeError).code).toBe(
        RecoveryFreezeErrorCode.EVIDENCE_CHECKSUM_MISMATCH,
      );
    }

    try {
      mod.handler.handle({
        ...baseRequest,
        documents: [
          {
            documentId: 'doc-1',
            evidenceId: 'ev-missing',
            expectedChecksum: 'sha256:abc',
          },
        ],
      });
      throw new Error('expected throw');
    } catch (err) {
      expect(err).toBeInstanceOf(RecoveryFreezeError);
      expect((err as RecoveryFreezeError).code).toBe(
        RecoveryFreezeErrorCode.EVIDENCE_MISSING,
      );
    }
  });
});
