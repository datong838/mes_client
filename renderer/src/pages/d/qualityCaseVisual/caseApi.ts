// 客诉与整改验证（N37 · QLT-04）真实读接口封装
// 唯一已接真端点：GET /api/tnet/page/quality-case-summary
// 客诉 / 措施 / 处置决定 / 效果验证 / 不合格 / 检验结果当前均为 0 行；inspection 仅 1 条锚点。

export const QUALITY_CASE_SUMMARY_ENDPOINT = '/api/tnet/page/quality-case-summary';

export const QUALITY_CASE_WRITE_COMMANDS = [
  'quality.case.createDraft',
  'quality.case.reviseDraft',
  'qualityCase.register',
  'qualityCase.submitMeasure',
  'qualityCase.verifyEffectiveness',
  'qualityCase.close',
] as const;

export interface QualityCaseSummary {
  cases: number;
  measures: number;
  dispositions: number;
  effectiveness: number;
  nonconformances: number;
  inspections: number;
  inspectionResults: number;
  physicalCases: number;
  dispositionScopes: number;
  dispositionEvidence: number;
  observations: number;
  characteristics: number;
  measurementAttempts: number;
  legacyItemTypes: number;
  legacyInspectionProbe: number;
  legacyFinishRows: number;
  legacyQaPass1: number;
  legacyQaState2: number;
  legacyQaZero: number;
}

export interface QualityCaseSummaryResponse {
  summary: QualityCaseSummary;
  note: string;
}

export interface JsonResponseLike {
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}

export type JsonFetcher = (url: string) => Promise<JsonResponseLike>;

const NUMBER_FIELDS: Array<keyof QualityCaseSummary> = [
  'cases',
  'measures',
  'dispositions',
  'effectiveness',
  'nonconformances',
  'inspections',
  'inspectionResults',
  'physicalCases',
  'dispositionScopes',
  'dispositionEvidence',
  'observations',
  'characteristics',
  'measurementAttempts',
  'legacyItemTypes',
  'legacyInspectionProbe',
  'legacyFinishRows',
  'legacyQaPass1',
  'legacyQaState2',
  'legacyQaZero',
];

export const EMPTY_QUALITY_CASE_SUMMARY: QualityCaseSummary = {
  cases: 0,
  measures: 0,
  dispositions: 0,
  effectiveness: 0,
  nonconformances: 0,
  inspections: 0,
  inspectionResults: 0,
  physicalCases: 0,
  dispositionScopes: 0,
  dispositionEvidence: 0,
  observations: 0,
  characteristics: 0,
  measurementAttempts: 0,
  legacyItemTypes: 0,
  legacyInspectionProbe: 0,
  legacyFinishRows: 0,
  legacyQaPass1: 0,
  legacyQaState2: 0,
  legacyQaZero: 0,
};

function toNumber(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function normalizeQualityCaseSummary(raw: unknown): QualityCaseSummary {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out = { ...EMPTY_QUALITY_CASE_SUMMARY };
  for (const key of NUMBER_FIELDS) out[key] = toNumber(src[key]);
  return out;
}

function statusMessage(status: number): string {
  if (status === 404) return '未找到对应记录';
  return `服务暂时不可用（HTTP ${status}）`;
}

export async function fetchQualityCaseSummary(
  fetcher?: JsonFetcher,
): Promise<QualityCaseSummaryResponse> {
  const doFetch: JsonFetcher =
    fetcher ??
    ((url) =>
      fetch(url, { headers: { Accept: 'application/json' } }) as unknown as Promise<JsonResponseLike>);
  const res = await doFetch(QUALITY_CASE_SUMMARY_ENDPOINT);
  if (!res.ok) throw new Error(statusMessage(res.status));
  const body = (await res.json()) as Record<string, unknown>;
  return {
    summary: normalizeQualityCaseSummary(body?.summary),
    note: typeof body?.note === 'string' ? body.note : '',
  };
}
