// @ts-nocheck — 视觉稿移植（九十四节）
// 期初四类共用一套「批次 + 行 + 校验 + 签认」骨架，只有列与校验规则不同。
// 口径来自 526 §4.4–4.8：期初只建账，不生成出库单、不动库存流水；一经结账锁定。

// 静态样例已按用户要求删除：真库暂无期初批次记录，页面走空态。
const stockRows = [];

// 静态样例已按用户要求删除：真库暂无期初批次记录，页面走空态。
const shipmentRows = [];

// 静态样例已按用户要求删除：真库暂无期初批次记录，页面走空态。
const arRows = [];

// 静态样例已按用户要求删除：真库暂无期初批次记录，页面走空态。
const apRows = [];

const money = v => `¥ ${Number(v || 0).toLocaleString('zh-CN')}`;

export const CONFIGS = {
  stock: {
    key: 'stock', route: 'opening-stocktake', title: '期初物料库存', eyebrow: 'WH-02 · 库存期初',
    sub: '切换当日一次性建账：细到仓库、库位、批次、材质、定尺、色质。只建期初，不产生收发流水；同一批次只能建一次。',
    batch: {no: null, period: null, owner: null, approver: null},
    defaultActor: null, approvers: [],
    columns: [
      {key: 'wh', label: '仓库', w: 9}, {key: 'loc', label: '库位', w: 11}, {key: 'batch', label: '批次', w: 14},
      {key: 'material', label: '物料', w: 22}, {key: 'mat', label: '材质', w: 8}, {key: 'spec', label: '定尺', w: 7},
      {key: 'qty', label: '数量', w: 12, type: 'qty'}, {key: 'amount', label: '金额', w: 17, type: 'money'},
    ],
    rows: stockRows,
    unit: '行',
    main: r => `${r.material} · ${r.batch}`,
    // 第 6 条：期初物料库存明细（老系统独立窗体）。同一批数据换个切面看：
    // 汇总按「仓库 × 批次」建账，明细按「材质 / 规格 / 定尺 / 色质 / 加工编号」拆到能挑货的粒度。
    // 两者是同一批的两种视角，不是两套数——明细合计必须等于汇总合计。
    detail: {
      label: '明细（按规格拆）',
      columns: [
        {key: 'mat', label: '材质', w: 8}, {key: 'spec', label: '定尺', w: 8}, {key: 'color', label: '色质', w: 9},
        {key: 'sku', label: '规格 / 加工编号', w: 24}, {key: 'batch', label: '批次', w: 15},
        {key: 'loc', label: '库位', w: 10}, {key: 'pcs', label: '支数', w: 8, type: 'qty'},
        {key: 'qty', label: '数量', w: 9, type: 'qty'}, {key: 'price', label: '单价', w: 9, type: 'money'},
      ],
      rows: stockRows.flatMap(r => {
        const pcs = r.unit === '吨' ? null : r.unit === '挂' ? r.qty * 46 : r.unit === '托' ? r.qty * 60 : r.qty;
        const base = {...r, sku: `${r.material}${r.color && r.color !== '—' ? ` / ${r.color}` : ''}`, pcs};
        // 多规格批次按实际定尺拆行；当前没有批次数据，这里只做恒等映射。
        return [base];
      }),
      main: r => `${r.sku} · ${r.batch}`,
      note: '支数按定尺折算（6m 托≈60 支、6.5m 托≈58 支、挂≈46 支），吨料不出支数；单价为零的是在制/隔离/退回，与汇总页同一批零估值行。一批多规格会按定尺拆行，拆行后合计仍等于汇总。',
    },
    validate: rows => {
      const issues = [];
      const seen = new Set();
      rows.forEach(r => {
        if (seen.has(r.batch)) issues.push({row: r.id, level: 'block', msg: `批次 ${r.batch} 重复，同一批次只能建一次`});
        seen.add(r.batch);
        if (!r.loc) issues.push({row: r.id, level: 'block', msg: '库位不存在或未指定'});
        if (!(r.qty > 0)) issues.push({row: r.id, level: 'block', msg: '数量必须大于 0'});
        if (r.amount === 0 && r.price !== 0) issues.push({row: r.id, level: 'block', msg: '单价缺失，金额算不出'});
        if (r.price === 0 && r.qty > 0) issues.push({row: r.id, level: 'warn', msg: '未填单价：在制/隔离/退回可估值为 0，需备注说明，不阻断签认'});
      });
      return issues;
    },
    totals: rows => {
      const byUnit = rows.reduce((acc, r) => { acc[r.unit] = (acc[r.unit] || 0) + r.qty; return acc; }, {});
      return [
        ['行数', `${rows.length} 行`], ['数量合计', Object.entries(byUnit).map(([u, v]) => `${v.toFixed(1)} ${u}`).join(' · ')],
        ['金额合计', money(rows.reduce((s, r) => s + r.amount, 0))], ['零估值行', `${rows.filter(r => r.amount === 0).length} 行（在制/隔离/退回）`],
      ];
    },
  },
  shipment: {
    key: 'shipment', route: 'opening-shipment', title: '期初发货/产量', eyebrow: 'SL-03 · 发货与产量期初',
    sub: '切换时已发货未结算、已生产未报工的量必须带进来，否则首月对账与产量统计全错。只计入期初口径，不进当期发生额。',
    batch: {no: null, period: null, owner: null, approver: null},
    defaultActor: null, approvers: [],
    columns: [
      {key: 'order', label: '订单号', w: 14}, {key: 'customer', label: '客户', w: 13}, {key: 'product', label: '产品', w: 21},
      {key: 'kind', label: '口径', w: 9}, {key: 'date', label: '发生日期', w: 12}, {key: 'qty', label: '数量', w: 9, type: 'qty'},
      {key: 'amount', label: '金额', w: 13, type: 'money'}, {key: 'invoiced', label: '开票', w: 9},
    ],
    rows: shipmentRows,
    unit: '行',
    main: r => `${r.order} · ${r.customer}`,
    validate: rows => {
      const issues = [];
      rows.forEach(r => {
        // 2026-12-14（P16 §32）：原来按 `^XS-2026-\d{3}$` 校验，那是照视觉稿假单号写的规则。
        // 实测 sales_order.order_no 真实形态：纯数字 11,170（如 2024082303）、
        // 字母/连接符 20,560（如 XS-230131、KYC-CGDD2412295）、LEGACY_DEFAULT 占位 4。
        // 按旧规则会把 31,730 条真实订单判成格式错，等于用假格式卡真数据。
        if (!/^\d{6,}$/.test(r.order) && !/^[A-Za-z][A-Za-z0-9/_-]{2,}$/.test(r.order)) {
          issues.push({row: r.id, level: 'block', msg: `订单号 ${r.order} 格式不对，应形如 2024082303（老系统单号）或客户单号 XS-230131`});
        }
        if (/^LEGACY_DEFAULT/.test(String(r.order))) issues.push({row: r.id, level: 'block', msg: `订单号 ${r.order} 是迁移占位锚点，不是真实订单，不能导入期初`});
        if (!(r.qty > 0)) issues.push({row: r.id, level: 'block', msg: '数量必须大于 0'});
        if (r.date >= '2026-11-01') issues.push({row: r.id, level: 'block', msg: `发生日期 ${r.date} 不早于启用日 2026-11-01，应计入当期而非期初`});
        if (r.kind === '产量' && r.amount === 0) issues.push({row: r.id, level: 'warn', msg: '产量行金额为 0：仅当未定价时允许，须说明'});
      });
      return issues;
    },
    totals: rows => [
      ['行数', `${rows.length} 行`], ['发货', `${rows.filter(r => r.kind === '发货').length} 行`],
      ['产量', `${rows.filter(r => r.kind === '产量').length} 行`], ['未开票', `${rows.filter(r => r.invoiced === '未开票').length} 行`],
    ],
  },
  ar: {
    key: 'ar', route: 'opening-receivable', title: '客户期初应收', eyebrow: 'FN-01 · 应收期初',
    sub: '应收是债权：切换不带过来，收款核销就没起点、账龄会断。按客户 × 币种录余额，核销先冲期初。',
    batch: {no: null, period: null, owner: null, approver: null},
    defaultActor: null, approvers: [],
    columns: [
      {key: 'partner', label: '客户', w: 20}, {key: 'currency', label: '币种', w: 8}, {key: 'rate', label: '汇率', w: 9},
      {key: 'book', label: '账面余额', w: 20, type: 'money'}, {key: 'unbilled', label: '未结算', w: 17, type: 'money'},
      {key: 'total', label: '合计欠款', w: 17, type: 'money'}, {key: 'asOf', label: '截止日', w: 9},
    ],
    rows: arRows,
    unit: '户',
    main: r => `${r.partner} · ${r.currency}`,
    validate: rows => {
      const issues = [];
      rows.forEach(r => {
        if (!r.currency) issues.push({row: r.id, level: 'block', msg: '币种必填'});
        if (r.currency !== 'CNY' && !(r.rate > 0)) issues.push({row: r.id, level: 'block', msg: '外币必须填汇率'});
        if (r.currency === 'CNY' && r.rate !== 1) issues.push({row: r.id, level: 'block', msg: '本币汇率应为 1'});
        // 账面与未开票是原币，合计欠款是折人民币：外币行必须先乘汇率再比，否则每一行外币都会被误判阻断。
        const cny = (Number(r.book) + Number(r.unbilled)) * (r.currency === 'CNY' ? 1 : r.rate);
        if (Math.abs(cny - r.total) > 1) issues.push({row: r.id, level: 'block', msg: '合计 ≠（账面 + 未结算）× 汇率'});
      });
      return issues;
    },
    totals: rows => [
      ['客户户数', `${rows.length} 户`], ['折人民币合计', money(rows.reduce((s, r) => s + Number(r.total ?? 0), 0))], // total 已折人民币，只加不再乘汇率
      ['含外币', `${rows.filter(r => r.currency !== 'CNY').length} 户`], ['有未结算', `${rows.filter(r => r.unbilled > 0).length} 户`],
    ],
  },
  ap: {
    key: 'ap', route: 'opening-payable', title: '客户期初应付', eyebrow: 'FN-02 · 应付期初',
    sub: '与「本期应付明细导入」分开：这是余额，那是明细。付款核销先冲期初，到期余额要与账龄首段对得上。',
    batch: {no: null, period: null, owner: null, approver: null},
    defaultActor: null, approvers: [],
    columns: [
      {key: 'partner', label: '供应商', w: 20}, {key: 'company', label: '结算公司', w: 14}, {key: 'currency', label: '币种', w: 7},
      {key: 'rate', label: '汇率', w: 8}, {key: 'book', label: '账面余额', w: 18, type: 'money'},
      {key: 'unbilled', label: '未结算', w: 15, type: 'money'}, {key: 'due', label: '到期余额', w: 18, type: 'money'},
    ],
    rows: apRows,
    unit: '户',
    main: r => `${r.partner} · ${r.company}`,
    validate: rows => {
      const issues = [];
      rows.forEach(r => {
        if (!r.company) issues.push({row: r.id, level: 'block', msg: '结算公司必填'});
        if (r.currency !== 'CNY' && !(r.rate > 0)) issues.push({row: r.id, msg: '外币必须填汇率'});
        if (r.currency === 'CNY' && r.rate !== 1) issues.push({row: r.id, msg: '本币汇率应为 1'});
        if (r.due > r.book) issues.push({row: r.id, level: 'warn', msg: '到期余额大于账面余额，核对是否重复计息'});
      });
      return issues;
    },
    totals: rows => [
      ['供应商户数', `${rows.length} 户`], ['折人民币合计', money(rows.reduce((s, r) => s + (Number(r.book) + Number(r.unbilled)) * (r.currency === 'CNY' ? 1 : r.rate), 0))], // 与应收同口径：账面 + 未开票
      ['含外币', `${rows.filter(r => r.currency !== 'CNY').length} 户`], ['有未结算', `${rows.filter(r => r.unbilled > 0).length} 户`],
    ],
  },
};

export const moneyText = money;
