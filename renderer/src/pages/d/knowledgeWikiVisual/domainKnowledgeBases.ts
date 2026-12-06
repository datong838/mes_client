// @ts-nocheck — 视觉稿移植（九十节）
// 领域知识库 + 受控案例库（W-L1 按《受控Wiki文章模板》字段重组升级）：
// 库内容分 6 类 category：term=术语/对象、sop=SOP、policy=参数/政策解释、faq=例外FAQ、case=经验案例、training=岗位培训。
// 每篇文章升级为 { code:{库号}-ART-{序号}, title, category, owner, version, status, sourcePage, points }；
// points 原句逐字保留（一字不改，源自各域原型源码真实边界句/流程句）。
// sourcePage 为原句所在业务页面的路由 hash（均在 App.jsx 真实注册）。
// 库级字段：kind = domain|role|case；领域库/案例库 status:'approved'；mounts=挂载本库的岗位库（正文不复制只引用）。
// status:'draft' 的未批准草稿不进入 AI 有效规范检索（视觉形态演示，每批库各标 1 篇）。
export const domainKnowledgeBases = {
  'KB-D01': {
    id: 'KB-D01', name: '销售订单领域知识库', domain: 'sales', kind: 'domain',
    mounts: ['KB-R01', 'KB-R02', 'KB-R03'], status: 'approved', version: 'v1',
    articles: [
      { code: 'D01-ART-001', title: '分批交付边界', category: 'policy', owner: '销售主管', version: 'v1', status: 'approved', sourcePage: '#order-journey',
        points: ['分批 ≠ 拆单：XS-2026-018 仍是同一张销售订单，只按交付批次拆分，不拆成两张订单、不重新计价。', '已交付 ≠ 已收款：批次发出即进入交付跟踪，财务按实收吨数确认收入；未交付的批次不产生应收。', '改期 ≠ 改价：延期只改交期与数量排产，单价 29,500 CNY/吨 与税率保持不变。'] },
      { code: 'D01-ART-002', title: '订单确认与核准责任', category: 'policy', owner: '销售主管', version: 'v1', status: 'approved', sourcePage: '#order-lifecycle',
        points: ['修改分批会撤下这些本轮核准，不借旧批准套新计划。', '本次确认不替代后续事项的当前核准。', '候选量的相等只说明本次算术相等。'] },
      { code: 'D01-ART-003', title: '确认资格边界', category: 'faq', owner: '销售主管', version: 'v1', status: 'draft', sourcePage: '#customer-engineering',
        points: ['正式材料尚未供给，不能用候选计划填补。', '旧客户文件、历史application或原工程发布不授今天资格。工程、信用、容量与商业条款各自保独立责任。'] },
    ],
  },
  'KB-D02': {
    id: 'KB-D02', name: '产品工程领域知识库', domain: 'engineering', kind: 'domain',
    mounts: ['KB-R04', 'KB-R05'], status: 'approved', version: 'v1',
    articles: [
      { code: 'D02-ART-001', title: '工程包发布与修订边界', category: 'policy', owner: '工艺负责人', version: 'v1', status: 'approved', sourcePage: '#engineering-bundle',
        points: ['发布 ≠ 已生效：正式发布仍需核当前客户条件及全部依据，之后才交计划等岗位使用。', '修订 ≠ 原单作废：修改保留原版记录，改内容须新组包；原单不因修订而作废。', '路线、用料、规格和质量要求各自有原版，整包审核通过后才能另行发布。'] },
      { code: 'D02-ART-002', title: '规格草稿与图纸对照', category: 'term', owner: '产品工程师', version: 'v1', status: 'draft', sourcePage: '#engineering-change',
        points: ['评审案例 · 与当前规格草稿无自动关联，查看不代表批准。', '已有合法主档可直接编规格，不强制先把所有基础资料重新建立；技术草稿后续仍需ENG02整包发布。'] },
      { code: 'D02-ART-003', title: '工程变更步骤效力', category: 'sop', owner: '工艺负责人', version: 'v1', status: 'approved', sourcePage: '#engineering-change',
        points: ['预览、应用、规则出版和实际消费不是一个按钮；每一步的授权和效力分别核。', '三份独立本地实际字节档；不是把今天来源重拼成旧批准。'] },
    ],
  },
  'KB-D03': {
    id: 'KB-D03', name: '计划生产领域知识库', domain: 'planning', kind: 'domain',
    mounts: ['KB-R06', 'KB-R07', 'KB-R08', 'KB-R09'], status: 'approved', version: 'v1',
    articles: [
      { code: 'D03-ART-001', title: '齐套与排程办理边界', category: 'policy', owner: '计划员', version: 'v1', status: 'approved', sourcePage: '#production-sources',
        points: ['办理边界，查看不会生成生产单或下达派工。', '路线步骤不代表已经完成。', '检验缺源、版本变化或批准撤销等案例，不会生成新批准，也不会重置历史。'] },
      { code: 'D03-ART-002', title: '派工交接与工序产出', category: 'faq', owner: '计划员', version: 'v1', status: 'draft', sourcePage: '#dispatch-commitments',
        points: ['沿箭头看前序职责；各工序重复的100支不能相加成300支产出。计划结束不等实际交接。', '这是独立原释放的阅读结果，完整性只限所列范围，不能授予现场开工权。'] },
    ],
  },
  'KB-D04': {
    id: 'KB-D04', name: '质量客诉领域知识库', domain: 'quality', kind: 'domain',
    mounts: ['KB-R10', 'KB-R11'], status: 'approved', version: 'v1',
    articles: [
      { code: 'D04-ART-001', title: '客诉处理职责边界', category: 'policy', owner: '质量负责人', version: 'v1', status: 'approved', sourcePage: '#quality-case',
        points: ['当前质量牵头，销售对外答复、仓储退回、质量放行和财务退款各自走原权限，不由客诉关案代办。', '本例独立既存原件，不把本页新稿靠开关变成已经批准。'] },
      { code: 'D04-ART-002', title: '完成证据与范围授权', category: 'case', owner: '质量负责人', version: 'v1', status: 'draft', sourcePage: '#quality-case',
        points: ['原件只属于客诉A的包装纠正措施，证明实际完成时间为16:00。不能用于新措施或其他客诉；计划措施没有实际完成时间。', '请求数组不是范围授权；服务须重核真实完整集合，不能任选有效几项绕过未完成项。'] },
      { code: 'D04-ART-003', title: '检验取证边界', category: 'sop', owner: '检验员/化验员', version: 'v1', status: 'approved', sourcePage: '#inspection',
        points: ['办理前了解全程各岗职责、所需资料和完成结果；未知分支不会跳过原尝试取证。'] },
    ],
  },
  'KB-D05': {
    id: 'KB-D05', name: '模具领域知识库', domain: 'tooling', kind: 'domain',
    mounts: ['KB-R12'], status: 'approved', version: 'v1',
    articles: [
      { code: 'D05-ART-001', title: '寿命与交接边界', category: 'policy', owner: '模具管理员', version: 'v1', status: 'approved', sourcePage: '#tooling-custody',
        points: ['模具寿命剩余次数 2,000 次（累计 8,000 / 参考 10,000），达到参考值前安排磨损检查；交接≠责任转移，试模≠资格确认。', '记录已发生使用与逐metric原量；缺期初累计不补0，棒数不当次数。'] },
      { code: 'D05-ART-002', title: '维修复验与资格恢复', category: 'sop', owner: '模具管理员', version: 'v1', status: 'draft', sourcePage: '#tooling-lifecycle',
        points: ['计划批准不等开工；完工可以失败或不完整，不自动授资格。', '既有复验/验收属于同maintenance；本次只恢复资格，不清hold或开机。', '退役保原责任；再评估只回待资格，不能直接ready。'] },
      { code: 'D05-ART-003', title: '验收与保管', category: 'training', owner: '模具管理员', version: 'v1', status: 'approved', sourcePage: '#tooling-lifecycle',
        points: ['先登记模具资料，再办理首次验收与保管交接。', '试模和保证资料尚未齐全，需补充后继续验收。', '查看维修记录并办理复验，恢复使用资格另行确认。'] },
    ],
  },
  'KB-D10': {
    id: 'KB-D10', name: '设备能源领域知识库', domain: 'equipment', kind: 'domain',
    mounts: ['KB-R21', 'KB-R22'], status: 'approved', version: 'v1',
    articles: [
      { code: 'D10-ART-001', title: '设备定义与投用边界', category: 'policy', owner: '维修员/设备主管', version: 'v1', status: 'approved', sourcePage: '#equipment',
        points: ['发布定义 ≠ 已投用：SB-2026-701 的设备定义已发布，投用仍单独办理；发布记录不能当作设备已可开工。', '登记资源 ≠ 实际空闲：生产资源登记后实际状态仍为 unknown；不因登记资源就写 idle 或 ready。', '计划容量 ≠ 现实占用：容量与日历是计划约束；现实 hold 不因发表容量而清除，也不据此推定已占用多少。'] },
      { code: 'D10-ART-002', title: '能源计量原值边界', category: 'term', owner: '能源管理员', version: 'v1', status: 'approved', sourcePage: '#energy-metering',
        points: ['换表不改旧读数：换表时旧表 BC-2026-A 的终值 110 与新表 BC-2026-B 的初值 5 各自保留；两表累计值不能直接相减，用量按各自时段分别形成。', '真实 0 ≠ 缺数：已确认的 0 kWh 是真实事实，不等于未知；后继正式分摊须有正量。', '缺读不插值：DL-2026-1009 缺中间原值时回到原观察补 110 并独立确认，不按时长插值，也不按今日倍率乘总差。'] },
      { code: 'D10-ART-003', title: '维修完修边界', category: 'faq', owner: '维修员/设备主管', version: 'v1', status: 'draft', sourcePage: '#equipment-maintenance',
        points: ['完修 ≠ 复机：WX-2026-801 已提交完工，设备资格与实际占用仍另行核对；完修记录不能作为排产或开机依据。', '备件未到不记完修：WX-2026-807 材料来源缺页，工单保持维修中，不记完成、不改保养计划日期。', '维修费与能源读数各自独立：费用源未读取时不显示 0 元；本页不产生能耗读数，也不代能源计量岗确认用量。'] },
    ],
  },
  'KB-D11': {
    id: 'KB-D11', name: '平台治理领域知识库', domain: 'platform', kind: 'domain',
    mounts: ['KB-R23', 'KB-R24'], status: 'approved', version: 'v1',
    articles: [
      { code: 'D11-ART-001', title: '账号授权显示边界', category: 'faq', owner: '系统管理员', version: 'v1', status: 'draft', sourcePage: '#account-access',
        points: ['以下选择只改变显示，不采纳建议、不打开办理表单，也不代表已保存草稿。'] },
      { code: 'D11-ART-002', title: '主档导入用途边界', category: 'policy', owner: '系统管理员', version: 'v1', status: 'approved', sourcePage: '#master-imports',
        points: ['先看所需原件、每一步责任和后继办理；路线不代表已经执行。', '读取、编制与执行用途分别核对；岗位权限不能代替独立批准。', '以下选择只改变对照显示，不采纳建议、不预览，也不代表批次已经提交。'] },
      { code: 'D11-ART-003', title: '规则草稿治理边界', category: 'policy', owner: '文控员/审阅人', version: 'v1', status: 'approved', sourcePage: '#rule-drafts',
        points: ['切换只阅读本地情形，不授真实权限、不撤销实际能力，也不把查询当治理执行。', '核本族真实定义、能力采纳、算法、原件及当前版本。查阅不生成报告或批准，不把规则族名称直接当数据库大类。', '范围按原定义用途解释；空维也须整个声明范围获权，不能把权限角色当员工或班组。保存范围不表示已经发布。'] },
    ],
  },
  'KB-C03': {
    id: 'KB-C03', name: '受控经验案例库', domain: 'improvement', kind: 'case',
    mounts: ['KB-R11', 'KB-R25'], status: 'approved', version: 'v1',
    articles: [
      { code: 'C03-ART-001', title: '措施完成与独立验证', category: 'case', owner: '质量负责人', version: 'v1', status: 'approved', sourcePage: '#improvement-cases',
        points: ['措施完成 ≠ 独立验证：申报完成只表示本岗已记录实际结果，不写原域状态，也不等于通过独立验证。', '由当前实际负责人送验，冻结全部当前措施、最新实际结果、领域关联和指标，不是百分比100就能通过。'] },
      { code: 'C03-ART-002', title: '送验输入完整性与关闭边界', category: 'faq', owner: '厂长/经营管理', version: 'v1', status: 'draft', sourcePage: '#improvement-cases',
        points: ['必需措施 / 领域当前原结果 / 同口径指标 / 旧义务全部核齐。缺源、未知、超预算和无权不能写成"不适用"。', '以上为当前计划的措施，实际完成与证据另核。', '本周期有通过验证原件/尚未通过独立验证；关闭仍需另核。'] },
      { code: 'C03-ART-003', title: '查阅与接责边界', category: 'training', owner: '厂长/经营管理', version: 'v1', status: 'approved', sourcePage: '#improvement-journey',
        points: ['查看已有批准固定绑定的具体稿件、报告、依赖及时窗；查阅不生成批准。', '邀约不是接责，本人决定后才切换。', '展开准确原结果身份和当前效力三条标准；不执行车次关闭。'] },
    ],
  },
};
