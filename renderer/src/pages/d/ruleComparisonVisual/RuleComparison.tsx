// @ts-nocheck — 视觉稿移植（九十六节）
import React from 'react';
import {useTnetSummary} from '../../../components/visualShared/useTnetSummary';
import {extraRulesA} from './extraRulesA';
import {extraRulesB} from './extraRulesB';
import {extraRulesC} from './extraRulesC';
import {extraRulesD} from './extraRulesD';
import {extraRulesE} from './extraRulesE';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../orderChangePreviewVisual/orderChangePreview.css';
const rules={purchase:{name:'采购申请审核',before:'5,000 元及以上需主管审阅',draft:'3,000 元及以上需主管审阅',note:'拟调整金额门槛，需由采购与财务岗位查看。'},quality:{name:'来料抽样',before:'每批抽取 3 件',draft:'每批抽取 5 件',note:'拟调整抽样数量，需由质量岗位查看。'},...extraRulesA,...extraRulesB,...extraRulesC,...extraRulesD,...extraRulesE};
export default function RuleComparison(){  const sum = useTnetSummary('/api/tnet/page/ruleComparison?pageSize=200', (d) => `现有数据规则草稿 ${d.total ?? 0} 条${d.note ? `（${d.note}）` : ''}`);
const [selected,setSelected]=useWorkspaceState('rule-comparison-selected','purchase');const rule=rules[selected]||rules.purchase;return <main className="oc-preview"
>
  <p className="oc-note" role="note">{sum.loading?'正在读取规则版本…':sum.error?`读取失败：${sum.error}`:sum.text}</p><header><div><p>系统管理 / 规则查看</p><h1>查看规则调整对照</h1><span>并排查看现行内容和草稿建议，方便相关岗位审阅。</span></div><a href="#admin-task-route">返回系统管理路线</a></header><section className="oc-order"><div><span>规则名称</span><strong>{rule.name}</strong><small>业务资料</small></div><div><span>现行内容</span><strong>第 1 版</strong><small>现行版本</small></div><div><span>拟调整内容</span><strong>第 2 版草稿</strong><small>尚未发布</small></div></section><div className="oc-columns"><section className="oc-card"><h2>选择规则</h2><p>选择一项，查看对应的调整内容。</p><label>规则名称<select value={selected} onChange={event=>setSelected(event.target.value)}>{Object.entries(rules).map(([key,item])=><option key={key} value={key}>{item.name}</option>)}</select></label><div className="oc-next"><strong>调整说明</strong><p>{rule.note}</p></div><small>切换只改变本页查看内容，不保存、批准或发布规则。</small></section><section className="oc-card"><h2>{rule.name}对照</h2><table><thead><tr><th>版本</th><th>规则内容</th></tr></thead><tbody><tr><td>现行内容</td><td>{rule.before}</td></tr><tr><td>拟调整草稿</td><td>{rule.draft}</td></tr></tbody></table><p>进入规则工作区后，请重新选择对应规则。</p><p><a href="#rule-usage-demo">查看规则使用说明 →</a></p><a href="#rule-drafts">查看规则草稿工作区 →</a></section></div></main>}
