// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useEffect, useState } from "react";
import { WorkSurface, Split, Queue, Panel, Fields, PreviewBlock, Notices, Facts, Actions } from "../maintenanceJourneyVisual/equipmentSurface";
import "./equipmentFaultJourney.css";

// 2026-12-11 Q92：原来这里是 3 条编造报障单（编号、挤压机与时效炉、班组人名、维修员人名、
// 停机时长、影响生产单号）。真库 maintenance_order 仅 迁移占位，没有真实报障单 ——
// 列表改为读 page/equipment-maintenance-reality，没有就空态，不预置本地单据。
const REALITY_API = "/api/tnet/page/equipment-maintenance-reality";
const EMPTY_FAULT = { id: "", no: "未取得", name: "现有数据没有报障单 · 未取得", note: "现有数据 无记录", amount: "未取得", amountNote: "未取得", owner: "未指定责任岗", status: "未取得", tone: "info" };

const stages = [
  { id: "report", no: "01", name: "现场报障", owner: "现场人员", next: "维修员接责", accept: ["设备编号与位置", "发现时间与现象", "是否停机、影响哪张生产单"] },
  { id: "repair", no: "02", name: "维修处理", owner: "维修员", next: "复验员独立复验", accept: ["接责时间与到场时间", "维修部位与更换件", "实际停机时长"] },
  { id: "verify", no: "03", name: "独立复验", owner: "复验员", next: "设备主管确认复机", accept: ["实测读数与判定", "不合格退回原因", "复验人非维修人"] },
  { id: "restore", no: "04", name: "复机与恢复", owner: "设备主管 / 班组长", next: "计划员更新排产", accept: ["复机时间与条件", "首件与观察期安排", "生产单影响回填"] },
];

export default function EquipmentFaultJourney({ onOpen, onBack }) {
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
  const faults = orders.map(o => ({
    id: o.orderNo, no: o.orderNo,
    name: `${o.equipmentCode || "未取得"} · ${o.failureCode || "现象未取得"}`,
    note: o.reportedAt ? `报障 ${o.reportedAt.slice(0, 16).replace("T", " ")}` : "报障时刻未取得",
    amount: "未取得", amountNote: "停机时长未取得",
    owner: "未指定责任岗", status: o.status || "未取得", tone: "info",
  }));
  const [active, setActive] = useState("");
  const [stage, setStage] = useState("report");
  const [notes, setNotes] = useState({ report: "", repair: "", verify: "", restore: "" });
  const current = faults.find((item) => item.id === active) || faults[0] || EMPTY_FAULT;
  const stageInfo = stages.find((item) => item.id === stage) || stages[0];

  return (
    <WorkSurface
      eyebrow="跨岗协同 / 设备故障"
      title="设备故障处理跟进"
      lead="同一张报障单在四个岗位间流转，每岗只交出自己的记录：报障不等于已派工，完修不等于复验合格，复验合格不等于已复机。"
      meta={[`关注设备：${equipments[0]?.code || "未取得"}（现有设备台账）`, "当前岗位：未指定（现有数据没有指派）", `单号：${faults[0]?.no || "未取得"}`]}
      back={{ href: "#maintenance-journey", label: "返回设备维修跟进" }}
      actions={<button type="button" className="pw-back" onClick={() => onBack && onBack()}>返回上一页</button>}
      summary={[
        { label: "报障单", value: `${faults.length} 单`, note: faults.length ? "按现有维修工单" : "现有数据 无记录报障单" },
        { label: "维修中", value: "未取得", note: "现有数据没有维修事件记录", tone: "info" },
        { label: "生产单影响", value: "未取得", note: "无报障单即无影响记录" },
        { label: "设备台账", value: `${Number(real?.summary?.equipments ?? equipments.length)} 台`, note: "现有设备台账总数（清单取前 12 台）", tone: "done" },
      ]}
    >
      <Split
        main={
          <>
            <Queue title="我的故障单" note="点选故障单查看流转环节与本岗待办。" rows={faults} value={active} onChange={setActive} columns={["报障单", "设备与现象", "停机 / 进度", "当前责任岗", "状态"]} footer="报障单一经接责即锁定现象与发现时间，修改需留变更记录。" />
            <Panel title="流转环节与本岗待办" note="填写后生成交接预览；本次填写不派工、不改设备状态、不推送消息。" aside={<span className="pw-owner">{stageInfo.owner}</span>}>
              <div className="pw-actions" role="tablist" aria-label="故障环节">
                {stages.map((item) => (
                  <button key={item.id} type="button" role="tab" aria-selected={stage === item.id} className={`pw-btn${stage === item.id ? "" : " is-ghost"}`} onClick={() => setStage(item.id)}>
                    {item.no} · {item.name}
                  </button>
                ))}
              </div>
              <Facts
                rows={[
                  ["本岗", stageInfo.owner],
                  ["下一责任岗", stageInfo.next],
                  ["本岗需交清", stageInfo.accept.join("；")],
                  ["本单现状", `${current.no} · ${current.status} · ${current.amount}`],
                ]}
              />
              <Fields
                items={[
                  { key: "note", label: "本岗核对说明", type: "textarea", rows: 3, wide: true, placeholder: "记录实测、更换件、到场时间或退回原因" },
                ]}
                values={{ note: notes[stage] || "" }}
                onChange={(key, value) => setNotes((prev) => ({ ...prev, [stage]: value }))}
              />
              <PreviewBlock
                title="交接预览"
                empty="填写本岗说明后生成交接预览。"
                note="预览只用于核对交接内容，不代表已派工、已完修或已复机。"
                rows={notes[stage] ? [
                  ["单据", `${current.no} · ${current.name}`],
                  ["本岗记录", notes[stage]],
                  ["交接去向", stageInfo.next],
                  ["下一岗仍需确认", stage === "report" ? "接责时间与到场时间" : stage === "repair" ? "复验结论与复机条件" : stage === "verify" ? "复机时间与首件安排" : "排产回填与观察结果"],
                ] : []}
              />
              <Actions>
                <a className="pw-btn" href="#equipment-maintenance" onClick={() => onOpen && onOpen("equipment-maintenance")}>进入维修工作区</a>
                <a className="pw-btn is-ghost" href="#equipment-fault-draft-demo">填写新的现场报障</a>
              </Actions>
            </Panel>
          </>
        }
        side={
          <>
            <Panel title="当前故障单" note="只显示本岗位可读字段。">
              <Facts
                rows={[
                  ["报障单", current.no],
                  ["设备", current.name.split(" · ")[0]],
                  ["现象", current.name.split(" · ")[1]],
                  ["停机 / 进度", `${current.amount}（${current.amountNote}）`],
                  ["当前责任岗", current.owner],
                  ["状态", current.status],
                ]}
              />
            </Panel>
            <Notices
              items={[
                { title: "报障 ≠ 已派工", text: "报障后仍待接责；未接责前不计维修工时、不占用备件。", tone: "warn" },
                { title: "完修 ≠ 复机", text: "维修完成不等于复验通过，未复验前设备保持不可排产。", tone: "danger" },
                { title: "复验人不得是维修人", text: "同一人维修并复验的记录视为无效，需重新安排复验员。", tone: "danger" },
                { title: "复机后回填生产单", text: "复机时间需回填受影响生产单的实际开工时间，排产不自动修改。", tone: "info" },
              ]}
            />
          </>
        }
      />
    </WorkSurface>
  );
}
