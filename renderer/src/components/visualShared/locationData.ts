// @ts-nocheck — 视觉稿通用件移植（八十七节）
// 库位主数据的「只读投影」：给其他页面的库位选择器用，避免每个页面各自写一份库位表。
// 真正维护在 `#location-master`（新增/停用/合并都在那里）；这里只读，停用与已合并的不出现在可选列表里。
// 口径：库里只列「在用」库位——停用的不能选，合并过的身份已失效（历史仍挂在原编码上）。
import {useDurableState} from './durableState';

export const WAREHOUSES = [
  {id: 'WH-01', name: '一厂原料仓', zones: [{id: 'R-AB', name: '铝棒区'}, {id: 'R-XC', name: '型材坯区'}, {id: 'R-FL', name: '辅料区'}]},
  {id: 'WH-02', name: '一厂在制仓', zones: [{id: 'W-EX', name: '挤压在制'}, {id: 'W-OX', name: '氧化在制'}, {id: 'W-PT', name: '喷涂在制'}, {id: 'W-PK', name: '包装在制'}]},
  {id: 'WH-03', name: '一厂成品仓', zones: [{id: 'F-DS', name: '成品待发'}, {id: 'F-QC', name: '待检待放'}, {id: 'F-RT', name: '退货暂存'}]},
  {id: 'WH-05', name: '隔离仓', zones: [{id: 'H-IS', name: '隔离区'}]},
  {id: 'WH-06', name: '废料仓', zones: [{id: 'S-SC', name: '废料区'}]},
];

// 演示用库位清单（与 #location-master 的种子一致）；真实系统从主数据读取，不在前端写死。
export const LOCATIONS = [
  {code: 'R-AB-01', wh: 'WH-01', zone: 'R-AB', type: '悬臂架', cap: 12, capUnit: '托', state: '在用'},
  {code: 'R-AB-02', wh: 'WH-01', zone: 'R-AB', type: '悬臂架', cap: 12, capUnit: '托', state: '在用'},
  {code: 'R-AB-03', wh: 'WH-01', zone: 'R-AB', type: '地堆', cap: 8, capUnit: '托', state: '在用'},
  {code: 'R-AB-04', wh: 'WH-01', zone: 'R-AB', type: '地堆', cap: 8, capUnit: '托', state: '停用'},
  {code: 'R-AB-05', wh: 'WH-01', zone: 'R-AB', type: '地堆', cap: 8, capUnit: '托', state: '已合并', mergedInto: 'R-AB-03'},
  {code: 'R-XC-01', wh: 'WH-01', zone: 'R-XC', type: '货架', cap: 40, capUnit: '托', state: '在用'},
  {code: 'R-XC-02', wh: 'WH-01', zone: 'R-XC', type: '货架', cap: 40, capUnit: '托', state: '在用'},
  {code: 'R-XC-03', wh: 'WH-01', zone: 'R-XC', type: '货架', cap: 32, capUnit: '托', state: '在用'},
  {code: 'R-FL-01', wh: 'WH-01', zone: 'R-FL', type: '货架', cap: 24, capUnit: '托', state: '在用'},
  {code: 'R-FL-02', wh: 'WH-01', zone: 'R-FL', type: '货架', cap: 16, capUnit: '托', state: '在用'},
  {code: 'W-EX-01', wh: 'WH-02', zone: 'W-EX', type: '地堆', cap: 20, capUnit: '托', state: '在用'},
  {code: 'W-EX-02', wh: 'WH-02', zone: 'W-EX', type: '地堆', cap: 20, capUnit: '托', state: '在用'},
  {code: 'W-OX-01', wh: 'WH-02', zone: 'W-OX', type: '挂具位', cap: 30, capUnit: '挂', state: '在用'},
  {code: 'W-PT-01', wh: 'WH-02', zone: 'W-PT', type: '挂具位', cap: 24, capUnit: '挂', state: '在用'},
  {code: 'W-PK-01', wh: 'WH-02', zone: 'W-PK', type: '地堆', cap: 16, capUnit: '托', state: '在用'},
  {code: 'F-DS-01', wh: 'WH-03', zone: 'F-DS', type: '货架', cap: 40, capUnit: '托', state: '在用'},
  {code: 'F-DS-02', wh: 'WH-03', zone: 'F-DS', type: '货架', cap: 40, capUnit: '托', state: '在用'},
  {code: 'F-DS-03', wh: 'WH-03', zone: 'F-DS', type: '货架', cap: 32, capUnit: '托', state: '在用'},
  {code: 'F-QC-01', wh: 'WH-03', zone: 'F-QC', type: '地堆', cap: 12, capUnit: '托', state: '在用'},
  {code: 'F-RT-01', wh: 'WH-03', zone: 'F-RT', type: '地堆', cap: 8, capUnit: '托', state: '在用'},
  {code: 'H-IS-01', wh: 'WH-05', zone: 'H-IS', type: '地堆', cap: 10, capUnit: '托', state: '在用'},
  {code: 'S-SC-01', wh: 'WH-06', zone: 'S-SC', type: '地堆', cap: 20, capUnit: '托', state: '在用'},
];

export const zoneName = code => WAREHOUSES.flatMap(w => w.zones).find(z => z.id === code)?.name || code;
export const whName = id => WAREHOUSES.find(w => w.id === id)?.name || id;
export const usableLocations = (zonePrefix = '') => LOCATIONS
  .filter(l => l.state === '在用' && (!zonePrefix || l.zone === zonePrefix))
  .map(l => ({...l, label: `${l.code} · ${zoneName(l.zone)}（${l.type}，${l.cap}${l.capUnit}）`}));

// 选择结果写进 durable，跨页可见（比如辅料入库选过的库位，在库存页能看到同一来源）。
export const PICK_KEY = 'location.pick.v1';
export function useLocationPick() {
  return useDurableState(PICK_KEY, {});
}
