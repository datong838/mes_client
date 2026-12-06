// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from "react";
import { WorkSurface, Split, Queue, Panel, Fields, PreviewBlock, Notices, Facts, Actions } from "../maintenanceJourneyVisual/equipmentSurface";
import "./equipmentFaultJourney.css";

const faults = [
  { id: "bf014", no: "BF-2026-014", name: "挤压机 EX-04 · 运行时异响", note: "11-14 06:55 现场报障", amount: "停机 2.5 h", amountNote: "影响 1 张生产单", owner: "现场班组长 李贵", status: "待接责", tone: "warn" },
  { id: "bf011", no: "BF-2026-011", name: "挤压机 EX-01 · 液压油温偏高", note: "11-13 15:10 报障，已接责", amount: "维修中", amountNote: "更换密封件", owner: "维修员 周敏", status: "维修中", tone: "info" },
  { id: "bf009", no: "BF-2026-009", name: "时效炉 RL-03 · 风机异响", note: "11-12 报障，已复机观察", amount: "观察 3 炉", amountNote: "12:00 复核", owner: "现场班组长 李贵", status: "复机观察", tone: "done" },
];

const stages = [
  { id: "report", no: "01", name: "现场报障", owner: "现场人员", next: "维修员接责", accept: ["设备编号与位置", "发现时间与现象", "是否停机、影响哪张生产单"] },
  { id: "repair", no: "02", name: "维修处理", owner: "维修员", next: "复验员独立复验", accept: ["接责时间与到场时间", "维修部位与更换件", "实际停机时长"] },
  { id: "verify", no: "03", name: "独立复验", owner: "复验员", next: "设备主管确认复机", accept: ["实测读数与判定", "不合格退回原因", "复验人非维修人"] },
  { id: "restore", no: "04", name: "复机与恢复", owner: "设备主管 / 班组长", next: "计划员更新排产", accept: ["复机时间与条件", "首件与观察期安排", "生产单影响回填"] },
];

export default function EquipmentFaultJourney({ onOpen, onBack }) {
  const [active, setActive] = useState("bf014");
  const [stage, setStage] = useState("report");
  const [notes, setNotes] = useState({ report: "06:55 接班巡检听到 3 号位异响，已停机挂牌，未拆检", repair: "", verify: "", restore: "" });
  const current = faults.find((item) => item.id === active) || faults[0];
  const stageInfo = stages.find((item) => item.id === stage) || stages[0];

  return (
    <WorkSurface
      eyebrow="跨岗协同 / 设备故障"
      title="设备故障处理跟进"
      lead="同一张报障单在四个岗位间流转，每岗只交出自己的记录：报障不等于已派工，完修不等于复验合格，复验合格不等于已复机。"
      meta={["关注设备：挤压机 EX-04（EQ-2026-004）", "当前岗位：现场班组长 李贵", "单号：BF-2026-014"]}
      back={{ href: "#maintenance-journey", label: "返回设备维修跟进" }}
      actions={<button type="button" className="pw-back" onClick={() => onBack && onBack()}>返回上一页</button>}
      summary={[
        { label: "待接责报障", value: "1 单", note: "BF-2026-014 · 06:55" },
        { label: "维修中", value: "1 单", note: "BF-2026-011 换密封件", tone: "info" },
        { label: "生产单影响", value: "1 张", note: "MO-2026-1188 · 12 t" },
        { label: "今日复机观察", value: "1 台", note: "RL-03 · 12:00 复核", tone: "done" },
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
                { title: "报障 ≠ 已派工", text: "BF-2026-014 仍待接责；未接责前不计维修工时、不占用备件。", tone: "warn" },
                { title: "完修 ≠ 复机", text: "BF-2026-011 更换密封件完成，复验未做，设备保持不可排产。", tone: "danger" },
                { title: "复验人不得是维修人", text: "同一人维修并复验的记录视为无效，需重新安排复验员。", tone: "danger" },
                { title: "复机后回填生产单", text: "复机时间需回填 MO-2026-1188 的实际开工时间，排产不自动修改。", tone: "info" },
              ]}
            />
          </>
        }
      />
    </WorkSurface>
  );
}
