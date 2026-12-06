// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from "react";
import { WorkSurface, Split, Queue, Panel, Fields, PreviewBlock, Notices, Facts, Actions } from "../maintenanceJourneyVisual/equipmentSurface";
import "./equipmentMaintenancePlanDemo.css";

const plans = [
  { id: "ex01", no: "BY-2026-021", name: "挤压机 EX-01 · 500 h 例行保养", note: "11-27 计划窗口", amount: "9:00–11:00", amountNote: "2 h 停机", owner: "设备主管 王秉坤", status: "待现场确认", tone: "warn" },
  { id: "ex02", no: "BY-2026-022", name: "挤压机 EX-02 · 1000 h 保养", note: "11-29 计划窗口", amount: "9:00–12:00", amountNote: "3 h 停机", owner: "设备主管 王秉坤", status: "待排产确认", tone: "info" },
  { id: "rl03", no: "BY-2026-023", name: "时效炉 RL-03 · 月度检查", note: "11-20 计划窗口", amount: "14:00–16:00", amountNote: "2 h 停机", owner: "设备主管 王秉坤", status: "已确认", tone: "done" },
  { id: "ex05", no: "BY-2026-024", name: "挤压机 EX-05 · 保养待件", note: "42CrMo 密封组件未到", amount: "缺件 1 项", amountNote: "预计 11-16 到货", owner: "仓库 冯磊", status: "备件未到", tone: "danger" },
  { id: "cnc07", no: "BY-2026-025", name: "加工中心 CNC-07 · 季度保养", note: "12-03 计划窗口", amount: "13:00–17:00", amountNote: "4 h 停机", owner: "设备主管 王秉坤", status: "待确认", tone: "info" },
];

const slots = [
  ["08:00–09:00", "生产安排 MO-2026-1187", "已排产"],
  ["09:00–11:00", "保养预约（本次）", "与生产重叠"],
  ["11:00–13:00", "换模与首件", "已排产"],
  ["13:00–17:00", "生产安排 MO-2026-1192", "已排产"],
];

export default function EquipmentMaintenancePlanDemo({ onBack }) {
  const [active, setActive] = useState("ex01");
  const [form, setForm] = useState({ date: "2026-11-27", from: "09:00", to: "11:00", scope: "液压管路、润滑系统、蓄能器压力", crew: "维修班组 2 人", impact: "需停机 2 h" });
  const [preview, setPreview] = useState(false);
  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setPreview(false);
  };
  const current = plans.find((item) => item.id === active) || plans[0];
  const conflict = form.date === "2026-11-27" && form.from < "11:00";

  return (
    <WorkSurface
      eyebrow="设备工作区 / EQ-01 预防维护"
      title="设备保养计划与占用"
      lead="保养计划、设备日历与实际占用分别记录。计划时段只表示安排的窗口，不代表设备已经停机或保养已经完成。"
      meta={["责任岗：设备主管 王秉坤", "范围：一厂挤压车间 5 台设备", "周期：2026-11-20 至 2026-12-03"]}
      back={{ href: "#maintenance-journey", label: "返回设备维修跟进" }}
      actions={<button type="button" className="pw-back" onClick={() => onBack && onBack()}>返回上一页</button>}
      summary={[
        { label: "本期保养计划", value: "5 项", note: "2 项待现场确认" },
        { label: "计划停机合计", value: "11 h", note: "11-20 至 12-03" },
        { label: "与生产重叠", value: "1 项", note: "EX-01 · 11-27 上午", tone: "warn" },
        { label: "备件未到", value: "1 项", note: "EX-05 等件中", tone: "danger" },
      ]}
    >
      <Split
        main={
          <>
            <Queue title="保养计划待办" note="点选计划查看窗口、内容与占用冲突。" rows={plans} value={active} onChange={setActive} columns={["计划号", "设备与保养级别", "计划窗口", "责任岗", "状态"]} footer="计划号与停机时长来自预防维护计划；备件未到的计划保持原日期，不自动改期。" />
            <Panel title="调整保养窗口" note="本次填写只形成计划调整草稿，不提交、不锁定设备、不改变生产排程。" aside={<span className="pw-owner">{current.no}</span>}>
              <Fields
                items={[
                  { key: "date", label: "计划日期", type: "date" },
                  { key: "from", label: "开始时间", type: "time" },
                  { key: "to", label: "结束时间", type: "time" },
                  { key: "crew", label: "作业班组", placeholder: "例如 维修班组 2 人" },
                  { key: "scope", label: "保养内容", type: "textarea", rows: 3, wide: true },
                  { key: "impact", label: "停机影响", type: "select", options: ["需停机 2 h", "需停机 3 h", "需停机 4 h", "不停机（点检）"] },
                ]}
                values={form}
                onChange={set}
              />
              <Actions>
                <button type="button" className="pw-btn" onClick={() => setPreview(true)}>预览调整后的占用</button>
              </Actions>
              <PreviewBlock
                title="窗口与占用预览"
                tone={preview ? (conflict ? "warn" : "done") : undefined}
                empty="调整日期或时间后生成预览。"
                note="预览只比对当前日历，不写回排程；冲突需计划员与班组确认。"
                rows={preview ? [
                  ["计划号 / 设备", `${current.no} · ${current.name.split(" · ")[0]}`],
                  ["新窗口", `${form.date} ${form.from}–${form.to}`],
                  ["保养内容", form.scope || "未填写"],
                  ["占用比对", conflict ? "与生产安排 MO-2026-1187 重叠 09:00–11:00" : "当前窗口无生产重叠"],
                  ["下一步", conflict ? "由计划员调整生产安排或改期后重新确认" : "交班组确认现场条件"],
                ] : []}
              />
            </Panel>
          </>
        }
        side={
          <>
            <Panel title="当日设备日历" note="2026-11-27 · 挤压机 EX-01">
              <div className="pw-slot">{slots.map(([time, what, state]) => <div key={time} className={state === "与生产重叠" ? "is-warn" : ""}><span>{time}</span><strong>{what}</strong><small>{state}</small></div>)}</div>
              <Facts rows={[["实际设备状态", "未确认（需现场核对）"], ["上次保养", "2026-10-28 · 已完成"], ["下次计划", "2026-11-27 · 待确认"]]} />
            </Panel>
            <Notices
              items={[
                { title: "计划 ≠ 已保养", text: "日历上的保养窗口只是安排；完成保养需另行提交保养记录并登记实际停机时长。", tone: "warn" },
                { title: "预约 ≠ 现场空闲", text: "EX-01 上午已有生产安排 MO-2026-1187，计划窗口与排产重叠，需先协调。", tone: "danger" },
                { title: "备件未到不改期", text: "EX-05 缺 42CrMo 密封组件，原计划日期保留，状态为备件未到，不先把计划改成完成。", tone: "danger" },
              ]}
            />
          </>
        }
      />
    </WorkSurface>
  );
}
