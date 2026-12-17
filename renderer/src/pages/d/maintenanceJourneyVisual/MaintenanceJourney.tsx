// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useEffect, useState } from "react";
import { WorkSurface, Split, Queue, Panel, Notices, Facts, PreviewBlock, Actions } from "./equipmentSurface";
import "../orderJourneyVisual/orderJourney.css";

// 2026-12-10（Q68 · p032）：原来 5 条维修工单全是编的 —— WX-2026-041/038/036（挤压机 EX-01/02/03）、
// BJ-2026-012（EX-05 500h 保养缺 42CrMo 密封件）、FJ-2026-003（时效炉 RL-03），
// 连"停机 5.5 h""影响 2 张生产单""维修员周敏/复验员陈磊/王秉坤/李贵"都是写死的。
// 实测真况（page/equipment-reality-summary）：设备台账 102 台、状态全 active；
// equipment_downtime 0 条、equipment_maintenance_event 0 条、equipment_maintenance_assignment 0 条、
// schedule_assignment 0 组 —— 一次报障、一次维修、一次停机都没有记录。
// 所以工单队列为空，只保留 4 个环节的分工与边界（那部分是有用的规则，不是数据）。
const tasks = [];


const stages = [
  {
    id: "report",
    no: "01",
    name: "报障与接责",
    owner: "现场人员 / 维修员",
    lead: "现场记录现象与影响，维修员在本班次内接责并确认到场时间。",
    can: ["查看报障设备与受影响生产单", "接责并登记到场时间", "把重复报障并入同一工单"],
    cannot: ["接责不等于故障原因已确认", "未接责前不占用备件库存"],
    href: "#equipment-fault-journey",
    label: "设备故障跨岗跟进",
  },
  {
    id: "repair",
    no: "02",
    name: "维修与备件",
    owner: "维修员 / 仓库保管",
    lead: "按维修部位领用备件，记录实际处理措施与停机时长。",
    can: ["登记更换件与领退数量", "记录实际处理措施", "提交完修并交独立复验"],
    cannot: ["完修不代表设备可以复机", "备件未到不得先记完修"],
    href: "#equipment-maintenance",
    label: "维修工作区",
  },
  {
    id: "verify",
    no: "03",
    name: "独立复验",
    owner: "复验员（非本次维修人）",
    lead: "复验员核对维修记录与设备实测，判定合格、不合格或需继续观察。",
    can: ["核对维修记录与实测读数", "判定合格或不合格", "不合格退回维修并保留原记录"],
    cannot: ["复验人不得是本次维修人", "复验合格不等于已复机"],
    href: "#equipment-qualification",
    label: "设备资格与复验",
  },
  {
    id: "restore",
    no: "04",
    name: "复机与现场恢复",
    owner: "设备主管 / 现场班组长",
    lead: "确认复机条件后恢复生产安排，并把观察期结果回填。",
    can: ["确认复机条件并记录恢复时间", "安排首件与观察期", "把停机影响回填到生产单"],
    cannot: ["未复验合格不安排生产", "复机不自动修改生产计划"],
    href: "#equipment-availability-demo",
    label: "设备计划与现场状态",
  },
];

const num = (v) => Number(v || 0).toLocaleString("zh-CN");

export default function MaintenanceJourney({ onOpen, onBack }) {
  const [active, setActive] = useState("");
  const [stage, setStage] = useState("report");
  const [real, setReal] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let alive = true;
    fetch("/api/tnet/page/equipment-reality-summary", {headers: {Accept: "application/json"}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status))))
      .then((d) => { if (alive) setReal(d.summary || null); })
      .catch((e) => { if (alive) setErr(String(e.message || e)); });
    return () => { alive = false; };
  }, []);
  const current = tasks.find((task) => task.id === active) || null;
  const stageInfo = stages.find((item) => item.id === stage) || stages[0];
  const [equipment, phenomenon] = current ? current.name.split(" · ") : ["不指定设备", "没有维修工单"];

  return (
    <WorkSurface
      eyebrow="设备工作台 / 维修跟进"
      title="设备维修与复验跟进"
      lead="从现场报障、维修领件、独立复验到复机恢复，每一步分别留记录；完修、复验合格与复机是三件事。"
      meta={["责任岗：设备主管岗（不写具体人）", "范围：全厂设备台账", err ? `口径读取失败：${err}` : "口径：equipment-reality-summary 实测"]}
      back={{ href: "#workbench", label: "返回我的工作" }}
      summary={[
        { label: "设备台账", value: real ? `${num(real.devices)} 台` : "…", note: real ? `状态 active ${num(real.active)} 台` : "equipment 实测" },
        { label: "停机记录", value: real ? `${num(real.downtime)} 条` : "…", note: "equipment_downtime 实测", tone: "warn" },
        { label: "保养执行", value: real ? `${num(real.maintEvents)} 条` : "…", note: real ? `保养派工 ${num(real.maintAssignments)} 条` : "maintenance_event 实测", tone: "info" },
        { label: "派工占用", value: real ? `${num(real.assignments)} 组` : "…", note: "schedule_assignment 实测" },
      ]}
    >
      <Split
        main={
          <>
            <Queue
              title="我的维修待办"
              note="按设备与工单号排列；点选一行查看该单所在环节与下一步。"
              rows={tasks.length ? tasks : [{id: "none", no: "—", name: "没有维修工单", note: "停机 / 保养 / 派工三张表都无记录 行", amount: "—", amountNote: "", owner: "设备主管岗", status: "无记录", tone: "warn"}]}
              value={active}
              onChange={(id) => { if (id !== "none") setActive(id); }}
              columns={["工单号", "设备与现象", "停机 / 进度", "责任岗", "状态"]}
              footer="停机时长与进度来自现场报障和维修记录；未接责的单据不计入维修工时。"
            />
            <Panel title="办理环节" note="环节 4 步 · 设备待办 · 责任岗 设备员" aside={<span className="pw-count">{stageInfo.owner}</span>}>
              <div className="pw-actions" role="tablist" aria-label="维修环节">
                {stages.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={stage === item.id}
                    className={`pw-btn${stage === item.id ? "" : " is-ghost"}`}
                    onClick={() => setStage(item.id)}
                  >
                    {item.no} · {item.name}
                  </button>
                ))}
              </div>
              <Facts
                rows={[
                  ["当前工单", current ? `${current.no} · ${current.name}` : "无（设备域没有任何维修工单）"],
                  ["环节责任岗", stageInfo.owner],
                  ["本步说明", stageInfo.lead],
                  ["本步可做", stageInfo.can.join("；")],
                  ["本步不能代替", stageInfo.cannot.join("；")],
                ]}
              />
              <PreviewBlock
                title="进入工作区后会发生什么"
                note="进入工作区需重新选择设备与工单；本页选择不会自动带入，也不会改动设备状态。"
                rows={[
                  ["维修工作区", "接责、领件、记录处理措施，提交后状态为待复验"],
                  ["复验工作区", "独立判定合格 / 不合格；不合格退回维修并保留原记录"],
                  ["设备资格", "复验结论与设备资格分别记录，不互相顶替"],
                ]}
              />
              <Actions>
                <a
                  className="pw-btn"
                  href={stageInfo.href}
                  onClick={() => onOpen && onOpen(stageInfo.href.slice(1))}
                >
                  进入{stageInfo.label}
                </a>
                <a className="pw-btn is-ghost" href="#equipment-repair-demo">查看单张工单的维修与复验</a>
              </Actions>
            </Panel>
          </>
        }
        side={
          <>
            <Panel title="当前工单" note="只显示本岗位可读字段。">
              <Facts
                rows={[
                  ["工单号", current ? current.no : "无"],
                  ["设备", equipment],
                  ["现象", phenomenon],
                  ["停机 / 进度", current ? `${current.amount}（${current.amountNote}）` : "无停机记录（equipment_downtime 无记录）"],
                  ["责任岗", current ? current.owner : "设备主管岗"],
                  ["当前状态", current ? current.status : "无记录"],
                ]}
              />
            </Panel>
            <Notices
              title="例外与结果"
              items={[
                { title: "完修 ≠ 复机", text: "维修完成只表示处理记录已提交，设备仍需独立复验与复机确认。", tone: "warn" },
                { title: "备件未到不记完修", text: "缺件时工单保持维修中，不按缺件先记完成；本库没有备件领用与到货记录可核。", tone: "danger" },
                { title: "复验不合格要回退", text: "复验不合格退回下一轮维修，首轮记录保留不覆盖；本库没有复验记录，所以没有回退案例。", tone: "danger" },
                { title: "复机后仍有观察期", text: "复机后仍需按观察期回填结果，观察期内可再次停机；本库没有复机与观察记录。", tone: "done" },
              ]}
            />
            <Panel title="相关办理" note="各页资料独立，需重新选择设备或单据。">
              <div className="oj-next-links">
                <a href="#equipment-fault-journey">设备故障跨岗跟进</a>
                <a href="#equipment-fault-draft-demo">填写现场报障</a>
                <a href="#equipment-maintenance-plan-demo">查看保养计划与占用</a>
                <a href="#mobile-repair-draft-demo">移动端填写维修记录</a>
                <a href="#energy-journey">能源读数与用量跟进</a>
              </div>
            </Panel>
          </>
        }
      />
    </WorkSurface>
  );
}
