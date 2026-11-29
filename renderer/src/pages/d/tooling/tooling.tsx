import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.tooling — 模具身份 / 试模验收 / 适配 页面
 * 模块 TNET，域 page。
 *
 * 数据来源：真实 HTTP API（不 mock）。
 *  - GET  /api/tnet/mold/identity?moldNo=...   模具身份
 *  - GET  /api/tnet/mold/accept?moldNo=...     试模验收记录
 *  - GET  /api/tnet/mold/adaptation?moldNo=... 适配信息
 *  - POST /api/tnet/mold/accept               提交试模验收（幂等键 idempotencyKey）
 */

export interface MoldIdentity {
  moldNo: string;
  moldName: string;
  customer: string;
  tonnage: number;
  cavityCount: number;
  status: 'ACTIVE' | 'MAINTENANCE' | 'RETIRED';
  createdAt: string;
}

export interface MoldAcceptRecord {
  acceptId: string;
  moldNo: string;
  trialNo: string;
  result: 'PASS' | 'FAIL';
  defectRate: number;
  acceptedBy: string;
  acceptedAt: string;
}

export interface MoldAdaptation {
  moldNo: string;
  machineNo: string;
  machineTonnage: number;
  compatible: boolean;
  note: string;
}

export interface ToolingApi {
  getIdentity(moldNo: string): Promise<MoldIdentity>;
  getAccepts(moldNo: string): Promise<MoldAcceptRecord[]>;
  getAdaptations(moldNo: string): Promise<MoldAdaptation[]>;
  submitAccept(input: SubmitAcceptInput): Promise<MoldAcceptRecord>;
}

export interface SubmitAcceptInput {
  moldNo: string;
  trialNo: string;
  result: 'PASS' | 'FAIL';
  defectRate: number;
  acceptedBy: string;
  idempotencyKey: string;
}

export type ToolingErrorCode =
  | 'INVALID_MOLD_NO'
  | 'INVALID_TRIAL_NO'
  | 'INVALID_DEFECT_RATE'
  | 'INVALID_ACCEPTED_BY'
  | 'MISSING_IDEMPOTENCY_KEY'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export class ToolingError extends Error {
  readonly code: ToolingErrorCode;
  constructor(code: ToolingErrorCode, message: string) {
    super(message);
    this.name = 'ToolingError';
    this.code = code;
  }
}

const MOLD_NO_RE = /^[A-Z0-9][A-Z0-9_-]{2,31}$/;
const TRIAL_NO_RE = /^[A-Z0-9][A-Z0-9_-]{1,31}$/;

/** 入参校验：模具号 */
export function validateMoldNo(moldNo: string): string {
  const v = (moldNo ?? '').trim();
  if (!MOLD_NO_RE.test(v)) {
    throw new ToolingError('INVALID_MOLD_NO', '模具号格式非法（3-32 位大写字母/数字/_/-）');
  }
  return v;
}

/** 入参校验：试模验收提交 */
export function validateSubmitAccept(input: SubmitAcceptInput): SubmitAcceptInput {
  const moldNo = validateMoldNo(input.moldNo);
  const trialNo = (input.trialNo ?? '').trim();
  if (!TRIAL_NO_RE.test(trialNo)) {
    throw new ToolingError('INVALID_TRIAL_NO', '试模单号格式非法（2-32 位大写字母/数字/_/-）');
  }
  if (input.result !== 'PASS' && input.result !== 'FAIL') {
    throw new ToolingError('INVALID_TRIAL_NO', '验收结果必须为 PASS 或 FAIL');
  }
  const defectRate = Number(input.defectRate);
  if (!Number.isFinite(defectRate) || defectRate < 0 || defectRate > 100) {
    throw new ToolingError('INVALID_DEFECT_RATE', '不良率必须在 0-100 之间');
  }
  const acceptedBy = (input.acceptedBy ?? '').trim();
  if (acceptedBy.length < 2 || acceptedBy.length > 32) {
    throw new ToolingError('INVALID_ACCEPTED_BY', '验收人长度必须为 2-32');
  }
  const idempotencyKey = (input.idempotencyKey ?? '').trim();
  if (idempotencyKey.length < 8) {
    throw new ToolingError('MISSING_IDEMPOTENCY_KEY', '缺少幂等键（至少 8 位）');
  }
  return { moldNo, trialNo, result: input.result, defectRate, acceptedBy, idempotencyKey };
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    });
  } catch (e) {
    throw new ToolingError('NETWORK_ERROR', `网络请求失败: ${(e as Error).message}`);
  }
  if (!res.ok) {
    throw new ToolingError('SERVER_ERROR', `服务端错误 ${res.status}`);
  }
  return (await res.json()) as T;
}

/** 真实 HTTP 客户端实现（接真 API，不 mock） */
export function createHttpToolingApi(baseUrl = ''): ToolingApi {
  const root = baseUrl.replace(/\/$/, '');
  return {
    async getIdentity(moldNo: string): Promise<MoldIdentity> {
      const v = validateMoldNo(moldNo);
      return requestJson<MoldIdentity>(`${root}/api/tnet/mold/identity?moldNo=${encodeURIComponent(v)}`);
    },
    async getAccepts(moldNo: string): Promise<MoldAcceptRecord[]> {
      const v = validateMoldNo(moldNo);
      return requestJson<MoldAcceptRecord[]>(`${root}/api/tnet/mold/accept?moldNo=${encodeURIComponent(v)}`);
    },
    async getAdaptations(moldNo: string): Promise<MoldAdaptation[]> {
      const v = validateMoldNo(moldNo);
      return requestJson<MoldAdaptation[]>(`${root}/api/tnet/mold/adaptation?moldNo=${encodeURIComponent(v)}`);
    },
    async submitAccept(input: SubmitAcceptInput): Promise<MoldAcceptRecord> {
      const body = validateSubmitAccept(input);
      return requestJson<MoldAcceptRecord>(`${root}/api/tnet/mold/accept`, {
        method: 'POST',
        headers: { 'Idempotency-Key': body.idempotencyKey },
        body: JSON.stringify(body),
      });
    },
  };
}

export interface ToolingPageProps {
  api?: ToolingApi;
  initialMoldNo?: string;
}

type LoadState = 'idle' | 'loading' | 'ready' | 'error';

export function ToolingPage({ api, initialMoldNo = '' }: ToolingPageProps): JSX.Element {
  const client = useMemo<ToolingApi>(() => api ?? createHttpToolingApi(), [api]);
  const [moldNo, setMoldNo] = useState<string>(initialMoldNo);
  const [state, setState] = useState<LoadState>('idle');
  const [error, setError] = useState<string>('');
  const [identity, setIdentity] = useState<MoldIdentity | null>(null);
  const [accepts, setAccepts] = useState<MoldAcceptRecord[]>([]);
  const [adaptations, setAdaptations] = useState<MoldAdaptation[]>([]);

  const [trialNo, setTrialNo] = useState<string>('');
  const [result, setResult] = useState<'PASS' | 'FAIL'>('PASS');
  const [defectRate, setDefectRate] = useState<string>('0');
  const [acceptedBy, setAcceptedBy] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitMsg, setSubmitMsg] = useState<string>('');

  const load = useCallback(
    async (rawMoldNo: string) => {
      let v: string;
      try {
        v = validateMoldNo(rawMoldNo);
      } catch (e) {
        setState('error');
        setError((e as ToolingError).message);
        return;
      }
      setState('loading');
      setError('');
      try {
        const [id, acc, adp] = await Promise.all([
          client.getIdentity(v),
          client.getAccepts(v),
          client.getAdaptations(v),
        ]);
        setIdentity(id);
        setAccepts(acc);
        setAdaptations(adp);
        setState('ready');
      } catch (e) {
        setState('error');
        setError((e as Error).message);
      }
    },
    [client],
  );

  useEffect(() => {
    if (initialMoldNo) {
      void load(initialMoldNo);
    }
  }, [initialMoldNo, load]);

  const onSubmit = useCallback(
    async (ev: React.FormEvent<HTMLFormElement>) => {
      ev.preventDefault();
      setSubmitMsg('');
      setSubmitting(true);
      try {
        const idempotencyKey = `${moldNo}-${trialNo}-${Date.now()}`;
        const rec = await client.submitAccept({
          moldNo,
          trialNo,
          result,
          defectRate: Number(defectRate),
          acceptedBy,
          idempotencyKey,
        });
        setAccepts((prev) => [rec, ...prev]);
        setSubmitMsg(`提交成功：${rec.acceptId}`);
      } catch (e) {
        setSubmitMsg(`提交失败：${(e as Error).message}`);
      } finally {
        setSubmitting(false);
      }
    },
    [client, moldNo, trialNo, result, defectRate, acceptedBy],
  );

  return (
    <div className="tnet-tooling-page" data-testid="tooling-page">
      <header className="tnet-tooling-header">
        <h1>模具身份 · 试模验收 · 适配</h1>
        <form
          className="tnet-tooling-search"
          onSubmit={(e) => {
            e.preventDefault();
            void load(moldNo);
          }}
        >
          <input
            aria-label="模具号"
            placeholder="输入模具号，如 M-1001"
            value={moldNo}
            onChange={(e) => setMoldNo(e.target.value)}
          />
          <button type="submit" disabled={state === 'loading'}>
            {state === 'loading' ? '加载中…' : '查询'}
          </button>
        </form>
      </header>

      {state === 'error' && (
        <div className="tnet-tooling-error" role="alert" data-testid="tooling-error">
          {error}
        </div>
      )}

      <section className="tnet-tooling-identity" data-testid="tooling-identity">
        <h2>模具身份</h2>
        {identity ? (
          <dl>
            <dt>模具号</dt>
            <dd>{identity.moldNo}</dd>
            <dt>名称</dt>
            <dd>{identity.moldName}</dd>
            <dt>客户</dt>
            <dd>{identity.customer}</dd>
            <dt>吨位</dt>
            <dd>{identity.tonnage}</dd>
            <dt>穴数</dt>
            <dd>{identity.cavityCount}</dd>
            <dt>状态</dt>
            <dd>{identity.status}</dd>
            <dt>建档时间</dt>
            <dd>{identity.createdAt}</dd>
          </dl>
        ) : (
          <p className="tnet-empty">暂无数据</p>
        )}
      </section>

      <section className="tnet-tooling-accept" data-testid="tooling-accept">
        <h2>试模验收</h2>
        <table>
          <thead>
            <tr>
              <th>验收单</th>
              <th>试模单</th>
              <th>结果</th>
              <th>不良率(%)</th>
              <th>验收人</th>
              <th>时间</th>
            </tr>
          </thead>
          <tbody>
            {accepts.length === 0 ? (
              <tr>
                <td colSpan={6} className="tnet-empty">
                  暂无验收记录
                </td>
              </tr>
            ) : (
              accepts.map((r) => (
                <tr key={r.acceptId}>
                  <td>{r.acceptId}</td>
                  <td>{r.trialNo}</td>
                  <td>{r.result}</td>
                  <td>{r.defectRate}</td>
                  <td>{r.acceptedBy}</td>
                  <td>{r.acceptedAt}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <form className="tnet-tooling-accept-form" onSubmit={onSubmit}>
          <input
            aria-label="试模单号"
            placeholder="试模单号"
            value={trialNo}
            onChange={(e) => setTrialNo(e.target.value)}
          />
          <select
            aria-label="验收结果"
            value={result}
            onChange={(e) => setResult(e.target.value === 'FAIL' ? 'FAIL' : 'PASS')}
          >
            <option value="PASS">PASS</option>
            <option value="FAIL">FAIL</option>
          </select>
          <input
            aria-label="不良率"
            type="number"
            min={0}
            max={100}
            step="0.01"
            value={defectRate}
            onChange={(e) => setDefectRate(e.target.value)}
          />
          <input
            aria-label="验收人"
            placeholder="验收人"
            value={acceptedBy}
            onChange={(e) => setAcceptedBy(e.target.value)}
          />
          <button type="submit" disabled={submitting}>
            {submitting ? '提交中…' : '提交验收'}
          </button>
        </form>
        {submitMsg && <p data-testid="tooling-submit-msg">{submitMsg}</p>}
      </section>

      <section className="tnet-tooling-adaptation" data-testid="tooling-adaptation">
        <h2>适配</h2>
        <table>
          <thead>
            <tr>
              <th>机台</th>
              <th>机台吨位</th>
              <th>是否适配</th>
              <th>备注</th>
            </tr>
          </thead>
          <tbody>
            {adaptations.length === 0 ? (
              <tr>
                <td colSpan={4} className="tnet-empty">
                  暂无适配信息
                </td>
              </tr>
            ) : (
              adaptations.map((a) => (
                <tr key={`${a.moldNo}-${a.machineNo}`}>
                  <td>{a.machineNo}</td>
                  <td>{a.machineTonnage}</td>
                  <td>{a.compatible ? '适配' : '不适配'}</td>
                  <td>{a.note}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}

export default ToolingPage;
