import { describe, expect, it } from 'vitest';
import {
  PrintError,
  PrintService,
  createPrintIpcHandlers,
  type PrintResult,
} from './index.js';

describe('D4.print submitPrint', () => {
  it('prints a document and issues a receipt (happy path)', () => {
    const service = new PrintService();
    const result = service.submitPrint({
      printerId: 'printer-1',
      documentId: 'doc-1',
      copies: 2,
    });

    expect(result.duplicate).toBe(false);
    expect(result.job.status).toBe('printed');
    expect(result.job.copies).toBe(2);
    expect(result.job.printerId).toBe('printer-1');
    expect(result.job.documentId).toBe('doc-1');
    expect(result.receipt).not.toBeNull();
    expect(result.receipt?.jobId).toBe(result.job.id);
    expect(result.receipt?.copies).toBe(2);
  });

  it('rejects invalid arguments with INVALID_ARGUMENT', () => {
    const service = new PrintService();

    expect(() => service.submitPrint(null)).toThrowError(PrintError);
    try {
      service.submitPrint({ printerId: '', documentId: 'doc-1' });
      throw new Error('expected throw');
    } catch (err) {
      expect(err).toBeInstanceOf(PrintError);
      expect((err as PrintError).code).toBe('INVALID_ARGUMENT');
    }

    try {
      service.submitPrint({ printerId: 'printer-1', documentId: 'doc-1', copies: 0 });
      throw new Error('expected throw');
    } catch (err) {
      expect(err).toBeInstanceOf(PrintError);
      expect((err as PrintError).code).toBe('INVALID_ARGUMENT');
    }
  });

  it('is idempotent on repeated requestId (duplicate submission)', () => {
    const service = new PrintService();
    const payload = {
      printerId: 'printer-1',
      documentId: 'doc-1',
      copies: 1,
      requestId: 'req-abc',
    };

    const first = service.submitPrint(payload);
    const second = service.submitPrint(payload);

    expect(first.duplicate).toBe(false);
    expect(second.duplicate).toBe(true);
    expect(second.job.id).toBe(first.job.id);
    expect(second.receipt?.id).toBe(first.receipt?.id);
  });

  it('reports PRINTER_NOT_FOUND and DOCUMENT_NOT_FOUND', () => {
    const service = new PrintService();

    try {
      service.submitPrint({ printerId: 'missing', documentId: 'doc-1' });
      throw new Error('expected throw');
    } catch (err) {
      expect((err as PrintError).code).toBe('PRINTER_NOT_FOUND');
    }

    try {
      service.submitPrint({ printerId: 'printer-1', documentId: 'missing' });
      throw new Error('expected throw');
    } catch (err) {
      expect((err as PrintError).code).toBe('DOCUMENT_NOT_FOUND');
    }
  });
});

describe('D4.print IPC handlers', () => {
  it('returns ok result through the IPC handler (happy path)', () => {
    const handlers = createPrintIpcHandlers();
    const res = handlers['D4.print']({ printerId: 'printer-2', documentId: 'doc-2' });

    expect(res.ok).toBe(true);
    const data = res.data as PrintResult;
    expect(data.job.printerId).toBe('printer-2');
    expect(data.receipt).not.toBeNull();
  });

  it('maps invalid payload to INVALID_ARGUMENT error code', () => {
    const handlers = createPrintIpcHandlers();
    const res = handlers['D4.print']({ printerId: 42, documentId: 'doc-1' });

    expect(res.ok).toBe(false);
    expect(res.error?.code).toBe('INVALID_ARGUMENT');
  });

  it('returns the same job for duplicate requestId via IPC', () => {
    const handlers = createPrintIpcHandlers();
    const payload = { printerId: 'printer-1', documentId: 'doc-1', requestId: 'req-ipc' };

    const first = handlers['D4.print'](payload);
    const second = handlers['D4.print'](payload);

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect((second.data as PrintResult).duplicate).toBe(true);
    expect((second.data as PrintResult).job.id).toBe((first.data as PrintResult).job.id);
  });

  it('fetches job and receipt, and errors on unknown job', () => {
    const handlers = createPrintIpcHandlers();
    const created = handlers['D4.print']({ printerId: 'printer-1', documentId: 'doc-1' });
    const jobId = (created.data as PrintResult).job.id;

    const jobRes = handlers['D4.print.getJob']({ jobId });
    expect(jobRes.ok).toBe(true);
    expect(jobRes.data?.id).toBe(jobId);

    const receiptRes = handlers['D4.print.getReceipt']({ jobId });
    expect(receiptRes.ok).toBe(true);
    expect(receiptRes.data?.jobId).toBe(jobId);

    const missing = handlers['D4.print.getJob']({ jobId: 'nope' });
    expect(missing.ok).toBe(false);
    expect(missing.error?.code).toBe('JOB_NOT_FOUND');
  });
});
