// @ts-nocheck — 视觉稿通用件移植（九十四节）
// 库位选择器：所有需要「选到具体库位」的页面共用这一个，数据来自 `#location-master` 的只读投影。
// 为什么必须共用：库位是库存的坐标，若各页自己写一份，"停用的库位还能选""合并后两个码并存"这类错就会出现。
import React from 'react';
import {usableLocations, zoneName, whName} from './locationData';

export default function LocationPicker({value, onChange, zone = '', label = '库位', disabled = false, hint = true}) {
  const options = usableLocations(zone);
  return <label className="loc-pick">
    <span>{label}</span>
    <select value={value || ''} disabled={disabled} onChange={e => onChange(e.target.value)}>
      <option value="">选择库位…</option>
      {options.map(o => <option key={o.code} value={o.code}>{o.label}</option>)}
    </select>
    {hint && <small>来自 <a href="#location-master">库位主数据</a>：只列在用库位，停用与已合并的不出现。{value ? `当前：${whName(options.find(o => o.code === value)?.wh)} / ${zoneName(options.find(o => o.code === value)?.zone)}` : ''}</small>}
  </label>;
}
