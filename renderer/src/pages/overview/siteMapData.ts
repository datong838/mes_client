// 全站业务链路地图 · 站点与线路数据（自独立大图迁移进代码区）
// 说明：NODES / LINES 的坐标与 docs/产品可视化/新MES全站业务链路地图.html 一致；
// 工作区提示（办理要点）直接读 components/chainNav/workspaceFlowData.ts 的 domainPaths，不另存快照。
// @ts-nocheck —— 数据结构与视觉布局字段（badge / spurs / trunk 等）按原型保留，宽松类型便于照原样维护。
import { domainPaths } from '../../components/chainNav/workspaceFlowData.js';

export interface MapNode {
  id: string; route: string; title: string; label: string[]; line: string;
  x: number; y: number; dir: 'above' | 'below'; kind: 'trunk' | 'branch' | 'spur' | 'support';
  ws?: string; hint?: string; lineName?: string;
}
export interface MapLine {
  id: string; name: string; color: string; width: number; casing: number;
  paths: number[][][]; waypoints: number[][]; r?: number; dashed?: boolean; spurs?: boolean; trunk?: boolean;
  badge?: {text: string; x: number; y: number};
}
export const W_WORLD = 2680, H_WORLD = 1586;
/* 地图内容实际包围盒（分带外框 + 支撑基座），默认全图按内容适配而不是按整张画布 */
export const CB = {x1:46, y1:40, x2:2634, y2:1568};

/* 数据：页面站点（自 docs/产品可视化/新MES全站业务链路地图.html 迁移，页面坐标与业务口径保持一致） */
export const NODES: MapNode[] = [];
function n(id: string, route: string, title: string, label: string[], line: string, x: number, y: number, dir: string, kind: string): void {
  NODES.push({id, route, title, label, line, x, y, dir, kind});
}
/* —— M1 主干 · 订单兑现 —— */
n('customer-demand','customer-demand','客户与需求',['客户与需求'],'M1',140,786,'below','trunk');
n('quotation','quotation','报价与审价',['报价与审价'],'M1',290,786,'below','trunk');
n('sales-orders','sales-orders','订单与分批交付',['订单与','分批交付'],'M1',440,786,'below','trunk');
n('production-sources','production-sources','需求齐套与生产来源',['需求齐套与','生产来源'],'M1',590,786,'below','trunk');
n('production-plan-intake','production-plan-intake','生产单排程接收',['生产单','排程接收'],'M1',740,786,'below','trunk');
n('planning','planning','冻结仿真与排程',['冻结仿真','与排程'],'M1',890,786,'below','trunk');
n('dispatch-commitments','dispatch-commitments','派工分解与资源材料承诺',['派工分解与','资源材料承诺'],'M1',1040,786,'below','trunk');
n('production','production','现场执行与占用',['现场执行','与占用'],'M1',1190,786,'below','trunk');
n('reporting','reporting','人工自动报工与纠正',['人工自动报工','与纠正'],'M1',1340,786,'below','trunk');
n('shipping','shipping','发货通知与实际出库',['发货通知与','实际出库'],'M1',1490,786,'below','trunk');
n('transport-delivery','transport-delivery','运输、签收、退回与费用',['运输、签收、','退回与费用'],'M1',1640,786,'below','trunk');
n('sales-settlement','sales-settlement','销售结算与来源',['销售结算','与来源'],'M1',1790,786,'below','trunk');
n('invoicing','invoicing','税票登记与期间审核',['税票登记与','期间审核'],'M1',1940,786,'below','trunk');
n('payments','payments','实际收付、票据与计划',['实际收付、','票据与计划'],'M1',2090,786,'below','trunk');
n('finance','finance','资金与债务核销',['资金与','债务核销'],'M1',2240,786,'below','trunk');
n('period-close','period-close','期间结账与受控更正',['期间结账与','受控更正'],'M1',2390,786,'below','trunk');

/* —— M2 工程线（工程工作区 4 页，自 订单与分批交付 延伸，位于主干下方） —— */
n('product-specification','product-specification','规格与参数编制',['规格与参数','编制'],'M2',600,1016,'below','branch');
n('engineering-bundle','engineering-bundle','路线与用料编制',['路线与用料','编制'],'M2',714,1016,'below','branch');
n('engineering-parameters','engineering-parameters','工序参数清单',['工序参数','清单'],'M2',828,1016,'below','branch');
n('engineering-change','engineering-change','工程变更与适用范围',['工程变更与','适用范围'],'M2',942,1016,'below','branch');

/* —— M4 质量线（自 人工自动报工与纠正 延伸） —— */
n('inspection-standards','inspection-standards','标准与检验准备',['标准与','检验准备'],'M4',1410,1016,'below','branch');
n('inspection','inspection','采样、原值与检验结果',['采样、原值','与检验结果'],'M4',1540,1016,'below','branch');
n('quality','quality','隔离品用途与处置',['隔离品用途','与处置'],'M4',1670,1016,'below','branch');
n('quality-scope','quality-scope','免检与件质量',['免检与','件质量'],'M4',1800,1016,'below','branch');
n('quality-case','quality-case','客诉与整改验证',['客诉与','整改验证'],'M4',1930,1016,'below','branch');

/* —— M6 模具线（自 派工分解与资源材料承诺 延伸） —— */
n('tooling','tooling','模具定义与技术验收',['模具定义与','技术验收'],'M6',935,1256,'below','branch');
n('tooling-custody','tooling-custody','借还、位置与实际交接',['借还、位置','与实际交接'],'M6',790,1256,'below','branch');
n('tooling-lifecycle','tooling-lifecycle','使用、维修与受控复用',['使用、维修','与受控复用'],'M6',645,1256,'below','branch');

/* —— M7 人事薪资线（自 现场执行与占用 延伸） —— */
n('people','people','任职与资格',['任职与资格'],'M7',1272,1256,'below','branch');
n('payroll-calculation','payroll-calculation','工资与提成草算',['工资与','提成草算'],'M7',1416,1256,'below','branch');
n('payroll-settlement','payroll-settlement','工资发布与清偿',['工资发布','与清偿'],'M7',1560,1256,'below','branch');

/* —— M5 设备能源线（自 冻结仿真与排程 延伸，位于主干上方） —— */
n('equipment','equipment','设备定义、能力与投用',['设备定义、','能力与投用'],'M5',805,451,'above','branch');
n('equipment-maintenance','equipment-maintenance','报障、维修与备件',['报障、维修','与备件'],'M5',655,451,'above','branch');
n('equipment-qualification','equipment-qualification','独立复验与有限恢复',['独立复验与','有限恢复'],'M5',505,451,'above','branch');
n('energy-metering','energy-metering','表计与读数',['表计与读数'],'M5',355,451,'above','branch');
n('energy-allocation','energy-allocation','能源分摊与估值',['能源分摊','与估值'],'M5',205,451,'above','branch');

/* —— M8 成本费用线（自 资金与债务核销 延伸） —— */
n('costing','costing','成本核算与用途链',['成本核算','与用途链'],'M8',2110,451,'below','branch');
n('expenses','expenses','费用、报销与用途控制',['费用、报销','与用途控制'],'M8',1960,451,'below','branch');

/* —— M11 订单履约支线（销售工作区第4–6步：订单变更与余量、客户工程确认、履约风险与岗位交接） —— */
n('order-lifecycle','order-lifecycle','订单变更与余量',['订单变更','与余量'],'M11',520,581,'below','spur');
n('customer-engineering','customer-engineering','客户工程确认',['客户工程','确认'],'M11',650,581,'below','spur');
n('sales-handoff','sales-handoff','履约风险与岗位交接',['履约风险与','岗位交接'],'M11',780,581,'below','spur');

/* —— M12 现场观察支线（生产工作区第3步：最后占用解除后重新确认整体现场） —— */
n('actual-observation','actual-observation','现场观察与交接',['现场观察','与交接'],'M12',1500,581,'below','spur');

/* —— M14 余量回路（计划工作区第5步：余量重排、关闭与重开，处理结果回到计划形成新意图） —— */
n('production-remainder','production-remainder','余量重排、关闭与重开',['余量重排、','关闭与重开'],'M14',965,610,'above','branch');

/* —— M3 物料采购环线（自 派工分解与资源材料承诺 延伸，回到 现场执行与占用） —— */
n('material-requisition','material-requisition','物料需求申请',['物料需求','申请'],'M3',1100,306,'below','branch');
n('procurement','procurement','需求与报价核准',['需求与','报价核准'],'M3',1280,306,'below','branch');
n('purchase-request','purchase-request','采购申请',['采购申请'],'M3',1460,306,'below','branch');
n('purchase-order','purchase-order','采购单编制与签发',['采购单编制','与签发'],'M3',1640,306,'below','branch');
n('warehouse','warehouse','暂收实收与计价',['暂收实收','与计价'],'M3',1820,306,'below','branch');
n('inventory','inventory','库存作业与领退',['库存作业','与领退'],'M3',2000,306,'below','branch');
n('subcontracting','subcontracting','委外协议与交接',['委外协议','与交接'],'M3',1730,166,'above','spur');
n('material-conversion','material-conversion','废铝换棒与转换',['废铝换棒','与转换'],'M3',1880,166,'above','spur');
n('stocktake','stocktake','盘点与差额处理',['盘点与','差额处理'],'M3',2000,166,'above','spur');

/* —— M13 协同与安全线（底层支撑带 · 底座） —— */
n('collaboration','collaboration','跨岗协同',['跨岗协同'],'M13',210,1467,'below','support');
n('messages','messages','任务消息',['任务消息'],'M13',370,1467,'below','support');
n('customer-service','customer-service','企业服务与模型额度',['企业服务与','模型额度'],'M13',530,1467,'below','support');
n('account-access','account-access','账号与权限',['账号与权限'],'M13',690,1467,'below','support');
n('correction-recovery','correction-recovery','审计恢复与安全诊断',['审计恢复与','安全诊断'],'M13',850,1467,'below','support');

/* —— M9 受控配置线 —— */
n('rule-drafts','rule-drafts','规则参数编制',['规则参数','编制'],'M9',1000,1467,'below','support');
n('quality-policy-materials','quality-policy-materials','质量完整材料编制',['质量完整材料','编制'],'M9',1160,1467,'below','support');
n('master-imports','master-imports','主资料与受控导入',['主资料与','受控导入'],'M9',1320,1467,'below','support');
n('terminal-governance','terminal-governance','终端设备与内部通知',['终端设备与','内部通知'],'M9',1480,1467,'below','support');
n('configuration-governance','configuration-governance','校验审批与能力治理',['校验审批与','能力治理'],'M9',1640,1467,'below','support');

/* —— M10 文件与经营线 —— */
n('document-review','document-review','文件与审阅',['文件与审阅'],'M10',1810,1467,'below','support');
n('knowledge-wiki','knowledge-wiki','岗位知识库',['岗位知识库'],'M10',1960,1467,'below','support');
n('controlled-output','controlled-output','数据模板与受控输出',['数据模板与','受控输出'],'M10',2110,1467,'below','support');
n('management-overview','management-overview','经营指标与风险解释',['经营指标与','风险解释'],'M10',2260,1467,'below','support');
n('improvement-cases','improvement-cases','跨部门决策与改进闭环',['跨部门决策与','改进闭环'],'M10',2410,1467,'below','support');
n('price-risk-plan','price-risk-plan','价格敞口套保与资金计划',['价格敞口套保','与资金计划'],'M10',2560,1467,'below','support');

/* ============ 线路定义 ============ */
export const LINES: MapLine[] = [
  {id:'M13', name:'协同与安全', color:'#57534e', width:6, casing:12, dashed:true, badge:{text:'M13 协同与安全', x:148, y:1429}, r:0,
   paths:[[[150,1467],[910,1467]]], waypoints:[[150,1467],[210,1467],[370,1467],[530,1467],[690,1467],[850,1467],[910,1467]]},
  {id:'M9', name:'受控配置', color:'#64748b', width:6, casing:12, dashed:true, badge:{text:'M9 受控配置', x:958, y:1429}, r:0,
   paths:[[[955,1467],[1700,1467]]], waypoints:[[955,1467],[1000,1467],[1160,1467],[1320,1467],[1480,1467],[1640,1467],[1700,1467]]},
  {id:'M10', name:'文件与经营', color:'#a21caf', width:6, casing:12, dashed:true, badge:{text:'M10 文件与经营', x:1768, y:1429}, r:0,
   paths:[[[1765,1467],[2630,1467]]], waypoints:[[1765,1467],[1810,1467],[1960,1467],[2110,1467],[2260,1467],[2410,1467],[2560,1467],[2630,1467]]},

  {id:'M2', name:'工程线', color:'#7c3aed', width:8, casing:15, badge:{text:'M2 工程线', x:452, y:964}, r:28,
   paths:[[[440,786],[440,1016],[988,1016]]],
   waypoints:[[440,786],[440,1016],[600,1016],[714,1016],[828,1016],[942,1016],[988,1016]]},
  {id:'M4', name:'质量线', color:'#c81e1e', width:8, casing:15, badge:{text:'M4 质量线', x:1352, y:964}, r:28,
   paths:[[[1340,786],[1340,1016],[1995,1016]]],
   waypoints:[[1340,786],[1340,1016],[1410,1016],[1540,1016],[1670,1016],[1800,1016],[1930,1016],[1995,1016]]},
  {id:'M4', name:'质量线', color:'#c81e1e', width:5, casing:10, dashed:true, r:18,
   paths:[[[1670,1016],[1670,960],[1540,960],[1540,1016]]],
   waypoints:[[1670,1016],[1670,960],[1540,960],[1540,1016]]},
  {id:'M6', name:'模具工装线', color:'#a16207', width:8, casing:15, badge:{text:'M6 模具线', x:1052, y:1069}, r:28,
   paths:[[[1040,786],[1040,1256],[592,1256]]],
   waypoints:[[1040,786],[1040,1256],[935,1256],[790,1256],[645,1256],[592,1256]]},
  {id:'M7', name:'人事薪资线', color:'#334155', width:8, casing:15, badge:{text:'M7 人事薪资', x:1202, y:1069}, r:28,
   paths:[[[1190,786],[1190,1256],[1620,1256]]],
   waypoints:[[1190,786],[1190,1256],[1272,1256],[1416,1256],[1560,1256],[1620,1256]]},
  {id:'M11', name:'订单履约支线', color:'#4338ca', width:7, casing:13.5, badge:{text:'M11 订单履约', x:640, y:532}, r:24,
   paths:[[[440,786],[440,581],[830,581]]],
   waypoints:[[440,786],[440,581],[520,581],[650,581],[780,581],[830,581]]},
  {id:'M12', name:'现场观察支线', color:'#5b21b6', width:7, casing:13.5, badge:{text:'M12 现场观察', x:1360, y:535}, r:24,
   paths:[[[1340,786],[1340,581],[1550,581]]],
   waypoints:[[1340,786],[1340,581],[1500,581],[1550,581]]},
  {id:'M14', name:'余量回路', color:'#7e22ce', width:6.5, casing:12.5, dashed:true, r:24,
   paths:[[[965,610],[965,711],[890,786]]],
   waypoints:[[965,610],[965,711],[890,786]]},
  {id:'M5', name:'设备能源线', color:'#be185d', width:8, casing:15, badge:{text:'M5 设备能源', x:902, y:470}, r:28,
   paths:[[[890,786],[890,451],[155,451]]],
   waypoints:[[890,786],[890,451],[805,451],[655,451],[505,451],[355,451],[205,451],[155,451]]},
  {id:'M8', name:'成本费用线', color:'#0369a1', width:8, casing:15, badge:{text:'M8 成本费用', x:2252, y:716}, r:28,
   paths:[[[2240,786],[2240,451],[1900,451]]],
   waypoints:[[2240,786],[2240,451],[2110,451],[1960,451],[1900,451]]},

  {id:'M3', name:'物料采购环线', color:'#ea580c', width:8, casing:15, badge:{text:'M3 物料采购', x:1052, y:259}, r:38,
   paths:[[[1040,786],[1040,306],[2160,306],[2160,406],[1190,406],[1190,786]]],
   waypoints:[[1040,786],[1040,306],[1100,306],[1280,306],[1460,306],[1640,306],[1820,306],[2000,306],[2160,306],[2160,406],[1190,406],[1190,786]]},
  {id:'M3', name:'物料采购环线', color:'#ea580c', width:6.5, casing:12.5, r:24, spurs:true,
   paths:[[[1640,306],[1640,166],[1880,166]]],
   waypoints:[[1640,306],[1640,166],[1730,166],[1880,166]]},
  {id:'M3', name:'物料采购环线', color:'#ea580c', width:6.5, casing:12.5, r:0, spurs:true,
   paths:[[[2000,306],[2000,166]]],
   waypoints:[[2000,306],[2000,166]]},

  {id:'M1', name:'订单兑现主干', color:'#27489c', width:5, casing:10, dashed:true, r:20,
   paths:[[[1640,786],[1640,560],[1672,560]]],
   waypoints:[[1640,786],[1640,560],[1672,560]]},
  {id:'M1', name:'订单兑现主干', color:'#27489c', width:5, casing:10, dashed:true, r:18,
   paths:[[[2390,786],[2390,722],[2440,722],[2440,786],[2390,786]]],
   waypoints:[[2390,786],[2390,722],[2440,722],[2440,786],[2390,786]]},

  {id:'M1', name:'订单兑现主干', color:'#27489c', width:16, casing:26, badge:{text:'M1 主干 · 订单兑现', x:72, y:726}, r:0, trunk:true,
   paths:[[[100,786],[2440,786]]],
   waypoints:[[100,786],[140,786],[290,786],[440,786],[590,786],[740,786],[890,786],[1040,786],[1190,786],[1340,786],[1490,786],[1640,786],[1790,786],[1940,786],[2090,786],[2240,786],[2390,786],[2440,786]]},
];

export const ATTACH: Record<string, string[]> = {
  'sales-orders':['M2','M11'],
  'planning':['M5','M14'],
  'dispatch-commitments':['M3','M6'],
  'production':['M3','M7'],
  'reporting':['M4','M12'],
  'finance':['M8']
};
export const LINE_BY_ID: Record<string, MapLine> = {};
LINES.forEach(l=>{ if(!LINE_BY_ID[l.id] || (l.trunk && !LINE_BY_ID[l.id].trunk)) LINE_BY_ID[l.id] = l; });
export const EXTRA: Record<string, {ws?: string; hint?: string; aux?: boolean}> = {
  'material-requisition':{ws:'物料需求申请', hint:'车间与部门提的要料申请：一行一个物料，审批后发放或转采购；数量按原单位记录，跨单位不合计。'},
  'purchase-request':{ws:'采购工作区 · 查看/草稿辅助页', aux:true, hint:'按计划备料与临时需求查看申请、核准进度和下一步办理。本页只做查看与草稿核对，不提交申请或审批，也不生成采购单；核准后进入询价，尚未生成采购单。'},
  'collaboration':{ws:'跨岗协同', hint:'看清前岗已完成什么、本岗接什么、下一步交给谁。'},
  'messages':{ws:'任务消息', hint:'查看与当前任务相关的提醒；已通知不代表业务已完成。'},
  'customer-service':{ws:'企业服务与模型额度', hint:'查看本企业服务、升级需求与模型额度；各项权限和费用分别核对。'},
  'account-access':{ws:'账号与权限', hint:'员工与账号分开，按准确角色、范围、有效窗与独立依据办理派任、有限委托及紧急访问。'},
  'correction-recovery':{ws:'审计恢复与安全诊断', hint:'按独立已批计划办理有限更正；临时占用须分别核会话结束、原命令终态和当前守卫。'},
  'controlled-output':{ws:'文件与知识工作区（第3步） · 经营阅读工作区（第4步）', hint:'先核数据集、模板和公式的原版及独立审核，再安排文件生成；文件备好、下载与实际打印分别办理。'}
};
/* 站点上方的小标签：标明条件、辅助或共用属性 */
export const NODE_TAGS: Record<string, string> = {
  'shipping':'分批 · 部分出库',
  'purchase-request':'只读 · 草稿',
  'controlled-output':'两工作区共用'
};
/* 工作区提示索引：直接取代码区工作区流程数据（与地图内嵌 DP 已核对逐字节一致） */
const HINT_MAP: Record<string, {ws: string; hint: string}> = {};
Object.keys(domainPaths).forEach(k=>{
  const d = (domainPaths as Record<string, {label: string; steps: Array<{route: string; hint?: string}>}>)[k];
  (d.steps||[]).forEach(s=>{
    if(!HINT_MAP[s.route]) HINT_MAP[s.route] = {ws:d.label, hint:s.hint||''};
  });
});
NODES.forEach(nd=>{
  const e = EXTRA[nd.route] || {};
  const d = HINT_MAP[nd.route] || {};
  nd.ws = e.ws || d.ws || '';
  nd.hint = e.hint || d.hint || '页面办理要点以该工作区原说明为准。';
  nd.lineName = LINE_BY_ID[nd.line] ? LINE_BY_ID[nd.line].name : '';
});
export const NODE_BY_ID: Record<string, MapNode> = {};
NODES.forEach(nd=>{ NODE_BY_ID[nd.id]=nd; });

/* chips 顺序与短名 */
export const lineOrder = ['M1','M2','M3','M4','M5','M6','M7','M8','M11','M12','M14','M13','M9','M10'];
export const CHIP_NAME: Record<string, string> = {M1:'订单兑现',M2:'工程',M3:'物料采购',M4:'质量',M5:'设备能源',M6:'模具工装',M7:'人事薪资',M8:'成本费用',M11:'订单履约',M12:'现场观察',M14:'余量回路',M13:'协同安全',M9:'受控配置',M10:'文件经营'};
