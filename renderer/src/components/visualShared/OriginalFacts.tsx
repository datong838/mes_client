// @ts-nocheck — 视觉稿通用件移植
import React from 'react';
import './originalFacts.css';

// 原记录要点：把技术字段先翻成中文事实，技术原文继续保留在下方折叠里。
// 只做展示，不读取、不保存、不改写任何业务记录。
const FIELD_LABELS = {
  id: '编号', key: '键', requestId: '请求编号', requestKey: '请求键', digest: '摘要值',
  businessDate: '业务日', occurredAt: '发生时刻', observedAt: '观察时刻', startedAt: '开始时刻',
  endedAt: '结束时刻', createdAt: '创建时刻', updatedAt: '更新时刻', clearedAt: '清空时刻',
  state: '状态', status: '状态', stage: '阶段', version: '版本', stateVersion: '状态版本', epoch: '约束水位',
  operator: '办理人', operatorName: '办理人', person: '人员', employee: '员工', employeeName: '员工',
  role: '岗位', duty: '职责', creator: '创建人', recorder: '记录人', approver: '审批人',
  quantity: '数量', uom: '单位', unit: '单位', amount: '金额', total: '合计', price: '单价',
  reason: '说明', note: '备注', message: '说明', purpose: '用途', scope: '范围',
  source: '来源', target: '去向', from: '原自', to: '转为',
  order: '订单', orderId: '订单编号', productionOrderId: '生产单', operation: '工序', workOrder: '工单',
  batch: '批次', batchId: '批次', warehouse: '仓库', location: '库位', custodyQuantity: '在手数量',
  material: '材料', product: '产品', customer: '客户', supplier: '供应商', partner: '往来方',
  method: '方法', standard: '标准', policy: '政策', result: '结果', outcome: '结果',
  receipt: '回执', receiptId: '回执编号', receipts: '回执', records: '记录', items: '明细',
  rows: '明细', lines: '行', entries: '条目', holds: '占用', holds_: '占用',
  payload: '业务内容', facts: '事实', checks: '核对项', issues: '问题', errors: '错误', warnings: '提示',
  canRead: '可读取', canWrite: '可办理', canRecord: '可登记', eligible: '可用', adoptedToCurrent: '采纳为当前',
  holdCount: '占用数', activeHoldCount: '活跃占用数', createdHoldCount: '新建占用数',
  observedState: '观察状态', actualState: '实际状态', productionOrder: '生产单', plan: '计划',
};

const VALUE_LABELS = {
  pending: '待处理', ready: '可办理', recorded: '已登记', known: '已确认', unknown: '未知',
  unknown_: '未知', active: '生效中', released: '已放行', approved: '已批准', rejected: '已退回',
  eligible: '可用', ineligible: '不可用', restricted: '读取受限', incomplete: '待补全',
  completed: '已完成', cancelled: '已取消', draft: '草稿', open: '开启', closed: '关闭',
  occupied: '有占用', idle: '空闲', true: '是', false: '否',
  in_progress: '办理中', submitted: '已提交', published: '已发布', dispatched: '已派工', confirmed: '已确认',
  verified: '已核对', settled: '已结算', retired: '已退役', sealed: '已封存', building: '编制中', live: '当前生效',
  revoked: '已撤销', expired: '已过期', generated: '已生成', processing: '处理中', failed: '已失败',
  succeeded: '成功', partial: '部分完成', normal: '正常', abnormal: '异常', on_hold: '暂缓',
};

const WORDS = {
  command: '命令', integrity: '完整性', signature: '签名', evidence: '证据', policy: '政策', collector: '采集人', reviewer: '审阅人', creator: '创建人', recorder: '记录人',
  operator: '办理人', approver: '审批人', caller: '调用方', identity: '身份', contract: '合同',
  definition: '定义', member: '成员', scope: '范围', period: '期间', window: '时窗', shift: '班次',
  equipment: '设备', mold: '模具', machine: '机台', premise: '前置', predecessor: '前序', successor: '后序',
  allocation: '分配', reservation: '预约', commitment: '承诺', handoff: '交接', delivery: '交付',
  payment: '付款', invoice: '票据', cost: '成本', price: '单价', total: '合计', tax: '税', currency: '币种',
  exchange: '汇率', settlement: '结算', payroll: '工资', commission: '提成', publication: '发布',
  reconciliation: '对账', notice: '通知', cancellation: '取消', ordinary: '普通', mixed: '混合', late: '迟到',
  fixed: '固定', service: '服务', acceptance: '验收', actual: '实际', planned: '计划', standard: '标准',
  method: '方法', inspect: '检验', quality: '质量', quantity: '数量', unit: '单位', av: '版本',
  instrument: '仪器', measurement: '测量', outcome: '结果', disposition: '处置', nonconformance: '不合格',
  rework: '返工', subcontract: '委外', dispatch: '派工', arrival: '到货', receiving: '收货',
  conversion: '转换', ledger: '台账', remainder: '余料', margin: '余量', dossier: '档案', archive: '档案',
  renewal: '续签', membership: '成员资格', assignment: '任职', organization: '组织', qualification: '资格',
  task: '任务', receipt: '回执', policy: '政策', revision: '修订', order: '订单', production: '生产',
  inspection: '检验', sampling: '采样', plan: '计划', current: '当前', source: '来源', state: '状态',
  version: '版本', count: '数量', name: '名称', code: '编码', type: '类型', id: '编号', digest: '摘要',
  at: '时刻', method: '方法', material: '材料', batch: '批次', hold: '占用', employee: '员工', person: '人员',
  role: '岗位', quantity: '数量', amount: '金额', result: '结果', status: '状态', message: '说明', reason: '原因',
  note: '备注', started: '开始', ended: '结束', created: '创建', recorded: '登记', submitted: '提交', approved: '批准', rejected: '退回', updated: '更新', observed: '观察', cleared: '清空',
  business: '业务', date: '日期', time: '时间', holdCount: '占用数', requirements: '来源要求', items: '明细',
  records: '记录', history: '历史', selection: '选择', documents: '单据', detail: '明细', facts: '事实',
  checks: '核对项', issues: '问题', errors: '错误', warnings: '提示', approval: '审批', release: '放行',
  proposal: '处置意见', draft: '草稿', payload: '业务内容', body: '正文', head: '首部', request: '请求',
  response: '回执', customer: '客户', supplier: '供应商', warehouse: '仓库', location: '库位', product: '产品',
};

const SUFFIX = [['RevisionId','修订号'],['RequestId','请求编号'],['ReceiptId','回执编号'],['Id','编号'],['Digest','摘要值'],['At','时刻'],['Count','数量'],['State','状态'],['Version','版本'],['Name','名称'],['Code','编码'],['Type','类型'],['List','清单']];

function translate(stem) {
  const parts = stem.split(/(?=[A-Z])/).map(w => w.toLowerCase());
  const out = parts.map(w => WORDS[w] || '').filter(Boolean);
  return out.length === parts.length ? out.join('') : '';
}

function label(key, map) {
  if (map && map[key]) return map[key];
  if (FIELD_LABELS[key]) return FIELD_LABELS[key];
  for (const [suffix, text] of SUFFIX) {
    if (key.length > suffix.length && key.endsWith(suffix)) {
      const stem = key.slice(0, -suffix.length);
      const cn = translate(stem) || FIELD_LABELS[stem];
      if (cn) return cn + text;
    }
  }
  return translate(key) || key.replace(/[_.]/g, ' ');
}

// H19 §2.2：未命中的纯英文状态值，先按词表逐词翻；翻不出标注「其他」，不让英文态直达
function translateValue(s) {
  const parts = s.split(/[_\-\s]+|(?=[A-Z])/).map(w => w.toLowerCase()).filter(Boolean);
  if (!parts.length) return '';
  const out = parts.map(w => WORDS[w] || '').filter(Boolean);
  return out.length === parts.length ? out.join('') : '';
}

function display(v) {
  // H19 §2.1：空值给中性业务兜底，不再只留裸破折号
  if (v === null || v === undefined || v === '') return '暂无';
  if (typeof v === 'boolean') return v ? '是' : '否';
  if (Array.isArray(v)) return `${v.length} 条`;
  if (typeof v === 'object') return `${Object.keys(v).length} 项`;
  const s = String(v);
  if (VALUE_LABELS[s]) return VALUE_LABELS[s];
  if (/^[A-Za-z][A-Za-z0-9_\- ]*$/.test(s)) return translateValue(s) || '其他';
  return s.length > 52 ? `${s.slice(0, 50)}…` : s;
}

export default function OriginalFacts({value, fields, title = '原记录中文要点', max = 10}) {
  if (value === null || value === undefined) return null;
  const isList = Array.isArray(value);
  const row = isList ? value[0] : value;
  if (!row || typeof row !== 'object') return null;
  const all = Object.keys(row).filter(k => k !== '__proto__');
  // 有中文名或常见后缀的字段优先展示，避免摘要里先出现一串技术键
  const known = all.filter(k => (fields && fields[k]) || FIELD_LABELS[k] || /(Id|Digest|At|Count|State|Version|Name|Code|Type)$/.test(k));
  const keys = [...known, ...all.filter(k => !known.includes(k))].slice(0, max);
  if (!keys.length) return null;
  return <div className="orig-facts" aria-label={title}>
    <p className="orig-facts-head">{title}{isList ? ` · 共 ${value.length} 条，先列第 1 条` : ''}</p>
    <dl>{keys.map(k => <div key={k}><dt>{label(k, fields)}</dt><dd>{display(row[k])}</dd></div>)}</dl>
    <p className="orig-facts-note">原始记录以对应单据为准；此处只列便于核对的中文要点。</p>
  </div>;
}
