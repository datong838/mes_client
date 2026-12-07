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
import {useWorkspaceState,useWorkspaceNavigationState,useWorkspaceSnapshot} from '../../../pages/d/customerDemand/WorkspaceSession';
import {reminderThemes} from './reminderThemes';
import {staff, readLogin, staffLabel} from '../../../lib/loginSession';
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
  finance:{name:'财务协作群',roles:['ROLE-17','ROLE-18','ROLE-19','ROLE-02'],context:'结算与收付款资料',initial:[{id:1,sender:'苏晴(结算)',text:'退款情况需要核对原收款和退款记录。',kind:'person'}]},
  engineering:{name:'工程协作群',roles:['ROLE-04','ROLE-05','ROLE-06'],context:'图纸、规格与工艺资料',initial:[{id:2,sender:'刘洋(产品工程)',text:'产品图纸和规格版本需要一起核对。',kind:'person'}]},
  sales:{name:'销售协作群',roles:['ROLE-01','ROLE-03','ROLE-02'],context:'客户需求、报价与订单资料',initial:[{id:3,sender:'王芳(跟单)',text:'客户订单的交期需要继续核对。',kind:'person'}]},
  production:{name:'生产协作群',roles:['ROLE-06','ROLE-07','ROLE-08','ROLE-09'],context:'生产任务、工序与现场记录',initial:[{id:4,sender:'周敏(班组)',text:'开工前请核对设备和材料准备。',kind:'person'}]},
  quality:{name:'质量协作群',roles:['ROLE-10','ROLE-11','ROLE-15'],context:'检验批次、隔离与处置资料',initial:[{id:5,sender:'郑洁(检验)',text:'来料批次的检验记录请质量岗位查看。',kind:'person'}]},
  purchasing:{name:'采购协作群',roles:['ROLE-13','ROLE-14','ROLE-15'],context:'采购申请、供应商报价与到货资料',initial:[{id:6,sender:'许亮(采购)',text:'后续批次的到货时间需要向供应商确认。',kind:'person'}]},
  warehouse:{name:'仓储协作群',roles:['ROLE-15','ROLE-16'],context:'收货、库存与发货资料',initial:[{id:7,sender:'曹颖(仓管)',text:'到货后请核对收货单和实际数量。',kind:'person'}]},
  tooling:{name:'模具协作群',roles:['ROLE-12','ROLE-21'],context:'模具交接、试模与维护资料',initial:[{id:8,sender:'何军(模具)',text:'模具交接前请核对编号和当前位置。',kind:'person'}]},
  equipment:{name:'设备能源协作群',roles:['ROLE-21','ROLE-22'],context:'设备状态、维修与能源计量资料',initial:[{id:9,sender:'谢刚(设备)',text:'设备维修后请核对复验与现场状态。',kind:'person'}]},
  people:{name:'人事薪资协作群',roles:['ROLE-20','ROLE-08'],context:'人员任职、考勤与薪资资料',initial:[{id:10,sender:'韩梅(人事)',text:'岗位变更资料请相关人员核对。',kind:'person'}]},
  document:{name:'文件协作群',roles:['ROLE-23','ROLE-24','ROLE-04'],context:'受控文件、岗位知识与输出资料',initial:[{id:11,sender:'高翔(文控)',text:'作业文件请核对版本及适用岗位。',kind:'person'}]},
  management:{name:'经营协作群',roles:['ROLE-25','ROLE-06','ROLE-19'],context:'经营指标、风险与改进资料',initial:[{id:12,sender:'刘大海(厂长)',text:'交付指标与改善措施请分别核对。',kind:'person'}]},
};
const groups = Object.fromEntries(Object.entries(baseGroups).map(([id, item]) => {
  const people = rosterOf(item.roles);
  return [id, {...item, people, members: ['我', ...people, 'MES 助理'].join('、'), count: people.length + 2}];
}));
// 旧存档里可能还有改名前的厂长显示名；读取时只改显示名，不动正文、回执或时间。
const renameLegacySender = sender => sender === '徐海(厂长)' ? '刘大海(厂长)' : sender;

const secondBatchPlannedTons = 8;
// 第二批次所属订单：草稿、单号守卫、任务卡回写都从这里取，避免三处各写一个单号。
const secondBatchOrder = 'XS-2026-018';
const kindCount=(previous,group)=>(previous[group]||[]).length;

// 预设应答剧本：M1 理解承接 →（可选 M2 反问）→ M2/M3 执行 → 结果。
// 预设问题信息齐全：M1 → 调研 2s → 结果（简单直答 / 文件产出 / 目录产出三种形态）。
// 非预设问题：M1 → 反问 2s → 客户任意回复 → 执行 3s → 按群产出结果（演示稿：随答即认）。
const assistantScripts={
  // 退款三态：没单号先问、有单号有回执才给结论、单号查不到就标待核。
  // 原来只问一句「退款了吗」就直接答「已退款」，客户会把它当成某一笔的系统结论（复审助手第 2 条）。
  refundAsk:{m1:'收到，这事得按具体的某一笔查：请给我订单号、收款单号或退款单号。',research:'正在确认要查哪一笔退款……',resultKind:'text',result:'我先不下结论：没有单号，任何「已退款」都可能答错单。如果您问的是本案例的订单 XS-2026-018，它的退款单是 TK-2026-051、金额 4,200 元（示例数据，仅供对照，不代表您要查的那一笔）。把单号给我，我按那一笔核台账和银行回单。'},
  refund:{m1:'收到，我按这张单核退款：先查订单台账与收付款记录，再对照退款单和银行回单。',research:'正在查询订单 XS-2026-018 的收付款与退款回执……',resultKind:'text',result:'核对完成（示例数据）：订单 XS-2026-018 尾款 4,200 元，退款单 TK-2026-051 于 11 月 12 日提交，11 月 14 日银行已退回客户原付款账户，状态=已退款；收款记录与退款单金额一致。以上为演示用合成回执，实际以银行流水与退款单原件为准。'},
  refundUnknown:{m1:'收到，我先按这个单号找回执。',research:'正在查询该单号的退款与银行回执……',resultKind:'text',result:'结果=待核：这个单号在本稿没有预置退款单或银行回单，我无法确认是否已退。请核对单号，或提供退款单／银行回执后再核；在此之前不下「已退款」结论。'},
  orderDelivery:{m1:'收到，我先查这张订单的分批交付台账，再核对第二批发货安排与运输状态。',research:'正在查询订单 XS-2026-018 分批交付与运输记录……',resultKind:'text',result:'查证完成：订单 XS-2026-018 共 20 吨，第一批 12 吨已于 11 月 6 日签收；第二批 8 吨已完成拣配、待发运，承运与到货窗口正常，无延误风险。第二批安排无需调整。'},
  qualityStatus:{m1:'收到，我来查这批合成收货的检验记录、隔离状态与处置结论。',research:'正在查询批次 SH-2026-FOLLOW-01 检验与隔离处置记录……',resultKind:'file',result:'查证完成：批次 SH-2026-FOLLOW-01 来料检验不合格，已隔离。处置建议：退货供应商并补采 300 千克，隔离与处置单已同步质量负责人。检验明细我整理成了文件：',resultFiles:['来料检验报告_SH-2026-FOLLOW-01.pdf']},
  purchaseDelivery:{m1:'收到，我核对采购单的到货节奏与供应商确认记录。',research:'正在查询采购单 CG-2026-027 到货与催交记录……',resultKind:'text',result:'核对完成：采购单 CG-2026-027 共 500 千克，首批 300 千克已验收入库；余 200 千克供应商已确认 11 月 20 日前到货，催交记录已留痕。到货后我会提醒仓储核对数量。'},
  warehouseDelivery:{m1:'收到，我查这批成品的发货单、运输交接与签收记录。',research:'正在查询批次 FG-2026-031 发货与运输签收记录……',resultKind:'folder',result:'查证完成：批次 FG-2026-031 共 60 支已全部发运，运输交接单与签收回单齐全。发货明细、运输交接与签收扫描件已按日期归档到本地目录，可随时调阅：',resultFolder:'/Users/ddt/Documents/MES/发货归档/FG-2026-031/'},
  drawing:{m1:'收到，我按工程包边界先核对图纸版本与变更段，再预填升版申请。',research:'正在核对图纸 A-01-03 版本记录与工程包 KB-D02 边界……',resultKind:'card',card:'drawing'},
  delivery:{m1:'收到，我按知识库 KB-D01 的分批交付边界核对第二批安排，并预填发货通知。',research:'正在核对订单分批边界与第二批计划 8 吨……',resultKind:'card',card:'delivery'},
};
// 方向A · REAL 案例小微功能剧本：@MES助理 触发关键词即执行的现场小功能（完整产出）。
const microFunctions=[
  {key:'reconDiff',pattern:/(对账|差异).*(列|表|梳理)|把.*对账/,title:'对账差异列表',m1:'收到，我来把双方账目拉出来对差异：先取我方台账，再对照对方回执，输出差异清单。',research:'正在比对 11 月双方台账……',resultKind:'file',result:'对账完成：共 34 笔，一致 31 笔，差异 3 笔——①FP-2026-0778 金额差 252.72 元（我方按实发 12 吨、对方按发票 11.988 吨，磅差）；②委外费 2,790 元对方未挂（发票未开，挂待开票）；③退货 -1,540 元双方科目挂反（对方挂收入冲、我方挂销售退回）。差异明细整理成了文件：',resultFiles:['11月对账差异清单_34笔.xlsx']},
  {key:'changeImpact',pattern:/变更.*影响|改单.*影响|影响.*梳理/,title:'变更影响梳理',m1:'收到，我来梳理这次变更的上下游影响：订单→工程→排产→交付→结算五段全查。',research:'正在沿业务链追踪变更影响……',resultKind:'text',result:'影响梳理完成：XS-2026-018 第二批改期 11-28→12-05，共影响 4 处——①排产：W48 台班 2 个顺延至 W49（1# 线产能不冲突，模具窗口仍可用）；②拣配：PJ-2026-118 放行单需重开（有效期 7 天将过期）；③运输：安通物流提货窗需改约（原 11-28，改约费 0，提前 72h 通知即可）；④结算：预计开票顺延 7 天，价税金额不变。建议：今日内完成②③，排产我在计划群同步。'},
  {key:'batchTrace',pattern:/追溯|批次.*链|查.*批次/,title:'批次追溯链',m1:'收到，我沿批次链查：来料→生产→检验→出库→签收，把这条链完整拉出来。',research:'正在拉取批次 FG-2026-031 全链路记录……',resultKind:'text',result:'追溯完成：FG-2026-031（60 支）全链 5 段齐——①来料：铝棒批 L-1107-01/02（供方华东铝业，炉号与材质单一致）；②生产：1# 挤压线 W47 周三班，班组 B-2，模具 M-A01-02；③检验：首件+抽检合格（QS-11-15-08），氧化膜厚 11.9-12.4μm；④出库：CK-11-12-07 十托 60 支；⑤签收：客户 11-14 回签 8 托，短少 2 托已立案追承运（SP-11-15-01）。链路无断点，质量与数量凭证齐。'},
  {key:'exposure',pattern:/敞口|铝价.*快照|风险敞口/,title:'铝价敞口快照',m1:'收到，我按当前在手订单与采购锁价算敞口快照。',research:'正在归集在手订单与锁价采购……',resultKind:'text',result:'敞口快照（11-16）：在手未结算销售 46 吨，其中锁价 38 吨（按报价期铝价 19,850），未锁 8 吨（XS-2026-018 第二批按交货月定价）；对应采购锁价 35 吨。净敞口 = 46-38 + 8 未锁采购缺口 ≈ +3 吨多头（铝价涨有利）。按今日长江现货 19,920（+70），浮动盈亏约 +210 元。建议：8 吨交货月定价部分若担心下跌可做均价约束采购，反之持有。'},
  {key:'remainder',pattern:/余量|剩余量/,title:'生产余量处理',m1:'收到，我先查这张生产单的计划量、已报工量和余量，再核对原关闭额度能不能直接重开。',research:'正在核对工序 CG-60 挤压的计划量、报工量与关闭额度……',resultKind:'text',result:'核对完成：余量 40 支可继续，1 项需先拆——①数量：工序 CG-60 挤压计划 100 支、已完成 60 支，余 40 支；②额度：原关闭额度与可处理余量未分开，直接重开会把已完成的 60 支一并带回；③重开范围：只对未发生的 40 支生效，已完成 60 支与旧预约保留原编号不动。建议：先拆未发生余量再提交重开，重开后由计划员重新排程。'},
  {key:'materialReturn',pattern:/退料|余料|退库/,title:'同单余料退库',m1:'收到，我核对这次退料的量和去向：领料减实际耗用要对得上，去向不能直接回合格库。',research:'正在核对领料 1.02 吨、实际耗用与余料 2 根……',resultKind:'text',result:'核对完成：可登记退料，1 处需回勾——①数量：生产订单 A 余料 2 根（6063 铝棒），与领料 1.02 吨减实际耗用一致，无多退；②去向：退入原料待检隔离位，不直接回合格库；③前置：原受领记录已到，退料量尚未与报工行勾对。建议：先登记 2 根入隔离位，再由仓管回勾报工行；质量判定前不动用。'},
  {key:'subcontractReturn',pattern:/委外.*(回收|进度|批次)|分次回收/,title:'委外分次回收',m1:'收到，我按委外加工单核对分次回收：首批验收状态、在外待回数量、加工费能不能开票。',research:'正在核对委外加工单 WW-2026-018 的回收批次与质量状态……',resultKind:'text',result:'核对完成：第二批 40 支还在加工方手上，费用待回收后再核——①发出与回收：委外加工单 WW-2026-018（协议 XY-2026-018）发出 100 支，已回收 60 支，在外待回 40 支；②质量：第一批 60 支已到厂登记，数量与外观待质量岗位核对，待核不等于合格，也不计入可用库存；③费用：加工费按协议单价核对，第二批回收后合并开票，当前挂待开票。建议：先催第二批回收时间，到货后数量与质量一起核；第一批换棒的 2 支另记，不冲销原发出与回收数量。'},
  {key:'stocktakeReview',pattern:/盘点.*复盘|差异.*复盘/,title:'盘点差异复盘',m1:'收到，我把本次盘点差异按类归因，给出处理建议。',research:'正在归因盘点差异……',resultKind:'text',result:'复盘完成：差异 6 项 0.9 吨——①双记账 0.4 吨（DB-1107-03，已红冲闭环）；②待检仓归属 0.2 吨（质检未判，应挂待检而非合格库，已调整）；③车间在制盘点口径 0.15 吨（报工滞后，补录后平）；④破损待核 0.1 吨（HY-11-14-08 审批中）；⑤磅差 ±0.05 吨（正常范围）。结论：无真实盘亏，5 项已闭环/处理中，账实一致率 99.8%。'},
];
// 非预设：按群给一条反问 + 随答后的产出。
const fallbackByGroup={
  finance:{question:'这个问题我想先确认一下：您指的是哪张订单或哪笔收付款？提供单号或金额我就去查。',resultKind:'text',result:'先说明：没有单号或回执，我只能看到台账记要，不能当成某一笔的结论——这类答复算「待核」，不下已核对。给我订单号、收款单号或退款单号，我再按那一笔核。'},
  engineering:{question:'我先确认一下范围：是图纸版本、规格参数还是工艺路线方面的问题？',resultKind:'file',result:'好的，已按您指的范围核对完工程包：版本与规格记录一致，无待修订项。核对明细整理成了文件：',resultFiles:['工程包核对明细_A-01.pdf']},
  sales:{question:'我先确认一下：是哪个客户的订单，关注交付进度还是报价？',resultKind:'text',result:'好的，已核对完该客户的订单与报价记录：交付节奏正常、报价版本为最新，无待确认事项。'},
  production:{question:'我确认一下：是任务派工、报工记录还是现场异常方面的问题？',resultKind:'text',result:'好的，已核对完当班任务与报工记录：进度与计划一致，无异常待处理。'},
  quality:{question:'我确认一下：是哪个批次、来料还是过程检验的问题？',resultKind:'file',result:'好的，已按批次核对完检验记录：结论与处置状态明确，隔离已解除。检验明细见文件：',resultFiles:['检验核对记录.docx']},
  purchasing:{question:'我确认一下：是采购单到货、供应商报价还是对账方面的问题？',resultKind:'text',result:'好的，已核对完相关采购记录：到货与对账状态一致，无异常。'},
  warehouse:{question:'我确认一下：是收货、库存还是发运环节的问题？',resultKind:'folder',result:'好的，已核对完相关单据：收发存记录一致。相关单据已归档到本地目录：',resultFolder:'/Users/ddt/Documents/MES/仓储单据归档/'},
  tooling:{question:'我确认一下：是模具交接、试模还是维护记录的问题？',resultKind:'text',result:'好的，已核对完模具台账：编号、位置与状态一致，无待办。'},
  equipment:{question:'我确认一下：是设备状态、维修工单还是能源计量的问题？',resultKind:'text',result:'好的，已核对完设备与维修记录：复验通过、状态正常。'},
  people:{question:'我确认一下：是人员任职、考勤还是薪资核算的问题？',resultKind:'text',result:'好的，已核对完相关记录：数据一致，无异常。'},
  document:{question:'我确认一下：是受控文件版本、审阅流程还是岗位知识的问题？',resultKind:'file',result:'好的，已核对完受控文件台账：版本与适用岗位匹配。清单整理成了文件：',resultFiles:['受控文件核对清单.xlsx']},
  management:{question:'我确认一下：关注哪个经营指标或哪个风险事项？',resultKind:'text',result:'好的，已核对完经营看板：指标口径一致，风险事项均有责任人与措施。'},
};


function readRequestedTons(text) {
  const quantities = [...text.matchAll(/(-?\d+(?:\.\d+)?)\s*吨/g)];
  if (quantities.length !== 1 || /[＋+－−~～至到,，]\s*-?\d+(?:\.\d+)?\s*吨/.test(text)) return null;
  return Number(quantities[0][1]);
}

const taskCards={
  delivery:{title:'第二批发货安排',knowledge:'KB-D01 · 分批交付边界 · v1 已批准 · 文章 D01-ART-001',article:'D01-ART-001',anchor:'#order-journey',plan:['查清：核对 XS-2026-018 第二批 8 吨交付状态','草稿：预填发货通知单（数量/库位/收货方）','缺项：运输方式未选择'],draft:tons=>`发货通知草稿 · ${secondBatchOrder} 第二批 · 计划 ${secondBatchPlannedTons} 吨 / 本次申请 ${tons} 吨 · 待选运输方式`,evidence:'依据：知识库 KB-D01（分批交付边界 v1）与订单 XS-2026-018 分批交付页；发货草稿为业务资料预览，运输方式与实际签收待核对。'},
  drawing:{title:'图纸升版申请',knowledge:'KB-D02 · 工程包发布与修订边界 · v1 已批准 · 文章 D02-ART-001',article:'D02-ART-001',anchor:'#drawing-spec-demo',plan:['查清：核对铝型材 A-01 的图纸 A-01-03 第 3 版','草稿：预填升版申请（变更段：壁厚公差）','缺项：变更原因未填写'],draft:'升版申请 SG-2026-0xx · A-01-03 第 3 版 → 拟修订第 4 版 · 待变更原因',evidence:'依据：知识库 KB-D02（工程包发布与修订边界 v1）与图纸规格页；升版草稿为业务资料预览，变更原因与正式发布待人工确认。'},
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
      document:delivery?'XS-2026-018 · 第二批':'A-01-03 · 第 3 版',
      quantity:delivery?`${message.requestedTons} 吨`:'—',
      status:delivery?'待选运输方式':'待填写变更原因',
      nextRole:delivery?'客服跟单':'产品工程师', href:card.anchor,
    };
    setConfirmedTasks(tasks=>tasks.some(item=>item.id===task.id)?tasks:[...tasks,task]);
  }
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
    const refund=refundAsk&&Boolean(docNo)&&/^(XS-2026-018|TK-2026-051)$/.test(docNo);
    const refundUnknown=refundAsk&&Boolean(docNo)&&!refund;
    const refundNoDoc=refundAsk&&!docNo;
    const orderDelivery=group==='sales'&&/订单.*(交付|发货)/.test(value)&&current==='order-journey';
    const qualityStatus=group==='quality'&&/(来料|批次|检验).*(情况|结果|进度|怎样|如何)/.test(value)&&current==='quality-journey';
    const purchaseDelivery=group==='purchasing'&&/(采购|到货).*(情况|进度|怎样|如何)/.test(value)&&current==='purchase-journey';
    const warehouseDelivery=group==='warehouse'&&/(发货|交付|运输).*(情况|进度|怎样|如何)/.test(value)&&current==='warehouse-journey';
    const arrangeDelivery=isAssistant&&group==='sales'&&/(安排|帮我|办理)/.test(value)&&value.includes('第二批');
    const drawingTask=isAssistant&&group==='engineering'&&/(安排|帮我|办理)/.test(value)&&value.includes('图纸');
    const requestedTons = arrangeDelivery ? readRequestedTons(value) : null;
    // 单号守卫：请求里写了别的订单时，不能沿用本页订单出草稿，必须先让客户选定要办哪张单。
    const requestedOrder=(value.match(/XS-\d{4}-\d{3}/)||[])[0]||null;
    const orderIssue=arrangeDelivery&&requestedOrder&&requestedOrder!==secondBatchOrder
      ? `本次请求的是 ${requestedOrder}，当前办理的第二批属于 ${secondBatchOrder}（计划 ${secondBatchPlannedTons} 吨）。两张不是同一张订单，我不会沿用 ${secondBatchOrder} 出草稿。请从 ${requestedOrder} 的订单页重新发起，或明确说「按 ${secondBatchOrder} 办理第二批」。`
      : null;
    const deliveryIssue = !arrangeDelivery ? null
      : requestedTons === null || requestedTons <= 0 ? '请明确填写本次发货数量，例如「第二批发货 3 吨」。'
      : requestedTons > secondBatchPlannedTons ? `本次申请 ${requestedTons} 吨，超过第二批计划 ${secondBatchPlannedTons} 吨。请核对订单后重新填写数量。` : null;
    const blockReason=orderIssue||deliveryIssue;
    const taskCard=arrangeDelivery&&!blockReason?'delivery':drawingTask&&!blockReason?'drawing':null;
    appendMessage(group,own);
    setText('');
    setAttachments(previous=>({...previous,[group]:[]}));
    if(!isAssistant){
      if(mentionedStaff.length)createHandoffs(mentionedStaff,value,stamp);
      return;
    }
    if(blockReason){appendMessage(group,{id:`${stamp}-reply`,sender:'MES助理',kind:'assistant',orderIssue:orderIssue||undefined,deliveryIssue:deliveryIssue||undefined,text:orderIssue?'这次请求的订单和本页不是同一张，我先不出草稿。':deliveryIssue?'本次发货数量还需要确认，我先不出草稿。':blockReason});return;}
    const micro=isAssistant?microFunctions.find(fn=>fn.pattern.test(value)):null;
    const scriptKey=micro?'micro':taskCard?taskCard:refundNoDoc?'refundAsk':refund?'refund':refundUnknown?'refundUnknown':orderDelivery?'orderDelivery':qualityStatus?'qualityStatus':purchaseDelivery?'purchaseDelivery':warehouseDelivery?'warehouseDelivery':null;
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
      <header className="mes-chat-head"><button type="button" className="mes-chat-side-toggle" aria-label="展开或收起群列表" aria-pressed={sideOpen} onClick={()=>setSideOpen(v=>!v)}><Chats size={18} weight={sideOpen?'fill':'regular'}/></button><div><strong>{groups[group].name}（{activeMembers.length}）</strong><small>{activeMembers.join('、')}</small></div><button type="button" aria-label="收起对话" onClick={()=>setOpen(false)}>−</button></header>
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
                <span className="mes-chat-side-text"><strong>重置演示对话</strong><small>{storeInfo.source==='sqlite'?'清空本机 sqlite 里的记录':'清空浏览器当前记录'}</small></span>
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
          <div ref={messagesArea} className="mes-chat-messages" role="log" aria-label="群聊消息" aria-live="polite">{visibleMessages.map(message=>{const mine=message.sender==='我'&&(!message.author||message.author===meLabel);const who=message.sender==='MES助理'?'MES助理':message.sender==='我'?(message.author||'我'):message.sender;return <article className={`mes-chat-message ${mine?'is-own':''}`} key={message.id}><span className="mes-chat-avatar" aria-hidden="true">{who==='MES助理'?'MES':who.slice(0,1)}</span><div><small>{who}{message.handoffSrc?(' · 交接原话题 · 来自 '+message.handoffFrom+' · '+(message.handoffAt?stampTime(message.handoffAt):'')):message.handoffReceipt?(' · 回执 · '+(message.handoffAt?stampTime(message.handoffAt):'')):message.kind==='mention'?' · 已交接给同事':message.kind==='request'?' · 助理分析':''}</small><div className={`mes-chat-bubble${message.typing?' is-typing':''}`}><p>{message.typing?<span className="mes-chat-typing"><i/><i/><i/></span>:message.scheduleNotice?<><strong>【排程通报 · {message.schedTitle}】</strong>{message.schedDraft&&<span>（草案 {message.schedDraft}）</span>}<br/>{message.text}</>:message.text}</p>{message.themeLink&&<a className="mes-chat-theme-link" href={message.themeLink.href} onClick={()=>setOpen(false)}>{message.themeLink.label} ›</a>}{message.handoffSrc&&(()=>{const record=handoffs.find(item=>item.id===message.handoffId);return <div className="mes-chat-receipt-box">{record&&record.replied?<p className="mes-chat-receipt-done">已回执：{record.replyText}</p>:record&&record.to===meName?<><label htmlFor={`receipt-${message.id}`}>回执（写回这条原话题，发起方能看到）</label><input id={`receipt-${message.id}`} value={receiptDrafts[message.handoffId]||''} onChange={event=>setReceiptDrafts(previous=>({...previous,[message.handoffId]:event.target.value}))} placeholder="写一句处理结果，例如：数量已核对，差 20 支待补"/><button type="button" className="mes-chat-receipt-send" onClick={()=>submitReceipt(message.handoffId)}>发送回执</button></>:<p className="mes-chat-receipt-wait">已交接给 {record?record.toLabel:'同事'}，等对方回执。</p>}</div>;})()}{message.resultFolder&&<div className="mes-chat-result-folder"><Paperclip size={14}/><span title={friendlyFolder(message.resultFolder)}>{friendlyFolder(message.resultFolder)}</span><button type="button" className="mes-chat-result-open" aria-expanded={openResult===`${message.id}-folder`} onClick={()=>setOpenResult(v=>v===`${message.id}-folder`?null:`${message.id}-folder`)}>{openResult===`${message.id}-folder`?'收起说明':'打开归档位置'}</button></div>}{openResult===`${message.id}-folder`&&<div className="mes-chat-file-preview"><strong>归档位置 · 示例目录</strong><p>原型不连接本机文件系统，归档目录里的扫描件与交接单没有随原型提供；上面气泡里的核对结论取自本地样例。</p><a className="button secondary" href={resultTarget(message.resultFolder)}>去{resultTargetLabel(message.resultFolder)}看完整记录 →</a></div>}{message.resultFiles&&message.resultFiles.length>0&&<div className="mes-chat-bubble-files">{message.resultFiles.map((name,index)=><button type="button" className="mes-chat-attachment-chip is-clickable" key={`${message.id}-rf-${index}`} aria-expanded={openResult===`${message.id}-rf-${index}`} onClick={()=>setOpenResult(v=>v===`${message.id}-rf-${index}`?null:`${message.id}-rf-${index}`)}>{String(name).endsWith('.pdf')||String(name).endsWith('.docx')||String(name).endsWith('.xlsx')?<Paperclip size={14}/>:<ImageIcon size={14}/>}{name}</button>)}</div>}{String(openResult||'').startsWith(message.id+'-rf-')&&(()=>{const idx=Number(String(openResult).split('-rf-').pop()),name=message.resultFiles?.[idx];return <div className="mes-chat-file-preview"><strong>示例文件 · {name}</strong><p>原件没有随原型提供。这份文件的结论已写在上方气泡里，可到对应工作区核对原文与版本。</p><a className="button secondary" href={resultTarget(name)}>去{resultTargetLabel(name)}查看完整记录 →</a></div>;})()}{(message.files||[]).length>0&&<div className="mes-chat-bubble-files">{message.files.map((file,index)=><span className="mes-chat-attachment-chip" key={`${message.id}-${index}`}>{String(file.type||'').startsWith('image/')?<ImageIcon size={14}/>:<Paperclip size={14}/>}{file.name}</span>)}</div>}{message.aiReview&&<AiReviewTaskCard className="mes-chat-aireview" title={message.aiReview.title} role={message.aiReview.role||'责任岗'} source={message.aiReview.source} suggestion={message.aiReview.suggestion} dense/>}{message.theme&&reminderThemes[message.theme]&&<div className="mes-chat-theme"><ul>{reminderThemes[message.theme].points.map(point=><li key={point}>{point}</li>)}</ul><a href={reminderThemes[message.theme].anchor}>完整规则见 {reminderThemes[message.theme].anchor} 页面 →</a></div>}{message.refund&&<div className="mes-chat-task"><strong>退款核对任务 · 页面查看</strong><ol><li>已接收：核对订单退款情况</li><li>分析：当前对话缺少退款单和实际收款记录</li><li>结果待核：无法判断是否退款</li></ol><p>下一步：请财务在收付款工作区选择退款单和原收款记录核对。</p></div>}{message.orderDelivery&&<div className="mes-chat-task"><strong>订单交付跟进</strong><p>下一步：仓储核对第二批发货安排，销售跟进客户交期；实际签收情况待核对。</p><a href="#order-batch-review-demo">查看分批交付资料 →</a></div>}{message.qualityStatus&&<div className="mes-chat-task"><strong>来料质量跟进</strong><p>下一步：仓储核对隔离情况，质量负责人查看处置；处置和库存状态仍待确认。</p><a href="#quality-journey">查看来料质量跟进 →</a></div>}{message.purchaseDelivery&&<div className="mes-chat-task"><strong>分批到货跟进</strong><p>下一步：采购向供应商确认后续到货时间，仓储核对已到货数量。</p><a href="#purchase-delivery-demo">查看分批催交 →</a></div>}{message.warehouseDelivery&&<div className="mes-chat-task"><strong>发货与运输跟进</strong><p>下一步：发货员核对发货单，物流调度查看运输和签收资料。</p><a href="#transport-handoff-demo">查看运输交接 →</a></div>}{message.taskCard&&(()=>{const card=taskCards[message.taskCard];const confirmed=confirmedTasks.find(task=>task.id===message.id);return <div className={`mes-chat-taskcard${confirmed?' is-confirmed':''}`}><header><strong>办理任务 · {card.title}</strong><span className="task-state">{confirmed?'已转待办 · 待责任岗办理':'草稿待确认'}</span></header><div className="task-knowledge">知识依据：<a href={card.article?`#knowledge-wiki?article=${card.article}`:'#knowledge-wiki'} title={card.article?`打开知识库文章 ${card.article}`:'打开知识库目录'}>{card.knowledge}</a></div><ol className="task-plan">{card.plan.map(step=><li key={step}>{step}</li>)}</ol><div className="task-draft"><strong>草稿预览</strong><p>{typeof card.draft==='function'?card.draft(message.requestedTons):card.draft}</p></div><footer><button type="button" className="task-confirm" onClick={()=>confirmTask(message,card)}>确认转待办</button>{confirmed&&<span className="task-confirm-done">已转待办</span>}<small>{card.evidence}</small><a className="task-workbench-link" href="#workbench" onClick={navigateWithState?event=>navigateWithState(event,'#workbench'):undefined}>去我的工作查看待办 →</a></footer></div>})()}{message.deliveryIssue&&<div className="mes-chat-task"><strong>数量核对提示</strong><p>{message.deliveryIssue}</p></div>}{message.orderIssue&&<div className="mes-chat-task"><strong>订单核对提示</strong><p>{message.orderIssue}</p></div>}</div></div></article>})}</div>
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
