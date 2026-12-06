// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from "react";
import { WorkSurface, Split, Queue, Panel, Notices, Facts, PreviewBlock, Actions } from "../maintenanceJourneyVisual/equipmentSurface";
import "../orderJourneyVisual/orderJourney.css";

const meters = [
  {
    id: "db01",
    no: "DB-2026-01A",
    name: "一车间用电 · 三段母排",
    note: "倍率 80，11-01 期初 16,220 kWh",
    amount: "本期 12,000 kWh",
    amountNote: "较上期 +6.4%",
    owner: "能源管理员 何静",
    status: "待确认",
    tone: "warn",
  },
  {
    id: "db02",
    no: "DB-2026-02B",
    name: "二车间用电 · 新表",
    note: "11-13 换表，起值 120 kWh",
    amount: "缺读 1 次",
    amountNote: "11-13 后未抄",
    owner: "抄表员 曹阳",
    status: "缺读待核",
    tone: "danger",
  },
  {
    id: "sb04",
    no: "SB-2026-004",
    name: "一车间自来水",
    note: "11-13 抄见 3,482 m³",
    amount: "本期 412 m³",
    amountNote: "已复核",
    owner: "能源管理员 何静",
    status: "已核对",
    tone: "done",
  },
  {
    id: "qb02",
    no: "QB-2026-002",
    name: "热处理天然气",
    note: "11-13 抄见 28,640 m³",
    amount: "本期 5,120 m³",
    amountNote: "单价 3.42 元",
    owner: "能源管理员 何静",
    status: "待分摊",
    tone: "info",
  },
  {
    id: "zq01",
    no: "ZQ-2026-001",
    name: "外购蒸汽总表",
    note: "供汽时段与三车间计量不同步",
    amount: "差 2.1%",
    amountNote: "总表 96.4 t / 分表 94.4 t",
    owner: "能源主管 罗成",
    status: "差异待查",
    tone: "danger",
  },
];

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
  const [active, setActive] = useState("db02");
  const [stage, setStage] = useState("reading");
  const current = meters.find((meter) => meter.id === active) || meters[0];
  const stageInfo = stages.find((item) => item.id === stage) || stages[0];

  return (
    <WorkSurface
      eyebrow="能源工作台 / 用量跟进"
      title="能源读数与用量跟进"
      lead="本期已抄 4 / 5 · 换表待确认 1 只 · 分摊待发布 2 份 · 总量差异 2.1%"
      meta={["责任岗：能源管理员 何静", "范围：一厂 · 二厂计量点 5 个", "期间：2026-11-01 至 2026-11-14"]}
      back={{ href: "#workbench", label: "返回我的工作" }}
      summary={[
        { label: "本期已抄计量点", value: "4 / 5", note: "DB-2026-02B 缺读", tone: "warn" },
        { label: "换表待确认", value: "1 只", note: "11-13 换表分段", tone: "info" },
        { label: "分摊待发布", value: "2 份", note: "电、天然气" },
        { label: "总量差异", value: "2.1%", note: "蒸汽总表与分表差 2.0 t", tone: "danger" },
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
              footer="读数、倍率与单位来自抄表记录；缺读计量点保留缺读状态，不计为 0。"
            />
            <Panel title="办理环节" note="环节 4 步 · 计量点 5 个 · 差异待查 1 项" aside={<span className="pw-count">{stageInfo.owner}</span>}>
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
                  ["当前计量点", `${current.no} · ${current.name}`],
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
                  ["换算对照", "一车间用电 12,000 kWh × 倍率 80 已计入；倍率变更需计量岗确认"],
                  ["分段对照", "旧表 18,420 − 16,220 = 2,200 kWh；新表起值 120 kWh 单独起算"],
                  ["成本对照", "蒸汽 96.4 t × 186 元 = 17,930.40 元，差异未查前不进入成本"],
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
              <Facts
                rows={[
                  ["计量点", current.no],
                  ["位置与表计", current.name],
                  ["本期读数 / 用量", `${current.amount}（${current.amountNote}）`],
                  ["责任岗", current.owner],
                  ["状态", current.status],
                ]}
              />
            </Panel>
            <Notices
              title="例外与结果"
              items={[
                { title: "换表不改旧读数", text: "二车间 11-13 换表，旧表末值 18,420 kWh 与新表起值 120 kWh 分别保留。", tone: "warn" },
                { title: "缺读不按零", text: "DB-2026-02B 换表后未抄，本期用量保持缺读，不把差额记成 0。", tone: "danger" },
                { title: "比例与成本分开", text: "分摊只给比例与依据；金额由成本岗按单价另行确认，两处不互相覆盖。", tone: "info" },
                { title: "总表与分表差异待查", text: "蒸汽总表 96.4 t、分表合计 94.4 t，差异 2.0 t 未查清前不分摊。", tone: "danger" },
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
