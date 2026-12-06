// @ts-nocheck — 视觉稿移植（九十四节）
// 期初四类共用一套「批次 + 行 + 校验 + 签认」骨架，只有列与校验规则不同。
// 口径来自 526 §4.4–4.8：期初只建账，不生成出库单、不动库存流水；一经结账锁定。

const stockRows = [
  {id: 1, wh: 'WH-01', loc: 'R-AB-01', batch: 'LB-2026-016', material: '6063 铝棒 φ120', spec: '6m', mat: '6063', color: '—', qty: 8.6, unit: '吨', price: 21250, amount: 182750},
  {id: 2, wh: 'WH-01', loc: 'R-AB-02', batch: 'LB-2026-021', material: '6061 铝棒 φ100', spec: '6m', mat: '6061', color: '—', qty: 7.2, unit: '吨', price: 21750, amount: 156600},
  {id: 3, wh: 'WH-01', loc: 'R-XC-01', batch: 'XC-2026-031', material: '6063 型材坯', spec: '6m', mat: '6063', color: '—', qty: 42, unit: '托', price: 12600, amount: 529200},
  {id: 4, wh: 'WH-01', loc: 'R-FL-01', batch: 'FL-2026-008', material: '包装膜 / 护角', spec: '—', mat: '—', color: '—', qty: 6, unit: '托', price: 820, amount: 4920},
  {id: 5, wh: 'WH-02', loc: 'W-EX-01', batch: 'XS-2026-041-01', material: '挤压在制 华辰', spec: '6m', mat: '6063', color: '银白', qty: 6, unit: '托', price: 0, amount: 0},
  {id: 6, wh: 'WH-02', loc: 'W-OX-01', batch: 'XS-2026-052-02', material: '氧化在制 恒达', spec: '6m', mat: '6063', color: '香槟', qty: 12, unit: '挂', price: 0, amount: 0},
  {id: 7, wh: 'WH-03', loc: 'F-DS-01', batch: 'XS-2026-041', material: '成品 华辰 6m', spec: '6m', mat: '6063', color: '银白', qty: 12, unit: '托', price: 23400, amount: 280800},
  {id: 8, wh: 'WH-03', loc: 'F-QC-01', batch: 'XS-2026-047', material: '待检成品 明远', spec: '6m', mat: '6061', color: '砂白', qty: 3, unit: '托', price: 22800, amount: 68400},
  {id: 9, wh: 'WH-05', loc: 'H-IS-01', batch: 'XS-2026-038', material: '隔离品 色差', spec: '6m', mat: '6063', color: '古铜', qty: 2, unit: '托', price: 0, amount: 0},
  {id: 10, wh: 'WH-06', loc: 'S-SC-01', batch: 'SC-2026-014', material: '废铝屑', spec: '—', mat: '混合', color: '—', qty: 9, unit: '托', price: 6400, amount: 57600},
  {id: 11, wh: 'WH-01', loc: 'R-XC-02', batch: 'XC-2026-034', material: '6005 型材坯', spec: '6.5m', mat: '6005', color: '—', qty: 26, unit: '托', price: 12400, amount: 322400},
  {id: 12, wh: 'WH-03', loc: 'F-DS-02', batch: 'XS-2026-044', material: '成品 金鹏 6m', spec: '6m', mat: '6063', color: '砂白', qty: 18, unit: '托', price: 24100, amount: 433800},
  {id: 13, wh: 'WH-02', loc: 'W-PK-01', batch: 'XS-2026-049-01', material: '包装在制 明远', spec: '6m', mat: '6061', color: '香槟', qty: 4, unit: '托', price: 0, amount: 0},
  {id: 14, wh: 'WH-01', loc: 'R-AB-03', batch: 'LB-2026-026', material: '6063 铝棒 φ90', spec: '6m', mat: '6063', color: '—', qty: 5.4, unit: '吨', price: 21250, amount: 114750},
  {id: 15, wh: 'WH-03', loc: 'F-RT-01', batch: 'XS-2026-036-R', material: '退回品 明远', spec: '6m', mat: '6063', color: '银白', qty: 1, unit: '托', price: 0, amount: 0},
  {id: 16, wh: 'WH-01', loc: 'R-FL-02', batch: 'FL-2026-011', material: '紧固件 / 标签', spec: '—', mat: '—', color: '—', qty: 3, unit: '托', price: 460, amount: 1380},
  {id: 17, wh: 'WH-02', loc: 'W-PT-01', batch: 'XS-2026-051-03', material: '喷涂在制 恒达', spec: '6m', mat: '6063', color: '深灰', qty: 8, unit: '挂', price: 0, amount: 0},
  {id: 18, wh: 'WH-03', loc: 'F-DS-03', batch: 'XS-2026-045', material: '成品 华辰 6.5m', spec: '6.5m', mat: '6005', color: '银白', qty: 9, unit: '托', price: 24600, amount: 221400},
  {id: 19, wh: 'WH-01', loc: 'R-XC-03', batch: 'XC-2026-029', material: '6063 型材坯 4m', spec: '4m', mat: '6063', color: '—', qty: 14, unit: '托', price: 11900, amount: 166600},
  {id: 20, wh: 'WH-06', loc: 'S-SC-01', batch: 'SC-2026-015', material: '废铝块', spec: '—', mat: '混合', color: '—', qty: 4, unit: '托', price: 6100, amount: 24400},
  {id: 21, wh: 'WH-02', loc: 'W-EX-02', batch: 'XS-2026-053-01', material: '挤压在制 金鹏', spec: '6m', mat: '6061', color: '砂白', qty: 5, unit: '托', price: 0, amount: 0},
  {id: 22, wh: 'WH-05', loc: 'H-IS-01', batch: 'NC-2026-004', material: '隔离品 划伤', spec: '6m', mat: '6063', color: '银白', qty: 1, unit: '托', price: 0, amount: 0},
];

const shipmentRows = [
  {id: 1, order: 'XS-2026-041', customer: '华辰建材', product: '6063 型材 6m', kind: '发货', date: '2026-10-18', qty: 12, unit: '托', amount: 280800, invoiced: '已开票'},
  {id: 2, order: 'XS-2026-044', customer: '金鹏门窗', product: '6063 型材 6m', kind: '发货', date: '2026-10-21', qty: 18, unit: '托', amount: 433800, invoiced: '未开票'},
  {id: 3, order: 'XS-2026-047', customer: '明远幕墙', product: '6061 型材 6m', kind: '产量', date: '2026-10-22', qty: 3, unit: '托', amount: 68400, invoiced: '未开票'},
  {id: 4, order: 'XS-2026-045', customer: '华辰建材', product: '6005 型材 6.5m', kind: '产量', date: '2026-10-23', qty: 9, unit: '托', amount: 221400, invoiced: '已开票'},
  {id: 5, order: 'XS-2026-036', customer: '明远幕墙', product: '6063 型材 6m', kind: '发货', date: '2026-10-15', qty: 6, unit: '托', amount: 140400, invoiced: '已开票'},
  {id: 6, order: 'XS-2026-038', customer: '恒达铝业', product: '6063 型材 6m', kind: '产量', date: '2026-10-16', qty: 2, unit: '托', amount: 46800, invoiced: '未开票'},
  {id: 7, order: 'XS-2026-049', customer: '明远幕墙', product: '6061 型材 6m', kind: '发货', date: '2026-10-24', qty: 4, unit: '托', amount: 91200, invoiced: '未开票'},
  {id: 8, order: 'XS-2026-051', customer: '恒达铝业', product: '6063 型材 6m', kind: '产量', date: '2026-10-25', qty: 8, unit: '挂', amount: 0, invoiced: '未开票'},
  {id: 9, order: 'XS-2026-052', customer: '恒达铝业', product: '6063 型材 6m', kind: '发货', date: '2026-10-26', qty: 12, unit: '挂', amount: 0, invoiced: '未开票'},
  {id: 10, order: 'XS-2026-053', customer: '金鹏门窗', product: '6061 型材 6m', kind: '产量', date: '2026-10-27', qty: 5, unit: '托', amount: 114000, invoiced: '未开票'},
  {id: 11, order: 'XS-2026-042', customer: '华辰建材', product: '6063 型材 6m', kind: '发货', date: '2026-10-19', qty: 10, unit: '托', amount: 234000, invoiced: '已开票'},
  {id: 12, order: 'XS-2026-043', customer: '金鹏门窗', product: '6063 型材 6m', kind: '发货', date: '2026-10-20', qty: 7, unit: '托', amount: 163800, invoiced: '已开票'},
  {id: 13, order: 'XS-2026-046', customer: '明远幕墙', product: '6005 型材 6.5m', kind: '产量', date: '2026-10-28', qty: 3, unit: '托', amount: 73800, invoiced: '未开票'},
  {id: 14, order: 'XS-2026-048', customer: '恒达铝业', product: '6061 型材 6m', kind: '产量', date: '2026-10-29', qty: 4, unit: '托', amount: 91200, invoiced: '未开票'},
  {id: 15, order: 'XS-2026-050', customer: '金鹏门窗', product: '6063 型材 6m', kind: '发货', date: '2026-10-30', qty: 9, unit: '托', amount: 210600, invoiced: '未开票'},
  {id: 16, order: 'XS-2026-039', customer: '华辰建材', product: '6063 型材 6m', kind: '产量', date: '2026-10-17', qty: 5, unit: '托', amount: 117000, invoiced: '已开票'},
];

const arRows = [
  {id: 1, partner: '客户 A01', currency: 'CNY', rate: 1, book: 1438870, unbilled: 0, total: 1438870, asOf: '2026-10-31'},
  {id: 2, partner: '客户 A02', currency: 'CNY', rate: 1, book: -3295, unbilled: 0, total: -3295, asOf: '2026-10-31'},
  {id: 3, partner: '客户 A03', currency: 'CNY', rate: 1, book: 195557, unbilled: 0, total: 195557, asOf: '2026-10-31'},
  {id: 4, partner: '客户 A04', currency: 'CNY', rate: 1, book: 4495, unbilled: 0, total: 4495, asOf: '2026-10-31'},
  {id: 5, partner: '客户 A05', currency: 'CNY', rate: 1, book: 312567, unbilled: 0, total: 312567, asOf: '2026-10-31'},
  {id: 6, partner: '客户 A06', currency: 'CNY', rate: 1, book: -1522, unbilled: 0, total: -1522, asOf: '2026-10-31'},
  {id: 7, partner: '客户 A07', currency: 'CNY', rate: 1, book: 428446, unbilled: 0, total: 428446, asOf: '2026-10-31'},
  {id: 8, partner: '客户 A08', currency: 'CNY', rate: 1, book: 424598, unbilled: 0, total: 424598, asOf: '2026-10-31'},
  {id: 9, partner: '客户 A09', currency: 'CNY', rate: 1, book: 648375, unbilled: 0, total: 648375, asOf: '2026-10-31'},
  {id: 10, partner: '客户 A10', currency: 'CNY', rate: 1, book: 44178, unbilled: 0, total: 44178, asOf: '2026-10-31'},
  {id: 11, partner: '客户 A11', currency: 'CNY', rate: 1, book: -37584, unbilled: 0, total: -37584, asOf: '2026-10-31'},
  {id: 12, partner: '客户 A12', currency: 'CNY', rate: 1, book: 1533, unbilled: 0, total: 1533, asOf: '2026-10-31'},
  {id: 13, partner: '客户 A13', currency: 'CNY', rate: 1, book: -17226, unbilled: 0, total: -17226, asOf: '2026-10-31'},
  {id: 14, partner: '客户 A14', currency: 'CNY', rate: 1, book: 17333, unbilled: 0, total: 17333, asOf: '2026-10-31'},
  {id: 15, partner: '客户 A15', currency: 'CNY', rate: 1, book: 26758, unbilled: 0, total: 26758, asOf: '2026-10-31'},
  {id: 16, partner: '客户 A16', currency: 'CNY', rate: 1, book: 82187, unbilled: 0, total: 82187, asOf: '2026-10-31'},
  {id: 17, partner: '客户 A17', currency: 'CNY', rate: 1, book: 15601955, unbilled: 0, total: 15601955, asOf: '2026-10-31'},
  {id: 18, partner: '客户 A18', currency: 'CNY', rate: 1, book: 231358, unbilled: 0, total: 231358, asOf: '2026-10-31'},
  {id: 19, partner: '客户 A19', currency: 'CNY', rate: 1, book: 339359, unbilled: 0, total: 339359, asOf: '2026-10-31'},
  {id: 20, partner: '客户 A20', currency: 'CNY', rate: 1, book: 5210, unbilled: 0, total: 5210, asOf: '2026-10-31'},
  {id: 21, partner: '客户 A21', currency: 'CNY', rate: 1, book: 1416, unbilled: 0, total: 1416, asOf: '2026-10-31'},
];

const apRows = [
  {id: 1, partner: '供方 B01', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 1755, unbilled: 0, due: 1755, asOf: '2026-10-31'},
  {id: 2, partner: '供方 B02', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 226180, unbilled: 0, due: 226180, asOf: '2026-10-31'},
  {id: 3, partner: '供方 B03', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 50410, unbilled: 0, due: 0, asOf: '2026-10-31'},
  {id: 4, partner: '供方 B04', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 46075, unbilled: 0, due: 46075, asOf: '2026-10-31'},
  {id: 5, partner: '供方 B05', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 151348, unbilled: 0, due: 151348, asOf: '2026-10-31'},
  {id: 6, partner: '供方 B06', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 22620, unbilled: 0, due: 22620, asOf: '2026-10-31'},
  {id: 7, partner: '供方 B07', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 188738, unbilled: 0, due: 188738, asOf: '2026-10-31'},
  {id: 8, partner: '供方 B08', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 38036, unbilled: 0, due: 38036, asOf: '2026-10-31'},
  {id: 9, partner: '供方 B09', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 1914, unbilled: 0, due: 1914, asOf: '2026-10-31'},
  {id: 10, partner: '供方 B10', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 26666, unbilled: 0, due: 26666, asOf: '2026-10-31'},
  {id: 11, partner: '供方 B11', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 19474, unbilled: 0, due: 19474, asOf: '2026-10-31'},
  {id: 12, partner: '供方 B12', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 6960, unbilled: 0, due: 6960, asOf: '2026-10-31'},
  {id: 13, partner: '供方 B13', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 19653, unbilled: 0, due: 19653, asOf: '2026-10-31'},
  {id: 14, partner: '供方 B14', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 62260, unbilled: 0, due: 62260, asOf: '2026-10-31'},
  {id: 15, partner: '供方 B15', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 5072, unbilled: 0, due: 5072, asOf: '2026-10-31'},
  {id: 16, partner: '供方 B16', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 14042, unbilled: 0, due: 14042, asOf: '2026-10-31'},
  {id: 17, partner: '供方 B17', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 8765, unbilled: 0, due: 8765, asOf: '2026-10-31'},
  {id: 18, partner: '供方 B18', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 27823, unbilled: 0, due: 27823, asOf: '2026-10-31'},
  {id: 19, partner: '供方 B19', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: -1740, unbilled: 0, due: -1740, asOf: '2026-10-31'},
  {id: 20, partner: '供方 B20', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 22664, unbilled: 0, due: 22664, asOf: '2026-10-31'},
  {id: 21, partner: '供方 B21', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 0, unbilled: 0, due: 0, asOf: '2026-10-31'},
  {id: 22, partner: '供方 B22', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 3397, unbilled: 0, due: 3397, asOf: '2026-10-31'},
  {id: 23, partner: '供方 B23', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 1545, unbilled: 0, due: 1545, asOf: '2026-10-31'},
  {id: 24, partner: '供方 B24', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 6394, unbilled: 0, due: 6394, asOf: '2026-10-31'},
  {id: 25, partner: '供方 B25', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 8857, unbilled: 0, due: 8857, asOf: '2026-10-31'},
  {id: 26, partner: '供方 B26', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 311, unbilled: 0, due: 311, asOf: '2026-10-31'},
  {id: 27, partner: '供方 B27', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 0, unbilled: 0, due: 0, asOf: '2026-10-31'},
  {id: 28, partner: '供方 B28', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 8700, unbilled: 0, due: 8700, asOf: '2026-10-31'},
  {id: 29, partner: '供方 B29', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 940, unbilled: 0, due: 940, asOf: '2026-10-31'},
  {id: 30, partner: '供方 B30', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 3608190, unbilled: 0, due: 3608190, asOf: '2026-10-31'},
  {id: 31, partner: '供方 B31', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 38406, unbilled: 0, due: 38406, asOf: '2026-10-31'},
  {id: 32, partner: '供方 B32', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 3974, unbilled: 0, due: 3974, asOf: '2026-10-31'},
  {id: 33, partner: '供方 B33', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 12208, unbilled: 0, due: 12208, asOf: '2026-10-31'},
  {id: 34, partner: '供方 B34', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 185434, unbilled: 0, due: 185434, asOf: '2026-10-31'},
  {id: 35, partner: '供方 B35', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 11481, unbilled: 0, due: 11481, asOf: '2026-10-31'},
  {id: 36, partner: '供方 B36', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 29022, unbilled: 0, due: 29022, asOf: '2026-10-31'},
  {id: 37, partner: '供方 B37', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 12903, unbilled: 0, due: 12903, asOf: '2026-10-31'},
  {id: 38, partner: '供方 B38', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 1466, unbilled: 0, due: 1466, asOf: '2026-10-31'},
  {id: 39, partner: '供方 B39', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 8241, unbilled: 0, due: 8241, asOf: '2026-10-31'},
  {id: 40, partner: '供方 B40', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 112152, unbilled: 0, due: 112152, asOf: '2026-10-31'},
  {id: 41, partner: '供方 B41', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 23359, unbilled: 0, due: 23359, asOf: '2026-10-31'},
  {id: 42, partner: '供方 B42', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 5084, unbilled: 0, due: 5084, asOf: '2026-10-31'},
  {id: 43, partner: '供方 B43', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 8700, unbilled: 0, due: 8700, asOf: '2026-10-31'},
  {id: 44, partner: '供方 B44', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 2784, unbilled: 0, due: 2784, asOf: '2026-10-31'},
  {id: 45, partner: '供方 B45', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 95700, unbilled: 0, due: 95700, asOf: '2026-10-31'},
  {id: 46, partner: '供方 B46', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 848, unbilled: 0, due: 848, asOf: '2026-10-31'},
  {id: 47, partner: '供方 B47', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 87000, unbilled: 0, due: 87000, asOf: '2026-10-31'},
  {id: 48, partner: '供方 B48', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 120870, unbilled: 0, due: 120870, asOf: '2026-10-31'},
  {id: 49, partner: '供方 B49', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 1270, unbilled: 0, due: 1270, asOf: '2026-10-31'},
  {id: 50, partner: '供方 B50', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 108404, unbilled: 0, due: 108404, asOf: '2026-10-31'},
  {id: 51, partner: '供方 B51', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 10252, unbilled: 0, due: 10252, asOf: '2026-10-31'},
  {id: 52, partner: '供方 B52', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 2958, unbilled: 0, due: 2958, asOf: '2026-10-31'},
  {id: 53, partner: '供方 B53', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 76299, unbilled: 0, due: 76299, asOf: '2026-10-31'},
  {id: 54, partner: '供方 B54', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 7872, unbilled: 0, due: 7872, asOf: '2026-10-31'},
  {id: 55, partner: '供方 B55', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 858311, unbilled: 0, due: 858311, asOf: '2026-10-31'},
  {id: 56, partner: '供方 B56', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 9885, unbilled: 0, due: 9885, asOf: '2026-10-31'},
  {id: 57, partner: '供方 B57', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 11310, unbilled: 0, due: 11310, asOf: '2026-10-31'},
  {id: 58, partner: '供方 B58', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 13001, unbilled: 0, due: 13001, asOf: '2026-10-31'},
  {id: 59, partner: '供方 B59', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 81606, unbilled: 0, due: 81606, asOf: '2026-10-31'},
  {id: 60, partner: '供方 B60', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 16095, unbilled: 0, due: 16095, asOf: '2026-10-31'},
  {id: 61, partner: '供方 B61', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 8700, unbilled: 0, due: 8700, asOf: '2026-10-31'},
  {id: 62, partner: '供方 B62', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 94118, unbilled: 0, due: 94118, asOf: '2026-10-31'},
  {id: 63, partner: '供方 B63', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 35496, unbilled: 0, due: 35496, asOf: '2026-10-31'},
  {id: 64, partner: '供方 B64', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 11617, unbilled: 0, due: 11617, asOf: '2026-10-31'},
  {id: 65, partner: '供方 B65', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 148, unbilled: 0, due: 148, asOf: '2026-10-31'},
  {id: 66, partner: '供方 B66', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 94768, unbilled: 0, due: 94768, asOf: '2026-10-31'},
  {id: 67, partner: '供方 B67', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 6334, unbilled: 0, due: 6334, asOf: '2026-10-31'},
  {id: 68, partner: '供方 B68', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 0, unbilled: 0, due: 0, asOf: '2026-10-31'},
  {id: 69, partner: '供方 B69', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 0, unbilled: 0, due: 0, asOf: '2026-10-31'},
  {id: 70, partner: '供方 B70', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 29681, unbilled: 0, due: 29681, asOf: '2026-10-31'},
  {id: 71, partner: '供方 B71', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 30528, unbilled: 0, due: 30528, asOf: '2026-10-31'},
  {id: 72, partner: '供方 B72', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 7047, unbilled: 0, due: 7047, asOf: '2026-10-31'},
  {id: 73, partner: '供方 B73', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 153029, unbilled: 0, due: 153029, asOf: '2026-10-31'},
  {id: 74, partner: '供方 B74', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 12267, unbilled: 0, due: 12267, asOf: '2026-10-31'},
  {id: 75, partner: '供方 B75', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 41760, unbilled: 0, due: 41760, asOf: '2026-10-31'},
  {id: 76, partner: '供方 B76', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 34285, unbilled: 0, due: 34285, asOf: '2026-10-31'},
  {id: 77, partner: '供方 B77', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 101790, unbilled: 0, due: 101790, asOf: '2026-10-31'},
  {id: 78, partner: '供方 B78', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 3219, unbilled: 0, due: 3219, asOf: '2026-10-31'},
  {id: 79, partner: '供方 B79', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 7393, unbilled: 0, due: 7393, asOf: '2026-10-31'},
  {id: 80, partner: '供方 B80', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 87218, unbilled: 0, due: 87218, asOf: '2026-10-31'},
  {id: 81, partner: '供方 B81', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 2784, unbilled: 0, due: 2784, asOf: '2026-10-31'},
  {id: 82, partner: '供方 B82', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 5350, unbilled: 0, due: 5350, asOf: '2026-10-31'},
  {id: 83, partner: '供方 B83', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 247671, unbilled: 0, due: 247671, asOf: '2026-10-31'},
  {id: 84, partner: '供方 B84', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 375753, unbilled: 0, due: 375753, asOf: '2026-10-31'},
  {id: 85, partner: '供方 B85', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 0, unbilled: 0, due: 0, asOf: '2026-10-31'},
  {id: 86, partner: '供方 B86', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 53766, unbilled: 0, due: 53766, asOf: '2026-10-31'},
  {id: 87, partner: '供方 B87', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 3915, unbilled: 0, due: 3915, asOf: '2026-10-31'},
  {id: 88, partner: '供方 B88', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 52200, unbilled: 0, due: 52200, asOf: '2026-10-31'},
  {id: 89, partner: '供方 B89', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 78300, unbilled: 0, due: 78300, asOf: '2026-10-31'},
  {id: 90, partner: '供方 B90', company: '鑫达铝型材', currency: 'CNY', rate: 1, book: 4785, unbilled: 0, due: 4785, asOf: '2026-10-31'},
];

const money = v => `¥ ${Number(v || 0).toLocaleString('zh-CN')}`;

export const CONFIGS = {
  stock: {
    key: 'stock', route: 'opening-stocktake', title: '期初物料库存', eyebrow: 'WH-02 · 库存期初',
    sub: '切换当日一次性建账：细到仓库、库位、批次、材质、定尺、色质。只建期初，不产生收发流水；同一批次只能建一次。',
    batch: {no: 'OP-STK-2026-01', period: '2026-11-01 启用', owner: '收货员 周敏', approver: '财务主管 罗敏'},
    defaultActor: '收货员 周敏', approvers: ['财务主管 罗敏', '厂长 陈立'],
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
        // 一批多规格时真的拆开：XS-2026-044 的 18 托里 12 托 6m、6 托 6.5m。
        // 不拆的话明细只是汇总换个列名，挑货时仍看不出定尺分布。
        if (r.batch === 'XS-2026-044') {
          return [
            {...base, id: r.id, spec: '6m', qty: 12, pcs: 720, sku: `${r.material} / 6m`},
            {...base, id: r.id + 0.5, spec: '6.5m', qty: 6, pcs: 348, sku: `${r.material} / 6.5m`},
          ];
        }
        return [base];
      }),
      main: r => `${r.sku} · ${r.batch}`,
      note: '支数按定尺折算（6m 托≈60 支、6.5m 托≈58 支、挂≈46 支），吨料不出支数；单价为零的是在制/隔离/退回，与汇总页同一批零估值行。一批多规格会拆行（如 XS-2026-044 拆 12+6 托），拆行后合计仍等于汇总。',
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
    batch: {no: 'OP-SHP-2026-01', period: '2026-11-01 启用', owner: '发货员 何静', approver: '销售主管 王芳'},
    defaultActor: '发货员 何静', approvers: ['销售主管 王芳', '生产主管 马涛'],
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
        if (!/^XS-2026-\d{3}$/.test(r.order)) issues.push({row: r.id, level: 'block', msg: `订单号 ${r.order} 格式不对，应形如 XS-2026-041`});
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
    batch: {no: 'OP-AR-2026-01', period: '2026-10-31 截止', owner: '结算会计 陈静', approver: '财务主管 罗敏'},
    defaultActor: '结算会计 陈静', approvers: ['财务主管 罗敏', '厂长 陈立'],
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
    batch: {no: 'OP-AP-2026-01', period: '2026-10-31 截止', owner: '结算会计 陈静', approver: '财务主管 罗敏'},
    defaultActor: '结算会计 陈静', approvers: ['财务主管 罗敏', '厂长 陈立'],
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
