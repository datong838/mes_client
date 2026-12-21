import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

/**
 * D.page.customerEngineering —— 客户产品工程档案
 *
 * 业务位置：工程链的**源头**。客户产品进来后先在这里建档（客户、客户料号、客户模具编号、
 * 规格、指定设备、图纸附件），之后才有排模号（designVersions）、工艺路线、生产。
 *
 * 2026-12-04 修正（原接口字段全错位，页面显示"客户名=封盖式边条"）：
 *   ① 原代码把 `wlmz.khcpmc`（客户产品名称）映射成 customerName，
 *      于是"客户"列显示的是产品名。真正客户名按 khdm 取 `pubkhxx.khjc/khqc`：
 *      实测 905 条的客户代码在 pubkhxx 里 0 条悬空，可 100% 补上；
 *      而 wlmz 自带的 khmc 只有 64.4% 有值。
 *   ② 原代码把 `mjdm`（模具代码，实测 0% 有值）当 bomRevisionId/Code —— 既不是 BOM 版本，也全空。
 *      真实可用的模具标识是 `khmjbh`（客户模具编号，76.6% 有值）。
 *   ③ 附件改成报「有无」：pdfFileName 638 / picFileName 842 / cutFileName 421 / voucherFileName，
 *      再加 firstSbdm 首选设备 887。文件本体不在库里，只说有没有。
 *
 * 与相邻页的分工（同一张 wlmz 表的三个视角，不重复）：
 *   · 本页：客户 → 客户产品 → 客户模具编号 → 附件与指定设备
 *   · specEntry：几何尺寸（宽/高/长/重/公差/热处理）
 *   · designVersions：排模号（wlPmNo 表），型材 → 排模号
 */

// ---------------------------------------------------------------------------
// 类型
// ---------------------------------------------------------------------------

export type EngView = 'all' | 'no-mold' | 'no-pdf' | 'no-device';

export interface EngRow {
  id: string;
  materialCode: string;
  materialName: string;
  customerCode: string;
  customerName: string;
  customerFullName: string;
  productName: string;
  productCode: string;
  customerMoldNo: string;
  moldSize: string;
  material: string;
  color: string;
  filmThickness: number;
  produceLength: number;
  fixLength: number;
  firstDevice: string;
  secondDevice: string;
  state: string;
  updatedAt: string;
  files: { pdf: boolean; picture: boolean; cutting: boolean; voucher: boolean };
}

export interface EngSummary {
  products: number;
  customers: number;
  withMoldNo: number;
  withPdf: number;
  withPicture: number;
  withCutting: number;
  withDevice: number;
}

export interface EngPage {
  items: EngRow[];
  total: number;
  page: number;
  pageSize: number;
  summary: EngSummary;
  customers: Array<{ code: string; name: string }>;
  filters: { view: string; keyword: string | null; customerCode: string | null };
  note?: string;
}

export interface EngApi {
  list(params: {
    page: number;
    pageSize: number;
    view: EngView;
    keyword?: string;
    customerCode?: string;
  }): Promise<EngPage>;
}

// ---------------------------------------------------------------------------
// 纯逻辑（可单测）
// ---------------------------------------------------------------------------

const n = (v: unknown): number => {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
};

export function normalizeRow(raw: Record<string, unknown>): EngRow {
  const f = (raw.files ?? {}) as Record<string, unknown>;
  return {
    id: String(raw.id ?? raw.materialCode ?? ''),
    materialCode: String(raw.materialCode ?? ''),
    materialName: String(raw.materialName ?? ''),
    customerCode: String(raw.customerCode ?? ''),
    customerName: String(raw.customerName ?? ''),
    customerFullName: String(raw.customerFullName ?? ''),
    productName: String(raw.productName ?? ''),
    productCode: String(raw.productCode ?? ''),
    customerMoldNo: String(raw.customerMoldNo ?? ''),
    moldSize: String(raw.moldSize ?? ''),
    material: String(raw.material ?? ''),
    color: String(raw.color ?? ''),
    filmThickness: n(raw.filmThickness),
    produceLength: n(raw.produceLength),
    fixLength: n(raw.fixLength),
    firstDevice: String(raw.firstDevice ?? ''),
    secondDevice: String(raw.secondDevice ?? ''),
    state: String(raw.state ?? ''),
    updatedAt: String(raw.updatedAt ?? '').slice(0, 10),
    files: {
      pdf: Boolean(f.pdf),
      picture: Boolean(f.picture),
      cutting: Boolean(f.cutting),
      voucher: Boolean(f.voucher),
    },
  };
}

/** 型号前导冒号是老库两种导入写法的残留（`:XD-01-0444`），显示时去掉 */
export function cleanCode(code: string): string {
  return code.replace(/^:+/, '');
}

/** 附件摘要：只列有的那几个 */
export function fileSummary(files: EngRow['files']): string {
  const parts: string[] = [];
  if (files.pdf) parts.push('PDF');
  if (files.picture) parts.push('图片');
  if (files.cutting) parts.push('切割');
  if (files.voucher) parts.push('凭证');
  return parts.length ? parts.join(' / ') : '无';
}

/** 客户展示：优先简称，其次代码；两者都空说明客户没建档 */
export function customerLabel(row: Pick<EngRow, 'customerName' | 'customerCode'>): string {
  if (row.customerName) return row.customerName;
  if (row.customerCode) return row.customerCode;
  return '（未关联客户）';
}

/** 档案完整度：缺哪些关键件 */
export function missingParts(row: Pick<EngRow, 'customerMoldNo' | 'firstDevice' | 'files'>): string[] {
  const miss: string[] = [];
  if (!row.customerMoldNo) miss.push('客户模具编号');
  if (!row.firstDevice) miss.push('首选设备');
  if (!row.files.pdf) miss.push('产品PDF');
  return miss;
}

export const VIEWS: Array<{ key: EngView; label: string }> = [
  { key: 'all', label: '全部产品' },
  { key: 'no-mold', label: '缺客户模具编号' },
  { key: 'no-pdf', label: '缺产品 PDF' },
  { key: 'no-device', label: '缺首选设备' },
];

// ---------------------------------------------------------------------------
// repo
// ---------------------------------------------------------------------------

export function createHttpEngApi(baseUrl = ''): EngApi {
  const root = baseUrl.replace(/\/$/, '');
  return {
    async list(params) {
      const qs = new URLSearchParams();
      qs.set('page', String(params.page));
      qs.set('pageSize', String(params.pageSize));
      qs.set('view', params.view);
      if (params.keyword) qs.set('keyword', params.keyword);
      if (params.customerCode) qs.set('customerCode', params.customerCode);
      const res = await fetch(`${root}/api/tnet/customer-engineering?${qs.toString()}`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw = (await res.json()) as Record<string, unknown>;
      const items = Array.isArray(raw.items) ? (raw.items as Record<string, unknown>[]) : [];
      const sm = (raw.summary ?? {}) as Record<string, unknown>;
      const custs = Array.isArray(raw.customers) ? (raw.customers as Record<string, unknown>[]) : [];
      return {
        items: items.map(normalizeRow),
        total: n(raw.total),
        page: n(raw.page) || params.page,
        pageSize: n(raw.pageSize) || params.pageSize,
        summary: {
          products: n(sm.products),
          customers: n(sm.customers),
          withMoldNo: n(sm.withMoldNo),
          withPdf: n(sm.withPdf),
          withPicture: n(sm.withPicture),
          withCutting: n(sm.withCutting),
          withDevice: n(sm.withDevice),
        },
        customers: custs.map((c) => ({ code: String(c.code ?? ''), name: String(c.name ?? '') })),
        filters: (raw.filters ?? { view: params.view, keyword: null, customerCode: null }) as EngPage['filters'],
        note: typeof raw.note === 'string' ? raw.note : undefined,
      };
    },
  };
}

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

const PAGE_SIZE = 20;

export interface CustomerEngineeringPageProps {
  api?: EngApi;
  /** F110 工程族合并：在 EngineeringFollowWorkspace 内嵌时撤旧跨页页签与自写工程链 */
  embedded?: boolean;
}

export function CustomerEngineeringPage(props: CustomerEngineeringPageProps): React.ReactElement {
  const api = useMemo<EngApi>(() => props.api ?? createHttpEngApi(''), [props.api]);

  const [view, setView] = useState<EngView>('all');
  const [keyword, setKeyword] = useState('');
  const [customerCode, setCustomerCode] = useState('');
  const [applied, setApplied] = useState<{ view: EngView; keyword: string; customerCode: string }>({
    view: 'all',
    keyword: '',
    customerCode: '',
  });
  const [page, setPage] = useState(1);
  const [data, setData] = useState<EngPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (
      targetPage: number,
      filter: { view: EngView; keyword: string; customerCode: string },
    ): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.list({
          page: targetPage,
          pageSize: PAGE_SIZE,
          view: filter.view,
          keyword: filter.keyword || undefined,
          customerCode: filter.customerCode || undefined,
        });
        setData(res);
      } catch (err) {
        setData(null);
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setLoading(false);
      }
    },
    [api],
  );

  useEffect(() => {
    void load(page, applied);
  }, [load, page, applied]);

  const submit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    setPage(1);
    setApplied({ view, keyword: keyword.trim(), customerCode });
  };

  const pickView = (key: EngView): void => {
    setView(key);
    setPage(1);
    setApplied({ ...applied, view: key });
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  const sm = data?.summary;
  const viewCount = (key: EngView): number => {
    if (!sm) return 0;
    if (key === 'no-mold') return sm.products - sm.withMoldNo;
    if (key === 'no-pdf') return sm.products - sm.withPdf;
    if (key === 'no-device') return sm.products - sm.withDevice;
    return sm.products;
  };

  return (
    <div className="customer-engineering">
      <ProtoPage
        eyebrow="客户产品工程档案"
        title="客户产品工程档案"
        hint={<>每个客户产品的工程底账：客户、客户料号、客户模具编号、规格与指定设备、图纸附件有没有。这是排模号和工艺路线的源头——<strong>客户认了哪一版，看这里</strong>。</>}
        tabs={props.embedded ? undefined : [
          { label: '客户产品工程档案（本步骤）', path: '/engineering/customer-products', current: true },
          { label: '排模号版本', path: '/engineering/design-versions' },
          { label: '工程任务路线', path: '/engineering/task-route' },
        ]}
        stepLabel={props.embedded ? undefined : { title: '工程链', note: '产品定义 → 图纸参数 → 工艺路线 → 版本草稿 → 发布' }}
        steps={props.embedded ? undefined : [
          { title: '产品定义', owner: '工程', state: 'current' },
          { title: '图纸与参数', owner: '工程', state: 'done' },
          { title: '工艺路线', owner: '工艺', state: 'done' },
          { title: '版本草稿', owner: '工程' },
          { title: '正式发布', owner: '工程 / 审批' },
        ]}
      >

      <div className="status-line">
        <span>
          <i className="dot blue" />
          产品 {sm?.products ?? 0} 个 · 客户 {sm?.customers ?? 0} 家
        </span>
        <span>
          <i className={(sm?.products ?? 0) - (sm?.withMoldNo ?? 0) > 0 ? 'dot amber' : 'dot green'} />
          有客户模具编号 {sm?.withMoldNo ?? 0}
        </span>
        <span>
          <i className={(sm?.products ?? 0) - (sm?.withPdf ?? 0) > 0 ? 'dot amber' : 'dot green'} />
          有产品 PDF {sm?.withPdf ?? 0}
        </span>
        <span>
          <i className="dot" />
          有图片 {sm?.withPicture ?? 0}
        </span>
        <span>
          <i className="dot" />
          有切割文件 {sm?.withCutting ?? 0}
        </span>
        <span>
          <i className="dot" />
          有首选设备 {sm?.withDevice ?? 0}
        </span>
      </div>

      <div className="toolbar">
        {VIEWS.map((v) => (
          <button
            key={v.key}
            type="button"
            className={applied.view === v.key ? 'primary' : undefined}
            onClick={() => pickView(v.key)}
          >
            {v.label}（{viewCount(v.key)}）
          </button>
        ))}
      </div>

      <form className="toolbar" onSubmit={submit}>
        <label htmlFor="ce-cust">客户</label>
        <select
          id="ce-cust"
          value={customerCode}
          onChange={(e) => {
            setCustomerCode(e.target.value);
            setPage(1);
            setApplied({ ...applied, customerCode: e.target.value });
          }}
        >
          <option value="">全部客户</option>
          {(data?.customers ?? []).map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}（{c.code}）
            </option>
          ))}
        </select>
        <label htmlFor="ce-kw">查产品</label>
        <input
          id="ce-kw"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="型材型号 / 产品名 / 客户料号 / 模具编号"
          autoComplete="off"
        />
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
        {(applied.keyword || applied.customerCode) && (
          <button
            type="button"
            className="ghost"
            onClick={() => {
              setKeyword('');
              setCustomerCode('');
              setApplied({ view: applied.view, keyword: '', customerCode: '' });
              setPage(1);
            }}
          >
            清除筛选
          </button>
        )}
      </form>

      {error && (
        <div className="notice" role="alert">
          读取失败：{error}
        </div>
      )}

      {data && (
        <ProtoSection
          title={`${VIEWS.find((v) => v.key === applied.view)?.label ?? '全部产品'}${applied.keyword ? ` · 关键词「${applied.keyword}」` : ''}`}
          meta={`${sm?.products ?? 0} 个产品`}
          lead={<>参数定义是「定义」不是「值」；现有系统里这些散在五六个界面，现在归到一个工作区。</>}
          aside={
            <>
              <small>下一步</small>
              <strong>看排模号版本</strong>
              <p>这一页只存草稿，不发正式技术版；正式版是整包发布时才产生的。原条件与逐条限制要能追到客户认的那一版。</p>
              <a className="button" href="#/engineering/design-versions">看排模号版本</a>
            </>
          }
        >
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>型材型号</th>
                  <th>物料名称</th>
                  <th>客户</th>
                  <th>客户产品</th>
                  <th>客户模具编号</th>
                  <th>模具尺寸（现有数据几乎无）</th>
                  <th>材质</th>
                  <th>颜色</th>
                  <th className="number">膜厚</th>
                  <th className="number">生产长度</th>
                  <th className="number">定尺</th>
                  <th>首选设备</th>
                  <th>更新日</th>
                  <th>附件</th>
                  <th>缺件</th>
                </tr>
              </thead>
              <tbody>
                {data.items.length > 0 ? (
                  data.items.map((r) => {
                    const miss = missingParts(r);
                    return (
                      <tr key={r.id}>
                        <td>{cleanCode(r.materialCode)}</td>
                        <td>{r.materialName || '—'}</td>
                        <td>{customerLabel(r)}</td>
                        <td>{r.productName || '—'}</td>
                        <td>{r.customerMoldNo || '—'}</td>
                        <td>{r.moldSize || '—'}</td>
                        <td>{r.material || '—'}</td>
                        <td>{r.color || '—'}</td>
                        <td className="number">{r.filmThickness ? r.filmThickness.toFixed(3) : '—'}</td>
                        <td className="number">{r.produceLength ? r.produceLength.toFixed(2) : '—'}</td>
                        <td className="number">{r.fixLength ? r.fixLength.toFixed(2) : '—'}</td>
                        <td>{r.firstDevice || '—'}</td>
                        <td>{r.updatedAt || '—'}</td>
                        <td>{fileSummary(r.files)}</td>
                        <td>
                          {miss.length === 0 ? (
                            <span className="badge success">
                              <i className="dot" />
                              齐全
                            </span>
                          ) : (
                            <span className="badge">
                              <i className="dot" />
                              {miss.join('、')}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={15} className="subtle">
                      该筛选下没有产品档案
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="pager" role="group" aria-label="产品分页">
            <button type="button" className="pager-step" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              上一页
            </button>
            <span className="pager-page">
              第 {page} / {totalPages} 页
            </span>
            <button
              type="button"
              className="pager-step"
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
            >
              下一页
            </button>
            <span className="pager-meta">
              共 {data.total} 个 · 每页 {PAGE_SIZE} 个
            </span>
          </div>
        </ProtoSection>
      )}

      <ProtoSection title="口径说明" bleed={false} meta="工程底账">
        <table className="wrap-cells">
          <thead>
            <tr>
              <th>为什么这么算</th>
              <th>实测依据</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>客户名取主数据</td>
              <td>
                wlmz 自带的 `khmc` 只有部分行有值；而型材记录的 `khdm` 在 `pubkhxx` 里
                无记录悬空，所以客户名一律按代码去主数据取（简称优先，其次全称）。
              </td>
            </tr>
            <tr>
              <td>模具编号取 khmjbh</td>
              <td>
                `mjdm`（模具代码）实测 0% 有值，不能当模具标识；真实可用的是
                `khmjbh`（客户模具编号），693/905 有值。
              </td>
            </tr>
            <tr>
              <td>附件只报有无</td>
              <td>
                pdf 638 / 图片 842 / 切割 421 / 凭证若干 —— 库里只有文件名（对象键），
                文件本体不在库内，所以只标"有没有"，不假装能预览。
              </td>
            </tr>
            <tr>
              <td>没有「客户料号」列</td>
              <td>
                「客户料号」这一项 905 行全空；客户料号实际记在排模号上（76% 有值），
                要看它请去「排模号版本」页，这里不拿空字段占一列。
              </td>
            </tr>
            <tr>
              <td>同一张表的三个视角</td>
              <td>
                本页看客户与附件；尺寸规格录入（specEntry）看几何参数；排模号版本（designVersions）
                看 wlPmNo。三者不是重复，各自解决不同问题。
              </td>
            </tr>
          </tbody>
        </table>
        {data?.note && <p className="subtle">{data.note}</p>}
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default CustomerEngineeringPage;
