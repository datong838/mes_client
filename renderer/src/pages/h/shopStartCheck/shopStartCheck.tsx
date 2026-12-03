import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * H.page.shopStartCheck —— 开工前基线核对
 *
 * 业务位置：车间开工前必须过的一道底线检查——设备能不能用、模具有没有在册、物料有没有被停用。
 * 这页把三项底线做成一眼可见的结论（可开工 / 有注意项 / 不可开工）。
 *
 * 数据契约（服务端 review-shop.page.ts 已核实）：
 *   GET /api/tnet/page/shopStartCheck
 *   → items: [{ id: EQ|MOLD|MAT, name, status: pass|warn|fail, detail }]
 *     ready: 全部 pass 才为 true
 *     note: 三项来自 pubsbxx（设备）/ mjsyjl（模具）/ clxx（物料停用标记）的真实计数
 *
 * 重要口径：三项都是**全厂基线计数**，不是某张工单的准入判定。
 * 原页面建模成「勾选 5 项（物料齐套/设备点检/安全防护/工艺文件/现场环境）并提交」，
 * 服务端既没有这张勾选表、也没有提交 handler（只有 GET），所以不再摆一个必然失败的提交表单。
 */

export type CheckStatus = 'pass' | 'warn' | 'fail';

export interface StartCheckItem {
  id: string;
  name: string;
  status: CheckStatus;
  /** 判定依据，如「97/100 台未停用」 */
  detail: string;
}

export interface StartCheckResult {
  items: StartCheckItem[];
  /** 三项全 pass 才为 true */
  ready: boolean;
  note?: string;
}

export interface ApiClient {
  get<T>(path: string): Promise<T>;
}

export const SHOP_START_CHECK_API = '/api/tnet/page/shopStartCheck';

export class StartCheckError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'StartCheckError';
    this.code = code;
  }
}

const STATUS_SET: ReadonlySet<string> = new Set(['pass', 'warn', 'fail']);

export function parseStartCheck(raw: unknown): StartCheckResult {
  const o = (raw ?? {}) as Record<string, unknown>;
  if (!Array.isArray(o['items'])) {
    throw new StartCheckError('E_SCHEMA', '响应缺少 items 数组');
  }
  const items: StartCheckItem[] = o['items'].map((it, i) => {
    const r = (it ?? {}) as Record<string, unknown>;
    const status = String(r['status'] ?? '');
    if (!STATUS_SET.has(status)) {
      throw new StartCheckError('E_SCHEMA', `items[${i}].status 非法：${status}`);
    }
    return {
      id: String(r['id'] ?? ''),
      name: String(r['name'] ?? ''),
      status: status as CheckStatus,
      detail: String(r['detail'] ?? ''),
    };
  });
  return {
    items,
    ready: o['ready'] === true,
    note: typeof o['note'] === 'string' ? o['note'] : undefined,
  };
}

export interface ShopStartCheckPageProps {
  client?: ApiClient;
  baseUrl?: string;
}

const STATUS_LABEL: Record<CheckStatus, string> = {
  pass: '通过',
  warn: '注意',
  fail: '不通过',
};

const STATUS_COLOR: Record<CheckStatus, string> = {
  pass: '#188038',
  warn: '#e37400',
  fail: '#d93025',
};

function createFetchClient(baseUrl = ''): ApiClient {
  return {
    async get<T>(path: string): Promise<T> {
      const res = await fetch(`${baseUrl}${path}`, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new StartCheckError('E_HTTP', `HTTP ${res.status}`);
      return (await res.json()) as T;
    },
  };
}

export function ShopStartCheckPage(props: ShopStartCheckPageProps): React.ReactElement {
  const client = useMemo(
    () => props.client ?? createFetchClient(props.baseUrl ?? ''),
    [props.client, props.baseUrl],
  );
  const [data, setData] = useState<StartCheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(parseStartCheck(await client.get<unknown>(SHOP_START_CHECK_API)));
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载失败');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    void load();
  }, [load]);

  const conclusion = data
    ? data.items.some((x) => x.status === 'fail')
      ? { text: '存在不通过项：不建议开工，先处理红项', color: STATUS_COLOR.fail }
      : data.items.some((x) => x.status === 'warn')
        ? { text: '基线检查有注意项：可开工，但需现场确认', color: STATUS_COLOR.warn }
        : { text: '三项基线检查全部通过', color: STATUS_COLOR.pass }
    : null;

  return (
    <div className="start-check-page" data-testid="shop-start-check-page">
      <header className="page-header">
        <h1>开工前基线核对</h1>
        <p className="page-desc">
          开工前必须过的三项底线：设备是否在用、模具是否在册、物料是否被停用。
          注意：这三项是<strong>全厂基线计数</strong>，不是某张工单的准入判定；工单级是否齐套请看「生产备料缺口」。
        </p>
        <div className="toolbar">
          <button type="button" onClick={() => void load()} disabled={loading} data-testid="refresh">
            {loading ? '加载中…' : '刷新'}
          </button>
        </div>
      </header>

      {error ? (
        <div className="error-banner" role="alert" data-testid="error-banner">
          {error}
        </div>
      ) : null}

      {conclusion ? (
        <p
          className="start-check-conclusion"
          data-testid="conclusion"
          style={{ color: conclusion.color, fontWeight: 600, margin: '0 0 12px' }}
        >
          {conclusion.text}
        </p>
      ) : null}

      <table className="start-check-table" data-testid="start-check-table">
        <thead>
          <tr>
            <th>检查项</th>
            <th>结论</th>
            <th>依据</th>
          </tr>
        </thead>
        <tbody>
          {!data || data.items.length === 0 ? (
            <tr>
              <td colSpan={3} data-testid="empty-row">
                {loading ? '加载中…' : '暂无检查项'}
              </td>
            </tr>
          ) : (
            data.items.map((it) => (
              <tr key={it.id} data-testid={`check-${it.id}`}>
                <td>{it.name}</td>
                <td style={{ color: STATUS_COLOR[it.status], fontWeight: 600 }}>
                  {STATUS_LABEL[it.status]}
                </td>
                <td>{it.detail || '—'}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {data?.note ? (
        <p className="page-note" data-testid="note">
          口径：{data.note}
        </p>
      ) : null}
    </div>
  );
}

export default ShopStartCheckPage;
