// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from "react";
import { WorkSurface, Split, Queue, Panel, Notices, Facts, PreviewBlock, Actions } from "./equipmentSurface";
import "../orderJourneyVisual/orderJourney.css";

const tasks = [
  {
    id: "wx041",
    no: "WX-2026-041",
    name: "挤压机 EX-01 · 液压压力不稳",
    note: "11-14 07:40 现场报障，停机待修",
    amount: "停机 5.5 h",
    amountNote: "影响 2 张生产单",
    owner: "维修员 周敏",
    status: "待接责",
    tone: "warn",
  },
  {
    id: "wx038",
    no: "WX-2026-038",
    name: "挤压机 EX-02 · 加热区温差 18℃",
    note: "维修已完成，等待独立复验",
    amount: "完修 1 台",
    amountNote: "未复机",
    owner: "复验员 陈磊",
    status: "待复验",
    tone: "info",
  },
  {
    id: "wx036",
    no: "WX-2026-036",
    name: "挤压机 EX-03 · 复验不合格",
    note: "空载压力波动超差，退回第 2 轮维修",
    amount: "退回 1 次",
    amountNote: "原记录保留",
    owner: "设备主管 王秉坤",
    status: "回退处理",
    tone: "danger",
  },
  {
    id: "bj012",
    no: "BJ-2026-012",
    name: "挤压机 EX-05 · 500h 计划保养",
    note: "42CrMo 密封组件未到库",
    amount: "缺件 1 项",
    amountNote: "预计 11-16 到货",
    owner: "设备主管 王秉坤",
    status: "备件未到",
    tone: "warn",
  },
  {
    id: "fj003",
    no: "FJ-2026-003",
    name: "时效炉 RL-03 · 风机异响",
    note: "已复机，连续 3 炉观察中",
    amount: "观察 3 炉",
    amountNote: "11-14 12:00 复核",
    owner: "现场班组长 李贵",
    status: "复机观察",
    tone: "done",
  },
];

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

export default function MaintenanceJourney({ onOpen, onBack }) {
  const [active, setActive] = useState("wx041");
  const [stage, setStage] = useState("report");
  const current = tasks.find((task) => task.id === active) || tasks[0];
  const stageInfo = stages.find((item) => item.id === stage) || stages[0];
  const [equipment, phenomenon] = current.name.split(" · ");

  return (
    <WorkSurface
      eyebrow="设备工作台 / 维修跟进"
      title="设备维修与复验跟进"
      lead="从现场报障、维修领件、独立复验到复机恢复，每一步分别留记录；完修、复验合格与复机是三件事。"
      meta={["责任岗：设备主管 王秉坤", "范围：一厂挤压车间 · 热处理车间", "数据截至 2026-11-14 09:20"]}
      back={{ href: "#workbench", label: "返回我的工作" }}
      summary={[
        { label: "待接责报障", value: "3 单", note: "最早 07:40 报障", tone: "warn" },
        { label: "待独立复验", value: "2 台", note: "其中 1 台已回退", tone: "info" },
        { label: "备件未到", value: "1 项", note: "BJ-2026-012 等件" },
        { label: "今日复机观察", value: "1 台", note: "RL-03 · 12:00 复核", tone: "done" },
      ]}
    >
      <Split
        main={
          <>
            <Queue
              title="我的维修待办"
              note="按设备与工单号排列；点选一行查看该单所在环节与下一步。"
              rows={tasks}
              value={active}
              onChange={setActive}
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
                  ["当前工单", `${current.no} · ${current.name}`],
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
                  ["工单号", current.no],
                  ["设备", equipment],
                  ["现象", phenomenon],
                  ["停机 / 进度", `${current.amount}（${current.amountNote}）`],
                  ["责任岗", current.owner],
                  ["当前状态", current.status],
                ]}
              />
            </Panel>
            <Notices
              title="例外与结果"
              items={[
                { title: "完修 ≠ 复机", text: "维修完成只表示处理记录已提交，设备仍需独立复验与复机确认。", tone: "warn" },
                { title: "备件未到不记完修", text: "BJ-2026-012 缺 42CrMo 密封组件，工单保持维修中，不按缺件先记完成。", tone: "danger" },
                { title: "复验不合格要回退", text: "EX-03 空载压力波动超差，退回第 2 轮维修；首轮记录保留，不覆盖。", tone: "danger" },
                { title: "复机后仍有观察期", text: "RL-03 已复机，仍需连续 3 炉观察并回填结果，观察期内可再次停机。", tone: "done" },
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
