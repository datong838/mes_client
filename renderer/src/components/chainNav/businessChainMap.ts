// @ts-nocheck — 视觉稿原样移植（七十六节）：类型放宽，行为以视觉稿为准
// 全局业务链路：链名、节点顺序与交接含义取自本项目已登记的业务全链路数据，
// 与「产品可视化原型」同源；本文件只做 4178 交互原型的一级域定位映射，不新增业务结论。
import { pageIdFor, representativeTabByPageId } from './workspacePageMap.js';
import { navigation } from './workspaceFlowData.js';

const domainShort=id=>navigation.find(item=>item.id===id)?.short||id;
export const flowDefinitions=[
 {id:'main',name:'订单兑现与生产经营主干',desc:'从客户需求到交付、结算和期间；采购供应与支持链独立衔接。',pages:['SAL-01','SAL-02','SAL-05','ENG-02','SAL-03','PLN-01','PLN-02','SHOP-01','SHOP-02','QLT-03','WH-04','WH-05','FIN-01','FIN-03','FIN-06'],kinds:['业务交接','引用','客户决定 / 条件引用','工程依据','需求分配','正式工单与完整输入来源','现场交接','执行事实','质量用途','放行用途 / 可用范围','责任交接','商业来源','资金分配','期间检查'],support:['BUY-01','BUY-03','BUY-04','MOLD-03','EQ-02','ENE-02','HR-02','DOC-01','ADM-01']},
 {id:'sales',name:'需求、报价与订单承诺',desc:'预测、授权需求、草稿、商业承诺、客户工程确认和变更分别产生效力。',pages:['SAL-01','SAL-02','SAL-05','SAL-03','SAL-04','SAL-06'],support:['ENG-01','FIN-04']},
 {id:'engineering',name:'规格、路线、BOM与受控变更',desc:'四成员工程包先校验和独立审查，再形成准确发布映射；在制不自动换版。',pages:['ENG-01','ENG-02','ENG-03'],support:['SAL-05','PLN-02','QLT-01']},
 {id:'planning',name:'需求齐套、仿真与余量处理',desc:'建议/草稿、仿真、正式释放与派工读取分开；关闭余量不计完工。',pages:['PLN-01','BUY-01','PLN-02','PLN-03','SHOP-01','PLN-04'],support:['MOLD-01','EQ-01','WH-02']},
 {id:'production',name:'现场、报工、质量与纠正',desc:'实物、计划完成、订单完成、劳动和核算量分开。劳动局部纠正不重复库存。',pages:['SHOP-01','SHOP-02','QLT-02','QLT-03','WH-02','SHOP-03'],support:['HR-02','FIN-05','MOLD-03']},
 {id:'quality',name:'标准、原值、处置与客诉',desc:'缺测不填零，部分处置按用途；客诉措施需独立验证。',pages:['QLT-01','QLT-02','QLT-03','QLT-04'],support:['WH-02','WH-04','ENG-03']},
 {id:'mold',name:'模具资格、保管与生命周期',desc:'定义、资格、保管、使用、维修和费用分轴；报废再评估只回待资格。',pages:['MOLD-01','MOLD-02','MOLD-03'],support:['SHOP-02','BUY-02','FIN-05']},
 {id:'procurement',name:'采购、暂收、实收与商业确认',desc:'用途/数量批准、采购签发、真实实收、质量与价税逐段完成。',pages:['BUY-01','BUY-02','WH-01','QLT-03','FIN-01','FIN-03'],support:['PLN-01','WH-02']},
 {id:'subcontract',name:'委外、直交、分次回收与换棒',desc:'工序委外与独立材料转换分开；真实直交不伪造本库收发。',pages:['BUY-03','WH-02','WH-01','FIN-01'],support:['BUY-04','QLT-02','QLT-03'],branches:[['BUY-04','WH-01']]},
 {id:'warehouse',name:'库存、盘点与物流交付',desc:'货权、保管、质量、单位与截点共同决定范围，实物差异与缓存差异分开。',pages:['WH-01','WH-02','WH-03','WH-04','WH-05'],support:['QLT-03','FIN-01','BUY-03']},
 {id:'finance',name:'结算、发票、资金、成本与期间',desc:'实物、计价、债务、发票、资金事实及核销不是同一状态；撤核销不退款。',pages:['FIN-01','FIN-02','FIN-04','FIN-03','FIN-05','FIN-06'],support:['FIN-07','MGT-03','HR-03']},
 {id:'people',name:'人员归属、工资与支付核实',desc:'真实人员及发生日归属、来源草算、发布、支付与本人申诉分责。',pages:['HR-01','HR-02','HR-03'],support:['SHOP-02','FIN-04']},
 {id:'equipment',name:'设备、维修、复验与能源',desc:'报障、接责、维修、独立复验与恢复分步；换表读数分段确认。',pages:['EQ-01','EQ-02','EQ-03'],support:['ENE-01','ENE-02','WH-02','FIN-05'],branches:[['ENE-01','ENE-02']]},
 {id:'energy',name:'能源计量、分摊与估值',desc:'原观察、确认、覆盖用量、互斥预算与量价分别保留；调价不重耗物量。',pages:['ENE-01','ENE-02','FIN-05'],support:['EQ-01','DOC-01'],branches:[['ENE-01','ENE-02']]},
 {id:'platform',name:'文件、知识、输出与平台治理',desc:'文件清洁不等发布，文章不等实时事实；参数保存不等规则生效。',pages:['DOC-01','DOC-02','DOC-03','ADM-02','ADM-01','ADM-03'],support:['MGT-02','MGT-01','SVC-01']},
 {id:'improvement',name:'经营风险与跨部门改进闭环',desc:'获权指标解释与异常登记、措施、独立验证；套保记录不发交易或付款。',pages:['MGT-01','MGT-03','MGT-02'],support:['FIN-05','DOC-02','ADM-01']},
 {id:'correction',name:'跨域纠正、未知与恢复',desc:'先固定原事实与影响；各域独立处理后继责任，unknown沿原请求号对账。',pages:['SHOP-02','QLT-03','WH-03','FIN-05','HR-02','FIN-06'],support:['ADM-03','MGT-02']}
];
// 首页省略了商业、派工、质量与结算节点，连线必须单独解释，不能继承完整主干的数组下标。
export const overviewFlowDefinition={
 ...flowDefinitions[0],
 pages:['SAL-01','ENG-02','PLN-02','SHOP-02','WH-04','FIN-03'],
 kinds:['需求阅读 / 商业另核','发布工程依据','释放任务 / 经派工','执行与库存 / 质量另核','交付来源 / 结算后核销'],
 support:[]
};


// 工作区短名沿用已登记的正文阅读导航，不另造标题。
export const workspaceShortTitles={
 "SAL-01": "客户与需求池",
 "SAL-02": "报价编制与审价",
 "SAL-03": "订单与批次交付",
 "SAL-04": "变更影响与生命周期",
 "SAL-05": "客户工程确认协同",
 "SAL-06": "履约风险与岗位交接",
 "ENG-01": "产品规格与参数编制",
 "ENG-02": "路线BOM与整包审核发布",
 "ENG-03": "工程变更替代与适用范围",
 "PLN-01": "需求齐套与生产来源",
 "PLN-02": "冻结仿真与排程发布",
 "PLN-03": "派工分解与资源材料承诺",
 "PLN-04": "余量重排关闭与重开",
 "SHOP-01": "现场任务扫码与实际执行",
 "SHOP-02": "人工自动报工与纠正",
 "SHOP-03": "现场观察异常与班组交接",
 "QLT-01": "质量标准方法与待检队列",
 "QLT-02": "采样尝试原值与复测选择",
 "QLT-03": "不合格处置放行与免检额度",
 "QLT-04": "客诉调查措施与效果验证",
 "MOLD-01": "模具身份试模验收与适配",
 "MOLD-02": "借还位置与返修交接",
 "MOLD-03": "使用寿命维护与受控复用",
 "BUY-01": "需求申请与询价比选",
 "BUY-02": "采购单发布与催交",
 "BUY-03": "委外协议发出直交与分次回收",
 "BUY-04": "废铝换棒与委外差异结算交接",
 "WH-01": "暂收实收与补来源补价",
 "WH-02": "批次库位维度预约领退与移位",
 "WH-03": "截点盘点发现复盘与差异",
 "WH-04": "发货通知拣配与实际出库",
 "WH-05": "运输签收退回与费用交接",
 "FIN-01": "结算来源与价税确认",
 "FIN-02": "发票账款与期间审核",
 "FIN-03": "资金核销与双币对账",
 "FIN-04": "实际收付与承兑票据",
 "FIN-05": "成本分配与来源纠正",
 "FIN-06": "结账把关与受控恢复",
 "HR-01": "人员任职合同与资格",
 "HR-02": "工资来源草算与差异",
 "HR-03": "工资发布支付核实与申诉",
 "EQ-01": "设备能力与预防维护",
 "EQ-02": "报障派工维修与备件",
 "EQ-03": "复验复机与资源影响",
 "ENE-01": "表计绑定换表与读数",
 "ENE-02": "能源分摊异常与成本交接",
 "DOC-01": "文件修订与独立审阅",
 "DOC-02": "域岗位Wiki编制与失效",
 "DOC-03": "数据集模板与受控输出",
 "ADM-01": "账号与权限",
 "ADM-02": "配置与终端",
 "ADM-03": "审计恢复与安全诊断",
 "SVC-01": "企业服务与模型额度",
 "MGT-01": "经营指标与风险解释",
 "MGT-02": "跨部门决策与改进闭环",
 "MGT-03": "价格敞口套保与资金计划",
 "FIN-07": "费用与员工报销控制台"
};
export const domainChains={
 'workbench':['main','SAL-01'],
 'customer-demand':['sales','SAL-01'],
 'product-specification':['engineering','ENG-01'],
 'planning':['planning','PLN-02'],
 'production':['production','SHOP-01'],
 'tooling':['mold','MOLD-01'],
 'equipment':['equipment','EQ-01'],
 'warehouse':['warehouse','WH-01'],
 'quality':['quality','QLT-01'],
 'procurement':['procurement','BUY-01'],
 'finance':['finance','FIN-01'],
 'people':['people','HR-01'],
 'document-review':['platform','DOC-01'],
 'account-access':['platform','ADM-01'],
 'configuration':['platform','ADM-02'],
 'correction-recovery':['correction','SHOP-02'],
 'reports':['improvement','MGT-01'],
 // 协同与消息贯穿全链、不占主干段位，落在派工分解与资源承诺这条专门链上定位。
 'collaboration':['planning','PLN-03'],
 'messages':['planning','PLN-03'],
 // N70 · X-02 补登：customer-service（企业服务与模型额度）与 account-access（账号与权限）
 // 职责域不同（N68/N55），不再同挂 ADM-01 段；独立段 SVC-01「企业服务与模型额度」挂 platform 链 support。
 'customer-service':['platform','SVC-01'],
};
export const domainForWorkspace=pageId=>({
 'SAL':'customer-demand',
 'ENG':'product-specification',
 'PLN':'planning',
 'SHOP':'production',
 'QLT':'quality',
 'WH':'warehouse',
 'FIN':'finance',
 'HR':'people',
 'EQ':'equipment',
 'ENE':'equipment',
 'MOLD':'tooling',
 'BUY':'procurement',
 'DOC':'document-review',
 'ADM':'configuration',
 'MGT':'reports',
})[pageId.split('-')[0]]||'workbench';

export const chainById=Object.fromEntries(flowDefinitions.map(c=>[c.id,c]));
export const mainChain=chainById.main;

// 统一定位规则（全部一级域一致）：当前页 → 所属工作区段 → 包含该段的业务链。
// 专门链（委外、能源、平台）由段号自动命中，不再按域写正则特判；未登记页签沿用域默认段。
export function chainForRoute(domainId,route){
  const base=domainChains[domainId]||domainChains.workbench;
  const pageId=pageIdFor(domainId,route);
  if(!pageId)return [base[0],base[1],'domain'];
  if((chainById[base[0]]||mainChain).pages.includes(pageId))return [base[0],pageId,'page'];
  const alt=flowDefinitions.find(c=>c.id!=='main'&&c.id!==base[0]&&c.pages.includes(pageId));
  if(alt)return [alt.id,pageId,'page'];
  if(mainChain.pages.includes(pageId))return ['main',pageId,'page'];
  return [base[0],base[1],'domain'];
}

// 每个链节点都落到它代表的真实页面：有页签的工作区段进该段代表页，其余进所属工作区。
function nodesOf(chain,anchor,domainId){
  const at=chain.pages.indexOf(anchor);
  return chain.pages.map((id,i)=>{
    const targetDomain=domainForWorkspace(id);
    const tab=representativeTabByPageId[id];
    return {
      pageId:id,position:i+1,title:workspaceShortTitles[id]||id,
      domain:targetDomain,domainShort:domainShort(targetDomain),
      href:tab?'#'+tab:'#'+targetDomain,
      scope:targetDomain===domainId?'本域页签':'跨工作区',
      handoff:chain.kinds?.[i]||'',
      relation:i<at?'前序':i===at?'本段':'后续'
    };
  });
}

// 链路定位：本页所在业务链 + 全局主干 + 前后交接；两视图共用同一个工作区段锚点。
export function chainLocator(domainId,route){
  const [chainId,anchor,anchorKind]=chainForRoute(domainId,route);
  const chain=chainById[chainId]||mainChain;
  const nodes=nodesOf(chain,anchor,domainId);
  const at=chain.pages.indexOf(anchor);
  const trunkAt=mainChain.pages.indexOf(anchor);
  // 主干视图始终有高亮段：本页段在骨干上就高亮本页段；不占主干段位的域，
  // 依次取本页所在链与主干相接的最近段、本域在骨干上的段、主干入口段，并标成「衔接段」，
  // 不把别的段伪装成本页段，也不让 15 段全部没有高亮。
  const linked=chain.pages.find(p=>mainChain.pages.includes(p))||null;
  const ownTrunk=mainChain.pages.find(p=>domainForWorkspace(p)===domainId)||null;
  const trunkAnchor=trunkAt>=0?anchor:(linked||ownTrunk||mainChain.pages[0]);
  const trunkAnchorAt=mainChain.pages.indexOf(trunkAnchor);
  const trunkNodes=nodesOf(mainChain,trunkAnchor,domainId);
  return {
    domainId,chain,anchor,anchorKind,nodes,position:`${at+1} / ${chain.pages.length}`,
    previous:at>0?nodes[at-1]:null,
    next:at>=0&&at<nodes.length-1?nodes[at+1]:null,
    trunk:{nodes:trunkNodes,anchor:trunkAnchor,inTrunk:trunkAt>=0,
      relation:trunkAt>=0?'本页段':'衔接段',
      position:trunkAnchorAt>=0?`${trunkAnchorAt+1} / ${mainChain.pages.length}`:'横向衔接',
      handoff:trunkAnchorAt>=0?mainChain.kinds?.[trunkAnchorAt]||'':''},
    related:flowDefinitions.filter(c=>c.id!=='main'&&c.id!==chainId&&c.pages.includes(anchor)).map(c=>c.name)
  };
}
