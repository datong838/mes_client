import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';
import { emptyText } from '../../../lib/emptyText.js';
import { statusLabel } from '../../../lib/statusLabel.js';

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

/**
 * 空态口径：本页按「模具编号」展开，没有编号时什么都没有。
 * 未查询 / 查询失败 / 查了确实没有 —— 三种空白必须说不同的话，否则用户以为这套模没数据。
 */
function toolingEmpty(state: LoadState, subject: string): string {
  if (state === 'idle') return emptyText('idle', { subject, condition: '输入模具编号' });
  if (state === 'error') return emptyText('failed', { subject });
  return emptyText('empty', { subject });
}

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
    <div data-testid="tooling-page">
      <ProtoPage
        eyebrow="MD-01 / 模具身份与资格"
        title="模具台账"
        hint={
          <>
            模具身份、试模验收与适配。定义是「它是什么、图纸哪一版」，资格是「现在能不能用」——
            两个动作、两个时间点，有图纸不等于能用。
          </>
        }
        tabs={[
          { label: '模具台账（本步骤）', path: '/more/tooling', current: true },
          { label: '模具寿命', path: '/more/mold-life' },
          { label: '外发加工', path: '/more/mold-out' },
          { label: '处置台账', path: '/more/mold-records' },
        ]}
        stepLabel={{ title: '模具链', note: '建档定资格 → 试模验收 → 上机 → 复验 → 退役' }}
        steps={[
          { title: '建档定资格', owner: '模具岗 / 工程', state: 'current' },
          { title: '试模验收', owner: '质量' },
          { title: '上机累计', owner: '车间' },
          { title: '维修复验', owner: '维修 / 质量' },
          { title: '退役处置', owner: '模具岗' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '模具号', value: moldNo || '未查询' },
              { label: '验收记录', value: `${accepts.length} 条` },
              { label: '适配机台', value: `${adaptations.length} 台` },
            ]}
          />
        }
      >
      <header className="tnet-tooling-header">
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
        <div className="notice" role="alert" data-testid="tooling-error">
          <span>{error}</span>
        </div>
      )}

      <ProtoSection
        title="模具身份"
        meta={identity ? identity.moldNo : '未查询'}
        bleed={false}
        lead="身份是永久的：谁、图纸哪一版、什么规格。身份不是资格——资料齐全、图纸还在，不代表这套模现在能用。"
      >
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
            <dd>{statusLabel(identity.status)}</dd>
            <dt>建档时间</dt>
            <dd>{identity.createdAt}</dd>
          </dl>
        ) : (
          <p className="tnet-empty">{toolingEmpty(state, '模具身份')}</p>
        )}
      </ProtoSection>

      <ProtoSection
        title="试模验收"
        meta={`${accepts.length} 条`}
        lead="试出来什么、能不能验收。试模记录里最有价值的是首件实测值（壁厚/公差/表面），它是判断「这套模还准不准」的基准——只写「试模合格」的记录没有分析价值。"
      >
        <div className="table-scroll">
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
                  {toolingEmpty(state, '验收记录')}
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
        </div>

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
      </ProtoSection>

      <ProtoSection
        title="适配机台"
        meta={`${adaptations.length} 台`}
        lead="这套模能上哪些机台——吨位对得上才适配。资格到了哪台机、能压哪个规格，是排产前必看的。"
      >
        <div className="table-scroll">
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
                  {toolingEmpty(state, '适配信息')}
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
        </div>
      </ProtoSection>

      <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
        <p>
          <strong>定义 vs 资格，两个时间点。</strong> 身份是永久的（谁、图纸哪一版），资格是当下的（现在能不能用）。有图纸不等于能用——这里所有误用都出在这儿。
        </p>
        <p>
          <strong>资格要能被排程读到。</strong> 计划排产看的是资格（可派用/待检/待修/退役），不是资料。读不到，这一栏就只是给人看的。
        </p>
        <p>
          <strong>试模记录追到模次与班次。</strong> 首件实测值是「这套模还准不准」的基准；和上次首件的差，就是磨损的证据。
        </p>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default ToolingPage;
