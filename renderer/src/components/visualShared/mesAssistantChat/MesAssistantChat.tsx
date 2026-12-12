// @ts-nocheck — 视觉稿移植（九十八节）
import React, {useEffect,useRef,useState} from 'react';
import './mesAssistantChat.css';
// phosphor-icons 内联替换（视觉稿移植）
const Chats=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 3.5h7.5v5.5H6L3.5 11.5V9H3zM8.5 7h4.5v4.5h-1v1.5l-2-1.5H8.5z"/></svg>;
const UserCircle=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><circle cx="8" cy="6.5" r="1.8"/><path d="M4.8 12.2c.6-1.6 1.8-2.4 3.2-2.4s2.6.8 3.2 2.4"/></svg>;
const Stack=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2l6 3-6 3-6-3zM2 8l6 3 6-3M2 11l6 3 6-3"/></svg>;
const UsersThree=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="4" r="2"/><circle cx="4" cy="10" r="1.8"/><circle cx="12" cy="10" r="1.8"/><path d="M5.5 13.5c.5-1.6 1.4-2.4 2.5-2.4s2 .8 2.5 2.4M1.5 13c.3-1.2 1-1.8 2-1.8M14.5 13c-.3-1.2-1-1.8-2-1.8"/></svg>;
const Paperclip=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10.5 4.5l-5 5a2 2 0 002.8 2.8l5-5a3.5 3.5 0 00-5-5l-4.6 4.6a5 5 0 007 7l4-4"/></svg>;
const ImageIcon=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="3.5" width="12" height="9" rx="1.5"/><circle cx="5.5" cy="6.5" r="1"/><path d="M3 11.5l3.5-3 2.5 2 2-2 3 3"/></svg>;
const PaperPlaneTilt=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 2L7 9M14 2l-4.5 12L7 9 2 6.5z"/></svg>;;
import {AiReviewTaskCard} from '../../chainNav/AiReviewLink';
// 真实 IM 通道（可选）：浏览器直连后端 /api/im/*，视觉稿 UI/AI 模拟逻辑保持不变。
// 只在 /api/im/groups 能返回群映射时启用；未建群的 7 个群自动降级为本地模拟。
import {createImClient} from '../../../framework/collab/im-client.js';
import {createHttpImBridge} from '../../../framework/collab/http-im-bridge.js';
const IM_SELF_KEY='mes-im-self-id';
const IM_NAMES_KEY='mes-im-member-names';
const IM_GROUPS_KEY='mes-im-group-map';
import {useWorkspaceState,useWorkspaceNavigationState,useWorkspaceSnapshot} from '../../../pages/d/customerDemand/WorkspaceSession';
import {reminderThemes} from './reminderThemes';
import {staff, readLogin, staffLabel, loadRoster, subscribeRoster, rosterStatus, staffOf} from '../../../lib/loginSession';
import {groupOfRole, chatGroupName} from '../roleChatGroup';
import {loadChatState, saveChatState, resetChatState} from '../chatStore';
// 随口一问也要答得上来：把常见问法落到「提醒主题」（一句结论 + 三条口径 + 去该页看），
// 避免只回"资料较多，先对齐范围"这种空转——演示时一冷场，后面讲什么都听不进去了。
const THEME_KEYS=[
  {re:/入库|暂收|验收|收货/,id:'temp-receive-not-inbound'},
  {re:/盘亏|盘点|账实|实物.*差/,id:'variance-pending-check'},
  {re:/红冲|作废|发票/,id:'red-flush-keeps-original'},
  {re:/换版|修订|新版本|升版/,id:'revision-not-void'},
  {re:/实测|测量|复验|复测/,id:'measure-done-not-verified'},
  {re:/套保|期货|敞口/,id:'hedge-record-not-trade'},
  {re:/拆批|分批|批次拆/,id:'batch-not-split'},
  {re:/收款|付清|已付|回款/,id:'delivered-not-paid'},
  {re:/改期|重排|调价|改价/,id:'reschedule-not-reprice'},
  {re:/预留|占用|锁库|锁料/,id:'reserve-not-lock'},
];
const matchTheme=text=>{const hit=THEME_KEYS.find(item=>item.re.test(text));return hit&&reminderThemes[hit.id]?hit.id:null;};


// ── 三向交接（复审第 6 条）──
// 发起方 @ 某人 → 定向落到该岗位的协作群 → 接收方回执回到原话题。
// 交接记录必须跨「换登录人 / 整页刷新」存活：WorkspaceSession 明确不落盘，所以单独存 localStorage。
// 只存字符串与布尔，读不出来就当空列表，绝不让坏数据把页面卡白屏。
const HANDOFF_KEY = 'mes-chat-handoffs-v1';
const readHandoffs = () => {
  try {
    const raw = window.localStorage.getItem(HANDOFF_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter(item => item && item.id && item.to && item.group) : [];
  } catch {
    return [];
  }
};
const writeHandoffs = list => {
  try {
    window.localStorage.setItem(HANDOFF_KEY, JSON.stringify(list));
  } catch {
    /* 隐私模式等不可写时，本次会话内仍然可用 */
  }
};
const stampTime = at => {
  const date = new Date(at || Date.now());
  const pad = value => String(value).padStart(2, '0');
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

// 群成员按岗位分配：每个群声明本条业务链涉及的岗位，成员从 28 人名单里取对应在岗人员。
// 岗位可多人（班组/操作/检验），群人数按实际在岗人算；显示统一为「姓名(岗位简称)」。
const rosterOf = roles => staff.filter(item => roles.includes(item.role)).map(item => `${item.name}(${item.short})`);
const baseGroups = {
  finance:{name:'财务协作群',roles:['ROLE-17','ROLE-18','ROLE-19','ROLE-02'],context:'结算与收付款资料',initial:[{id:1,sender:'MES 助理',kind:'assistant',text:'本群的岗位与人员映射还没有建立（user_account.employee_id 全为空），暂不显示具体成员；这里只保留业务资料口径，不预置任何人的发言。'}]},
  engineering:{name:'工程协作群',roles:['ROLE-04','ROLE-05','ROLE-06'],context:'图纸、规格与工艺资料',initial:[{id:2,sender:'MES 助理',kind:'assistant',text:'本群的岗位与人员映射还没有建立（user_account.employee_id 全为空），暂不显示具体成员；这里只保留业务资料口径，不预置任何人的发言。'}]},
  sales:{name:'销售协作群',roles:['ROLE-01','ROLE-03','ROLE-02'],context:'客户需求、报价与订单资料',initial:[{id:3,sender:'MES 助理',kind:'assistant',text:'本群的岗位与人员映射还没有建立（user_account.employee_id 全为空），暂不显示具体成员；这里只保留业务资料口径，不预置任何人的发言。'}]},
  production:{name:'生产协作群',roles:['ROLE-06','ROLE-07','ROLE-08','ROLE-09'],context:'生产任务、工序与现场记录',initial:[{id:4,sender:'MES 助理',kind:'assistant',text:'本群的岗位与人员映射还没有建立（user_account.employee_id 全为空），暂不显示具体成员；这里只保留业务资料口径，不预置任何人的发言。'}]},
  quality:{name:'质量协作群',roles:['ROLE-10','ROLE-11','ROLE-15'],context:'检验批次、隔离与处置资料',initial:[{id:5,sender:'MES 助理',kind:'assistant',text:'本群的岗位与人员映射还没有建立（user_account.employee_id 全为空），暂不显示具体成员；这里只保留业务资料口径，不预置任何人的发言。'}]},
  purchasing:{name:'采购协作群',roles:['ROLE-13','ROLE-14','ROLE-15'],context:'采购申请、供应商报价与到货资料',initial:[{id:6,sender:'MES 助理',kind:'assistant',text:'本群的岗位与人员映射还没有建立（user_account.employee_id 全为空），暂不显示具体成员；这里只保留业务资料口径，不预置任何人的发言。'}]},
  warehouse:{name:'仓储协作群',roles:['ROLE-15','ROLE-16'],context:'收货、库存与发货资料',initial:[{id:7,sender:'MES 助理',kind:'assistant',text:'本群的岗位与人员映射还没有建立（user_account.employee_id 全为空），暂不显示具体成员；这里只保留业务资料口径，不预置任何人的发言。'}]},
  tooling:{name:'模具协作群',roles:['ROLE-12','ROLE-21'],context:'模具交接、试模与维护资料',initial:[{id:8,sender:'MES 助理',kind:'assistant',text:'本群的岗位与人员映射还没有建立（user_account.employee_id 全为空），暂不显示具体成员；这里只保留业务资料口径，不预置任何人的发言。'}]},
  equipment:{name:'设备能源协作群',roles:['ROLE-21','ROLE-22'],context:'设备状态、维修与能源计量资料',initial:[{id:9,sender:'MES 助理',kind:'assistant',text:'本群的岗位与人员映射还没有建立（user_account.employee_id 全为空），暂不显示具体成员；这里只保留业务资料口径，不预置任何人的发言。'}]},
  people:{name:'人事薪资协作群',roles:['ROLE-20','ROLE-08'],context:'人员任职、考勤与薪资资料',initial:[{id:10,sender:'MES 助理',kind:'assistant',text:'本群的岗位与人员映射还没有建立（user_account.employee_id 全为空），暂不显示具体成员；这里只保留业务资料口径，不预置任何人的发言。'}]},
  document:{name:'文件协作群',roles:['ROLE-23','ROLE-24','ROLE-04'],context:'受控文件、岗位知识与输出资料',initial:[{id:11,sender:'MES 助理',kind:'assistant',text:'本群的岗位与人员映射还没有建立（user_account.employee_id 全为空），暂不显示具体成员；这里只保留业务资料口径，不预置任何人的发言。'}]},
  management:{name:'经营协作群',roles:['ROLE-25','ROLE-06','ROLE-19'],context:'经营指标、风险与改进资料',initial:[{id:12,sender:'MES 助理',kind:'assistant',text:'本群的岗位与人员映射还没有建立（user_account.employee_id 全为空），暂不显示具体成员；这里只保留业务资料口径，不预置任何人的发言。'}]},
};
const groups = Object.fromEntries(Object.entries(baseGroups).map(([id, item]) => {
  const people = rosterOf(item.roles);
  return [id, {...item, people, members: ['我', ...people, 'MES 助理'].join('、'), count: people.length + 2}];
}));
// 旧存档里可能还有改名前的厂长显示名；读取时只改显示名，不动正文、回执或时间。
const renameLegacySender = sender => sender;

const kindCount=(previous,group)=>(previous[group]||[]).length;

// 应答剧本：只说明「我能不能查到、缺什么凭证」，不写任何一条具体单据事实。
// 真库没有与这些问法对应的查询接口（kb_article 也是 0 条），所以一律回答「不下结论 + 要原件核对」。
const assistantScripts={
  refundAsk:{m1:'收到，这事得按具体的某一笔查：请给我订单号、收款单号或退款单号。',research:'正在确认要查哪一笔退款……',resultKind:'text',result:'没有单号我不下结论。本系统还没有接入退款台账与银行回执的查询，我无法确认任何一笔是否已退；请把订单号、退款单或银行回单发我，我按您给的原件逐项核对。'},
  refundUnknown:{m1:'收到，我先按这个单号找回执。',research:'正在查询该单号的退款与银行回执……',resultKind:'text',result:'结果=待核：本系统还没有接入退款与银行回执查询，我不能确认这个单号是否已退。请提供退款单、银行回单或收付款记录原件，我按原件核对；在此之前不下「已退款」结论。'},
  orderDelivery:{m1:'收到，我先查这张订单的分批交付台账，再核对第二批发货安排与运输状态。',research:'正在查询订单分批交付与运输记录……',resultKind:'text',result:'暂时给不出交付结论：本系统还没有接入订单交付台账与运输签收的查询。请提供订单号与已签收凭证，或到「订单旅程」页按该单核对原始记录。'},
  qualityStatus:{m1:'收到，我来查这批合成收货的检验记录、隔离状态与处置结论。',research:'正在查询检验与隔离处置记录……',resultKind:'text',result:'暂时给不出检验结论：本系统还没有接入检验记录与隔离处置的查询（inspection_result 目前 0 行）。请提供批次号与检验单原件，或到「质量跟进」页核对原始记录。'},
  purchaseDelivery:{m1:'收到，我核对采购单的到货节奏与供应商确认记录。',research:'正在查询采购到货与催交记录……',resultKind:'text',result:'暂时给不来到货结论：本系统还没有接入采购到货与催交记录的查询。请提供采购单号与供应商回执，我按回执核对。'},
  warehouseDelivery:{m1:'收到，我查这批成品的发货单、运输交接与签收记录。',research:'正在查询发货与运输签收记录……',resultKind:'text',result:'暂时给不出签收结论：本系统还没有接入发货交接与运输签收的查询。请提供发货单号与签收回单，或到「运输交接」页核对原件。'},
  drawing:{m1:'收到，我按工程包边界先核对图纸版本与变更段，再预填升版申请。',research:'正在核对图纸版本记录与工程包边界……',resultKind:'card',card:'drawing'},
  delivery:{m1:'收到，我按知识库的分批交付边界核对第二批安排，并预填发货通知。',research:'正在核对分批交付边界与本次申请数量……',resultKind:'card',card:'delivery'},
};

// 方向A · REAL 案例小微功能剧本：@MES助理 触发关键词即执行的现场小功能（完整产出）。
const microFunctions=[
  {key:'reconDiff',pattern:/(对账|差异).*(列|表|梳理)|把.*对账/,title:'对账差异列表',m1:'收到，我来把双方账目拉出来对差异：先取我方台账，再对照对方回执，输出差异清单。',research:'正在比对双方台账……',resultKind:'text',result:'差异清单出不来：本系统还没有接入双方台账与对方回执的比对数据，我不编造差异条目。请提供对账期的我方台账与对方对账单原件，我按原件逐笔比对。'},
  {key:'changeImpact',pattern:/变更.*影响|改单.*影响|影响.*梳理/,title:'变更影响梳理',m1:'收到，我来梳理这次变更的上下游影响：订单→工程→排产→交付→结算五段全查。',research:'正在沿业务链追踪变更影响……',resultKind:'text',result:'影响梳理做不了：本系统还没有接入变更单与上下游记录的关联查询（engineering_change_plan 目前 0 条）。请给出变更单号与受影响订单，我按单据逐段核对后再说影响。'},
  {key:'batchTrace',pattern:/追溯|批次.*链|查.*批次/,title:'批次追溯链',m1:'收到，我沿批次链查：来料→生产→检验→出库→签收，把这条链完整拉出来。',research:'正在拉取批次全链路记录……',resultKind:'text',result:'追溯链给不出：本系统还没有接入批次全链路查询（检验与签收两段都是空的）。请提供批次号与各段单据原件，我按原件核对断点。'},
  {key:'exposure',pattern:/敞口|铝价.*快照|风险敞口/,title:'铝价敞口快照',m1:'收到，我按当前在手订单与采购锁价算敞口快照。',research:'正在归集在手订单与锁价采购……',resultKind:'text',result:'敞口算不出来：锁价记录与在手未结算量的口径都还没接通，我不报任何敞口数字。请先确认锁价台账与在手订单的取数口径，再让我出快照。'},
  {key:'remainder',pattern:/余量|剩余量/,title:'生产余量处理',m1:'收到，我先查这张生产单的计划量、已报工量和余量，再核对原关闭额度能不能直接重开。',research:'正在核对计划量、报工量与关闭额度……',resultKind:'text',result:'余量不按估算给：计划量与报工量请以该工序的原始记录为准。本系统还没有接入余量与关闭额度的查询，请提供生产单号，我按单据核对后再谈重开范围。'},
  {key:'materialReturn',pattern:/退料|余料|退库/,title:'同单余料退库',m1:'收到，我核对这次退料的量和去向：领料减实际耗用要对得上，去向不能直接回合格库。',research:'正在核对领料、实际耗用与余料……',resultKind:'text',result:'退料量我不替你估：领料减实际耗用要对得上才算数。本系统还没有接入领料与耗用的查询，请提供领料单与实际耗用记录，我按单据核数量与去向。'},
  {key:'subcontractReturn',pattern:/委外.*(回收|进度|批次)|分次回收/,title:'委外分次回收',m1:'收到，我按委外加工单核对分次回收：首批验收状态、在外待回数量、加工费能不能开票。',research:'正在核对委外加工单的回收批次与质量状态……',resultKind:'text',result:'委外回收进度给不出：本系统还没有接入委外收发与加工费的查询。请提供委外加工单与回收登记，我按单据核发出、回收与在外数量。'},
  {key:'stocktakeReview',pattern:/盘点.*复盘|差异.*复盘/,title:'盘点差异复盘',m1:'收到，我把本次盘点差异按类归因，给出处理建议。',research:'正在归因盘点差异……',resultKind:'text',result:'差异归因要有盘点明细才能做：本系统还没有接入盘点差异的查询（stock_count_adjustment 目前 0 条）。请提供盘点表与账面数，我按两边的原始记录逐项归因。'},
];
// 非预设：按群给一条反问 + 随答后的产出。
const fallbackByGroup={
  finance:{question:'这个问题我想先确认一下：您指的是哪张订单或哪笔收付款？提供单号或金额我就去查。',resultKind:'text',result:'本系统还没有接入这项查询，我不能给出结论。请提供具体单号、批次或单据原件，我按原件核对；也可以先到对应工作区看原始记录。'},
  engineering:{question:'我先确认一下范围：是图纸版本、规格参数还是工艺路线方面的问题？',resultKind:'text',result:'本系统还没有接入这项查询，我不能给出结论。请提供具体单号、批次或单据原件，我按原件核对；也可以先到对应工作区看原始记录。'},
  sales:{question:'我先确认一下：是哪个客户的订单，关注交付进度还是报价？',resultKind:'text',result:'本系统还没有接入这项查询，我不能给出结论。请提供具体单号、批次或单据原件，我按原件核对；也可以先到对应工作区看原始记录。'},
  production:{question:'我确认一下：是任务派工、报工记录还是现场异常方面的问题？',resultKind:'text',result:'本系统还没有接入这项查询，我不能给出结论。请提供具体单号、批次或单据原件，我按原件核对；也可以先到对应工作区看原始记录。'},
  quality:{question:'我确认一下：是哪个批次、来料还是过程检验的问题？',resultKind:'text',result:'本系统还没有接入这项查询，我不能给出结论。请提供具体单号、批次或单据原件，我按原件核对；也可以先到对应工作区看原始记录。'},
  purchasing:{question:'我确认一下：是采购单到货、供应商报价还是对账方面的问题？',resultKind:'text',result:'本系统还没有接入这项查询，我不能给出结论。请提供具体单号、批次或单据原件，我按原件核对；也可以先到对应工作区看原始记录。'},
  warehouse:{question:'我确认一下：是收货、库存还是发运环节的问题？',resultKind:'text',result:'本系统还没有接入这项查询，我不能给出结论。请提供具体单号、批次或单据原件，我按原件核对；也可以先到对应工作区看原始记录。'},
  tooling:{question:'我确认一下：是模具交接、试模还是维护记录的问题？',resultKind:'text',result:'本系统还没有接入这项查询，我不能给出结论。请提供具体单号、批次或单据原件，我按原件核对；也可以先到对应工作区看原始记录。'},
  equipment:{question:'我确认一下：是设备状态、维修工单还是能源计量的问题？',resultKind:'text',result:'本系统还没有接入这项查询，我不能给出结论。请提供具体单号、批次或单据原件，我按原件核对；也可以先到对应工作区看原始记录。'},
  people:{question:'我确认一下：是人员任职、考勤还是薪资核算的问题？',resultKind:'text',result:'本系统还没有接入这项查询，我不能给出结论。请提供具体单号、批次或单据原件，我按原件核对；也可以先到对应工作区看原始记录。'},
  document:{question:'我确认一下：是受控文件版本、审阅流程还是岗位知识的问题？',resultKind:'text',result:'本系统还没有接入这项查询，我不能给出结论。请提供具体单号、批次或单据原件，我按原件核对；也可以先到对应工作区看原始记录。'},
  management:{question:'我确认一下：关注哪个经营指标或哪个风险事项？',resultKind:'text',result:'本系统还没有接入这项查询，我不能给出结论。请提供具体单号、批次或单据原件，我按原件核对；也可以先到对应工作区看原始记录。'},
};


function readRequestedTons(text) {
  const quantities = [...text.matchAll(/(-?\d+(?:\.\d+)?)\s*吨/g)];
  if (quantities.length !== 1 || /[＋+－−~～至到,，]\s*-?\d+(?:\.\d+)?\s*吨/.test(text)) return null;
  return Number(quantities[0][1]);
}

const taskCards={
  delivery:{title:'发货通知草稿',knowledge:'知识库当前没有「分批交付边界」这篇文章（kb_article 0 条），草稿按页面规则生成',article:'',anchor:'#order-journey',plan:['查清：核对订单分批交付边界与本次可发数量','草稿：预填发货通知单（数量/库位/收货方）','缺项：运输方式未选择'],draft:tons=>`发货通知草稿 · 本次申请 ${tons} 吨 · 待选运输方式`,evidence:'依据：分批交付边界规则与订单交付页；发货草稿为待填资料，订单号、数量、收货方、运输方式与实际签收都要与订单原件核对。'},
  drawing:{title:'图纸升版申请',knowledge:'知识库当前没有「工程包发布与修订边界」这篇文章（kb_article 0 条），草稿按页面规则生成',article:'',anchor:'#drawing-spec-demo',plan:['查清：核对本次要升版的图纸与当前版本','草稿：预填升版申请（变更段待填）','缺项：变更原因未填写'],draft:'升版申请草稿 · 图纸号与现版本待填 · 变更原因待填写',evidence:'依据：工程包发布与修订边界规则与图纸规格页；升版草稿为待填资料，图纸号、版本、变更原因与正式发布都要人工确认。'},
};

// 侧栏功能列：图标 + 悬浮提示（title），不再竖排文字占宽度。
const sideFunctions=[
  {id:'identity',label:'查看身份（协作群总览 / 具体岗位）',Icon:UserCircle},
  {id:'domain',label:'按业务领域筛选群',Icon:Stack},
  {id:'members',label:'查看当前群成员',Icon:UsersThree},
];


// 结果里的文件/目录：不显示 /Users/... 这类本机绝对路径，也不假装能直接打开文件，
// 改成「可读位置名 + 明确示例标注 + 去对应工作区核对原文」的入口（客户复审第 5 条）。
const friendlyFolder = path => String(path || '').replace(/^.*?\/MES\//, 'MES / ').replace(/\/+$/, '').replace(/\//g, ' / ');
const resultTarget = name => {
 const s = String(name || '');
 if (/检验|质量|隔离/.test(s)) return '#quality-journey';
 if (/对账|结算|差异/.test(s)) return '#settlement-journey';
 if (/工程包|图纸|规格/.test(s)) return '#engineering-bundle';
 if (/发货|运输|签收/.test(s)) return '#transport-delivery';
 if (/仓储|收发存|库存/.test(s)) return '#warehouse-journey';
 return '#workbench';
};
const resultTargetLabel = name => ({
 '#quality-journey': '质量跟进',
 '#settlement-journey': '结算',
 '#engineering-bundle': '工程包',
 '#transport-delivery': '运输交接',
 '#warehouse-journey': '仓储',
 '#workbench': '我的工作'
}[resultTarget(name)] || '我的工作');

export default function MesAssistantChat({route=''}) {
  const [open,setOpen]=useState(false);
  // 窄屏下右侧双列改为抽屉，默认收起，选群后自动收起，让聊天区铺满屏幕。
  const [sideOpen,setSideOpen]=useState(false);
  const messagesArea=useRef(null);
  const [member,setMember]=useState('overview');
  const [selectedGroup,setGroup]=useState('finance');
  const joinedGroups=Object.entries(groups).filter(([id])=>member==='overview'||id===member);
  const group=joinedGroups.some(([id])=>id===selectedGroup)?selectedGroup:joinedGroups[0][0];
  const [outsideGroup,setOutsideGroup]=useState(false);
  const [sideView,setSideView]=useState('groups');
  const [drafts,setDrafts]=useState({});
  const text=drafts[group]||'';
  const setText=value=>setDrafts(previous=>({...previous,[group]:typeof value==='function'?value(previous[group]||''):value}));
  const [domain,setDomain]=useState('all');
  const [mentionOpen,setMentionOpen]=useState(false);
  const [confirmedTasks,setConfirmedTasks]=useWorkspaceState('mes-chat-confirmed-tasks',[]);
  const navigateWithState=useWorkspaceNavigationState();
  const workbenchPrefs=useWorkspaceSnapshot('role-task-home-presentation-v1');
  function confirmTask(message, card) {
    const delivery=message.taskCard==='delivery';
    const task={
      id:message.id, role:delivery?'ROLE-02':'ROLE-04', title:card.title,
      document:delivery?'发货通知草稿（单号待填）':'图纸升版申请草稿（图纸号待填）',
      quantity:delivery?`${message.requestedTons} 吨`:'—',
      status:delivery?'待选运输方式':'待填写变更原因',
      nextRole:delivery?'客服跟单':'产品工程师', href:card.anchor,
    };
    setConfirmedTasks(tasks=>tasks.some(item=>item.id===task.id)?tasks:[...tasks,task]);
  }
  // 旧存档里可能留着已删除示例人员的发言（苏晴(结算)/郑洁(检验)…）。名册到位后一次性清掉：
  // 只保留「我」「MES 助理」和真库 employee 里查得到的人。
  const [rosterTick,setRosterTick]=useState(0);
  useEffect(()=>{loadRoster().catch(()=>{});return subscribeRoster(()=>setRosterTick(v=>v+1));},[]);
  useEffect(()=>{
    if(rosterStatus()!=='ready')return;
    const known=sender=>{
      if(!sender)return true;
      if(sender==='我'||sender==='MES 助理')return true;
      return Boolean(staffOf(String(sender).replace(/\(.*\)$/,'')));
    };
    setMessages(previous=>{
      let changed=false;
      const next={};
      Object.entries(previous).forEach(([gid,list])=>{
        const kept=list.filter(message=>known(message.sender));
        if(kept.length!==list.length)changed=true;
        next[gid]=kept;
      });
      return changed?next:previous;
    });
  },[rosterTick]);
  const meName=readLogin()?.person||'';
  const meLabel=staffLabel(meName)||'我';
  // 是不是我发的：sender 统一存 '我'（沿用旧结构），靠 author 区分真实发送人——
  // 消息落盘后别人也能看到这条，不能再把所有人的发言都算成「我」。
  const isMineMessage=message=>message.sender==='我'&&(!message.author||message.author===meLabel);
  // 「我」就是当前登录人：群成员里同一个人不再重复列一次。
  const activeMembers=['我',...groups[group].people.filter(label=>!meName||!label.startsWith(meName+'(')),'MES 助理'];
  const mentionQuery=text.match(/@([^\s@]*)$/)?.[1]||'';
  const mentionMembers=activeMembers.filter(member=>member!=='我'&&member.replace(/\s/g,'').toLowerCase().includes(mentionQuery.toLowerCase()));
  const insertMention=member=>{setText(previous=>/@[^\s@]*$/.test(previous)?`${previous.replace(/@[^\s@]*$/,'')}@${member.replace(/\s/g,'')} `:`${previous}${previous&&!/\s$/.test(previous)?' ':''}@${member.replace(/\s/g,'')} `);setMentionOpen(false);document.getElementById('mes-chat-input')?.focus();};
  const [messages,setMessages]=useState(()=>Object.fromEntries(Object.entries(groups).map(([id,item])=>[id,item.initial])));
  // ===== 真实 IM 通道（对照）=====
  // identifier 每台机不同：URL ?imSelf=m_1002 或 localStorage 指定，默认 m_1001。
  // 这样跨机验证时 A 机发的消息不会被 B 机当成「自己发的」过滤掉。
  const imSelfRef=useRef('m_1001');
  const imBridgeRef=useRef(null);
  const imClientRef=useRef(null);
  const appendMessageRef=useRef(null);
  const [imStatus,setImStatus]=useState('off'); // off | ready | error
  useEffect(()=>{
    try{
      const url=new URL(window.location.href);
      const fromUrl=url.searchParams.get('imSelf');
      const saved=fromUrl||window.localStorage.getItem(IM_SELF_KEY);
      if(saved&&/^m_\w+$/.test(saved)){imSelfRef.current=saved;if(fromUrl)window.localStorage.setItem(IM_SELF_KEY,saved);}
      const bridge=createHttpImBridge({selfIdentifier:imSelfRef.current,pollIntervalMs:5000});
      const client=createImClient({bridge});
      imBridgeRef.current=bridge;
      imClientRef.current=client;
      // 只订阅：把真实群消息映射成本地气泡结构，sender 用清洗后姓名。
      client.onMessage(msg=>{
        const append=appendMessageRef.current;
        if(typeof append!=='function')return;
        const key=msg.conversationId;
        if(!groups[key])return;
        const who=bridge.displayName?.(msg.senderId)||msg.senderId;
        append(key,{id:`im-${msg.id}`,sender:who,kind:'person',text:msg.body,remote:true,at:msg.createdAt});
      });
      // 探测后端是否可用；可用则开始轮询，不可用则静默降级为本地会话。
      fetch('/api/im/groups',{headers:{Accept:'application/json'}})
        .then(r=>r.ok?r.json():Promise.reject(new Error('groups unavailable')))
        .then(()=>setImStatus('ready'))
        .catch(()=>setImStatus('off'));
      return ()=>{client.dispose();imClientRef.current=null;imBridgeRef.current=null;};
    }catch{setImStatus('off');}
  },[]);
 // 交接记录来自 localStorage：换登录人（整页重建）后仍然在，这是三向交接能演示下去的前提。
  const [handoffs,setHandoffs]=useState(readHandoffs);
  const [receiptDrafts,setReceiptDrafts]=useState({});
  // 存储位置：dev server 上有本机 sqlite 就写真文件，否则退回浏览器本地（静态托管也能演示）。
  const [storeInfo,setStoreInfo]=useState({source:'',file:''});
  const storeReady=useRef(false);
  useEffect(()=>{
    let alive=true;
    loadChatState().then(data=>{
      if(!alive||!data)return;
      if(data.messages&&typeof data.messages==='object'){
        setMessages(previous=>{
          const next={...previous};
          Object.entries(data.messages).forEach(([groupId,list])=>{
            if(groups[groupId]&&Array.isArray(list)&&list.length)next[groupId]=list.map(item=>({...item,sender:renameLegacySender(item?.sender)}));
          });
          return next;
        });
      }
      if(Array.isArray(data.handoffs))setHandoffs(data.handoffs);
      setStoreInfo({source:data.source,file:data.file});
      storeReady.current=true;
    });
    return ()=>{alive=false};
  },[]);
  useEffect(()=>{
    if(!storeReady.current)return;
    saveChatState({messages,handoffs});
  },[messages,handoffs]);
 const [openResult,setOpenResult]=useState(null);
  useEffect(()=>{
    const openChat=event=>{
      const themeId=event.detail&&typeof event.detail==='object'?event.detail.theme||event.detail.themeId:event.detail;
      const theme=themeId?reminderThemes[themeId]:null;
      const targetGroup=theme?.group||(groups[event.detail]?event.detail:null);
      const outside=member!=='overview'&&targetGroup&&targetGroup!==member;
      setOutsideGroup(Boolean(outside));
      if(outside){
        setOpen(true);
        return;
      }
      if(theme){
        if(groups[theme.group]){setGroup(theme.group);setDomain('all');}
        setMentionOpen(false);
        setMessages(previous=>({...previous,[theme.group]:[...previous[theme.group],{id:`theme-${themeId}-${Date.now()}`,sender:'MES助理',kind:'assistant',theme:themeId,text:`【提醒主题 · ${theme.title}】`}]}));
      }else if(event.detail&&groups[event.detail]){setGroup(event.detail);setDomain("all");setMentionOpen(false);}
      setOpen(true);
    };
    window.addEventListener('mes-chat-open',openChat);
    return ()=>window.removeEventListener('mes-chat-open',openChat);
  },[member]);
  // 页面内 AI 核对块「交责任岗核对」联动：在对应协作群生成核对任务消息。
  useEffect(()=>{
    const onTask=event=>{
      const {group:targetGroup,title,source,suggestion,role}=event.detail||{};
      const gid=groups[targetGroup]?targetGroup:group;
      setGroup(gid);
      setDomain('all');
      setOpen(true);
      setMessages(previous=>({...previous,[gid]:[...previous[gid],{
        id:`ai-task-${Date.now()}`,sender:'MES助理',kind:'assistant',
        aiReview:{title,source,suggestion,role},
        text:`【AI 核对任务 · ${title}】已按页面核对建议生成，请${role||'责任岗'}核对后采纳。`
      }]}));
    };
    window.addEventListener('mes-chat-task',onTask);
    return ()=>window.removeEventListener('mes-chat-task',onTask);
  },[group]);
  useEffect(()=>{
    const current=String(route).replace(/^#/,'');
    setDomain('all');
    if(/^(finance|settlement|sales-settlement|payment|invoice|invoicing|tax-comparison|costing|cost-|expense|mobile-expense|cash-|mobile-cash|bill-tracking|bank-account|foreign-currency|period-)/.test(current)) setGroup('finance');
    else if(/^(engineering|product-specification|spec-entry|customer-engineering|drawing-spec|process-route|material-substitution)/.test(current)) setGroup('engineering');
    else if(/^(tooling|mold|mobile-mold)/.test(current)) setGroup('tooling');
    else if(/^(equipment|energy|meter|maintenance|mobile-repair|device-sync|terminal-version|terminal-sync)/.test(current)) setGroup('equipment');
    else if(/^(people|payroll|personnel|payslip|employee-qualification|mobile-payroll)/.test(current)) setGroup('people');
    else if(/^(document|mobile-document|knowledge|wiki|controlled-output|output-history|report-preview|report-output)/.test(current)) setGroup('document');
    else if(/^(management|operations|improvement|mobile-improvement|delivery-risk|exposure-review|aluminium-exposure|fund-plan|aluminium-risk)/.test(current)) setGroup('management');
    else if(/^(sales|order|quotation|quote|demand-conversion|customer-demand|customer-confirm)/.test(current)) setGroup('sales');
    else if(/^(production|recovery-execution|recovery-scheduling|actual-observation|shop|reporting|work-report|report-amend|shift|labor-entry|dispatch|planning|schedule|scheduling|resource-load|mobile-tasks|mobile-task-handoff)/.test(current)) setGroup('production');
    else if(/^(quality|inspection|complaint|mobile-inspection)/.test(current)) setGroup('quality');
    else if(/^(purchase|procurement|supplier|subcontract|aluminium-exchange|mobile-approval-view-demo)/.test(current)) setGroup('purchasing');
    else if(/^(warehouse|inventory|stocktake|blind-stocktake|shipping|transport|freight-handoff|delivery-return|cross-device-handoff|mobile-receiving|mobile-pick)/.test(current)) setGroup('warehouse');
    setMentionOpen(false);
  },[route]);
  useEffect(()=>{if(open&&messagesArea.current) messagesArea.current.scrollTop=messagesArea.current.scrollHeight;},[open,group,messages]);
  // 面板贴合视口高度后，窗口尺寸变化会改变可视区，保持在最新一条消息贴底。
  useEffect(()=>{
    if(!open)return;
    const stick=()=>{const area=messagesArea.current;if(area)area.scrollTop=area.scrollHeight;};
    stick();
    window.addEventListener('resize',stick);
    return ()=>window.removeEventListener('resize',stick);
  },[open]);
  // 切群 / 切侧栏视图后回到底部，避免换群停在上一群滚动位置。
  useEffect(()=>{if(open&&messagesArea.current) messagesArea.current.scrollTop=messagesArea.current.scrollHeight;},[group,sideView]);
  const [attachments,setAttachments]=useWorkspaceState('mes-chat-attachments',{});
  const pickFiles=(kind,files)=>{
    if(!files||!files.length)return;
    const picked=[...files];
    const room=remaining=>Math.max(0,4-kindCount({...attachments},group)-((attachments[group]||[]).length));
    setAttachments(previous=>({...previous,[group]:[...(previous[group]||[]),...picked.slice(0,Math.max(0,4-(previous[group]||[]).length))]}));
  };
  const attachInput=useRef(null);
  // 分阶段应答：预设问题（信息齐全）→ M1 承接 +2s 调研指示 +3s 结果；
  // 非预设问题 → M1 承接 +2s 反问 → 客户任意回复（随答即认）→ 3s 执行结果。
  // 结果形态三种：text 直答 / file 产出文件 / folder 产出目录；任务卡场景走 card。
  // 追加消息：同 id 只留一条。回执既由本地提交写入、又由交接记录补回，两路合流时必须幂等，
  // 否则同一条回执会渲染两次（React 重复 key，客户看到两条一样的回执）。
  const appendMessage=(targetGroup,message)=>setMessages(previous=>{
    const current=previous[targetGroup]||[];
    if(current.some(item=>item.id===message.id))return previous;
    return {...previous,[targetGroup]:[...current,message]};
  });
  appendMessageRef.current=appendMessage; // 供真实 IM 订阅回调追加消息
  // 交接记录：本群 @ 就落在本群；@ 的是别的岗位同事，就定向落到该岗位的协作群，不在本群广播。
  const createHandoffs=(people,text,stamp)=>{
    const created=people.map((person,index)=>{
      const targetGroup=groupOfRole(person.role);
      return {
        id:`ho-${stamp}-${index}`,
        from:meName, fromLabel:meLabel||'当前登录人',
        to:person.name, toLabel:staffLabel(person.name),
        group:targetGroup, fromGroup:group,
        scope:targetGroup===group?'same':'cross',
        text, at:stamp, replied:false
      };
    });
    const next=[...handoffs,...created];
    setHandoffs(next);
    writeHandoffs(next);
    created.forEach(item=>{
      const targetName=chatGroupName[item.group]||'对应协作群';
      appendMessage(group,{
        id:`${item.id}-notice`, sender:'MES助理', kind:'assistant', handoffNotice:true,
        text:item.scope==='same'
          ? `已交接给 ${item.toLabel}。对方打开协同对话会看到「@ 你的交接」提醒，回执会回到这个群的原话题下。`
          : `已交接给 ${item.toLabel}（${targetName}）。这条定向到${targetName}，不在本群广播；对方回执后，回执显示在${targetName}的原话题下。`
      });
    });
  };
  const send=()=>{
    const value=text.trim();
    const pending=(attachments[group]||[]);
    if(!value&&!pending.length)return;
    const stamp=Date.now();
    const isAssistant=value.includes('@MES助理');
    // @ 识别：手打「@张工」就算，不要求带「(计划)」后缀；不在本群的同事也要能认出来（跨群交接）。
    const mentionedStaff=[...value.matchAll(/@([^\s@，。！？、]+)/g)].map(hit=>hit[1])
      .map(tag=>tag.replace(/[(（].*?[)）]$/,''))
      .filter(name=>name&&!/^MES/i.test(name))
      .map(name=>staff.find(item=>item.name===name))
      .filter(Boolean)
      .filter((item,index,list)=>list.findIndex(other=>other.name===item.name)===index);
    const isColleague=mentionedStaff.length>0;    const own={id:`${stamp}-own`,sender:'我',author:meLabel||'我',text:value||'（附件）',kind:isAssistant?'request':isColleague?'mention':'person',files:pending};
    const current=String(route).replace(/^#/,'');
    // 退款按单号分流：无单号只问不答，有单号才核，查不到标待核。
    const refundAsk=group==='finance'&&/退款/.test(value);
    const docNo=(value.match(/(?:XS|SK|TK|JS|FH)-\d{4}-\d{3}/)||[])[0]||null;
    // 没有预置台账：任何单号都只能回「查不到、待核」，不许给「已退款」结论。
    const refundUnknown=refundAsk&&Boolean(docNo);
    const refundNoDoc=refundAsk&&!docNo;
    const orderDelivery=group==='sales'&&/订单.*(交付|发货)/.test(value)&&current==='order-journey';
    const qualityStatus=group==='quality'&&/(来料|批次|检验).*(情况|结果|进度|怎样|如何)/.test(value)&&current==='quality-journey';
    const purchaseDelivery=group==='purchasing'&&/(采购|到货).*(情况|进度|怎样|如何)/.test(value)&&current==='purchase-journey';
    const warehouseDelivery=group==='warehouse'&&/(发货|交付|运输).*(情况|进度|怎样|如何)/.test(value)&&current==='warehouse-journey';
    const arrangeDelivery=isAssistant&&group==='sales'&&/(安排|帮我|办理)/.test(value)&&value.includes('第二批');
    const drawingTask=isAssistant&&group==='engineering'&&/(安排|帮我|办理)/.test(value)&&value.includes('图纸');
    const requestedTons = arrangeDelivery ? readRequestedTons(value) : null;
    // 没有「本页固定那一张订单」：草稿只按本次申请数量出，交期、收货方、可发量都要与订单原件核对，
    // 所以这里只校验「有没有写数量」，不再拿任何假设的计划量去卡客户。
    const orderIssue=null;
    const deliveryIssue = !arrangeDelivery ? null
      : requestedTons === null || requestedTons <= 0 ? '请明确填写本次发货数量，例如「第二批发货 3 吨」。' : null;
    const blockReason=orderIssue||deliveryIssue;
    const taskCard=arrangeDelivery&&!blockReason?'delivery':drawingTask&&!blockReason?'drawing':null;
    appendMessage(group,own);
    setText('');
    setAttachments(previous=>({...previous,[group]:[]}));
    if(!isAssistant){
      if(mentionedStaff.length)createHandoffs(mentionedStaff,value,stamp);
      // 真实 IM：真人发的文本 concurrently 投递到对应真实群（@ 同事的交接仍走本地会话逻辑）。
      // 未映射的群或后端不可用时静默降级，不打断视觉稿演示。
      if(value&&imClientRef.current&&imStatus==='ready'){
        imClientRef.current.sendMessage({
          conversationId:group, senderId:imSelfRef.current, kind:'text',
          body:value, clientMsgId:`im-${stamp}-${group}`,
        }).catch(()=>{/*离线/未建群：仅本地会话*/});
      }
      return;
    }
    if(blockReason){appendMessage(group,{id:`${stamp}-reply`,sender:'MES助理',kind:'assistant',orderIssue:orderIssue||undefined,deliveryIssue:deliveryIssue||undefined,text:orderIssue?'这次请求的订单和本页不是同一张，我先不出草稿。':deliveryIssue?'本次发货数量还需要确认，我先不出草稿。':blockReason});return;}
    const micro=isAssistant?microFunctions.find(fn=>fn.pattern.test(value)):null;
    const scriptKey=micro?'micro':taskCard?taskCard:refundNoDoc?'refundAsk':refundUnknown?'refundUnknown':orderDelivery?'orderDelivery':qualityStatus?'qualityStatus':purchaseDelivery?'purchaseDelivery':warehouseDelivery?'warehouseDelivery':null;
    const mkResult=(script,extra={})=>({id:`${stamp}-result-${Math.random().toString(36).slice(2,7)}`,sender:'MES助理',kind:'assistant',...(script.resultKind==='card'?{taskCard:script.card,requestedTons}:{taskCard:null}),...extra,
      text:script.resultKind==='card'?`已按「理解 → 查清 → 办理 → 协同 → 写回」完成核对，任务卡草稿已生成，请确认转待办：`:script.result,
      ...(script.resultKind==='file'?{resultFiles:script.resultFiles}:{}),
      ...(script.resultKind==='folder'?{resultFolder:script.resultFolder}:{})});
    if(scriptKey){
      const script=scriptKey==='micro'?micro:assistantScripts[scriptKey];
      // M1 理解承接
      appendMessage(group,{id:`${stamp}-m1`,sender:'MES助理',kind:'assistant',text:script.m1});
      // 2s 后调研指示（打字状态）
      setTimeout(()=>{
        appendMessage(group,{id:`${stamp}-research`,sender:'MES助理',kind:'assistant',typing:true,text:script.research});
        // 再 3s 后出结果
        setTimeout(()=>{
          setMessages(previous=>({...previous,[group]:previous[group].filter(m=>m.id!==`${stamp}-research`)}));
          appendMessage(group,mkResult(script,{...(script.resultKind==='card'?{requestedTons}:{}),...(scriptKey==='refundAsk'?{awaitReply:true,awaitStamp:`${stamp}`}:{})}));
        },3000);
      },2000);
      return;
    }
    // 命中提醒主题：直接给结论与口径，并给一个可点的页面定位（不再空转反问）
    const themeId=isAssistant?matchTheme(value):null;
    if(themeId){
      const theme=reminderThemes[themeId];
      appendMessage(group,{id:`${stamp}-theme`,sender:'MES助理',kind:'assistant',themeLink:{href:theme.anchor,label:'去这一页看'},text:`【提醒 · ${theme.title}】${theme.points.slice(0,3).join('；')}。要针对某一单，把单号一起发我。`});
      return;
    }
    // 非预设：M1 承接 + 2s 后反问；等客户任意回复后再执行 3s 出结果
    const fb=fallbackByGroup[group]||fallbackByGroup.finance;
    appendMessage(group,{id:`${stamp}-m1`,sender:'MES助理',kind:'assistant',text:'收到。先按这一段常见口径核；要针对某一单，请把单号一起发我。'});
    setTimeout(()=>{
      appendMessage(group,{id:`${stamp}-ask`,sender:'MES助理',kind:'assistant',awaitReply:true,awaitStamp:`${stamp}`,text:fb.question});
    },2000);
  };
  // 客户对反问的任意回复（随答即认）→ 3s 执行结果
  useEffect(()=>{
    const list=messages[group]||[];
    const last=list[list.length-1];
    if(!last||!isMineMessage(last)||last.kind!=='person')return;
    const ask=[...list].reverse().find(m=>m.awaitReply&&m.id===(m.awaitStamp?m.awaitStamp:''));
    const askMsg=[...list].reverse().find(m=>m.awaitReply);
    if(!askMsg)return;
    const askIdx=list.indexOf(askMsg);
    const answered=list.slice(askIdx+1).some(m=>isMineMessage(m));
    if(!answered)return;
    // 标记已答，避免重复触发
    if(askMsg.resolved)return;
    const lastAsk=list.slice(askIdx+1).filter(m=>isMineMessage(m)).at(-1);
    // 追问里带了单号，说明是能按单回答的问题——交给脚本路径，别用兜底话抢答（否则会答成「没有单号」）。
    if(lastAsk&&/(?:XS|SK|TK|JS|FH)-\d{4}-\d{3}/.test(lastAsk.text||'')){
      setMessages(previous=>({...previous,[group]:previous[group].map(m=>m.id===askMsg.id?{...m,awaitReply:false,resolved:true}:m)}));
      return;
    }
    setMessages(previous=>({...previous,[group]:previous[group].map(m=>m.id===askMsg.id?{...m,awaitReply:false,resolved:true}:m)}));
    const fb=fallbackByGroup[group]||fallbackByGroup.finance;
    appendMessage(group,{id:`${askMsg.id}-work`,sender:'MES助理',kind:'assistant',typing:true,text:'正在按您确认的范围核对相关资料……'});
    setTimeout(()=>{
      setMessages(previous=>({...previous,[group]:previous[group].filter(m=>m.id!==`${askMsg.id}-work`)}));
      appendMessage(group,{id:`${askMsg.id}-result`,sender:'MES助理',kind:'assistant',text:fb.result,...(fb.resultKind==='file'?{resultFiles:fb.resultFiles}:{}),...(fb.resultKind==='folder'?{resultFolder:fb.resultFolder}:{})});
    },3000);
  },[messages,group]);
  // 交接落到群里之后：接收方要能看到「原话题」，发起方要能看到「回执」。
  // messages 不落盘（换登录人就是整页重建），所以按交接记录逐条补回来，id 固定，补过就不再补。
  useEffect(()=>{
    const related=handoffs.filter(item=>item.group===group);
    if(!related.length)return;
    setMessages(previous=>{
      const current=previous[group]||[];
      const ids=new Set(current.map(message=>message.id));
      const add=[];
      related.forEach(item=>{
        const involved=item.to===meName||item.from===meName;
        if(involved&&!ids.has(`${item.id}-src`)){
          add.push({id:`${item.id}-src`,sender:item.fromLabel,kind:'mention',handoffId:item.id,handoffSrc:true,handoffFrom:chatGroupName[item.fromGroup]||'协作群',handoffAt:item.at,text:item.text});
        }
        if(item.replied&&!ids.has(`${item.id}-receipt`)){
          add.push({id:`${item.id}-receipt`,sender:item.toLabel,kind:'receipt',handoffId:item.id,handoffReceipt:true,handoffAt:item.repliedAt,text:item.replyText||'已核对'});
        }
      });
      if(!add.length)return previous;
      return {...previous,[group]:[...current,...add]};
    });
  },[group,handoffs,meName]);
  // 排程台采纳后的通报：在计划相关协作群发一条结构化结果，同时定向交接给责任岗（复用三向交接）。
  // 只在「采纳后」触发，执行过程中的探索不发群——避免刷屏。
  useEffect(()=>{
    const onSchedule=event=>{
      const detail=event.detail||{};
      const gid=groups[detail.group]?detail.group:'production';
      setGroup(gid);
      setDomain('all');
      setSideView('groups');
      setOutsideGroup(false);
      setOpen(true);
      setMentionOpen(false);
      const stamp=Date.now();
      const id=`sched-${stamp}`;
      setMessages(previous=>({...previous,[gid]:[...(previous[gid]||[]),{
        id, sender:'MES助理', kind:'assistant', scheduleNotice:true,
        schedTitle:detail.title||'排程方案',
        schedDraft:detail.draftId||'',
        text:`${detail.summary||''}`
      }]}));
      if(detail.toRole){
        const person=staff.find(item=>item.role===detail.toRole);
        if(person){
          const record={
            id:`${id}-ho`, from:meName, fromLabel:meLabel||'计划员',
            to:person.name, toLabel:staffLabel(person.name),
            group:gid, fromGroup:gid, scope:'same',
            text:`排程草案 ${detail.draftId||''}：${(detail.summary||'').slice(0,60)}`,
            at:stamp, replied:false
          };
          setHandoffs(previous=>{const next=[...previous,record];writeHandoffs(next);return next;});
          setMessages(previous=>({...previous,[gid]:[...(previous[gid]||[]),{
            id:`${id}-notice`, sender:'MES助理', kind:'assistant', handoffNotice:true,
            text:`已定向给 ${staffLabel(person.name)}。对方在协同对话顶部会看到「@ 你的交接」提醒，回执会回到这条通报下。`
          }]}));
        }
      }
    };
    window.addEventListener('mes-chat-schedule',onSchedule);
    return ()=>window.removeEventListener('mes-chat-schedule',onSchedule);
  },[meName,meLabel]);

  // 回执：在原话题下提交，写回同一条交接记录；发起方下次打开该群能看到回执。
  const submitReceipt=handoffId=>{
    const target=handoffs.find(item=>item.id===handoffId);
    if(!target)return;
    const reply=(receiptDrafts[handoffId]||'').trim()||'已核对，处理结果我会在原话题继续跟进。';
    const next=handoffs.map(item=>item.id===handoffId?{...item,replied:true,replyText:reply,repliedAt:Date.now(),repliedBy:meLabel||'当前登录人'}:item);
    setHandoffs(next);
    writeHandoffs(next);
    setReceiptDrafts(previous=>({...previous,[handoffId]:''}));
    appendMessage(target.group,{id:`${handoffId}-receipt`,sender:meLabel||'当前登录人',kind:'receipt',handoffId,handoffReceipt:true,handoffAt:Date.now(),text:reply});
  };
  // 顶部提醒：只提醒「@ 我且还没回执」的，回执后自动消失。
  const handoffInbox=handoffs.filter(item=>item.to===meName&&!item.replied);
  // 定向可见：交接原话题与回执只对发起方/接收方显示。消息现在落盘了（sqlite），
  // 不过滤的话同群第三人也能读到别人之间的交接——这就不是「定向」了。
  const canSeeHandoff=item=>Boolean(item)&&(item.to===meName||item.from===meName);
  const visibleMessages=(messages[group]||[]).filter(message=>!message.handoffId||canSeeHandoff(handoffs.find(item=>item.id===message.handoffId)));
  const pendingByGroup=Object.fromEntries(Object.entries(groups).map(([id])=>[id,handoffInbox.filter(item=>item.group===id).length]));
  const jumpToHandoff=item=>{
    setGroup(groups[item.group]?item.group:group);
    setDomain('all');
    setSideView('groups');
    setOutsideGroup(false);
    setOpen(true);
    setMentionOpen(false);
  };
  // 演示前清场：对话回到初始一句话，交接与回执全部清掉（本地 + sqlite 一起清）。
  const resetConversation=()=>{
    setMessages(Object.fromEntries(Object.entries(groups).map(([id,item])=>[id,[...item.initial]])));
    setHandoffs([]);
    setReceiptDrafts({});
    setOutsideGroup(false);
    resetChatState();
  };
  const visibleGroups=joinedGroups.filter(([id])=>domain==='all'||id===domain);
  const memberOptions=[['overview','协作群总览'],['finance','结算会计'],['engineering','产品工程师']];
  return <div className="mes-chat-root">
    {!open&&<button className="mes-chat-launch" type="button" onClick={()=>setOpen(true)} aria-label="打开 MES 协同对话">协同对话 <span>消息</span></button>}
    {open&&<aside className={`mes-chat-panel${sideOpen ? ' is-side-open' : ''}`} aria-label="MES 协同对话">
      <header className="mes-chat-head"><button type="button" className="mes-chat-side-toggle" aria-label="展开或收起群列表" aria-pressed={sideOpen} onClick={()=>setSideOpen(v=>!v)}><Chats size={18} weight={sideOpen?'fill':'regular'}/></button><div><strong>{groups[group].name}（{activeMembers.length}） <span title={imStatus==='ready'?`真实 IM 通道 · 本机身份 ${imSelfRef.current}`:'后端不可用，本地会话模式'} style={{fontSize:11,fontWeight:400,padding:'2px 7px',borderRadius:10,marginLeft:6,background:imStatus==='ready'?'#1a7f37':'#888',color:'#fff',verticalAlign:'middle'}}>{imStatus==='ready'?'真实 IM':'本地会话'}</span></strong><small>{activeMembers.join('、')}</small></div><button type="button" aria-label="收起对话" onClick={()=>setOpen(false)}>−</button></header>
      <div className="mes-chat-body">
        <div className="mes-chat-side">
          <nav className="mes-chat-side-fn" aria-label="面板功能">
            <button type="button" className={sideView==='groups'?'is-on':''} aria-pressed={sideView==='groups'} aria-label="我加入的群" title="我加入的群" onClick={()=>setSideView('groups')}><Chats size={18} weight={sideView==='groups'?'fill':'regular'}/></button>
            {sideFunctions.map(fn=><button type="button" key={fn.id} className={sideView===fn.id?'is-on':''} aria-pressed={sideView===fn.id} aria-label={fn.label} title={fn.label} onClick={()=>setSideView(sideView===fn.id?'groups':fn.id)}><fn.Icon size={18} weight={sideView===fn.id?'fill':'regular'}/></button>)}
          </nav>
          <div className="mes-chat-side-list" role="listbox" aria-label="群与联系人">
            {sideView==='groups'&&<>
              <button type="button" className="mes-chat-side-item mes-chat-assistant" onClick={()=>{insertMention('MES 助理');setSideView('groups');}} title="在当前群 @MES 助理提问">
                <span className="mes-chat-avatar is-bot" aria-hidden="true">MES</span>
                <span className="mes-chat-side-text"><strong>MES 助理</strong><small>机器人 · 点击 @ 提问</small></span>
              </button>
              <span className="mes-chat-side-caption">我加入的群</span>
              {visibleGroups.map(([id,item])=><button type="button" key={id} role="option" aria-selected={group===id} className={`mes-chat-side-item${group===id?' is-active':''}`} onClick={()=>{setGroup(id);setOutsideGroup(false);setMentionOpen(false);setSideOpen(false);}}>
                <span className="mes-chat-side-glyph" aria-hidden="true">{item.name.replace('协作群','').slice(0,2)}</span>
                <span className="mes-chat-side-text"><strong>{item.name}</strong><small>{item.context}</small></span>{pendingByGroup[id]>0&&<b className="mes-chat-side-badge" title={`${pendingByGroup[id]} 条待回执`}>{pendingByGroup[id]}</b>}
              </button>)}
              {visibleGroups.length===0&&<p className="mes-chat-side-empty">当前领域没有已加入的群</p>}
            </>}
            {sideView==='identity'&&<>
              <span className="mes-chat-side-caption">查看身份</span>
              {memberOptions.map(([id,label])=><button type="button" key={id} className={`mes-chat-side-item${member===id?' is-active':''}`} onClick={()=>{setMember(id);setDomain('all');setOutsideGroup(false);setMentionOpen(false);setSideView('groups');}}>
                <span className="mes-chat-side-glyph" aria-hidden="true">{label.slice(0,2)}</span>
                <span className="mes-chat-side-text"><strong>{label}</strong><small>{id==='overview'?'全部协作群视角':'仅显示该岗位加入的群'}</small></span>
              </button>)}
              <span className="mes-chat-side-caption">常用问法</span>
              <button type="button" className="mes-chat-side-item" onClick={resetConversation} title="清空对话与交接记录，回到初始状态">
                <span className="mes-chat-side-glyph" aria-hidden="true">清空</span>
                <span className="mes-chat-side-text"><strong>重置对话</strong><small>{storeInfo.source==='sqlite'?'清空本机 sqlite 里的记录':'清空浏览器当前记录'}</small></span>
              </button>
            </>}
            {sideView==='domain'&&<>
              <span className="mes-chat-side-caption">业务领域</span>
              <button type="button" className={`mes-chat-side-item${domain==='all'?' is-active':''}`} onClick={()=>{setDomain('all');setSideView('groups');}}>
                <span className="mes-chat-side-glyph" aria-hidden="true">全部</span>
                <span className="mes-chat-side-text"><strong>全部已加入群</strong><small>不按领域筛选</small></span>
              </button>
              {joinedGroups.map(([id,item])=><button type="button" key={id} className={`mes-chat-side-item${domain===id?' is-active':''}`} onClick={()=>{setDomain(id);setSideView('groups');}}>
                <span className="mes-chat-side-glyph" aria-hidden="true">{item.name.replace('协作群','').slice(0,2)}</span>
                <span className="mes-chat-side-text"><strong>{item.name}</strong><small>{item.context}</small></span>{pendingByGroup[id]>0&&<b className="mes-chat-side-badge" title={`${pendingByGroup[id]} 条待回执`}>{pendingByGroup[id]}</b>}
              </button>)}
            </>}
            {sideView==='members'&&<>
              <span className="mes-chat-side-caption">{groups[group].name} · 群成员</span>
              {activeMembers.length<=2&&<span className="mes-chat-side-caption" role="status">岗位与人员的映射还没有建立（账号未关联员工），暂不列具体成员。</span>}
              {activeMembers.map(name=><button type="button" key={name} className="mes-chat-side-item" onClick={()=>{insertMention(name);setSideView('groups');}} title={`在输入框 @${name.replace(/\s/g,'')}`}>
                <span className="mes-chat-side-glyph" aria-hidden="true">{name.replace('MES 助理','MES').slice(0,2)}</span>
                <span className="mes-chat-side-text"><strong>{name.includes('(')?name.slice(0,name.indexOf('(')):name}</strong><small>{name==='MES 助理'?'机器人 · 点击 @ 提问':name==='我'?`${meLabel} · 当前登录身份`:`${name.slice(name.indexOf('(')+1,-1)} · 点击 @ 该成员`}</small></span>
              </button>)}
            </>}
          </div>
        </div>
        <div className="mes-chat-main">
          {outsideGroup&&<p className="mes-chat-notice" role="status">当前身份未加入提醒所属的协作群。</p>}
          {handoffInbox.length>0&&<div className="mes-chat-inbox" aria-label="交给我的交接">
            <p><strong>有 {handoffInbox.length} 条 @ 你的交接</strong>（回执后自动消失）</p>
            {handoffInbox.map(item=><button type="button" key={item.id} onClick={()=>jumpToHandoff(item)}>
              <span>{item.fromLabel} · {chatGroupName[item.group]||'协作群'}</span>
              <em>{(item.text.replace(/@[^\s@]+/g,'').trim()||item.text).slice(0,18)}</em>
              <b>去处理</b>
            </button>)}
          </div>}
          <div className="mes-chat-context-line" title={groups[group].context}><span>所属领域</span>{groups[group].context}<small>业务资料 · 各工作区资料请分别核对 · 记录存于{storeInfo.source==='sqlite'?'本机 sqlite .data/chat.sqlite':'浏览器本地存储'}</small></div>
          <div ref={messagesArea} className="mes-chat-messages" role="log" aria-label="群聊消息" aria-live="polite">{visibleMessages.map(message=>{const mine=message.sender==='我'&&(!message.author||message.author===meLabel);const who=message.sender==='MES助理'?'MES助理':message.sender==='我'?(message.author||'我'):message.sender;return <article className={`mes-chat-message ${mine?'is-own':''}`} key={message.id}><span className="mes-chat-avatar" aria-hidden="true">{who==='MES助理'?'MES':who.slice(0,1)}</span><div><small>{who}{message.handoffSrc?(' · 交接原话题 · 来自 '+message.handoffFrom+' · '+(message.handoffAt?stampTime(message.handoffAt):'')):message.handoffReceipt?(' · 回执 · '+(message.handoffAt?stampTime(message.handoffAt):'')):message.kind==='mention'?' · 已交接给同事':message.kind==='request'?' · 助理分析':''}</small><div className={`mes-chat-bubble${message.typing?' is-typing':''}`}><p>{message.typing?<span className="mes-chat-typing"><i/><i/><i/></span>:message.scheduleNotice?<><strong>【排程通报 · {message.schedTitle}】</strong>{message.schedDraft&&<span>（草案 {message.schedDraft}）</span>}<br/>{message.text}</>:message.text}</p>{message.themeLink&&<a className="mes-chat-theme-link" href={message.themeLink.href} onClick={()=>setOpen(false)}>{message.themeLink.label} ›</a>}{message.handoffSrc&&(()=>{const record=handoffs.find(item=>item.id===message.handoffId);return <div className="mes-chat-receipt-box">{record&&record.replied?<p className="mes-chat-receipt-done">已回执：{record.replyText}</p>:record&&record.to===meName?<><label htmlFor={`receipt-${message.id}`}>回执（写回这条原话题，发起方能看到）</label><input id={`receipt-${message.id}`} value={receiptDrafts[message.handoffId]||''} onChange={event=>setReceiptDrafts(previous=>({...previous,[message.handoffId]:event.target.value}))} placeholder="写一句处理结果，例如：数量已核对，差 20 支待补"/><button type="button" className="mes-chat-receipt-send" onClick={()=>submitReceipt(message.handoffId)}>发送回执</button></>:<p className="mes-chat-receipt-wait">已交接给 {record?record.toLabel:'同事'}，等对方回执。</p>}</div>;})()}{message.resultFolder&&<div className="mes-chat-result-folder"><Paperclip size={14}/><span title={friendlyFolder(message.resultFolder)}>{friendlyFolder(message.resultFolder)}</span><button type="button" className="mes-chat-result-open" aria-expanded={openResult===`${message.id}-folder`} onClick={()=>setOpenResult(v=>v===`${message.id}-folder`?null:`${message.id}-folder`)}>{openResult===`${message.id}-folder`?'收起说明':'打开归档位置'}</button></div>}{openResult===`${message.id}-folder`&&<div className="mes-chat-file-preview"><strong>归档位置 · 目录</strong><p>原型不连接本机文件系统，归档目录里的扫描件与交接单没有随原型提供；上面气泡里的核对结论取自本地会话。</p><a className="button secondary" href={resultTarget(message.resultFolder)}>去{resultTargetLabel(message.resultFolder)}看完整记录 →</a></div>}{message.resultFiles&&message.resultFiles.length>0&&<div className="mes-chat-bubble-files">{message.resultFiles.map((name,index)=><button type="button" className="mes-chat-attachment-chip is-clickable" key={`${message.id}-rf-${index}`} aria-expanded={openResult===`${message.id}-rf-${index}`} onClick={()=>setOpenResult(v=>v===`${message.id}-rf-${index}`?null:`${message.id}-rf-${index}`)}>{String(name).endsWith('.pdf')||String(name).endsWith('.docx')||String(name).endsWith('.xlsx')?<Paperclip size={14}/>:<ImageIcon size={14}/>}{name}</button>)}</div>}{String(openResult||'').startsWith(message.id+'-rf-')&&(()=>{const idx=Number(String(openResult).split('-rf-').pop()),name=message.resultFiles?.[idx];return <div className="mes-chat-file-preview"><strong>文件 · {name}</strong><p>原件没有随原型提供。这份文件的结论已写在上方气泡里，可到对应工作区核对原文与版本。</p><a className="button secondary" href={resultTarget(name)}>去{resultTargetLabel(name)}查看完整记录 →</a></div>;})()}{(message.files||[]).length>0&&<div className="mes-chat-bubble-files">{message.files.map((file,index)=><span className="mes-chat-attachment-chip" key={`${message.id}-${index}`}>{String(file.type||'').startsWith('image/')?<ImageIcon size={14}/>:<Paperclip size={14}/>}{file.name}</span>)}</div>}{message.aiReview&&<AiReviewTaskCard className="mes-chat-aireview" title={message.aiReview.title} role={message.aiReview.role||'责任岗'} source={message.aiReview.source} suggestion={message.aiReview.suggestion} dense/>}{message.theme&&reminderThemes[message.theme]&&<div className="mes-chat-theme"><ul>{reminderThemes[message.theme].points.map(point=><li key={point}>{point}</li>)}</ul><a href={reminderThemes[message.theme].anchor}>完整规则见 {reminderThemes[message.theme].anchor} 页面 →</a></div>}{message.refund&&<div className="mes-chat-task"><strong>退款核对任务 · 页面查看</strong><ol><li>已接收：核对订单退款情况</li><li>分析：当前对话缺少退款单和实际收款记录</li><li>结果待核：无法判断是否退款</li></ol><p>下一步：请财务在收付款工作区选择退款单和原收款记录核对。</p></div>}{message.orderDelivery&&<div className="mes-chat-task"><strong>订单交付跟进</strong><p>下一步：仓储核对第二批发货安排，销售跟进客户交期；实际签收情况待核对。</p><a href="#order-batch-review-demo">查看分批交付资料 →</a></div>}{message.qualityStatus&&<div className="mes-chat-task"><strong>来料质量跟进</strong><p>下一步：仓储核对隔离情况，质量负责人查看处置；处置和库存状态仍待确认。</p><a href="#quality-journey">查看来料质量跟进 →</a></div>}{message.purchaseDelivery&&<div className="mes-chat-task"><strong>分批到货跟进</strong><p>下一步：采购向供应商确认后续到货时间，仓储核对已到货数量。</p><a href="#purchase-delivery-demo">查看分批催交 →</a></div>}{message.warehouseDelivery&&<div className="mes-chat-task"><strong>发货与运输跟进</strong><p>下一步：发货员核对发货单，物流调度查看运输和签收资料。</p><a href="#transport-handoff-demo">查看运输交接 →</a></div>}{message.taskCard&&(()=>{const card=taskCards[message.taskCard];const confirmed=confirmedTasks.find(task=>task.id===message.id);return <div className={`mes-chat-taskcard${confirmed?' is-confirmed':''}`}><header><strong>办理任务 · {card.title}</strong><span className="task-state">{confirmed?'已转待办 · 待责任岗办理':'草稿待确认'}</span></header><div className="task-knowledge">知识依据：<a href={card.article?`#knowledge-wiki?article=${card.article}`:'#knowledge-wiki'} title={card.article?`打开知识库文章 ${card.article}`:'打开知识库目录'}>{card.knowledge}</a></div><ol className="task-plan">{card.plan.map(step=><li key={step}>{step}</li>)}</ol><div className="task-draft"><strong>草稿预览</strong><p>{typeof card.draft==='function'?card.draft(message.requestedTons):card.draft}</p></div><footer><button type="button" className="task-confirm" onClick={()=>confirmTask(message,card)}>确认转待办</button>{confirmed&&<span className="task-confirm-done">已转待办</span>}<small>{card.evidence}</small><a className="task-workbench-link" href="#workbench" onClick={navigateWithState?event=>navigateWithState(event,'#workbench'):undefined}>去我的工作查看待办 →</a></footer></div>})()}{message.deliveryIssue&&<div className="mes-chat-task"><strong>数量核对提示</strong><p>{message.deliveryIssue}</p></div>}{message.orderIssue&&<div className="mes-chat-task"><strong>订单核对提示</strong><p>{message.orderIssue}</p></div>}</div></div></article>})}</div>
          <div className="mes-chat-compose">
            {mentionOpen&&<div className="mes-chat-mention" role="group" aria-label="选择当前群成员">{mentionMembers.map(member=><button key={member} type="button" onClick={()=>insertMention(member)}>{member}</button>)}{mentionMembers.length===0&&<p role="status">当前群没有匹配的成员</p>}</div>}
            <div className="mes-chat-compose-label"><label htmlFor="mes-chat-input">输入消息</label><span className="mes-chat-compose-chips"><button type="button" onClick={()=>{setText(previous=>/@\S*$/.test(previous)?previous:`${previous}${previous&&!/\s$/.test(previous)?' ':''}@`);setMentionOpen(true);document.getElementById('mes-chat-input')?.focus();}} title="输入 @ 提及成员或 MES 助理">@ 成员</button><button type="button" onClick={()=>setText(group==='finance'?'@MES助理 退款了吗？':group==='engineering'?'@MES助理 图纸版本是什么？':'@MES助理 ')} title="一键 @MES 助理提问">@MES助理</button></span></div>
            <div className="mes-chat-input-shell">
              <textarea id="mes-chat-input" rows="3" value={text} onChange={event=>{const value=event.target.value;setText(value);setMentionOpen(/@[^\s@]*$/.test(value));}} onKeyDown={event=>{if(event.key==='Escape'&&mentionOpen){event.stopPropagation();setMentionOpen(false);}else if(event.key==='Enter'&&!event.shiftKey&&!event.nativeEvent.isComposing){event.preventDefault();if(mentionOpen){if(mentionMembers.length)insertMention(mentionMembers[0]);}else send();}}} placeholder="输入消息，或 @MES助理 提问"/>
              <span className="mes-chat-inline-tools">
                <input ref={attachInput} id="mes-chat-attachment-input" type="file" multiple className="mes-chat-file-input" onChange={event=>pickFiles('file',event.target.files)}/>
                <button type="button" title="发送文件" aria-label="发送文件" onClick={()=>attachInput.current?.click()}><Paperclip size={17}/></button>
                <button type="button" title="发送图片" aria-label="发送图片" onClick={()=>{const input=document.getElementById('mes-chat-image-input');input?.click();}}><ImageIcon size={17}/></button>
                <input id="mes-chat-image-input" type="file" accept="image/*" multiple className="mes-chat-file-input" onChange={event=>{pickFiles('image',event.target.files);event.target.value='';}}/>
                <button type="button" className="mes-chat-inline-send" disabled={!text.trim()&&!(attachments[group]||[]).length} onClick={send} title="发送（Enter）" aria-label="发送"><PaperPlaneTilt size={16}/></button>
              </span>
            </div>
            {(attachments[group]||[]).length>0&&<div className="mes-chat-attachment-row">{attachments[group].map((file,index)=><span className="mes-chat-attachment-chip" key={`${file.name}-${index}`}>{String(file.type||'').startsWith('image/')?<ImageIcon size={14}/>:<Paperclip size={14}/>}{file.name}<button type="button" aria-label={`移除 ${file.name}`} onClick={()=>setAttachments(previous=>({...previous,[group]:previous[group].filter((_,i)=>i!==index)}))}>×</button></span>)}</div>}
          </div>
        </div>
      </div>
    </aside>}
  </div>;
}
