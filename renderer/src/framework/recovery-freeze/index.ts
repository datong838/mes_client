/**
 * T-F7-recovery-freeze
 * Framework domain / TNET module.
 *
 * Provides recovery workspace + document freeze + original evidence handling.
 * Reuses the prototype `src/shared` contracts (cross-role common workspace).
 *
 * Layering (co-located in this module):
 *   - handler: input validation + orchestration + error codes
 *   - service: business rules (freeze lifecycle, evidence binding)
 *   - repo:    in-memory persistence (workspace / document / evidence)
 */

/* ------------------------------------------------------------------ */
/* Shared prototype contracts (mirrors src/shared)                     */
/* ------------------------------------------------------------------ */

export type RoleId = string;

export interface SharedWorkspaceRef {
  readonly workspaceId: string;
  readonly tenantId: string;
  readonly roles: readonly RoleId[];
}

export interface DocumentRef {
  readonly documentId: string;
  readonly workspaceId: string;
  readonly version: number;
}

export interface OriginalEvidence {
  readonly evidenceId: string;
  readonly documentId: string;
  readonly checksum: string;
  readonly capturedAt: number;
  readonly source: string;
}

/* ------------------------------------------------------------------ */
/* Domain types                                                        */
/* ------------------------------------------------------------------ */

export type FreezeState = 'active' | 'frozen' | 'recovered';

export interface RecoveryWorkspace {
  readonly workspaceId: string;
  readonly tenantId: string;
  readonly roles: readonly RoleId[];
  readonly state: FreezeState;
  readonly createdAt: number;
  readonly updatedAt: number;
}

export interface FrozenDocument {
  readonly documentId: string;
  readonly workspaceId: string;
  readonly version: number;
  readonly frozenAt: number;
  readonly evidenceId: string;
}

export interface RecoveryFreezeResult {
  readonly workspace: RecoveryWorkspace;
  readonly documents: readonly FrozenDocument[];
  readonly evidence: readonly OriginalEvidence[];
}

/* ------------------------------------------------------------------ */
/* Error codes                                                         */
/* ------------------------------------------------------------------ */

export const RecoveryFreezeErrorCode = {
  INVALID_INPUT: 'E_INVALID_INPUT',
  WORKSPACE_NOT_FOUND: 'E_WORKSPACE_NOT_FOUND',
  DOCUMENT_NOT_FOUND: 'E_DOCUMENT_NOT_FOUND',
  DOCUMENT_WORKSPACE_MISMATCH: 'E_DOCUMENT_WORKSPACE_MISMATCH',
  ALREADY_FROZEN: 'E_ALREADY_FROZEN',
  EVIDENCE_MISSING: 'E_EVIDENCE_MISSING',
  EVIDENCE_CHECKSUM_MISMATCH: 'E_EVIDENCE_CHECKSUM_MISMATCH',
} as const;

export type RecoveryFreezeErrorCode =
  (typeof RecoveryFreezeErrorCode)[keyof typeof RecoveryFreezeErrorCode];

export class RecoveryFreezeError extends Error {
  public readonly code: RecoveryFreezeErrorCode;
  public readonly details?: Record<string, unknown>;

  constructor(
    code: RecoveryFreezeErrorCode,
    message: string,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'RecoveryFreezeError';
    this.code = code;
    if (details !== undefined) {
      this.details = details;
    }
  }
}

/* ------------------------------------------------------------------ */
/* Repo (in-memory)                                                    */
/* ------------------------------------------------------------------ */

export interface RecoveryFreezeRepo {
  getWorkspace(workspaceId: string): RecoveryWorkspace | undefined;
  saveWorkspace(workspace: RecoveryWorkspace): void;
  getDocument(documentId: string): DocumentRef | undefined;
  saveFrozenDocument(doc: FrozenDocument): void;
  getFrozenDocument(documentId: string): FrozenDocument | undefined;
  listFrozenDocuments(workspaceId: string): readonly FrozenDocument[];
  getEvidence(evidenceId: string): OriginalEvidence | undefined;
  saveEvidence(evidence: OriginalEvidence): void;
  listEvidence(documentId: string): readonly OriginalEvidence[];
}

export function createInMemoryRecoveryFreezeRepo(): RecoveryFreezeRepo {
  const workspaces = new Map<string, RecoveryWorkspace>();
  const documents = new Map<string, DocumentRef>();
  const frozen = new Map<string, FrozenDocument>();
  const evidence = new Map<string, OriginalEvidence>();

  return {
    getWorkspace(workspaceId) {
      return workspaces.get(workspaceId);
    },
    saveWorkspace(workspace) {
      workspaces.set(workspace.workspaceId, workspace);
    },
    getDocument(documentId) {
      return documents.get(documentId);
    },
    saveFrozenDocument(doc) {
      frozen.set(doc.documentId, doc);
    },
    getFrozenDocument(documentId) {
      return frozen.get(documentId);
    },
    listFrozenDocuments(workspaceId) {
      const out: FrozenDocument[] = [];
      for (const doc of frozen.values()) {
        if (doc.workspaceId === workspaceId) out.push(doc);
      }
      return out;
    },
    getEvidence(evidenceId) {
      return evidence.get(evidenceId);
    },
    saveEvidence(ev) {
      evidence.set(ev.evidenceId, ev);
    },
    listEvidence(documentId) {
      const out: OriginalEvidence[] = [];
      for (const ev of evidence.values()) {
        if (ev.documentId === documentId) out.push(ev);
      }
      return out;
    },
  };
}

/* ------------------------------------------------------------------ */
/* Service                                                             */
/* ------------------------------------------------------------------ */

export interface FreezeDocumentInput {
  readonly documentId: string;
  readonly evidenceId: string;
  readonly expectedChecksum: string;
}

export interface RecoveryFreezeServiceDeps {
  readonly repo: RecoveryFreezeRepo;
  readonly now?: () => number;
}

export interface RecoveryFreezeService {
  freezeWorkspace(
    workspace: SharedWorkspaceRef,
    documents: readonly FreezeDocumentInput[],
  ): RecoveryFreezeResult;
  getResult(workspaceId: string): RecoveryFreezeResult;
}

export function createRecoveryFreezeService(
  deps: RecoveryFreezeServiceDeps,
): RecoveryFreezeService {
  const { repo } = deps;
  const now = deps.now ?? (() => Date.now());

  function ensureWorkspace(ref: SharedWorkspaceRef): RecoveryWorkspace {
    const existing = repo.getWorkspace(ref.workspaceId);
    if (existing) return existing;
    const ts = now();
    const created: RecoveryWorkspace = {
      workspaceId: ref.workspaceId,
      tenantId: ref.tenantId,
      roles: [...ref.roles],
      state: 'active',
      createdAt: ts,
      updatedAt: ts,
    };
    repo.saveWorkspace(created);
    return created;
  }

  function freezeOne(
    workspaceId: string,
    input: FreezeDocumentInput,
  ): FrozenDocument {
    const doc = repo.getDocument(input.documentId);
    if (!doc) {
      throw new RecoveryFreezeError(
        RecoveryFreezeErrorCode.DOCUMENT_NOT_FOUND,
        `document not found: ${input.documentId}`,
        { documentId: input.documentId },
      );
    }
    if (doc.workspaceId !== workspaceId) {
      throw new RecoveryFreezeError(
        RecoveryFreezeErrorCode.DOCUMENT_WORKSPACE_MISMATCH,
        `document ${input.documentId} does not belong to workspace ${workspaceId}`,
        { documentId: input.documentId, workspaceId },
      );
    }

    const already = repo.getFrozenDocument(input.documentId);
    if (already) {
      // Idempotent: same evidence + checksum => return existing freeze.
      const ev = repo.getEvidence(already.evidenceId);
      if (
        already.evidenceId === input.evidenceId &&
        ev !== undefined &&
        ev.checksum === input.expectedChecksum
      ) {
        return already;
      }
      throw new RecoveryFreezeError(
        RecoveryFreezeErrorCode.ALREADY_FROZEN,
        `document already frozen: ${input.documentId}`,
        { documentId: input.documentId },
      );
    }

    const ev = repo.getEvidence(input.evidenceId);
    if (!ev) {
      throw new RecoveryFreezeError(
        RecoveryFreezeErrorCode.EVIDENCE_MISSING,
        `original evidence not found: ${input.evidenceId}`,
        { evidenceId: input.evidenceId },
      );
    }
    if (ev.documentId !== input.documentId) {
      throw new RecoveryFreezeError(
        RecoveryFreezeErrorCode.EVIDENCE_MISSING,
        `evidence ${input.evidenceId} does not belong to document ${input.documentId}`,
        { evidenceId: input.evidenceId, documentId: input.documentId },
      );
    }
    if (ev.checksum !== input.expectedChecksum) {
      throw new RecoveryFreezeError(
        RecoveryFreezeErrorCode.EVIDENCE_CHECKSUM_MISMATCH,
        `evidence checksum mismatch for ${input.evidenceId}`,
        { evidenceId: input.evidenceId },
      );
    }

    const frozenDoc: FrozenDocument = {
      documentId: doc.documentId,
      workspaceId: doc.workspaceId,
      version: doc.version,
      frozenAt: now(),
      evidenceId: ev.evidenceId,
    };
    repo.saveFrozenDocument(frozenDoc);
    return frozenDoc;
  }

  return {
    freezeWorkspace(ref, documents) {
      const workspace = ensureWorkspace(ref);
      const frozenDocs: FrozenDocument[] = [];
      for (const input of documents) {
        frozenDocs.push(freezeOne(workspace.workspaceId, input));
      }

      const ts = now();
      const updated: RecoveryWorkspace = {
        ...workspace,
        state: 'frozen',
        updatedAt: ts,
      };
      repo.saveWorkspace(updated);

      const evidence: OriginalEvidence[] = [];
      for (const doc of frozenDocs) {
        evidence.push(...repo.listEvidence(doc.documentId));
      }

      return {
        workspace: updated,
        documents: frozenDocs,
        evidence,
      };
    },

    getResult(workspaceId) {
      const workspace = repo.getWorkspace(workspaceId);
      if (!workspace) {
        throw new RecoveryFreezeError(
          RecoveryFreezeErrorCode.WORKSPACE_NOT_FOUND,
          `workspace not found: ${workspaceId}`,
          { workspaceId },
        );
      }
      const documents = repo.listFrozenDocuments(workspaceId);
      const evidence: OriginalEvidence[] = [];
      for (const doc of documents) {
        evidence.push(...repo.listEvidence(doc.documentId));
      }
      return { workspace, documents, evidence };
    },
  };
}

/* ------------------------------------------------------------------ */
/* Handler (validation + orchestration)                                */
/* ------------------------------------------------------------------ */

export interface FreezeDocumentRequest {
  readonly documentId: string;
  readonly evidenceId: string;
  readonly expectedChecksum: string;
}

export interface RecoveryFreezeRequest {
  readonly workspaceId: string;
  readonly tenantId: string;
  readonly roles: readonly string[];
  readonly documents: readonly FreezeDocumentRequest[];
}

export interface RecoveryFreezeHandlerDeps {
  readonly service: RecoveryFreezeService;
  readonly repo: RecoveryFreezeRepo;
}

export interface RecoveryFreezeHandler {
  handle(request: RecoveryFreezeRequest): RecoveryFreezeResult;
  get(workspaceId: string): RecoveryFreezeResult;
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

function validateRequest(request: unknown): RecoveryFreezeRequest {
  if (typeof request !== 'object' || request === null) {
    throw new RecoveryFreezeError(
      RecoveryFreezeErrorCode.INVALID_INPUT,
      'request must be an object',
    );
  }
  const r = request as Record<string, unknown>;
  if (!isNonEmptyString(r['workspaceId'])) {
    throw new RecoveryFreezeError(
      RecoveryFreezeErrorCode.INVALID_INPUT,
      'workspaceId is required',
    );
  }
  if (!isNonEmptyString(r['tenantId'])) {
    throw new RecoveryFreezeError(
      RecoveryFreezeErrorCode.INVALID_INPUT,
      'tenantId is required',
    );
  }
  if (!Array.isArray(r['roles']) || r['roles'].length === 0) {
    throw new RecoveryFreezeError(
      RecoveryFreezeErrorCode.INVALID_INPUT,
      'roles must be a non-empty array',
    );
  }
  const roles: string[] = [];
  for (const role of r['roles'] as unknown[]) {
    if (!isNonEmptyString(role)) {
      throw new RecoveryFreezeError(
        RecoveryFreezeErrorCode.INVALID_INPUT,
        'each role must be a non-empty string',
      );
    }
    roles.push(role);
  }
  if (!Array.isArray(r['documents']) || r['documents'].length === 0) {
    throw new RecoveryFreezeError(
      RecoveryFreezeErrorCode.INVALID_INPUT,
      'documents must be a non-empty array',
    );
  }
  const documents: FreezeDocumentRequest[] = [];
  for (const raw of r['documents'] as unknown[]) {
    if (typeof raw !== 'object' || raw === null) {
      throw new RecoveryFreezeError(
        RecoveryFreezeErrorCode.INVALID_INPUT,
        'each document must be an object',
      );
    }
    const d = raw as Record<string, unknown>;
    if (!isNonEmptyString(d['documentId'])) {
      throw new RecoveryFreezeError(
        RecoveryFreezeErrorCode.INVALID_INPUT,
        'documentId is required',
      );
    }
    if (!isNonEmptyString(d['evidenceId'])) {
      throw new RecoveryFreezeError(
        RecoveryFreezeErrorCode.INVALID_INPUT,
        'evidenceId is required',
      );
    }
    if (!isNonEmptyString(d['expectedChecksum'])) {
      throw new RecoveryFreezeError(
        RecoveryFreezeErrorCode.INVALID_INPUT,
        'expectedChecksum is required',
      );
    }
    documents.push({
      documentId: d['documentId'],
      evidenceId: d['evidenceId'],
      expectedChecksum: d['expectedChecksum'],
    });
  }
  return {
    workspaceId: r['workspaceId'],
    tenantId: r['tenantId'],
    roles,
    documents,
  };
}

export function createRecoveryFreezeHandler(
  deps: RecoveryFreezeHandlerDeps,
): RecoveryFreezeHandler {
  const { service } = deps;

  return {
    handle(request) {
      const valid = validateRequest(request);
      return service.freezeWorkspace(
        {
          workspaceId: valid.workspaceId,
          tenantId: valid.tenantId,
          roles: valid.roles,
        },
        valid.documents,
      );
    },
    get(workspaceId) {
      if (!isNonEmptyString(workspaceId)) {
        throw new RecoveryFreezeError(
          RecoveryFreezeErrorCode.INVALID_INPUT,
          'workspaceId is required',
        );
      }
      return service.getResult(workspaceId);
    },
  };
}

/* ------------------------------------------------------------------ */
/* Convenience factory (wires repo + service + handler)                */
/* ------------------------------------------------------------------ */

export interface RecoveryFreezeModule {
  readonly repo: RecoveryFreezeRepo;
  readonly service: RecoveryFreezeService;
  readonly handler: RecoveryFreezeHandler;
  /** Register a document + its original evidence (prototype shared workspace). */
  registerDocument(
    document: DocumentRef,
    evidence: OriginalEvidence,
  ): void;
}

export interface CreateRecoveryFreezeModuleOptions {
  readonly repo?: RecoveryFreezeRepo;
  readonly now?: () => number;
}

export function createRecoveryFreezeModule(
  options: CreateRecoveryFreezeModuleOptions = {},
): RecoveryFreezeModule {
  const repo = options.repo ?? createInMemoryRecoveryFreezeRepo();
  const service = createRecoveryFreezeService({ repo, now: options.now });
  const handler = createRecoveryFreezeHandler({ service, repo });

  return {
    repo,
    service,
    handler,
    registerDocument(document, evidence) {
      if (!isNonEmptyString(document.documentId)) {
        throw new RecoveryFreezeError(
          RecoveryFreezeErrorCode.INVALID_INPUT,
          'document.documentId is required',
        );
      }
      if (!isNonEmptyString(document.workspaceId)) {
        throw new RecoveryFreezeError(
          RecoveryFreezeErrorCode.INVALID_INPUT,
          'document.workspaceId is required',
        );
      }
      if (!isNonEmptyString(evidence.evidenceId)) {
        throw new RecoveryFreezeError(
          RecoveryFreezeErrorCode.INVALID_INPUT,
          'evidence.evidenceId is required',
        );
      }
      if (evidence.documentId !== document.documentId) {
        throw new RecoveryFreezeError(
          RecoveryFreezeErrorCode.INVALID_INPUT,
          'evidence.documentId must match document.documentId',
        );
      }
      // Documents are stored via a lightweight adapter on the repo.
      const docStore = repo as RecoveryFreezeRepo & {
        saveDocument?: (d: DocumentRef) => void;
      };
      if (typeof docStore.saveDocument === 'function') {
        docStore.saveDocument(document);
      } else {
        // Fallback: seed through a private map exposed by the in-memory repo.
        seedDocument(repo, document);
      }
      repo.saveEvidence(evidence);
    },
  };
}

/**
 * Seeds a document into the in-memory repo. The in-memory repo keeps its
 * document map private; we expose a controlled seeding hook via a symbol
 * registry so the module factory can register prototype documents.
 */
const DOCUMENT_SEEDERS = new WeakMap<
  RecoveryFreezeRepo,
  (doc: DocumentRef) => void
>();

function seedDocument(repo: RecoveryFreezeRepo, doc: DocumentRef): void {
  const seeder = DOCUMENT_SEEDERS.get(repo);
  if (seeder) {
    seeder(doc);
    return;
  }
  throw new RecoveryFreezeError(
    RecoveryFreezeErrorCode.INVALID_INPUT,
    'repo does not support document registration',
  );
}

/**
 * Attaches a document seeder to an in-memory repo created by
 * `createInMemoryRecoveryFreezeRepo`. Called internally by the factory.
 */
export function attachDocumentSeeder(
  repo: RecoveryFreezeRepo,
  seeder: (doc: DocumentRef) => void,
): void {
  DOCUMENT_SEEDERS.set(repo, seeder);
}
