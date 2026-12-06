// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from "react";
import { WorkSurface, Split, Queue, Panel, Notices, Facts, Actions } from "../maintenanceJourneyVisual/equipmentSurface";
import "./energyReviewWalkthrough.css";

const stages = [
  { id: "replace", no: "HB-2026-021", name: "换表记录 · 旧表末值 18,420 kWh", note: "新旧表计分别保留原值", amount: "2 段", amountNote: "旧表 2,200 + 新表缺读", owner: "能源管理员 何静", status: "已确认", tone: "done", href: "#meter-replacement-demo", action: "查看换表分段" },
  { id: "reading", no: "SD-2026-114", name: "现场抄表 · 新表读数待补", note: "11-25 后续读数缺读", amount: "缺读 1 次", amountNote: "不按 0 计量", owner: "抄表员 曹阳", status: "缺读待补", tone: "danger", href: "#meter-reading-demo", action: "查看现场抄表" },
  { id: "sharing", no: "FT-2026-011", name: "用量分摊 · 比例与金额分开", note: "挤压 62.5% / 时效 29.2% / 公共 8.3%", amount: "12,000 kWh", amountNote: "金额待成本岗确认", owner: "能源主管 罗成", status: "待批准", tone: "warn", href: "#energy-sharing-demo", action: "查看分摊试算" },
  { id: "cost", no: "CB-2026-011", name: "成本与经营 · 11 月未结账", note: "能源明细待接入成本单", amount: "2 份分摊", amountNote: "电、天然气", owner: "成本会计 邓琳", status: "待核对", tone: "info", href: "#cost-history-demo", action: "查看成本来源" },
];

const focus = {
  replace: ["旧表 16,220 → 18,420 kWh 原样保留", "新表起值 120 kWh 与检定证书 JZ-2026-1187 对应", "换表日用量只计一次"],
  reading: ["缺读段标注缺读，不填 0", "读数小于起值时先查表计", "抄表时间跨期需说明"],
  sharing: ["比例来自分表读数 7,500 / 3,500 kWh", "公共与损耗 1,000 kWh 单列", "金额按 0.68 元/kWh 仅为试算"],
  cost: ["成本单只接已确认用量", "结算单价与参考单价分开", "经营指标回填不覆盖计量原文"],
};

export default function EnergyReviewWalkthrough({ onOpen, onBack }) {
  const [active, setActive] = useState("reading");
  const current = stages.find((item) => item.id === active) || stages[0];

  return (
    <WorkSurface
      eyebrow="业务路线 / 能源与成本"
      title="从抄表到成本交接"
      lead="沿一张真实单据链看待核点：换表分段、缺读处理、分摊口径与成本接入各自确认，核对时可逐项指出尚未确定的部分。"
      meta={["核对范围：一厂电、天然气", "参与岗位：能源、现场、成本", "期间：2026-11"]}
      back={{ href: "#energy-journey", label: "返回能源跟进" }}
      actions={<button type="button" className="pw-back" onClick={() => onBack && onBack()}>返回上一页</button>}
      summary={[
        { label: "换表", value: "2 段", note: "旧 2,200 + 新缺读", tone: "done" },
        { label: "缺读", value: "1 次", note: "11-25 未抄", tone: "danger" },
        { label: "分摊", value: "3 项", note: "待能源主管批准", tone: "warn" },
        { label: "成本", value: "未结账", note: "2026-11 期间" },
      ]}
    >
      <Split
        main={
          <>
            <Queue title="当前待办与核对环节" note="每环节列出当前数据与尚未确认的事项；编号可在原单据中逐条回查。" rows={stages} value={active} onChange={setActive} columns={["单号", "环节与当前数据", "数量 / 用量", "责任岗", "状态"]} footer="核对环节之间的数据不自动关联，进入对应页面需重新选择计量点或期间。" />
            <Panel title={current.name} note="本环节在核对时需要确认的要点。" aside={<a className="pw-back" href={current.href} onClick={() => onOpen && onOpen(current.href.slice(1))}>{current.action}</a>}>
              <Facts rows={[["当前数据", current.note], ["数量 / 用量", `${current.amount}（${current.amountNote}）`], ["责任岗", current.owner], ["状态", current.status]]} />
              <ul className="pw-notices">
                {focus[active].map((item) => <li key={item} className="pw-notice is-info"><strong>{item}</strong><p>核对时请确认该项在页面上可核对、可追溯，且不被下一步结果替代。</p></li>)}
              </ul>
            </Panel>
          </>
        }
        side={
          <>
            <Panel title="核对未确定事项" note="如实保留待定状态。">
              <Facts
                rows={[
                  ["新表 11-25 读数", "缺读，待现场补抄"],
                  ["空压站用电 +12.0%", "原因待查，未并入分摊"],
                  ["11 月结算单价", "待财务确认"],
                  ["二车间换表后分摊", "缺读期间不参与比例"],
                ]}
              />
            </Panel>
            <Notices
              items={[
                { title: "记录可追溯", text: "每条读数保留抄表人、时间与来源表计，核对可逐条打开原值。", tone: "info" },
                { title: "缺读不当零", text: "缺读段在页面上明确标注，不显示 0 kWh，也不显示估算值。", tone: "danger" },
                { title: "比例与成本分离", text: "比例与用量确认后，金额仍需成本会计按结算单价计算。", tone: "warn" },
              ]}
            />
            <Actions>
              <a className="pw-btn" href="#energy-journey" onClick={() => onOpen && onOpen("energy-journey")}>回到能源跟进</a>
            </Actions>
          </>
        }
      />
    </WorkSurface>
  );
}
