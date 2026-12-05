/**
 * engineeringJourneyLive.tsx —— 工程旅程 Live 包装（2026-12-05，A 层清账第 2 页）
 *
 * 原组件 `EngineeringJourneyPage` 的模型（journeyId / stages / productionReady）
 * 与后端真实结构（wlxh / steps / pmVersions / processRoute）不一致——十七节据此判「语义不符」。
 * 后端接口其实**完全可用**（GET page/engineeringJourney?wlxh=型材号），缺的是一层映射：
 *
 *   后端 steps[code,title,status(DONE/PENDING),owner,updatedAt]
 *     → 页面 stages[id,title,description,status(done/pending),owner,updatedAt]
 *   后端 productName → customerRequirement（页面顶部的「客户要求」行显示型材名）
 *   productionReady = steps 全 DONE（后端四步：图纸/模具/排模/工艺路线）
 *
 * 本包装做三件事：
 *   ① 提供型材号选择（wlmz 有 905 个型材，默认取有工艺路线的 XD-01-0001）；
 *   ② 实现页面要的 EngineeringJourneyClient 接口（getJourney(wlxh) + 映射）；
 *   ③ 把后端多出来的 pmVersions（排模版本）与 processRoute（工艺路线）用附加区块展示——
 *      这两块信息页面模型没有，丢掉可惜。
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ApiError,
  EngineeringJourneyPage,
  type EngineeringJourneyClient,
  type EngineeringJourneyResponse,
  type JourneyStage,
} from '../../../pages/d/engineeringJourney/engineeringJourney.js';

interface BackendStep {
  code: string;
  title: string;
  status: string;
  owner: string;
  updatedAt: string;
}

interface BackendJourney {
  wlxh: string;
  productName: string;
  steps: BackendStep[];
  pmVersions: string[];
  processRoute: Array<{ code: string; name: string; order: number }>;
}

/** 后端 DONE/PENDING → 页面 done/pending（后端没有 active/blocked，如实不映射） */
const mapStatus = (s: string): JourneyStage['status'] => (s === 'DONE' ? 'done' : 'pending');

/** steps → stages：id=code，description 写步骤含义（后端只有 title） */
function mapJourney(b: BackendJourney): EngineeringJourneyResponse {
  const stages: JourneyStage[] = b.steps.map((st) => ({
    id: st.code,
    title: st.title,
    description: `步骤 ${st.code}（后端口径：${st.title}）`,
    status: mapStatus(st.status),
    owner: st.owner,
    updatedAt: st.updatedAt,
  }));
  return {
    journeyId: b.wlxh,
    customerRequirement: b.productName,
    stages,
    productionReady: stages.length > 0 && stages.every((s) => s.status === 'done'),
  };
}

/** Live 客户端：页面组件要的 getJourney(id)，id 实际是型材号 wlxh */
function createLiveClient(): EngineeringJourneyClient {
  return {
    async getJourney(wlxh: string): Promise<EngineeringJourneyResponse> {
      const res = await fetch(`/api/tnet/page/engineeringJourney?wlxh=${encodeURIComponent(wlxh)}`, {
        headers: { Accept: 'application/json' },
      });
      const body: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const code = (body as { code?: string } | null)?.code ?? `HTTP_${res.status}`;
        const message = (body as { message?: string } | null)?.message ?? `请求失败（${res.status}）`;
        throw new ApiError(code, message, res.status);
      }
      const b = body as Partial<BackendJourney>;
      if (!b || typeof b.wlxh !== 'string' || !Array.isArray(b.steps)) {
        throw new ApiError('INVALID_RESPONSE', '后端返回结构异常（缺 wlxh/steps）', 502);
      }
      const full: BackendJourney = {
        wlxh: b.wlxh,
        productName: String(b.productName ?? ''),
        steps: b.steps as BackendStep[],
        pmVersions: Array.isArray(b.pmVersions) ? b.pmVersions.map(String) : [],
        processRoute: Array.isArray(b.processRoute) ? b.processRoute : [],
      };
      // 把附加数据挂在闭包里供包装层展示
      lastExtras.wlxh = full.wlxh;
      lastExtras.pmVersions = full.pmVersions;
      lastExtras.processRoute = full.processRoute;
      return mapJourney(full);
    },
  };
}

/** 最近一次请求的附加信息（pmVersions / processRoute）——页面模型装不下，挂在模块级供包装读取 */
const lastExtras: {
  wlxh: string;
  pmVersions: string[];
  processRoute: Array<{ code: string; name: string; order: number }>;
} = { wlxh: '', pmVersions: [], processRoute: [] };

const DEFAULT_WLXH = 'XD-01-0001';

export function EngineeringJourneyLive(): React.ReactElement {
  const [wlxh, setWlxh] = useState<string>(DEFAULT_WLXH);
  const [options, setOptions] = useState<string[]>([DEFAULT_WLXH]);
  const [extras, setExtras] = useState(lastExtras);
  const [error, setError] = useState<string | null>(null);
  const client = useMemo(() => createLiveClient(), []);

  // 型材号候选：wlmz 前 50 个（页面选择器用，避免一次拉 905 个 option）
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/tnet/page/productSpecification?page=1&pageSize=50', {
          headers: { Accept: 'application/json' },
        });
        const body = (await res.json()) as { items?: Array<{ id?: string; materialCode?: string }> };
        if (!cancelled && Array.isArray(body.items)) {
          const codes = body.items.map((x) => String(x.materialCode ?? x.id ?? '')).filter(Boolean);
          setOptions(codes.length > 0 ? codes : [DEFAULT_WLXH]);
        }
      } catch {
        if (!cancelled) setOptions([DEFAULT_WLXH]);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // 原组件请求成功后，把闭包里的附加数据搬进 state 展示
  const refreshExtras = useCallback(() => {
    setExtras({ ...lastExtras });
  }, []);

  return (
    <div data-page="engineeringJourneyLive" style={{ padding: 0 }}>
      <div
        style={{
          display: 'flex',
          gap: 12,
          alignItems: 'center',
          padding: '12px 24px',
          borderBottom: '1px solid #eee',
          flexWrap: 'wrap',
        }}
      >
        <label htmlFor="wlxh-select" style={{ fontSize: 13, color: '#555' }}>
          型材号
        </label>
        <select
          id="wlxh-select"
          value={options.includes(wlxh) ? wlxh : DEFAULT_WLXH}
          onChange={(e) => {
            setWlxh(e.target.value);
            setError(null);
          }}
          style={{ padding: '6px 10px', minWidth: 200 }}
        >
          {options.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <span style={{ fontSize: 12, color: '#888' }}>
          老库 905 个型材（wlmz），此处列前 50；旅程按型材号查询（后端参数 wlxh）
        </span>
      </div>

      {/* 改造成「每次选择变化都重建组件」触发重载（原组件只在 mount 时请求） */}
      <EngineeringJourneyPageWrap key={wlxh} client={client} journeyId={wlxh} onReady={refreshExtras} />
      <JourneyExtras extras={extras} />
    </div>
  );
}

/** 包装：原组件没有数据回调，用 key 重建 + 定时读 lastExtras 的方式同步附加数据 */
function EngineeringJourneyPageWrap(props: {
  client: EngineeringJourneyClient;
  journeyId: string;
  onReady: () => void;
}): React.ReactElement {
  useEffect(() => {
    const t = setTimeout(props.onReady, 1200);
    return () => clearTimeout(t);
  }, [props]);
  return <EngineeringJourneyPage client={props.client} journeyId={props.journeyId} />;
}

// 附加区块（pmVersions / processRoute）在页面主体下方展示
// 注：挂在 Live 组件里由 extras 渲染
export function JourneyExtras(props: { extras: typeof lastExtras }): React.ReactElement | null {
  if (!props.extras.wlxh) return null;
  return (
    <section style={{ padding: '0 24px 24px' }}>
      <h3 style={{ fontSize: 15, margin: '12px 0 8px' }}>排模版本（wlPmNo）</h3>
      {props.extras.pmVersions.length === 0 ? (
        <p style={{ color: '#888', fontSize: 13 }}>该型材没有排模记录</p>
      ) : (
        <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13 }}>
          {props.extras.pmVersions.map((v) => (
            <li key={v}>{v}</li>
          ))}
        </ul>
      )}
      <h3 style={{ fontSize: 15, margin: '12px 0 8px' }}>工艺路线（pubgyxx，按工序序）</h3>
      <p style={{ color: '#555', fontSize: 13, lineHeight: 1.8 }}>
        {props.extras.processRoute.length === 0
          ? '暂无工艺路线'
          : props.extras.processRoute.map((g) => g.name).join(' → ')}
      </p>
    </section>
  );
}

