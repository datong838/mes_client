// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from "react";
import { WorkSurface, Split, Queue, Panel, Fields, PreviewBlock, Notices, Facts, Actions } from "../maintenanceJourneyVisual/equipmentSurface";
import "./equipmentAvailabilityDemo.css";

const devices = [
  { id: "ex01", no: "EQ-2026-001", name: "挤压机 EX-01", note: "一车间 3 号位 · 计划 11-27 保养", amount: "可用 6 h", amountNote: "09:00 起保养占 2 h", owner: "设备主管 王秉坤", status: "运行中", tone: "done" },
  { id: "ex02", no: "EQ-2026-002", name: "挤压机 EX-02", note: "已完修，复验未做", amount: "不可排产", amountNote: "WX-2026-038", owner: "复验员 赵岩", status: "待复验", tone: "warn" },
  { id: "ex03", no: "EQ-2026-003", name: "挤压机 EX-03", note: "复验不合格退回维修", amount: "不可排产", amountNote: "WX-2026-036", owner: "维修员 周敏", status: "维修中", tone: "danger" },
  { id: "rl03", no: "EQ-2026-011", name: "时效炉 RL-03", note: "已复机，观察期内", amount: "可排产 8 h", amountNote: "观察 3 炉", owner: "现场班组长 李贵", status: "复机观察", tone: "info" },
  { id: "cnc07", no: "EQ-2026-021", name: "加工中心 CNC-07", note: "计划 12-03 季度保养", amount: "可用 16 h", amountNote: "两班", owner: "设备主管 王秉坤", status: "运行中", tone: "done" },
];

const today = {
  ex01: [["08:00–11:00", "生产 MO-2026-1187", "已排产"], ["11:00–13:00", "换模与首件", "已排产"], ["13:00–17:00", "生产 MO-2026-1192", "已排产"]],
  ex02: [["08:00–17:00", "无排产", "待复验"], ["09:00–10:00", "复验预约", "待复验员到场"]],
  ex03: [["08:00–17:00", "维修占用", "第 2 轮维修"]],
  rl03: [["08:00–12:00", "生产 MO-2026-1179", "观察期"], ["13:00–17:00", "生产 MO-2026-1190", "观察期"]],
  cnc07: [["08:00–20:00", "生产 MO-2026-1185", "两班"]],
};

export default function EquipmentAvailabilityDemo({ onBack }) {
  const [active, setActive] = useState("ex02");
  const [form, setForm] = useState({ state: "停机待复验", at: "2026-11-14 09:20", by: "现场班组长 李贵", note: "防护罩已复位，设备本体无渗漏" });
  const [preview, setPreview] = useState(false);
  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setPreview(false);
  };
  const current = devices.find((item) => item.id === active) || devices[0];

  return (
    <WorkSurface
      eyebrow="设备工作区 / EQ-01 设备与日历"
      title="设备计划与现场状态"
      lead="计划占用、设备资格与现场实际状态分别核对；日历上的空档不等于设备可以排产。"
      meta={["责任岗：设备主管 王秉坤", "范围：一厂 5 台关键设备", "日期：2026-11-14"]}
      back={{ href: "#maintenance-journey", label: "返回设备维修跟进" }}
      actions={<button type="button" className="pw-back" onClick={() => onBack && onBack()}>返回上一页</button>}
      summary={[
        { label: "可排产设备", value: "2 台", note: "EX-01、CNC-07", tone: "done" },
        { label: "待复验不可排产", value: "1 台", note: "EX-02 · 完修未复验", tone: "warn" },
        { label: "维修中", value: "1 台", note: "EX-03 · 第 2 轮", tone: "danger" },
        { label: "观察期", value: "1 台", note: "RL-03 · 可再次停机", tone: "info" },
      ]}
    >
      <Split
        main={
          <>
            <Queue title="设备状态与计划占用" note="点选设备查看当日时段与现场核对记录。" rows={devices} value={active} onChange={setActive} columns={["设备编号", "设备与位置", "可用 / 排产", "责任岗", "状态"]} footer="可用时长来自日历与维修状态，不含现场临时停机；实际状态以现场核对为准。" />
            <Panel title="现场状态核对" note="本次填写只登记现场观察，不改变设备主数据、不修改排产、也不解除维修或复验状态。" aside={<span className="pw-owner">{current.no}</span>}>
              <Fields
                items={[
                  { key: "state", label: "现场实际状态", type: "select", options: ["运行中", "停机待复验", "维修占用", "停机待件", "观察期运行"] },
                  { key: "at", label: "核对时间", placeholder: "2026-11-14 09:20" },
                  { key: "by", label: "核对人", placeholder: "现场班组长" },
                  { key: "note", label: "现场观察", type: "textarea", rows: 3, wide: true, placeholder: "记录防护、渗漏、异响等可见现象" },
                ]}
                values={form}
                onChange={set}
              />
              <Actions>
                <button type="button" className="pw-btn" onClick={() => setPreview(true)}>预览核对结果</button>
              </Actions>
              <PreviewBlock
                title="核对结果预览"
                tone={preview ? (current.status === "待复验" ? "warn" : "info") : undefined}
                empty="填写现场状态后生成预览。"
                note="现场核对结果只作为排产参考；是否可排产仍由设备资格与复验结论决定。"
                rows={preview ? [
                  ["设备", `${current.no} · ${current.name}`],
                  ["现场状态（填写）", form.state],
                  ["核对时间 / 核对人", `${form.at || "未填"} / ${form.by || "未填"}`],
                  ["日历可用", current.amount],
                  ["结论", current.status === "待复验" ? "现场停机待复验，仍不可排产" : "现场状态与日历一致，可交计划员确认"],
                ] : []}
              />
            </Panel>
          </>
        }
        side={
          <>
            <Panel title="当日时段" note={`2026-11-14 · ${current.name}`}>
              <div className="pw-slot">{(today[active] || []).map(([time, what, state]) => <div key={time} className={state === "待复验" ? "is-warn" : ""}><span>{time}</span><strong>{what}</strong><small>{state}</small></div>)}</div>
            </Panel>
            <Notices
              items={[
                { title: "计划空档 ≠ 可用", text: "EX-02 日历全天无排产，但复验未做，仍不能安排生产。", tone: "warn" },
                { title: "完修未复验不排产", text: "WX-2026-038 已完修，复验结论为空，排产保持冻结。", tone: "danger" },
                { title: "观察期可再次停机", text: "RL-03 观察期内允许排产，但 12:00 复核不通过需立即停机并回到复验。", tone: "info" },
                { title: "备件未到影响保养", text: "EX-05 计划保养缺件，保养窗口不占用日历，避免与实际冲突。", tone: "warn" },
              ]}
            />
          </>
        }
      />
    </WorkSurface>
  );
}
