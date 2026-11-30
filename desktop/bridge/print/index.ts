import { randomUUID } from 'node:crypto';

/**
 * T-D4-print: D4.print (module TNET, domain bridge)
 *
 * IPC extension point for printing and print receipts. The shell (T-D1-shell)
 * registers these handlers on the IPC bus; this module owns validation,
 * business rules and the in-memory data access used by the bridge.
 */

/* ------------------------------------------------------------------ */
/* Types & error codes                                                */
/* ------------------------------------------------------------------ */

export type PrintJobStatus = 'queued' | 'printed' | 'failed';

export interface PrintJob {
  readonly id: string;
  readonly printerId: string;
  readonly documentId: string;
  readonly copies: number;
  readonly status: PrintJobStatus;
  readonly createdAt: string;
  readonly receiptId: string | null;
}

export interface PrintReceipt {
  readonly id: string;
  readonly jobId: string;
  readonly printerId: string;
  readonly documentId: string;
  readonly copies: number;
  readonly issuedAt: string;
}

export interface PrintRequest {
  readonly printerId: string;
  readonly documentId: string;
  readonly copies?: number;
  /** Client-supplied idempotency key; repeated submissions return the same job. */
  readonly requestId?: string;
}

export interface PrintResult {
  readonly job: PrintJob;
  readonly receipt: PrintReceipt | null;
  /** True when the request was a duplicate and the stored job was returned. */
  readonly duplicate: boolean;
}

export type PrintErrorCode =
  | 'INVALID_ARGUMENT'
  | 'PRINTER_NOT_FOUND'
  | 'DOCUMENT_NOT_FOUND'
  | 'JOB_NOT_FOUND';

export class PrintError extends Error {
  readonly code: PrintErrorCode;

  constructor(code: PrintErrorCode, message: string) {
    super(message);
    this.name = 'PrintError';
    this.code = code;
  }
}

/* ------------------------------------------------------------------ */
/* Repo (in-memory data access)                                       */
/* ------------------------------------------------------------------ */

interface PrinterRecord {
  readonly id: string;
  readonly name: string;
  readonly online: boolean;
}

interface DocumentRecord {
  readonly id: string;
  readonly title: string;
}

class PrintRepo {
  private readonly printers = new Map<string, PrinterRecord>();
  private readonly documents = new Map<string, DocumentRecord>();
  private readonly jobs = new Map<string, PrintJob>();
  private readonly receipts = new Map<string, PrintReceipt>();
  private readonly byRequestId = new Map<string, string>();

  constructor() {
    this.printers.set('printer-1', { id: 'printer-1', name: 'Front Desk', online: true });
    this.printers.set('printer-2', { id: 'printer-2', name: 'Back Office', online: true });
    this.documents.set('doc-1', { id: 'doc-1', title: 'Invoice #1' });
    this.documents.set('doc-2', { id: 'doc-2', title: 'Report #2' });
  }

  findPrinter(id: string): PrinterRecord | undefined {
    return this.printers.get(id);
  }

  findDocument(id: string): DocumentRecord | undefined {
    return this.documents.get(id);
  }

  findJobByRequestId(requestId: string): PrintJob | undefined {
    const jobId = this.byRequestId.get(requestId);
    return jobId === undefined ? undefined : this.jobs.get(jobId);
  }

  findJob(id: string): PrintJob | undefined {
    return this.jobs.get(id);
  }

  findReceiptByJobId(jobId: string): PrintReceipt | undefined {
    for (const receipt of this.receipts.values()) {
      if (receipt.jobId === jobId) {
        return receipt;
      }
    }
    return undefined;
  }

  insertJob(job: PrintJob, requestId: string | null): void {
    this.jobs.set(job.id, job);
    if (requestId !== null) {
      this.byRequestId.set(requestId, job.id);
    }
  }

  updateJob(job: PrintJob): void {
    this.jobs.set(job.id, job);
  }

  insertReceipt(receipt: PrintReceipt): void {
    this.receipts.set(receipt.id, receipt);
  }
}

/* ------------------------------------------------------------------ */
/* Validation helpers                                                 */
/* ------------------------------------------------------------------ */

function requireNonEmptyString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new PrintError('INVALID_ARGUMENT', `${field} must be a non-empty string`);
  }
  return value.trim();
}

function parseCopies(value: unknown): number {
  if (value === undefined) {
    return 1;
  }
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 99) {
    throw new PrintError('INVALID_ARGUMENT', 'copies must be an integer between 1 and 99');
  }
  return value;
}

function parseRequestId(value: unknown): string | null {
  if (value === undefined) {
    return null;
  }
  return requireNonEmptyString(value, 'requestId');
}

function parsePrintRequest(input: unknown): {
  printerId: string;
  documentId: string;
  copies: number;
  requestId: string | null;
} {
  if (typeof input !== 'object' || input === null) {
    throw new PrintError('INVALID_ARGUMENT', 'request payload must be an object');
  }
  const raw = input as Record<string, unknown>;
  return {
    printerId: requireNonEmptyString(raw.printerId, 'printerId'),
    documentId: requireNonEmptyString(raw.documentId, 'documentId'),
    copies: parseCopies(raw.copies),
    requestId: parseRequestId(raw.requestId),
  };
}

/* ------------------------------------------------------------------ */
/* Service (business logic)                                           */
/* ------------------------------------------------------------------ */

export class PrintService {
  private readonly repo: PrintRepo;

  constructor(repo: PrintRepo = new PrintRepo()) {
    this.repo = repo;
  }

  /**
   * Submit a print job. Idempotent on `requestId`: a repeated submission
   * returns the previously created job and its receipt without re-printing.
   */
  submitPrint(input: unknown): PrintResult {
    const req = parsePrintRequest(input);

    if (req.requestId !== null) {
      const existing = this.repo.findJobByRequestId(req.requestId);
      if (existing !== undefined) {
        return {
          job: existing,
          receipt: this.repo.findReceiptByJobId(existing.id) ?? null,
          duplicate: true,
        };
      }
    }

    const printer = this.repo.findPrinter(req.printerId);
    if (printer === undefined) {
      throw new PrintError('PRINTER_NOT_FOUND', `printer ${req.printerId} not found`);
    }
    const document = this.repo.findDocument(req.documentId);
    if (document === undefined) {
      throw new PrintError('DOCUMENT_NOT_FOUND', `document ${req.documentId} not found`);
    }

    const now = new Date().toISOString();
    const jobId = randomUUID();
    const receiptId = randomUUID();

    const receipt: PrintReceipt = {
      id: receiptId,
      jobId,
      printerId: printer.id,
      documentId: document.id,
      copies: req.copies,
      issuedAt: now,
    };

    const job: PrintJob = {
      id: jobId,
      printerId: printer.id,
      documentId: document.id,
      copies: req.copies,
      status: printer.online ? 'printed' : 'queued',
      createdAt: now,
      receiptId,
    };

    this.repo.insertJob(job, req.requestId);
    this.repo.insertReceipt(receipt);

    return { job, receipt, duplicate: false };
  }

  /** Fetch a print job by id. */
  getJob(input: unknown): PrintJob {
    if (typeof input !== 'object' || input === null) {
      throw new PrintError('INVALID_ARGUMENT', 'request payload must be an object');
    }
    const raw = input as Record<string, unknown>;
    const jobId = requireNonEmptyString(raw.jobId, 'jobId');
    const job = this.repo.findJob(jobId);
    if (job === undefined) {
      throw new PrintError('JOB_NOT_FOUND', `job ${jobId} not found`);
    }
    return job;
  }

  /** Fetch the receipt for a job. */
  getReceipt(input: unknown): PrintReceipt {
    if (typeof input !== 'object' || input === null) {
      throw new PrintError('INVALID_ARGUMENT', 'request payload must be an object');
    }
    const raw = input as Record<string, unknown>;
    const jobId = requireNonEmptyString(raw.jobId, 'jobId');
    const job = this.repo.findJob(jobId);
    if (job === undefined) {
      throw new PrintError('JOB_NOT_FOUND', `job ${jobId} not found`);
    }
    const receipt = this.repo.findReceiptByJobId(jobId);
    if (receipt === undefined) {
      throw new PrintError('JOB_NOT_FOUND', `receipt for job ${jobId} not found`);
    }
    return receipt;
  }
}

/* ------------------------------------------------------------------ */
/* Handler (IPC extension point for T-D1-shell)                       */
/* ------------------------------------------------------------------ */

export interface IpcHandlerResult<T> {
  readonly ok: boolean;
  readonly data?: T;
  readonly error?: { readonly code: PrintErrorCode; readonly message: string };
}

export interface PrintIpcHandlers {
  'D4.print': (payload: unknown) => IpcHandlerResult<PrintResult>;
  'D4.print.getJob': (payload: unknown) => IpcHandlerResult<PrintJob>;
  'D4.print.getReceipt': (payload: unknown) => IpcHandlerResult<PrintReceipt>;
}

function wrap<T>(fn: () => T): IpcHandlerResult<T> {
  try {
    return { ok: true, data: fn() };
  } catch (err) {
    if (err instanceof PrintError) {
      return { ok: false, error: { code: err.code, message: err.message } };
    }
    const message = err instanceof Error ? err.message : 'unknown error';
    return { ok: false, error: { code: 'INVALID_ARGUMENT', message } };
  }
}

/**
 * Build the IPC handler map that the shell registers on its bus.
 * Each handler validates input, delegates to the service and maps
 * domain errors to stable error codes.
 */
export function createPrintIpcHandlers(service: PrintService = new PrintService()): PrintIpcHandlers {
  return {
    'D4.print': (payload: unknown) => wrap(() => service.submitPrint(payload)),
    'D4.print.getJob': (payload: unknown) => wrap(() => service.getJob(payload)),
    'D4.print.getReceipt': (payload: unknown) => wrap(() => service.getReceipt(payload)),
  };
}

export default createPrintIpcHandlers;
