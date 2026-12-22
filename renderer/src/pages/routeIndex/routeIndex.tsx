/**
 * 全部页面索引
 *
 * 背景：路由已经过百（手工接线 + 自动生成 + 分域 Live），侧栏放不下。
 * 这里按「业务域」把全部路由列出来，带关键字过滤，点进去即可。
 *
 * 数据由 router.tsx 传入（避免页面反向 import router 造成循环依赖）。
 */
import React from 'react';
import { ProtoPage, ProtoSection } from '../../components/ProtoLayout.js';

export interface RouteEntry {
  path: string;
  title: string;
  group?: string;
}

export interface RouteIndexPageProps {
  entries: RouteEntry[];
}

const GROUP_ORDER = ['计划排程', '采购供应', '仓储物料', '产品工程', '质量处置', '生产执行', '设备模具', '资金财务', '文件知识', '配置主数据', '人员组织', '协同与消息', '报表经营', '其他'];

/** 自动生成的路由标题来源是文件名（英文），这里补中文显示名；未收录的原样展示 */
const TITLE_ZH: Record<string, string> = {
  '/x/aux-material': '辅料领用与入库',
  '/x/complaint-measures': '客户问题与改进措施',
  '/x/customer-service': '企业服务概览',
  '/x/engineering-task-route': '工程任务路线',
  '/x/exposure-review': '铝材价格风险',
  '/x/freight-handoff': '运输费用交接',
  '/x/order-batch-planning': '分批排产',
  '/x/process-route-draft': '工艺路线草稿',
  '/x/product-specification': '产品规格',
  '/x/purchase-arrival-difference-workspace': '到货差异处理',
  '/x/resource-load': '资源负荷',
  '/x/work-report': '报工记录',
  '/x/shop-floor': '车间看板',
  '/x/shop-observation': '现场观察',
};

/** 英文 slug/组件名 → 中文兜底词表（仅在无中文 title 且 TITLE_ZH 未命中时使用） */
const SLUG_WORDS: Array<[string, string]> = [
  ['order', '订单'], ['purchase', '采购'], ['quality', '质量'], ['engineering', '工程'], ['equipment', '设备'],
  ['mold', '模具'], ['payroll', '工资'], ['settlement', '结算'], ['production', '生产'], ['warehouse', '仓储'],
  ['document', '文件'], ['knowledge', '知识'], ['energy', '能源'], ['meter', '表计'], ['cost', '成本'],
  ['invoice', '发票'], ['finance', '财务'], ['payment', '付款'], ['cash', '现金'], ['terminal', '终端'],
  ['device', '设备'], ['sync', '同步'], ['task', '任务'], ['shift', '班次'], ['shop', '车间'], ['stock', '库存'],
  ['maintenance', '维保'], ['tooling', '工装'], ['planning', '计划'], ['inventory', '库存'], ['report', '报表'],
  ['improvement', '改进'], ['complaint', '投诉'], ['exemption', '免检'], ['inspection', '检验'], ['sampling', '采样'],
  ['supplier', '供应商'], ['quotation', '报价'], ['quote', '报价'], ['approval', '审批'],
];

/** 把英文 slug 或英文组件名兜底成中文（中文 title 直接用） */
function displayRouteName(path: string, title: string): string {
  const zh = String(title || '').trim();
  if (/[\u4e00-\u9fa5]/.test(zh)) return zh;
  const key = path.split('/').pop() || '';
  if (TITLE_ZH[path]) return TITLE_ZH[path];
  const hit = SLUG_WORDS.find(([k]) => key.includes(k));
  if (hit) return hit[1];
  return '页面';
}

/** 路径 → 业务域（用于分组） */
function groupOf(path: string): string {
  if (path.startsWith('/stock/') || path.startsWith('/warehouse')) return '仓储物料';
  if (path.startsWith('/finance/') || path.startsWith('/cost/') || path.startsWith('/invoice/')) return '资金财务';
  if (path.startsWith('/equipment/') || path.startsWith('/mold')) return '设备模具';
  if (path.startsWith('/planning/') || path.startsWith('/order/')) return '计划排程';
  if (path.startsWith('/purchase/') || path.startsWith('/procurement/') || path.startsWith('/subcontract')) return '采购供应';
  if (path.startsWith('/quality/') || path.startsWith('/inspection/')) return '质量处置';
  if (path.startsWith('/master/') || path.startsWith('/admin/')) return '配置主数据';
  if (path.startsWith('/documents/') || path.startsWith('/knowledge/')) return '文件知识';
  if (path.startsWith('/people/') || path.startsWith('/personnel/') || path.startsWith('/hr/')) return '人员组织';
  if (path.startsWith('/production/') || path.startsWith('/reporting/') || path.startsWith('/workshop/') || path.startsWith('/more/shift') || path.startsWith('/more/shop') || path.startsWith('/x/shop')) return '生产执行';
  if (path.startsWith('/page/') || path.startsWith('/x/')) {
    const seg = path.split('/')[2] || '';
    if (/^(order|sales|purchase|quote|customer|demand|delivery)/.test(seg)) return '计划排程';
    if (/^(quality|inspection|complaint|improvement)/.test(seg)) return '质量处置';
    if (/^(equipment|mold|tooling|energy|meter|maintenance)/.test(seg)) return '设备模具';
    if (/^(finance|cost|invoice|payroll|payment|cash|bill|bank)/.test(seg)) return '资金财务';
    if (/^(document|knowledge|wiki)/.test(seg)) return '文件知识';
    if (/^(production|shop|report|labor|output|schedule)/.test(seg)) return '生产执行';
    if (/^(engineering|product|drawing|spec)/.test(seg)) return '产品工程';
    if (/^(subcontract|procurement|supplier)/.test(seg)) return '采购供应';
    if (/^(terminal|device|sync|interface|session|endpoint)/.test(seg)) return '配置主数据';
    if (/^(task|collaboration|approval|delegation|message)/.test(seg)) return '协同与消息';
    if (/^(payroll|personnel|payslip)/.test(seg)) return '人员组织';
    if (/^(inventory|warehouse|stock|material|aux)/.test(seg)) return '仓储物料';
    return '其他';
  }
  return '其他';
}

export const RouteIndexPage: React.FC<RouteIndexPageProps> = ({ entries }) => {
  const [keyword, setKeyword] = React.useState('');

  // 按 path 去重（保留首条），展示计数为唯一页面数
  const unique = React.useMemo(() => {
    const seen = new Set<string>();
    const list: RouteEntry[] = [];
    for (const e of entries) {
      if (seen.has(e.path)) continue;
      seen.add(e.path);
      list.push(e);
    }
    return list;
  }, [entries]);

  const filtered = React.useMemo(() => {
    const k = keyword.trim().toLowerCase();
    if (!k) return unique;
    return unique.filter((e) => e.path.toLowerCase().includes(k) || displayRouteName(e.path, e.title).toLowerCase().includes(k) || e.title.toLowerCase().includes(k));
  }, [unique, keyword]);

  const grouped = React.useMemo(() => {
    const map = new Map<string, RouteEntry[]>();
    for (const e of filtered) {
      const g = e.group ?? groupOf(e.path);
      if (!map.has(g)) map.set(g, []);
      map.get(g)!.push(e);
    }
    const order = [...GROUP_ORDER, ...[...map.keys()].filter((g) => !GROUP_ORDER.includes(g))];
    return order.filter((g) => map.has(g)).map((g) => [g, map.get(g)!] as const);
  }, [filtered]);

  return (
    <div data-copy-skip="1">
      <ProtoPage
        eyebrow="全部页面索引"
        title="全部页面"
        hint={
          <>
            共 {unique.length} 个页面（{entries.length} 个入口），当前筛选出 {filtered.length} 个。按业务域分组，可直接点开。
          </>
        }
      >
        <ProtoSection
          title="按业务域浏览"
          meta={`${grouped.length} 组 / ${filtered.length} 个页面`}
          lead="按业务域分组列出全部页面。关键字按页面名或路径过滤，如 订单、库存、工资。"
        >
          <div className="route-index__search">
            <label>
              关键字
              <input
                type="search"
                value={keyword}
                placeholder="按页面名或路径过滤，如 订单、库存、工资"
                onChange={(e) => setKeyword(e.target.value)}
              />
            </label>
            {keyword ? (
              <button type="button" onClick={() => setKeyword('')}>
                清空
              </button>
            ) : null}
          </div>

          {grouped.length === 0 ? (
            <div className="inline-note">没有匹配的页面。</div>
          ) : (
            grouped.map(([group, list]) => (
              <section key={group} className="route-index__group">
                <h2 className="route-index__group-title">
                  {group} <span className="route-index__count">{list.length}</span>
                </h2>
                <ul className="route-index__list">
                  {list.map((e) => (
                    <li key={e.path}>
                      <a href={`#${e.path}`}>{displayRouteName(e.path, e.title)}</a>
                      <small className="route-index__group-name">{group}</small>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
        </ProtoSection>
      </ProtoPage>
    </div>
  );
};
