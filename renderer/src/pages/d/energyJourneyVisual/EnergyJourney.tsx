// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from "react";
import { WorkSurface, Split, Queue, Panel, Notices, Facts, PreviewBlock, Actions } from "../maintenanceJourneyVisual/equipmentSurface";
import "../orderJourneyVisual/orderJourney.css";
import {useEnergySummary, describeEnergy, ENERGY_EMPTY_TEXT} from "./useEnergySummary";

// 编造的 5 个计量点（含假表号、假读数、假人名）已按用户要求删除：
// 真库只有 1 条 LEGACY 占位表、0 条绑定、0 条抄表读数。
const meters = [];

const stages = [
  {
    id: "reading",
    no: "01",
    name: "抄表与读数",
    owner: "抄表员 / 能源管理员",
    lead: "按计量点登记本期读数、抄表时间与倍率，缺读保留缺读状态。",
    can: ["登记本期读数与抄表时间", "核对倍率与单位", "标记缺读并安排补抄"],
    cannot: ["缺读不按 0 计入用量", "读数只登记原值，不做修正"],
    href: "#meter-reading-demo",
    label: "现场抄表",
  },
  {
    id: "replace",
    no: "02",
    name: "换表与分段",
    owner: "能源管理员 / 计量检定",
    lead: "旧表末值与新表起值分别记录，按表计分段计算用量。",
    can: ["登记旧表末值与新表起值", "查看分段用量", "保留换表前全部原值"],
    cannot: ["换表不改写旧表历史读数", "新表起值不并入旧表用量"],
    href: "#meter-replacement-demo",
    label: "换表读数",
  },
  {
    id: "allocate",
    no: "03",
    name: "用量分摊",
    owner: "能源管理员",
    lead: "按计量点选择分摊口径，比例与金额分开确认。",
    can: ["查看分摊比例与依据", "调整口径前先看差额", "把分摊结果交成本岗"],
    cannot: ["分摊比例不等于成本金额", "未核对差异不发布分摊结果"],
    href: "#energy-allocation",
    label: "能源分摊",
  },
  {
    id: "cost",
    no: "04",
    name: "成本与经营",
    owner: "成本会计 / 经营管理",
    lead: "把已确认的用量与单价接入成本，再进入经营指标口径。",
    can: ["查看成本单中的能源明细", "核对单价与用量来源", "回填经营指标口径"],
    cannot: ["用量未确认不进入成本", "指标汇总不覆盖原始计量资料"],
    href: "#energy-metering",
    label: "能源计量工作区",
  },
];

export default function EnergyJourney({ onOpen }) {
  const real = useEnergySummary();
  const [active, setActive] = useState("");
  const [stage, setStage] = useState("reading");
  const current = meters.find((meter) => meter.id === active) || meters[0] || null;
  const stageInfo = stages.find((item) => item.id === stage) || stages[0];

  return (
    <WorkSurface
      eyebrow="能源工作台 / 用量跟进"
      title="能源读数与用量跟进"
      lead={describeEnergy(real)}
      meta={["责任岗：能源管理员", "范围：按选定计量点", "期间：按抄表期"]}
      back={{ href: "#workbench", label: "返回我的工作" }}
      summary={[
        { label: "表计台账", value: real ? `${real.meters}` : "—", note: real ? `其中 LEGACY 占位 ${real.legacyMeters}` : "读取中", tone: "warn" },
        { label: "表计绑定", value: real ? `${real.bindings}` : "—", note: "没有绑定关系", tone: "danger" },
        { label: "抄表读数", value: "0", note: "库里没有读数表", tone: "danger" },
        { label: "用量分摊", value: "0", note: "没有可分摊的用量", tone: "info" },
      ]}
    >
      <Split
        main={
          <>
            <Queue
              title="我的计量待办"
              note="按计量点列出本期读数进度与待核事项。"
              rows={meters}
              value={active}
              onChange={setActive}
              columns={["计量点", "位置与表计", "本期读数 / 用量", "责任岗", "状态"]}
              footer={meters.length ? "读数、倍率与单位来自抄表记录；缺读计量点保留缺读状态，不计为 0。" : ENERGY_EMPTY_TEXT}
            />
            <Panel title="办理环节" note={`环节 4 步 · 计量点 ${meters.length} 个`} aside={<span className="pw-count">{stageInfo.owner}</span>}>
              <div className="pw-actions" role="tablist" aria-label="能源环节">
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
                  ["当前计量点", current ? `${current.no} · ${current.name}` : "未选择（真库没有计量点）"],
                  ["环节责任岗", stageInfo.owner],
                  ["本步说明", stageInfo.lead],
                  ["本步可做", stageInfo.can.join("；")],
                  ["本步不能代替", stageInfo.cannot.join("；")],
                ]}
              />
              <PreviewBlock
                title="工作区办理预览"
                note="按计量点重新选择；本页选择不写入表计读数"
                rows={[
                  ["换算对照", "用量 =（本期读数 − 期初读数）× 倍率；倍率变更需计量岗确认"],
                  ["分段对照", "换表时旧表末值与新表起值分别保留，分段计算后再相加"],
                  ["成本对照", "分摊只给比例与依据；金额由成本岗按单价另行确认"],
                ]}
              />
              <Actions>
                <a className="pw-btn" href={stageInfo.href} onClick={() => onOpen && onOpen(stageInfo.href.slice(1))}>
                  进入{stageInfo.label}
                </a>
                <a className="pw-btn is-ghost" href="#energy-usage-draft-demo">核对本期用量</a>
              </Actions>
            </Panel>
          </>
        }
        side={
          <>
            <Panel title="当前计量点" note="只显示本岗位可读字段。">
              {current ? <Facts
                rows={[
                  ["计量点", current.no],
                  ["位置与表计", current.name],
                  ["本期读数 / 用量", `${current.amount}（${current.amountNote}）`],
                  ["责任岗", current.owner],
                  ["状态", current.status],
                ]}
              /> : <p className="pw-empty" role="status">{ENERGY_EMPTY_TEXT}</p>}
            </Panel>
            <Notices
              title="例外与结果"
              items={[
                { title: "换表不改旧读数", text: "换表时旧表末值与新表起值分别保留，不互相覆盖。", tone: "warn" },
                { title: "缺读不按零", text: "缺读的计量点保持缺读状态，不把差额记成 0。", tone: "danger" },
                { title: "比例与成本分开", text: "分摊只给比例与依据；金额由成本岗按单价另行确认，两处不互相覆盖。", tone: "info" },
                { title: "总表与分表差异待查", text: "总表与分表合计不一致时，差异查清前不分摊。", tone: "danger" },
              ]}
            />
            <Panel title="相关办理" note="各页资料独立，需重新选择计量点或期间。">
              <div className="oj-next-links">
                <a href="#meter-reading-demo">现场抄表</a>
                <a href="#meter-replacement-demo">换表分段读数</a>
                <a href="#energy-usage-draft-demo">本期用量核对</a>
                <a href="#energy-sharing-demo">分摊比例与成本</a>
                <a href="#energy-allocation-preview">分摊预览</a>
              </div>
            </Panel>
          </>
        }
      />
    </WorkSurface>
  );
}
