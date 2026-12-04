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

const GROUP_ORDER = ['计划', '采购', '库存', '工程', '质量', '车间', '设备', '财务', '文档', '主数据', '协同', '生成页面', '其它'];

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

/** 路径 → 业务域（用于分组，未知的一律进「生成页面」） */
function groupOf(path: string): string {
  if (path.startsWith('/stock/')) return '库存';
  if (path.startsWith('/finance/')) return '财务';
  if (path.startsWith('/equipment/')) return '设备';
  if (path.startsWith('/more/shift') || path.startsWith('/more/shop') || path.startsWith('/x/shop')) return '车间';
  if (path.startsWith('/page/')) return '生成页面';
  return '其它';
}

export const RouteIndexPage: React.FC<RouteIndexPageProps> = ({ entries }) => {
  const [keyword, setKeyword] = React.useState('');

  const filtered = React.useMemo(() => {
    const k = keyword.trim().toLowerCase();
    if (!k) return entries;
    return entries.filter((e) => e.path.toLowerCase().includes(k) || e.title.toLowerCase().includes(k));
  }, [entries, keyword]);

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
    <div>
      <ProtoPage
        eyebrow="SYS-00 / 全部页面索引"
        title="全部页面"
        hint={
          <>
            共 {entries.length} 条路由，当前筛选出 {filtered.length} 条。按业务域分组，可直接点开。
            侧栏放不下的页面都收在这里。
          </>
        }
      >
        <ProtoSection
          title="按业务域浏览"
          meta={`${grouped.length} 组 / ${filtered.length} 条`}
          lead="按业务域分组列出全部路由。关键字按页面名或路径过滤，如 库存 / payroll / stock。"
        >
          <div className="route-index__search">
            <label>
              关键字
              <input
                type="search"
                value={keyword}
                placeholder="按页面名或路径过滤，如 库存 / payroll / stock"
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
                      <a href={`#${e.path}`}>{TITLE_ZH[e.path] ?? e.title}</a>
                      <code>{e.path}</code>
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
