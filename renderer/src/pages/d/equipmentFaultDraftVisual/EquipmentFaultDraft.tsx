// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useEffect, useState } from "react";
import { WorkSurface, Split, Queue, Panel, Fields, PreviewBlock, Notices, Facts, Actions } from "../maintenanceJourneyVisual/equipmentSurface";
import "./equipmentFaultDraft.css";

// 2026-12-11 Q92：原来这里是 3 条编造报障单（编号、挤压机与时效炉、班组人名、维修员人名、
// 停机时长、受影响生产单号）。真库 maintenance_order 仅 1 行 LEGACY 占位，没有真实报障单 ——
// 列表改为读 page/equipment-maintenance-reality，没有就空态，不预置本地单据。
const REALITY_API = "/api/tnet/page/equipment-maintenance-reality";

export default function EquipmentFaultDraft({ onBack }) {
  const [real, setReal] = useState(null);
  useEffect(() => {
    let alive = true;
    fetch(REALITY_API, {headers: {Accept: "application/json"}})
      .then(r => r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status)))
      .then(d => { if (alive) setReal(d); })
      .catch(e => { if (alive) setReal({error: String((e && e.message) || e)}); });
    return () => { alive = false; };
  }, []);
  const orders = Array.isArray(real?.orders) ? real.orders : [];
  const equipments = Array.isArray(real?.equipments) ? real.equipments : [];
  const mine = orders.map(o => ({
    id: o.orderNo, no: o.orderNo,
    name: `${o.equipmentCode || "未取得"} · ${o.failureCode || "现象未取得"}`,
    note: o.reportedAt ? `报障 ${o.reportedAt.slice(0, 16).replace("T", " ")}` : "报障时刻未取得",
    amount: "未取得", amountNote: "停机时长未取得",
    owner: "未指定责任岗", status: o.status || "未取得", tone: "info",
  }));
  const [form, setForm] = useState({ device: "", kind: "异常声音", at: "", impact: "", stop: "已停机挂牌", action: "", detail: "" });
  const [preview, setPreview] = useState(false);
  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setPreview(false);
  };
  const ready = form.detail.trim().length >= 10 && form.at && form.device;
  const draftNo = "未编号";

  return (
    <WorkSurface
      eyebrow="设备工作区 / EQ-02 现场报障"
      title="现场报障登记"
      lead="如实记录发现时间、现象与现场影响。本次登记只形成报障草稿，不派工、不改设备状态，也不恢复已挂起的生产单。"
      meta={["责任岗：未指定（真库没有报障责任指派）", `设备：${equipments[0]?.code || "未取得"}（真库设备台账）`, "拟登记单号：未编号"]}
      back={{ href: "#maintenance-journey", label: "返回设备维修跟进" }}
      actions={<button type="button" className="pw-back" onClick={() => onBack && onBack()}>返回上一页</button>}
      summary={[
        { label: "待接责报障", value: `${orders.length} 单`, note: orders.length ? "按真库维修工单" : "真库 0 条报障单", tone: "warn" },
        { label: "已合并", value: "未取得", note: "真库无合并记录" },
        { label: "报障总数", value: `${orders.length} 单`, note: "maintenance_order（排除 LEGACY 占位）" },
        { label: "设备台账", value: `${Number(real?.summary?.equipments ?? equipments.length)} 台`, note: "真库设备台账总数（清单取前 12 台）" },
      ]}
    >
      <Split
        main={
          <>
            <Queue title="我提交的报障单" note="已提交的单据不可改现象与发现时间，需要变更时另留变更记录。" rows={mine} columns={["报障单", "设备与现象", "停机 / 影响", "责任岗", "状态"]} />
            <Panel title="填写报障内容" note="带具体现象与影响，便于维修员一次判定。" aside={<span className="pw-count">草稿</span>}>
              <Fields
                items={[
                  { key: "device", label: "设备", type: "select", options: equipments.length ? equipments.map(e => `${e.code}${e.name && e.name !== e.code ? " " + e.name : ""}`) : ["未取得（真库设备清单读取失败）"] },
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
                  ["停机影响", "受影响生产单按原单核对，恢复需班组长确认"],
                  ["备件领用", "按维修部位领用，未接责前不占库存"],
                  ["设备状态", "报障不改设备主数据；完修后仍需复验"],
                ]}
              />
            </Panel>
            <Notices
              items={[
                { title: "草稿不派工", text: "本页填写不会生成工单，也不会通知维修员；需在本页提交后才进入待接责。", tone: "warn" },
                { title: "重复报障要合并", text: "同设备同现象合并到同一工单，避免重复计停机。", tone: "info" },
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
