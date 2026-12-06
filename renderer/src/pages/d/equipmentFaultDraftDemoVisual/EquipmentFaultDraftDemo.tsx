// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from "react";
import { WorkSurface, Split, Queue, Panel, Fields, PreviewBlock, Notices, Facts, Actions } from "../maintenanceJourneyVisual/equipmentSurface";
import "./equipmentFaultDraftDemo.css";

const mine = [
  { id: "bf014", no: "BF-2026-014", name: "挤压机 EX-04 · 运行异响", note: "06:55 已提交，待维修接责", amount: "停机 2.5 h", amountNote: "MO-2026-1188 已挂起", owner: "现场班组长 李贵", status: "待接责", tone: "warn" },
  { id: "bf013", no: "BF-2026-013", name: "挤压机 EX-04 · 液压油温 62℃", note: "11-13 提交，已并入 BF-2026-011", amount: "合并 1 次", amountNote: "同设备同现象", owner: "现场班组长 李贵", status: "已合并", tone: "done" },
  { id: "bf010", no: "BF-2026-010", name: "时效炉 RL-03 · 门封漏气", note: "11-12 提交，维修中", amount: "维修中", amountNote: "更换门封条", owner: "维修员 周敏", status: "维修中", tone: "info" },
];

export default function EquipmentFaultDraftDemo({ onBack }) {
  const [form, setForm] = useState({
    device: "挤压机 EX-04（EQ-2026-004）",
    kind: "异常声音",
    at: "2026-11-14T06:55",
    impact: "设备已停机，生产单 MO-2026-1188 暂停",
    stop: "已停机挂牌",
    action: "已断电挂牌，未拆检",
    detail: "接班巡检听到 3 号位减速箱侧异响，随转速升高，10 分钟后停机挂牌",
  });
  const [preview, setPreview] = useState(false);
  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setPreview(false);
  };
  const ready = form.detail.trim().length >= 10 && form.at && form.device;
  const draftNo = "BF-2026-015";

  return (
    <WorkSurface
      eyebrow="设备工作区 / EQ-02 现场报障"
      title="现场报障登记"
      lead="如实记录发现时间、现象与现场影响。本次登记只形成报障草稿，不派工、不改设备状态，也不恢复已挂起的生产单。"
      meta={["责任岗：现场班组长 李贵", "设备：挤压机 EX-04", "拟登记单号：BF-2026-015"]}
      back={{ href: "#maintenance-journey", label: "返回设备维修跟进" }}
      actions={<button type="button" className="pw-back" onClick={() => onBack && onBack()}>返回上一页</button>}
      summary={[
        { label: "本人待接责", value: "1 单", note: "BF-2026-014 · 06:55", tone: "warn" },
        { label: "已合并", value: "1 单", note: "BF-2026-013 → 011", tone: "done" },
        { label: "本周报障", value: "5 单", note: "挤压车间 4 / 热处理 1" },
        { label: "重复报障", value: "1 单", note: "同设备同现象" },
      ]}
    >
      <Split
        main={
          <>
            <Queue title="我提交的报障单" note="已提交的单据不可改现象与发现时间，需要变更时另留变更记录。" rows={mine} columns={["报障单", "设备与现象", "停机 / 影响", "责任岗", "状态"]} />
            <Panel title="填写报障内容" note="带具体现象与影响，便于维修员一次判定。" aside={<span className="pw-count">草稿</span>}>
              <Fields
                items={[
                  { key: "device", label: "设备", type: "select", options: ["挤压机 EX-04（EQ-2026-004）", "挤压机 EX-01（EQ-2026-001）", "时效炉 RL-03（EQ-2026-011）", "加工中心 CNC-07（EQ-2026-021）"] },
                  { key: "kind", label: "故障类型", type: "select", options: ["异常声音", "温升异常", "压力异常", "泄漏", "动作不到位", "其他"] },
                  { key: "at", label: "发现时间", type: "datetime-local" },
                  { key: "stop", label: "停机处理", type: "select", options: ["已停机挂牌", "降载运行", "继续运行观察"] },
                  { key: "impact", label: "现场影响", wide: true, placeholder: "写明停机、影响的生产单或工序" },
                  { key: "action", label: "临时措施", placeholder: "例如 已断电挂牌，未拆检" },
                  { key: "detail", label: "现场现象", type: "textarea", rows: 4, wide: true, placeholder: "描述声音、位置、随工况变化的情况" },
                ]}
                values={form}
                onChange={set}
              />
              <Actions>
                <button type="button" className="pw-btn" onClick={() => setPreview(true)}>预览报障单</button>
                <a className="pw-btn is-ghost" href="#equipment-fault-journey">查看故障流转</a>
              </Actions>
              <PreviewBlock
                title={`报障单预览 · ${draftNo}`}
                tone={preview ? (ready ? "info" : "warn") : undefined}
                empty="填写现场现象后生成预览。"
                note="预览保存在本页；提交后由维修员接责，设备状态与生产单需各自恢复。"
                rows={preview ? [
                  ["设备", form.device],
                  ["故障类型 / 发现时间", `${form.kind} / ${String(form.at).replace("T", " ")}`],
                  ["停机处理", form.stop],
                  ["现场影响", form.impact || "未填写"],
                  ["临时措施", form.action || "未填写"],
                  ["现场现象", form.detail],
                  ["是否可提交", ready ? "信息完整，可提交" : "现象描述少于 10 个字，需补充"],
                ] : []}
              />
            </Panel>
          </>
        }
        side={
          <>
            <Panel title="报障后会发生什么" note="三个动作分别由不同岗位完成。">
              <Facts
                rows={[
                  ["维修接责", "维修员在本班次内接责并登记到场时间"],
                  ["停机影响", "MO-2026-1188 挂起，恢复需班组长确认"],
                  ["备件领用", "按维修部位领用，未接责前不占库存"],
                  ["设备状态", "报障不改设备主数据；完修后仍需复验"],
                ]}
              />
            </Panel>
            <Notices
              items={[
                { title: "草稿不派工", text: "本页填写不会生成工单，也不会通知维修员；需在本页提交后才进入待接责。", tone: "warn" },
                { title: "重复报障要合并", text: "同设备同现象（BF-2026-013 与 BF-2026-011）合并到同一工单，避免重复计停机。", tone: "info" },
                { title: "停机挂牌是现场动作", text: "页面记录不代替现场断电挂牌；未挂牌不得进入拆检。", tone: "danger" },
                { title: "报障不改生产计划", text: "生产单挂起后由计划员调整，本页不修改排产时间。", tone: "info" },
              ]}
            />
          </>
        }
      />
    </WorkSurface>
  );
}
